import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";
import { embed, toVectorLiteral } from "@/lib/embedding";
import { getCategory } from "@/lib/categories";

// POST /api/intents - create a user + their intent card in one go (demo-simple).
export async function POST(req: NextRequest) {
  const body = await req.json();
  const {
    name, city, verified = false, category, title, raw_text = "",
    starts_at, ends_at, budget_min, budget_max, require_verified = false,
    attributes = {}, vibe_text = "",
  } = body;

  if (!name || !city || !category || !title) {
    return NextResponse.json({ error: "name, city, category, title required" }, { status: 400 });
  }
  getCategory(category); // validate category exists

  const users = await query<{ id: string }>(
    `INSERT INTO users (name, city, verified) VALUES ($1,$2,$3) RETURNING id`,
    [name, city, verified]
  );
  const userId = users[0].id;

  const vec = toVectorLiteral(embed(vibe_text || raw_text || title));
  const intents = await query<{ id: string }>(
    `INSERT INTO intents
      (user_id, category, title, raw_text, city, starts_at, ends_at, budget_min, budget_max, require_verified, attributes, vibe_text, embedding)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13::vector)
     RETURNING id`,
    [
      userId, category, title, raw_text, city,
      starts_at || null, ends_at || null, budget_min ?? null, budget_max ?? null,
      require_verified, JSON.stringify(attributes), vibe_text, vec,
    ]
  );

  return NextResponse.json({ id: intents[0].id, user_id: userId });
}
