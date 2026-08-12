import pg from 'pg'

const { Pool } = pg

// Singleton pool — shared across all repository calls.
// Pool size is intentionally small; this service is not high-throughput.
let pool: pg.Pool | null = null

export function getPool(): pg.Pool {
  if (!pool) {
    const connectionString = process.env['DATABASE_URL']
    if (!connectionString) {
      throw new Error('DATABASE_URL environment variable is required')
    }

    pool = new Pool({
      connectionString,
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 5_000,
    })

    pool.on('error', (err: Error) => {
      console.error('Unexpected PostgreSQL pool error:', err)
    })
  }

  return pool
}

/** Graceful shutdown — called on SIGTERM / SIGINT. */
export async function closePool(): Promise<void> {
  if (pool) {
    await pool.end()
    pool = null
    console.log('PostgreSQL pool closed')
  }
}

/**
 * Run on startup — creates the weather_cache table if it doesn't exist yet.
 * Using a single flat table keeps queries simple and the schema
 * self-documenting for a reviewer.
 *
 * Assumption: one row per (city_key, forecast_date). UPSERT replaces stale
 * rows when fresh data is fetched on a new day.
 */
export async function initDB(): Promise<void> {
  await getPool().query(`
    CREATE TABLE IF NOT EXISTS weather_cache (
      id              SERIAL PRIMARY KEY,
      city_key        TEXT NOT NULL,
      city_name       TEXT NOT NULL,
      country         TEXT NOT NULL DEFAULT '',
      lat             NUMERIC(9,6) NOT NULL,
      lon             NUMERIC(9,6) NOT NULL,
      forecast_date   DATE NOT NULL,
      fetched_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),

      -- Raw daily variables from Open-Meteo
      weather_code        INTEGER,
      temp_max            NUMERIC(5,2),
      temp_min            NUMERIC(5,2),
      precip_sum          NUMERIC(6,2),
      wind_max            NUMERIC(6,2),
      uv_index_max        NUMERIC(4,1),
      snowfall_sum        NUMERIC(6,2),
      sunshine_duration   NUMERIC(8,2),

      -- Computed activity scores (0-100)
      score_skiing    INTEGER,
      score_surfing   INTEGER,
      score_outdoor   INTEGER,
      score_indoor    INTEGER,

      CONSTRAINT weather_cache_city_date_unique UNIQUE (city_key, forecast_date)
    );
  `)
  console.log('✅ DB ready — weather_cache table verified')
}
