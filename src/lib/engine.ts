// The matching engine. Generic over category configs - it never mentions
// coffee/sports/travel by name. Three layers:
//   1. hard filters  -> eliminate impossible matches (deal-breakers)
//   2. soft signals   -> transparent weighted 0..100 score (every point traceable)
//   3. conflict rules -> the honesty layer: *why not*, surfaced even on good matches
//
// Vibe similarity (`vibe_sim`) is computed in SQL via pgvector cosine and passed in,
// so the LLM (if used at all) only phrases the result - the database decides.

import { CategoryConfig, ConflictRule, SoftSignal } from "./categories";

export interface IntentRow {
  id: string;
  user_id: string;
  name: string;
  verified: boolean;
  city: string;
  category: string;
  title: string;
  raw_text: string;
  vibe_text: string;
  starts_at: string | null;
  ends_at: string | null;
  budget_min: number | null;
  budget_max: number | null;
  require_verified: boolean;
  attributes: Record<string, unknown>;
  vibe_sim?: number; // 0..1, from pgvector cosine; only present for candidates
}

export interface SignalBreakdown {
  key: string;
  label: string;
  weight: number;
  score: number; // 0..1
  contribution: number; // points out of 100
}

export interface MatchResult {
  candidate: IntentRow;
  eliminated: boolean;
  eliminatedReasons: string[];
  score: number; // 0..100
  breakdown: SignalBreakdown[];
  strengths: string[];
  conflicts: string[];
  verdict: "great" | "good" | "caution";
}

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const asArray = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : []);
const asNum = (v: unknown): number | null =>
  typeof v === "number" ? v : v != null && !isNaN(Number(v)) ? Number(v) : null;

function jaccard(a: string[], b: string[]): number {
  if (a.length === 0 && b.length === 0) return 0;
  const A = new Set(a), B = new Set(b);
  let inter = 0;
  for (const x of A) if (B.has(x)) inter++;
  const union = new Set([...a, ...b]).size;
  return union === 0 ? 0 : inter / union;
}

function timeOverlap(f: IntentRow, c: IntentRow): boolean {
  if (!f.starts_at || !f.ends_at || !c.starts_at || !c.ends_at) return true; // unknown -> don't eliminate
  return new Date(f.starts_at) <= new Date(c.ends_at) && new Date(c.starts_at) <= new Date(f.ends_at);
}

function budgetOverlap(f: IntentRow, c: IntentRow): boolean {
  if (f.budget_min == null || f.budget_max == null || c.budget_min == null || c.budget_max == null) return true;
  return f.budget_min <= c.budget_max && c.budget_min <= f.budget_max;
}

// ---- hard filters -> elimination reasons ----
function hardFilterReasons(cfg: CategoryConfig, f: IntentRow, c: IntentRow): string[] {
  const reasons: string[] = [];
  for (const hf of cfg.hardFilters) {
    if (hf.type === "time_overlap" && !timeOverlap(f, c)) reasons.push("No overlapping time window");
    if (hf.type === "budget_overlap" && !budgetOverlap(f, c)) reasons.push("Budget ranges don't overlap");
    if (hf.type === "max_distance_km" && f.city !== c.city) reasons.push(`Different city (${c.city})`);
    if (hf.type === "verified_respect") {
      if (f.require_verified && !c.verified) reasons.push("You require verified; they aren't verified");
      if (c.require_verified && !f.verified) reasons.push("They require verified; you aren't verified");
    }
  }
  return reasons;
}

// ---- soft signal -> 0..1 ----
function signalScore(s: SoftSignal, f: IntentRow, c: IntentRow): number | null {
  switch (s.type) {
    case "vibe_similarity":
      return clamp01(c.vibe_sim ?? 0);
    case "tag_overlap":
      return jaccard(asArray(f.attributes[s.field]), asArray(c.attributes[s.field]));
    case "categorical_match": {
      const a = f.attributes[s.field], b = c.attributes[s.field];
      if (a == null || b == null) return null; // missing -> drop & renormalize
      return a === b ? 1 : 0;
    }
    case "numeric_closeness": {
      const a = asNum(f.attributes[s.field]), b = asNum(c.attributes[s.field]);
      if (a == null || b == null) return null;
      return clamp01(1 - Math.abs(a - b) / (2 * s.tolerance));
    }
  }
}

// ---- conflict rules -> human strings ----
function conflictMessages(rules: ConflictRule[], f: IntentRow, c: IntentRow): string[] {
  const out: string[] = [];
  for (const r of rules) {
    if (r.type === "categorical_mismatch") {
      const a = f.attributes[r.field], b = c.attributes[r.field];
      if (a != null && b != null && a !== b) out.push(`${r.label} (${a} vs ${b})`);
    } else if (r.type === "numeric_gap") {
      const a = asNum(f.attributes[r.field]), b = asNum(c.attributes[r.field]);
      if (a != null && b != null && Math.abs(a - b) >= r.gap) out.push(`${r.label} (${a} vs ${b})`);
    } else if (r.type === "budget_gap_ratio") {
      const fa = f.budget_max ?? f.budget_min, cb = c.budget_max ?? c.budget_min;
      if (fa && cb) {
        const ratio = Math.max(fa, cb) / Math.max(1, Math.min(fa, cb));
        if (ratio >= r.ratio) out.push(`${r.label} ($${f.budget_min}–${f.budget_max} vs $${c.budget_min}–${c.budget_max})`);
      }
    }
  }
  return out;
}

export function evaluate(cfg: CategoryConfig, from: IntentRow, cand: IntentRow): MatchResult {
  const eliminatedReasons = hardFilterReasons(cfg, from, cand);
  const eliminated = eliminatedReasons.length > 0;

  // Weighted soft score with renormalization when a signal can't be computed.
  const breakdown: SignalBreakdown[] = [];
  let weightSum = 0;
  let weighted = 0;
  for (const s of cfg.softSignals) {
    const sc = signalScore(s, from, cand);
    if (sc == null) continue;
    weightSum += s.weight;
    weighted += s.weight * sc;
    breakdown.push({ key: s.key, label: s.label, weight: s.weight, score: sc, contribution: 0 });
  }
  const score01 = weightSum > 0 ? weighted / weightSum : 0;
  const score = Math.round(score01 * 100);
  // fill contributions (renormalized to 100)
  for (const b of breakdown) b.contribution = Math.round((b.weight / (weightSum || 1)) * b.score * 100);

  const strengths = breakdown
    .filter((b) => b.score >= 0.6)
    .sort((a, b) => b.contribution - a.contribution)
    .map((b) => b.label);

  const conflicts = conflictMessages(cfg.conflictRules, from, cand);

  let verdict: MatchResult["verdict"] = "good";
  if (score >= 75 && conflicts.length === 0) verdict = "great";
  else if (score < 55 || conflicts.length >= 2) verdict = "caution";

  return { candidate: cand, eliminated, eliminatedReasons, score, breakdown, strengths, conflicts, verdict };
}

// Rank a pool of candidates for a given intent. Eliminated ones are dropped.
export function rankMatches(cfg: CategoryConfig, from: IntentRow, pool: IntentRow[]): MatchResult[] {
  return pool
    .filter((c) => c.id !== from.id && c.user_id !== from.user_id)
    .map((c) => evaluate(cfg, from, c))
    .filter((r) => !r.eliminated)
    .sort((a, b) => b.score - a.score);
}
