// Data layer: fetch a user's intent + the candidate pool, with pgvector
// cosine similarity computed in SQL, then rank with the engine.

import { query } from "./db";
import { toVectorLiteral, embed } from "./embedding";
import { getCategory } from "./categories";
import { IntentRow, MatchResult, rankMatches } from "./engine";

const INTENT_SELECT = `
  i.id, i.user_id, u.name, u.verified, i.city, i.category, i.title, i.raw_text,
  i.vibe_text, i.starts_at, i.ends_at, i.budget_min, i.budget_max,
  i.require_verified, i.attributes
`;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function getIntent(intentId: string): Promise<IntentRow | null> {
  // Guard: the id column is a UUID. A malformed id would throw a Postgres
  // type error and 500 the page — treat it as "not found" instead.
  if (!UUID_RE.test(intentId)) return null;
  try {
    const rows = await query<IntentRow>(
      `SELECT ${INTENT_SELECT} FROM intents i JOIN users u ON u.id = i.user_id WHERE i.id = $1`,
      [intentId]
    );
    return rows[0] ?? null;
  } catch {
    return null;
  }
}

export async function listIntents(): Promise<IntentRow[]> {
  return query<IntentRow>(
    `SELECT ${INTENT_SELECT} FROM intents i JOIN users u ON u.id = i.user_id ORDER BY i.created_at DESC`
  );
}

export interface UserProfile {
  id: string;
  name: string;
  city: string;
  verified: boolean;
  bio: string;
  loops: { id: string; category: string; title: string; vibe_text: string; attributes: Record<string, unknown> }[];
}

export async function getUserProfile(userId: string): Promise<UserProfile | null> {
  if (!UUID_RE.test(userId)) return null;
  try {
    const users = await query<Omit<UserProfile, "loops">>(
      `SELECT id, name, city, verified, bio FROM users WHERE id = $1`,
      [userId]
    );
    if (!users[0]) return null;
    const loops = await query<UserProfile["loops"][number]>(
      `SELECT id, category, title, vibe_text, attributes FROM intents WHERE user_id = $1 ORDER BY created_at DESC`,
      [userId]
    );
    return { ...users[0], loops };
  } catch {
    return null;
  }
}

// Candidate pool: same category + open, with vibe similarity from pgvector.
// `1 - (embedding <=> $vec)` is cosine similarity (0..1-ish) computed in the DB.
export async function getMatchesForIntent(intentId: string): Promise<{
  from: IntentRow;
  results: MatchResult[];
} | null> {
  const from = await getIntent(intentId);
  if (!from) return null;

  const vec = toVectorLiteral(embed(from.vibe_text || from.raw_text || from.title));

  const candidates = await query<IntentRow>(
    `SELECT ${INTENT_SELECT},
            CASE WHEN i.embedding IS NULL THEN 0
                 ELSE 1 - (i.embedding <=> $2::vector) END AS vibe_sim
     FROM intents i
     JOIN users u ON u.id = i.user_id
     WHERE i.category = $1 AND i.id <> $3 AND i.user_id <> $4 AND i.status = 'open'`,
    [from.category, vec, from.id, from.user_id]
  );

  const cfg = getCategory(from.category);
  const results = rankMatches(cfg, from, candidates);
  return { from, results };
}
