// Grounded icebreakers - generated from the actual match data (shared activity,
// strengths, attributes), so the opener references real common ground, not fluff.
// Deterministic by default; no LLM needed. This is the "loop you in" payoff.

import { IntentRow, MatchResult } from "./engine";

function firstName(name: string) {
  return name.replace(/\(.*?\)/g, "").trim().split(/\s+/)[0];
}

function shared(a: unknown, b: unknown): string | null {
  const A = Array.isArray(a) ? a.map(String) : [];
  const B = new Set(Array.isArray(b) ? b.map(String) : []);
  const hit = A.find((x) => B.has(x));
  return hit ?? null;
}

export function buildIcebreaker(from: IntentRow, r: MatchResult, categoryKey: string): string {
  const name = firstName(r.candidate.name);
  const a = from.attributes as Record<string, unknown>;
  const b = r.candidate.attributes as Record<string, unknown>;
  const isGroup = a?.mode === "attend as a group";

  switch (categoryKey) {
    case "coffee": {
      const topic = shared(a.topics, b.topics) ?? "shop";
      return `Hey ${name}! Rather talk ${topic} over coffee than scroll alone, free this week?`;
    }
    case "sports": {
      const sport = (b.sport as string) || (a.sport as string) || "a game";
      const intensity = (b.competitiveness as string) || "casual";
      return `Hey ${name}! Both up for ${intensity} ${sport} and same level. Want to grab a court this weekend?`;
    }
    case "travel": {
      const dest = (a.destination as string) || (b.destination as string) || "the trip";
      const pace = (a.pace as string) || "the same pace";
      return `Hey ${name}! We line up on ${pace} and budget. Want to actually plan ${dest} together?`;
    }
    case "custom": {
      const act = (a.activity as string) || (b.activity as string) || "this";
      return isGroup
        ? `Hey ${name}! Pulling a crew together for ${act}. You in?`
        : `Hey ${name}! Looks like we both want to ${act}. Want to team up?`;
    }
    default: {
      const s = r.strengths[0]?.toLowerCase() || "a lot";
      return `Hey ${name}! We click on ${s}. Want to make it happen?`;
    }
  }
}
