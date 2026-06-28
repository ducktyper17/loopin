import Link from "next/link";
import { notFound } from "next/navigation";
import { getMatchesForIntent } from "@/lib/matches";
import { getCategory } from "@/lib/categories";
import { MatchResult } from "@/lib/engine";
import { buildIcebreaker } from "@/lib/icebreaker";
import { coverFor, coverLabel, initials } from "@/lib/cards";
import JoinButton from "./JoinButton";
import SwipeDeck, { DeckCard } from "./SwipeDeck";

export const dynamic = "force-dynamic";

function attrChips(attrs: Record<string, unknown>) {
  return Object.entries(attrs).flatMap(([, v]) => (Array.isArray(v) ? v.map(String) : [String(v)]));
}

function plainReason(r: MatchResult): string {
  if (r.strengths.length === 0) return "Some overlap, but not a lot in common yet.";
  const s = r.strengths.slice(0, 2).map((x) => x.toLowerCase());
  const joined = s.length === 2 ? `${s[0]} and ${s[1]}` : s[0];
  return `You’re aligned on ${joined}.`;
}

export default async function MatchesPage({ params }: { params: Promise<{ intentId: string }> }) {
  const { intentId } = await params;
  const data = await getMatchesForIntent(intentId);
  if (!data) notFound();

  const { from, results } = data;
  const cfg = getCategory(from.category);
  const isGroup = (from.attributes as Record<string, unknown>)?.mode === "attend as a group";
  const crew = results.filter((r) => r.verdict !== "caution");

  const cards: DeckCard[] = results.map((r) => ({
    id: r.candidate.id,
    userId: r.candidate.user_id,
    name: r.candidate.name.replace(/\(.*?\)/g, "").trim(),
    initials: initials(r.candidate.name),
    verified: r.candidate.verified,
    title: r.candidate.title,
    city: r.candidate.city,
    score: r.score,
    verdict: r.verdict,
    reason: plainReason(r),
    chips: attrChips(r.candidate.attributes).slice(0, 6),
    breakdown: r.breakdown.map((b) => ({ label: b.label, score: b.score })),
    conflicts: r.conflicts,
    icebreaker: buildIcebreaker(from, r, from.category),
    cover: coverFor(r.candidate.name + r.candidate.id),
    coverLabel: coverLabel(from.category, r.candidate.attributes),
  }));

  return (
    <main className="container">
      <Link href="/" className="muted" style={{ fontSize: 13 }}>← all plans</Link>

      {/* Your plan */}
      <div className="card fade-up" style={{ marginTop: 14, marginBottom: 24, borderColor: "var(--border-bright)" }}>
        <div className="pill" style={{ marginBottom: 10 }}>{cfg.label} · your loop</div>
        <h1 style={{ fontSize: 24, fontWeight: 700, margin: 0 }}>{from.title}</h1>
        <p className="muted" style={{ marginTop: 8, fontSize: 14, lineHeight: 1.5 }}>{from.vibe_text}</p>
        <div style={{ marginTop: 12 }}>
          {attrChips(from.attributes).map((t, i) => <span key={i} className="tag">{t}</span>)}
          {from.budget_min != null && <span className="tag">${from.budget_min}–${from.budget_max}</span>}
          {from.require_verified && <span className="tag">verified-only</span>}
        </div>
      </div>

      {/* Crew view for group plans */}
      {isGroup && (
        <div className="card fade-up" style={{ marginBottom: 24, borderColor: "color-mix(in oklab, var(--accent-2) 40%, transparent)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <div>
              <div className="pill" style={{ marginBottom: 10 }}>Crew forming</div>
              <h2 style={{ fontSize: 20, fontWeight: 700, margin: 0 }}>{(from.attributes.activity as string) || from.title}</h2>
              <div className="muted" style={{ fontSize: 13, marginTop: 4 }}>{crew.length + 1} in so far · open crew · {from.city}</div>
            </div>
            <JoinButton />
          </div>
          <div style={{ display: "flex", alignItems: "center", marginTop: 16 }}>
            {[{ name: from.name }, ...crew.map((r) => ({ name: r.candidate.name }))].map((m, i) => (
              <span key={i} title={i === 0 ? "You" : m.name} style={{ width: 38, height: 38, borderRadius: "50%", marginLeft: i === 0 ? 0 : -10, background: i === 0 ? "linear-gradient(135deg, var(--accent), var(--accent-deep))" : "var(--glass-2)", border: "2px solid var(--bg-2)", display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, zIndex: 10 - i }}>
                {initials(m.name)}
              </span>
            ))}
          </div>
        </div>
      )}

      <h2 style={{ fontSize: 13, textTransform: "uppercase", letterSpacing: 1.5, color: "var(--muted)", marginBottom: 14 }}>
        {isGroup
          ? `${results.length} ${results.length === 1 ? "person" : "people"} who’d vibe with this crew`
          : `${results.length} ${results.length === 1 ? "person" : "people"} on your wavelength`}
      </h2>

      <SwipeDeck cards={cards} />

      {/* Safety footer */}
      <div className="card" style={{ marginTop: 22, fontSize: 13 }}>
        <strong>Meet smart</strong>
        <p className="muted" style={{ marginTop: 8, lineHeight: 1.55 }}>
          ✓ ID-checked means a government ID + selfie was verified, nobody can self-grant it. First time? Meet
          somewhere public, tell a friend your plan, and tap report if anything feels off. Good vibes, low risk.
        </p>
      </div>
    </main>
  );
}
