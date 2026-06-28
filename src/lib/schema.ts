// Schema as a bundled constant so it ships with the serverless function
// (no fs reads at runtime). Single source of truth for both PGlite (local)
// and Amazon Aurora PostgreSQL (production). All statements are idempotent.

export const SCHEMA_SQL = `
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS users (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        TEXT NOT NULL,
  city        TEXT NOT NULL,
  verified    BOOLEAN NOT NULL DEFAULT false,
  bio         TEXT NOT NULL DEFAULT '',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS intents (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  category       TEXT NOT NULL,
  title          TEXT NOT NULL,
  raw_text       TEXT NOT NULL DEFAULT '',
  city           TEXT NOT NULL,
  lat            DOUBLE PRECISION,
  lng            DOUBLE PRECISION,
  starts_at      TIMESTAMPTZ,
  ends_at        TIMESTAMPTZ,
  budget_min     INTEGER,
  budget_max     INTEGER,
  require_verified BOOLEAN NOT NULL DEFAULT false,
  attributes     JSONB NOT NULL DEFAULT '{}'::jsonb,
  vibe_text      TEXT NOT NULL DEFAULT '',
  embedding      vector(256),
  status         TEXT NOT NULL DEFAULT 'open',
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS intents_category_idx ON intents (category, status);
CREATE INDEX IF NOT EXISTS intents_time_idx ON intents (starts_at, ends_at);

CREATE TABLE IF NOT EXISTS decisions (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  from_intent   UUID NOT NULL REFERENCES intents(id) ON DELETE CASCADE,
  to_intent     UUID NOT NULL REFERENCES intents(id) ON DELETE CASCADE,
  liked         BOOLEAN NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (from_intent, to_intent)
);

CREATE TABLE IF NOT EXISTS messages (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  from_intent   UUID NOT NULL REFERENCES intents(id) ON DELETE CASCADE,
  to_intent     UUID NOT NULL REFERENCES intents(id) ON DELETE CASCADE,
  body          TEXT NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
`;
