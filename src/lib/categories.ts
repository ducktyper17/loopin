// LoopIn category configs - the heart of the product.
//
// A category is just a declarative config object. The matching engine
// (see engine.ts) is generic: it reads these configs and knows nothing
// about coffee vs sports vs travel. Adding "pickleball", "roommate", or
// "coworking" is a new object here - not new engine code.
//
// This is the literal proof of the platform thesis: intents -> intents,
// one engine, N configs.

export type FieldType = "tags" | "single" | "number";

export interface FieldDef {
  key: string; // key inside intents.attributes JSONB
  label: string;
  type: FieldType;
  options?: string[]; // for "single" / "tags" suggestions in the UI
  unit?: string;
}

// Hard filters eliminate a candidate entirely (never rank). SQL-friendly.
export type HardFilter =
  | { type: "time_overlap" } // both plans' time windows must overlap
  | { type: "max_distance_km"; km: number } // same city used as proxy in MVP
  | { type: "verified_respect" } // if either requires verified, both must be verified
  | { type: "budget_overlap" }; // budget ranges must intersect

// Soft signals produce a 0..1 score; weights sum to ~1 across the category.
export type SoftSignal =
  | { key: string; label: string; weight: number; type: "tag_overlap"; field: string }
  | { key: string; label: string; weight: number; type: "categorical_match"; field: string }
  | {
      key: string;
      label: string;
      weight: number;
      type: "numeric_closeness";
      field: string;
      tolerance: number;
    }
  | { key: string; label: string; weight: number; type: "vibe_similarity" };

// Conflict rules surface *why not* - the honesty layer.
export type ConflictRule =
  | { type: "categorical_mismatch"; field: string; label: string }
  | { type: "numeric_gap"; field: string; gap: number; label: string }
  | { type: "budget_gap_ratio"; ratio: number; label: string };

export interface CategoryConfig {
  key: string;
  label: string;
  icon: string;
  tagline: string;
  fields: FieldDef[];
  hardFilters: HardFilter[];
  softSignals: SoftSignal[];
  conflictRules: ConflictRule[];
}

export const CATEGORIES: Record<string, CategoryConfig> = {
  coffee: {
    key: "coffee",
    label: "Coffee / Hangout",
    icon: "C",
    tagline: "Someone worth the caffeine.",
    fields: [
      {
        key: "topics",
        label: "Topics",
        type: "tags",
        options: ["startups", "ai", "design", "books", "fitness", "music", "career", "crypto"],
      },
      {
        key: "conversation_style",
        label: "Conversation style",
        type: "single",
        options: ["chill", "deep", "high-energy", "professional"],
      },
      { key: "duration_min", label: "Duration", type: "number", unit: "min" },
      {
        key: "time_of_day",
        label: "Time of day",
        type: "single",
        options: ["morning", "afternoon", "evening"],
      },
    ],
    hardFilters: [{ type: "time_overlap" }, { type: "max_distance_km", km: 25 }, { type: "verified_respect" }],
    softSignals: [
      { key: "topics", label: "Shared topics", weight: 0.35, type: "tag_overlap", field: "topics" },
      {
        key: "style",
        label: "Conversation style",
        weight: 0.25,
        type: "categorical_match",
        field: "conversation_style",
      },
      { key: "duration", label: "Time commitment", weight: 0.15, type: "numeric_closeness", field: "duration_min", tolerance: 30 },
      { key: "vibe", label: "Vibe", weight: 0.25, type: "vibe_similarity" },
    ],
    conflictRules: [
      { type: "categorical_mismatch", field: "time_of_day", label: "Different time-of-day preference" },
      { type: "numeric_gap", field: "duration_min", gap: 45, label: "Very different time commitment" },
    ],
  },

  sports: {
    key: "sports",
    label: "Sports Partner",
    icon: "S",
    tagline: "Matched on skill, not just who’s free.",
    fields: [
      {
        key: "sport",
        label: "Sport",
        type: "single",
        options: ["pickleball", "tennis", "squash", "table-tennis", "badminton"],
      },
      { key: "skill", label: "Skill level (1–5)", type: "number" },
      {
        key: "competitiveness",
        label: "Intensity",
        type: "single",
        options: ["casual", "balanced", "competitive"],
      },
      { key: "format", label: "Format", type: "single", options: ["singles", "doubles", "either"] },
    ],
    hardFilters: [{ type: "time_overlap" }, { type: "max_distance_km", km: 20 }, { type: "verified_respect" }],
    softSignals: [
      { key: "sport", label: "Same sport", weight: 0.3, type: "categorical_match", field: "sport" },
      { key: "skill", label: "Skill match", weight: 0.35, type: "numeric_closeness", field: "skill", tolerance: 1 },
      {
        key: "intensity",
        label: "Play intensity",
        weight: 0.2,
        type: "categorical_match",
        field: "competitiveness",
      },
      { key: "vibe", label: "Vibe", weight: 0.15, type: "vibe_similarity" },
    ],
    conflictRules: [
      { type: "numeric_gap", field: "skill", gap: 2, label: "Skill gap may be frustrating" },
      { type: "categorical_mismatch", field: "competitiveness", label: "Different intensity (casual vs competitive)" },
      { type: "categorical_mismatch", field: "format", label: "Different format preference (singles vs doubles)" },
    ],
  },

  travel: {
    key: "travel",
    label: "Travel Partner",
    icon: "T",
    tagline: "A travel buddy who won’t wreck the trip.",
    fields: [
      { key: "destination", label: "Destination", type: "single" },
      { key: "pace", label: "Pace", type: "single", options: ["early-riser", "relaxed", "packed"] },
      {
        key: "activities",
        label: "Activities",
        type: "tags",
        options: ["hiking", "sunrise", "food", "photography", "nightlife", "museums", "nature"],
      },
      { key: "split", label: "Willing to split", type: "tags", options: ["car", "hotel", "food", "fuel"] },
      {
        key: "planning_style",
        label: "Planning style",
        type: "single",
        options: ["fixed-itinerary", "flexible", "spontaneous"],
      },
    ],
    // Budget is intentionally a *surfaced conflict* (below), not a hard filter -
    // LoopIn shows the mismatch and says "don't recommend" rather than hiding it.
    hardFilters: [{ type: "time_overlap" }, { type: "verified_respect" }],
    softSignals: [
      { key: "activities", label: "Shared activities", weight: 0.3, type: "tag_overlap", field: "activities" },
      { key: "pace", label: "Daily pace", weight: 0.2, type: "categorical_match", field: "pace" },
      { key: "split", label: "Cost-split overlap", weight: 0.2, type: "tag_overlap", field: "split" },
      { key: "vibe", label: "Vibe", weight: 0.3, type: "vibe_similarity" },
    ],
    conflictRules: [
      { type: "budget_gap_ratio", ratio: 1.8, label: "Budget mismatch" },
      { type: "categorical_mismatch", field: "planning_style", label: "Different planning style (fixed vs spontaneous)" },
      { type: "categorical_mismatch", field: "pace", label: "Different daily pace" },
    ],
  },

  // The open-ended one. "I just don't want to do this alone."
  // A new restaurant, a book club, an F1 race, a FIFA watch party - anything.
  // Same engine: no fixed schema, so it leans on freeform interests + vibe + the
  // 1:1-vs-group "mode". This is the proof the engine is truly category-agnostic.
  custom: {
    key: "custom",
    label: "Anything else",
    icon: "+",
    tagline: "Anything you’d rather not solo.",
    fields: [
      { key: "activity", label: "What's the plan?", type: "single" }, // freeform, no options
      { key: "interests", label: "Tags (comma-separated)", type: "tags" }, // freeform, no options
      {
        key: "mode",
        label: "How do you want to do it?",
        type: "single",
        options: ["go together (1:1)", "attend as a group"],
      },
    ],
    hardFilters: [{ type: "time_overlap" }, { type: "max_distance_km", km: 30 }, { type: "verified_respect" }],
    softSignals: [
      { key: "interests", label: "Shared interests", weight: 0.35, type: "tag_overlap", field: "interests" },
      { key: "mode", label: "Same way to meet", weight: 0.2, type: "categorical_match", field: "mode" },
      { key: "vibe", label: "What & vibe", weight: 0.45, type: "vibe_similarity" },
    ],
    conflictRules: [
      { type: "categorical_mismatch", field: "mode", label: "One wants 1:1, the other wants a group" },
    ],
  },
};

export const CATEGORY_LIST = Object.values(CATEGORIES);

export function getCategory(key: string): CategoryConfig {
  const c = CATEGORIES[key];
  if (!c) throw new Error(`Unknown category: ${key}`);
  return c;
}
