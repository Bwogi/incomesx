import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getSessionFromRequest } from './_lib/auth.js';
import { ensureSchema, getPool } from './_lib/db.js';
import { isPlainAppData, parseJsonBody, sendJson } from './_lib/http.js';

interface SyncPutBody {
  data?: Record<string, unknown>;
}

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'GET' && req.method !== 'PUT') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  const session = getSessionFromRequest(req);
  if (!session) {
    sendJson(res, 401, { error: 'Not authenticated.' });
    return;
  }

  try {
    await ensureSchema();
    const pool = getPool();

    if (req.method === 'GET') {
      const stateRes = await pool.query<{ data: Record<string, unknown>; updated_at: string }>(
        'SELECT data, updated_at::text FROM user_app_state WHERE user_id = $1',
        [session.uid]
      );
      sendJson(res, 200, {
        data: stateRes.rows[0]?.data ?? null,
        updatedAt: stateRes.rows[0]?.updated_at ?? null,
      });
      return;
    }

    const body = parseJsonBody<SyncPutBody>(req);
    if (!body || !isPlainAppData(body.data)) {
      sendJson(res, 400, { error: 'Invalid sync payload.' });
      return;
    }

    const serialized = JSON.stringify(body.data);
    if (serialized.length > 512_000) {
      sendJson(res, 413, { error: 'Sync payload exceeds maximum size.' });
      return;
    }

    const upsertRes = await pool.query<{ updated_at: string }>(
      `INSERT INTO user_app_state (user_id, data, updated_at)
       VALUES ($1, $2::jsonb, NOW())
       ON CONFLICT (user_id)
       DO UPDATE SET data = EXCLUDED.data, updated_at = NOW()
       RETURNING updated_at::text`,
      [session.uid, serialized]
    );

    // Keep user display_name aligned if set in settings
    const settings = body.data.settings as { userName?: unknown } | undefined;
    if (typeof settings?.userName === 'string' && settings.userName.trim()) {
      await pool.query(
        'UPDATE users SET display_name = $1 WHERE id = $2',
        [settings.userName.trim().slice(0, 80), session.uid]
      );
    }

    sendJson(res, 200, {
      ok: true,
      updatedAt: upsertRes.rows[0]?.updated_at ?? new Date().toISOString(),
    });
  } catch (err) {
    console.error('[api/sync] Error:', err);
    sendJson(res, 500, { error: 'Sync failed. Please try again.' });
  }
}
