// Dual-driver data access.
//
//  - Local dev (default): embedded PGlite (WASM Postgres) with pgvector - zero
//    Docker, auto-creates the schema and seeds demo data in-process.
//  - Production: set DATABASE_URL (e.g. Amazon Aurora PostgreSQL) and USE_PG=true
//    to use the `pg` driver. Same SQL, same engine.
//
// The query() signature ($1,$2 params -> rows) is identical for both drivers.

import { embed, toVectorLiteral } from "./embedding";
import { SEEDS } from "./seedData";
import { SCHEMA_SQL } from "./schema";

interface Driver {
  query<T>(text: string, params: unknown[]): Promise<T[]>;
}

const usePg =
  process.env.USE_PG === "true" ||
  (!!process.env.DATABASE_URL && /amazonaws\.com|neon\.tech|supabase|render\.com/.test(process.env.DATABASE_URL));

const g = globalThis as unknown as { _loopinDriver?: Promise<Driver> };

// Stable, deterministic IDs for seed rows so homepage/shared links survive
// restarts (the local DB is in-memory and re-seeds on boot). User-created
// loops still get random IDs — those are inherently per-session in dev.
export const seedUserId = (i: number) => `11111111-1111-4111-8111-${String(i + 1).padStart(12, "0")}`;
export const seedIntentId = (i: number) => `22222222-2222-4222-8222-${String(i + 1).padStart(12, "0")}`;

async function seedInto(run: (t: string, p: unknown[]) => Promise<unknown>) {
  for (let i = 0; i < SEEDS.length; i++) {
    const s = SEEDS[i];
    await run(
      `INSERT INTO users (id, name, city, verified, bio) VALUES ($1,$2,$3,$4,$5)`,
      [seedUserId(i), s.name, s.city, s.verified, s.bio]
    );
    const it = s.intent;
    const vec = toVectorLiteral(embed(it.vibe_text || it.raw_text || it.title));
    await run(
      `INSERT INTO intents
        (id, user_id, category, title, raw_text, city, starts_at, ends_at, budget_min, budget_max, require_verified, attributes, vibe_text, embedding)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14::vector)`,
      [
        seedIntentId(i), seedUserId(i), it.category, it.title, it.raw_text, it.city,
        it.starts_at ?? null, it.ends_at ?? null, it.budget_min ?? null, it.budget_max ?? null,
        it.require_verified ?? false, JSON.stringify(it.attributes), it.vibe_text, vec,
      ]
    );
  }
}

async function makePglite(): Promise<Driver> {
  const { PGlite } = await import("@electric-sql/pglite");
  const { vector } = await import("@electric-sql/pglite/vector");
  const db = new PGlite({ extensions: { vector } });
  await db.exec(SCHEMA_SQL);

  const run = (t: string, p: unknown[]) => db.query(t, p);
  const { rows } = await db.query<{ n: number }>("SELECT count(*)::int AS n FROM users");
  if (rows[0].n === 0) await seedInto(run);

  return { query: async <T,>(t: string, p: unknown[]) => (await db.query<T>(t, p)).rows };
}

async function makePg(): Promise<Driver> {
  const { Pool } = await import("pg");
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.DATABASE_SSL === "true" ? { rejectUnauthorized: false } : undefined,
  });
  const driver: Driver = { query: async <T,>(t: string, p: unknown[]) => (await pool.query(t, p)).rows as T[] };

  // Turnkey production init: create schema (idempotent) and seed once if empty.
  // pgvector must be enabled on the Aurora cluster first (see DEPLOY.md).
  await pool.query(SCHEMA_SQL);
  const rows = await driver.query<{ n: number }>("SELECT count(*)::int AS n FROM users", []);
  if (rows[0]?.n === 0) {
    await seedInto((t, p) => pool.query(t, p));
  }
  return driver;
}

function getDriver(): Promise<Driver> {
  if (!g._loopinDriver) g._loopinDriver = usePg ? makePg() : makePglite();
  return g._loopinDriver;
}

export async function query<T = unknown>(text: string, params: unknown[] = []): Promise<T[]> {
  const driver = await getDriver();
  return driver.query<T>(text, params);
}
