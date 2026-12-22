import type { VercelRequest, VercelResponse } from '@vercel/node';
import { clearSessionCookie, getSessionFromRequest } from '../_lib/auth.js';
import { ensureSchema, getPool } from '../_lib/db.js';
import { sendJson } from '../_lib/http.js';

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'GET') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  const session = getSessionFromRequest(req);
  if (!session) {
    sendJson(res, 200, { user: null, data: null, updatedAt: null });
    return;
  }

  try {
    await ensureSchema();
    const pool = getPool();

    const userRes = await pool.query<{ id: string; email: string; display_name: string }>(
      'SELECT id, email, display_name FROM users WHERE id = $1',
      [session.uid]
    );

    const user = userRes.rows[0];
    if (!user) {
      clearSessionCookie(res);
      sendJson(res, 200, { user: null, data: null, updatedAt: null });
      return;
    }

    const stateRes = await pool.query<{ data: Record<string, unknown>; updated_at: string }>(
      'SELECT data, updated_at::text FROM user_app_state WHERE user_id = $1',
      [user.id]
    );

    sendJson(res, 200, {
      user: {
        id: user.id,
        email: user.email,
        displayName: user.display_name,
      },
      data: stateRes.rows[0]?.data ?? null,
      updatedAt: stateRes.rows[0]?.updated_at ?? null,
    });
  } catch (err) {
    console.error('[api/auth/me] Error:', err);
    sendJson(res, 500, { error: 'Could not verify session.' });
  }
}
