import pg from 'pg';

const { Pool } = pg;

type PgPool = InstanceType<typeof Pool>;

let poolInstance: PgPool | null = null;
let schemaReadyPromise: Promise<void> | null = null;

function buildConnectionConfig(): pg.PoolConfig {
  const rawUrl = process.env.DATABASE_URL?.trim();
  if (!rawUrl) {
    throw new Error('DATABASE_URL environment variable is not configured.');
  }

  let connectionString = rawUrl;
  let isLocal = false;

  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.toLowerCase();
    isLocal = host === 'localhost' || host === '127.0.0.1' || host === '::1';
    parsed.searchParams.delete('sslmode');
    connectionString = parsed.toString();
  } catch {
    // Fall back to raw URL if URL parsing fails
  }

  return {
    connectionString,
    ssl: isLocal ? false : { rejectUnauthorized: false },
    max: 5,
    idleTimeoutMillis: 15_000,
    connectionTimeoutMillis: 8_000,
  };
}

export function getPool(): PgPool {
  if (!poolInstance) {
    poolInstance = new Pool(buildConnectionConfig());
    poolInstance.on('error', (err) => {
      console.error('[db] Unexpected idle client error:', err.message);
    });
  }
  return poolInstance;
}

export async function ensureSchema(): Promise<void> {
  if (!schemaReadyPromise) {
    const pool = getPool();
    schemaReadyPromise = (async () => {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS users (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          email TEXT UNIQUE NOT NULL,
          password_hash TEXT NOT NULL,
          display_name TEXT NOT NULL DEFAULT '',
          token_version INT NOT NULL DEFAULT 1,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);
      await pool.query(`
        ALTER TABLE users
        ADD COLUMN IF NOT EXISTS token_version INT NOT NULL DEFAULT 1;
      `);
      await pool.query(`
        ALTER TABLE users
        ADD COLUMN IF NOT EXISTS stripe_customer_id TEXT,
        ADD COLUMN IF NOT EXISTS stripe_subscription_id TEXT,
        ADD COLUMN IF NOT EXISTS subscription_status TEXT NOT NULL DEFAULT 'free',
        ADD COLUMN IF NOT EXISTS plan_interval TEXT,
        ADD COLUMN IF NOT EXISTS current_period_end TIMESTAMPTZ,
        ADD COLUMN IF NOT EXISTS cancel_at_period_end BOOLEAN NOT NULL DEFAULT FALSE,
        ADD COLUMN IF NOT EXISTS trial_used BOOLEAN NOT NULL DEFAULT FALSE;
      `);
      await pool.query(`
        CREATE UNIQUE INDEX IF NOT EXISTS users_stripe_customer_id_idx
        ON users (stripe_customer_id)
        WHERE stripe_customer_id IS NOT NULL;
      `);
      await pool.query(`
        CREATE TABLE IF NOT EXISTS user_app_state (
          user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
          data JSONB NOT NULL,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);
      await pool.query(`
        CREATE TABLE IF NOT EXISTS auth_rate_limits (
          key TEXT PRIMARY KEY,
          attempts INT NOT NULL DEFAULT 1,
          window_start TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          blocked_until TIMESTAMPTZ
        );
      `);
      await pool.query(`
        CREATE TABLE IF NOT EXISTS funnel_events (
          id BIGSERIAL PRIMARY KEY,
          event_name TEXT NOT NULL,
          visitor_id TEXT NOT NULL,
          utm_source TEXT NOT NULL DEFAULT 'direct',
          utm_medium TEXT NOT NULL DEFAULT '',
          utm_campaign TEXT NOT NULL DEFAULT '',
          referrer_host TEXT NOT NULL DEFAULT '',
          in_app_browser TEXT NOT NULL DEFAULT '',
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);
      await pool.query(`
        CREATE INDEX IF NOT EXISTS funnel_events_created_idx
        ON funnel_events (created_at DESC);
      `);
      await pool.query(`
        CREATE INDEX IF NOT EXISTS funnel_events_source_event_idx
        ON funnel_events (utm_source, event_name);
      `);
    })().catch((err) => {
      schemaReadyPromise = null;
      throw err;
    });
  }
  return schemaReadyPromise;
}
