// Turn one free-text sentence into a structured Intent Card.
// Uses Claude when ANTHROPIC_API_KEY is set; otherwise a deterministic
// keyword heuristic so the app runs fully offline. Either way the *engine*
// scores on the structured fields - extraction only fills the card.

import Anthropic from "@anthropic-ai/sdk";
import { CategoryConfig, getCategory } from "./categories";

export interface ExtractResult {
  attributes: Record<string, unknown>;
  vibe_text: string;
  budget_min?: number;
  budget_max?: number;
}

function heuristicExtract(cfg: CategoryConfig, text: string): ExtractResult {
  const lower = text.toLowerCase();
  const attributes: Record<string, unknown> = {};

  for (const f of cfg.fields) {
    if (f.type === "tags" && f.options) {
      const hits = f.options.filter((o) => lower.includes(o.replace(/-/g, " ")) || lower.includes(o));
      if (hits.length) attributes[f.key] = hits;
    } else if (f.type === "single" && f.options) {
      const hit = f.options.find((o) => lower.includes(o.replace(/-/g, " ")) || lower.includes(o));
      if (hit) attributes[f.key] = hit;
    } else if (f.type === "number") {
      const m = lower.match(/(\d+)\s*(min|minutes|hr|hour)?/);
      if (m && /duration|min|minute|hour/.test(lower)) attributes[f.key] = Number(m[1]);
    }
  }

  // Custom plans have no fixed options - infer activity, mode, and interest words.
  if (cfg.key === "custom") {
    const isGroup = /\b(group|club|party|event|meetup|race|match|concert|festival|screening|watch)\b/.test(lower);
    attributes.mode = isGroup ? "attend as a group" : "go together (1:1)";
    if (!attributes.activity) attributes.activity = text.replace(/^(i\s+)?(want|need|looking|feeling)\b.*?\bto\b\s*/i, "").slice(0, 60) || text.slice(0, 60);
    const STOP = new Set(["want", "need", "looking", "feeling", "would", "love", "with", "this", "that", "some", "like", "going", "really", "anyone", "form"]);
    const words = lower.match(/[a-z]{4,}/g) ?? [];
    const interests = [...new Set(words.filter((w) => !STOP.has(w)))].slice(0, 6);
    if (interests.length) attributes.interests = interests;
  }

  // budget like "$400-600" or "400 to 600"
  const b = lower.match(/\$?\s*(\d{2,5})\s*(?:-|to|–)\s*\$?\s*(\d{2,5})/);
  const res: ExtractResult = { attributes, vibe_text: text };
  if (b) {
    res.budget_min = Number(b[1]);
    res.budget_max = Number(b[2]);
  }
  return res;
}

export async function extractIntent(categoryKey: string, text: string): Promise<ExtractResult> {
  const cfg = getCategory(categoryKey);
  if (!process.env.ANTHROPIC_API_KEY) return heuristicExtract(cfg, text);

  try {
    const client = new Anthropic();
    const fieldSpec = cfg.fields
      .map((f) => `- ${f.key} (${f.type}${f.options ? `: one/some of ${f.options.join(", ")}` : ""})`)
      .join("\n");

    const msg = await client.messages.create({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 600,
      messages: [
        {
          role: "user",
          content: `Extract a structured "${cfg.label}" intent from this sentence. Return ONLY JSON.

Sentence: "${text}"

Fields to fill in "attributes" (omit any you can't infer):
${fieldSpec}

Also extract budget_min and budget_max (integers, dollars) if a budget is mentioned.
Set "vibe_text" to a 1-sentence natural description of the person's vibe/style for this plan.

JSON shape: {"attributes": {...}, "budget_min": number|null, "budget_max": number|null, "vibe_text": string}`,
        },
      ],
    });

    const textOut = msg.content.find((c) => c.type === "text");
    const raw = textOut && "text" in textOut ? textOut.text : "{}";
    const json = JSON.parse(raw.replace(/```json|```/g, "").trim());
    return {
      attributes: json.attributes ?? {},
      vibe_text: json.vibe_text ?? text,
      budget_min: json.budget_min ?? undefined,
      budget_max: json.budget_max ?? undefined,
    };
  } catch {
    return heuristicExtract(cfg, text);
  }
}
