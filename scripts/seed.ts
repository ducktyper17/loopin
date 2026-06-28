// Set up / reset a real Postgres / Amazon Aurora database:
// creates the schema (idempotent) then truncates and re-seeds demo data.
// Run: USE_PG=true DATABASE_URL=... DATABASE_SSL=true npm run seed
// (Local dev uses embedded PGlite which auto-seeds; you don't need this.)

import { Pool } from "pg";
import { embed, toVectorLiteral } from "../src/lib/embedding";
import { SEEDS } from "../src/lib/seedData";
import { SCHEMA_SQL } from "../src/lib/schema";
import { seedUserId, seedIntentId } from "../src/lib/db";

async function main() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL ?? "postgresql://loopin:loopin@localhost:5433/loopin",
    ssl: process.env.DATABASE_SSL === "true" ? { rejectUnauthorized: false } : undefined,
  });
  const c = await pool.connect();
  try {
    await c.query(SCHEMA_SQL);
    await c.query("TRUNCATE messages, decisions, intents, users CASCADE");
    for (let i = 0; i < SEEDS.length; i++) {
      const s = SEEDS[i];
      await c.query(
        `INSERT INTO users (id, name, city, verified, bio) VALUES ($1,$2,$3,$4,$5)`,
        [seedUserId(i), s.name, s.city, s.verified, s.bio]
      );
      const it = s.intent;
      const vec = toVectorLiteral(embed(it.vibe_text || it.raw_text || it.title));
      await c.query(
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
    const n = await c.query("SELECT category, count(*) FROM intents GROUP BY category ORDER BY category");
    console.log("Seeded:");
    for (const r of n.rows) console.log(`  ${r.category}: ${r.count}`);
  } finally {
    c.release();
    await pool.end();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
