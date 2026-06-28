import { NextRequest, NextResponse } from "next/server";
import { extractIntent } from "@/lib/extract";

// POST /api/extract { category, text } -> { attributes, vibe_text, budget_min?, budget_max? }
export async function POST(req: NextRequest) {
  const { category, text } = await req.json();
  if (!category || !text) {
    return NextResponse.json({ error: "category and text required" }, { status: 400 });
  }
  const result = await extractIntent(category, text);
  return NextResponse.json(result);
}
