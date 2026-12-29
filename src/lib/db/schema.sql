-- WebToolsEasy Optional Metadata Database (`webtoolseasy_db`)
-- Stores ONLY lightweight metadata rows (zero media/file blobs).
-- Ciphertext blobs belong exclusively on Cloudflare R2 Free Tier.

CREATE TABLE IF NOT EXISTS share_metadata (
  share_id TEXT PRIMARY KEY,
  size_bytes BIGINT NOT NULL,
  ttl_hours INT NOT NULL DEFAULT 24 CHECK (ttl_hours IN (1, 24, 72)),
  burn_after_read BOOLEAN NOT NULL DEFAULT FALSE,
  delete_token_hash TEXT NOT NULL,
  download_count INT NOT NULL DEFAULT 0,
  abused BOOLEAN NOT NULL DEFAULT FALSE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_share_metadata_expires_at
  ON share_metadata (expires_at);

CREATE TABLE IF NOT EXISTS curated_datasets (
  slug TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL,
  row_count INT NOT NULL DEFAULT 0,
  sample_sql TEXT NOT NULL,
  csv_data TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS saved_workspaces (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('sql', 'codepair', 'jwt')),
  title TEXT NOT NULL,
  payload JSONB NOT NULL,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_saved_workspaces_expires_at
  ON saved_workspaces (expires_at);
