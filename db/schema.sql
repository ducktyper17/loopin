-- LoopIn schema — intent-first partner matching.
-- One intents table serves every category; per-category fields live in `attributes` (JSONB).
-- Vibe similarity uses pgvector cosine over a locally-generated text embedding.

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
  category       TEXT NOT NULL,              -- 'coffee' | 'sports' | 'travel' | ...
  title          TEXT NOT NULL,
  raw_text       TEXT NOT NULL DEFAULT '',   -- the original one-sentence ask
  city           TEXT NOT NULL,
  lat            DOUBLE PRECISION,
  lng            DOUBLE PRECISION,
  starts_at      TIMESTAMPTZ,                -- time window for the plan
  ends_at        TIMESTAMPTZ,
  budget_min     INTEGER,                    -- nullable; relevant for travel etc.
  budget_max     INTEGER,
  require_verified BOOLEAN NOT NULL DEFAULT false,
  attributes     JSONB NOT NULL DEFAULT '{}'::jsonb,  -- category-specific structured fields
  vibe_text      TEXT NOT NULL DEFAULT '',            -- free-text "about my vibe for this"
  embedding      vector(256),                         -- local embedding of vibe_text (nullable)
  status         TEXT NOT NULL DEFAULT 'open',         -- 'open' | 'matched' | 'closed'
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS intents_category_idx ON intents (category, status);
CREATE INDEX IF NOT EXISTS intents_time_idx ON intents (starts_at, ends_at);

-- A user's decision on a candidate intent (the "swipe").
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
