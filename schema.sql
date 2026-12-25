-- R.I.S.E. database table. Run this ONCE in the Cloudflare D1 Console.
-- One row per KS ID. Running it again does no harm.
CREATE TABLE IF NOT EXISTS profiles (ks_id TEXT PRIMARY KEY, data TEXT NOT NULL, updated TEXT NOT NULL);

-- Save limit counter. The site makes this table by itself; it is listed here for reference.
CREATE TABLE IF NOT EXISTS save_limits (who TEXT NOT NULL, period TEXT NOT NULL, count INTEGER NOT NULL, last_id TEXT NOT NULL, PRIMARY KEY (who, period));
