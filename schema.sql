-- R.I.S.E. database table. Run this ONCE in the Cloudflare D1 Console.
-- One row per KS ID. Running it again does no harm.
CREATE TABLE IF NOT EXISTS profiles (ks_id TEXT PRIMARY KEY, data TEXT NOT NULL, updated TEXT NOT NULL);
