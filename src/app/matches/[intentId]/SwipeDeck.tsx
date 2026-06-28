"use client";

import { useRef, useState } from "react";
import Link from "next/link";

export type DeckCard = {
  id: string;
  userId: string;
  name: string;
  initials: string;
  verified: boolean;
  title: string;
  city: string;
  score: number;
  verdict: "great" | "good" | "caution";
  reason: string;
  chips: string[];
  breakdown: { label: string; score: number }[];
  conflicts: string[];
  icebreaker: string;
  cover: [string, string];
  coverLabel: string;
};

type Dir = "right" | "left" | "up" | "down";

const VERDICT_COLOR: Record<DeckCard["verdict"], string> = {
  great: "var(--good)",
  good: "var(--accent-2)",
  caution: "var(--bad)",
};

const ACTIONS: Record<Dir, { label: string; color: string }> = {
  right: { label: "Loop in", color: "var(--good)" },
  left: { label: "Pass", color: "var(--bad)" },
  up: { label: "Save", color: "var(--accent-2)" },
  down: { label: "Skip", color: "var(--muted)" },
};

const THRESHOLD = 90;

export default function SwipeDeck({ cards }: { cards: DeckCard[] }) {
  const [index, setIndex] = useState(0);
  const [drag, setDrag] = useState({ dx: 0, dy: 0 });
  const [leaving, setLeaving] = useState<Dir | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [toast, setToast] = useState<{ dir: Dir; card: DeckCard } | null>(null);
  const [copied, setCopied] = useState(false);

  const dragRef = useRef({ dx: 0, dy: 0 });
  const startRef = useRef({ x: 0, y: 0 });
  const movedRef = useRef(false);
  const draggingRef = useRef(false);

  const card = cards[index];
  const next = cards[index + 1];

  function commit(dir: Dir) {
    setLeaving(dir);
    const current = cards[index];
    setTimeout(() => {
      setToast({ dir, card: current });
      setIndex((i) => i + 1);
      setLeaving(null);
      setDrag({ dx: 0, dy: 0 });
      dragRef.current = { dx: 0, dy: 0 };
      setTimeout(() => setToast(null), dir === "right" ? 6000 : 1400);
    }, 260);
  }

  function onDown(e: React.PointerEvent) {
    if (leaving) return;
    try {
      (e.target as Element).setPointerCapture?.(e.pointerId);
    } catch {
      /* pointer capture can fail on synthetic/edge cases — never block the gesture */
    }
    startRef.current = { x: e.clientX, y: e.clientY };
    movedRef.current = false;
    draggingRef.current = true;
  }
  function onMove(e: React.PointerEvent) {
    if (!draggingRef.current) return;
    const dx = e.clientX - startRef.current.x;
    const dy = e.clientY - startRef.current.y;
    if (Math.hypot(dx, dy) > 6) movedRef.current = true;
    dragRef.current = { dx, dy };
    setDrag({ dx, dy });
  }
  function onUp() {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    const { dx, dy } = dragRef.current;
    if (!movedRef.current) {
      setExpanded(true);
      return;
    }
    const absX = Math.abs(dx), absY = Math.abs(dy);
    if (Math.max(absX, absY) > THRESHOLD) {
      const dir: Dir = absX > absY ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up";
      commit(dir);
    } else {
      setDrag({ dx: 0, dy: 0 });
      dragRef.current = { dx: 0, dy: 0 };
    }
  }

  // visual hint for the direction currently being dragged toward
  const hintDir: Dir | null = (() => {
    const { dx, dy } = drag;
    if (Math.hypot(dx, dy) < 24) return null;
    return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up";
  })();
  const hintStrength = Math.min(1, Math.hypot(drag.dx, drag.dy) / THRESHOLD);

  function topTransform(): string {
    if (leaving) {
      const map: Record<Dir, string> = {
        right: "translate(140%, 20px) rotate(18deg)",
        left: "translate(-140%, 20px) rotate(-18deg)",
        up: "translate(0, -140%) rotate(0deg)",
        down: "translate(0, 140%) rotate(0deg)",
      };
      return map[leaving];
    }
    return `translate(${drag.dx}px, ${drag.dy}px) rotate(${drag.dx / 18}deg)`;
  }

  if (!card) {
    return (
      <div className="card" style={{ textAlign: "center", padding: 36 }}>
        <h3 style={{ fontWeight: 700, fontSize: 18, margin: 0 }}>That’s everyone on your wavelength.</h3>
        <p className="muted" style={{ marginTop: 8, fontSize: 14 }}>
          Your loop stays open. We’ll ping you when someone new fits.
        </p>
        <Link href="/" className="btn" style={{ display: "inline-block", marginTop: 18 }}>Back to your plans</Link>
      </div>
    );
  }

  return (
    <div>
      <div style={{ position: "relative", height: 540, userSelect: "none" }}>
        {/* card behind for depth */}
        {next && <DeckFace card={next} behind />}
        {/* top card */}
        <div
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          style={{
            position: "absolute", inset: 0, touchAction: "none", cursor: "grab",
            transform: topTransform(),
            transition: leaving || (!draggingRef.current && drag.dx === 0 && drag.dy === 0) ? "transform 0.26s cubic-bezier(0.22,1,0.36,1), opacity 0.26s ease" : "none",
            opacity: leaving ? 0 : 1, zIndex: 2,
          }}
        >
          <DeckFace card={card} hintDir={hintDir} hintStrength={hintStrength} />
        </div>
      </div>

      {/* action buttons (desktop + discoverability) */}
      <div style={{ display: "flex", justifyContent: "center", gap: 10, marginTop: 18, flexWrap: "wrap" }}>
        {(["left", "down", "up", "right"] as Dir[]).map((d) => (
          <button
            key={d}
            onClick={() => !leaving && commit(d)}
            className="btn-ghost"
            style={{
              borderRadius: 999, padding: "9px 16px", fontWeight: 600, fontSize: 13, cursor: "pointer",
              border: "1px solid var(--border)", background: "var(--glass-2)", color: ACTIONS[d].color,
            }}
          >
            {ACTIONS[d].label}
          </button>
        ))}
      </div>
      <p className="faint" style={{ textAlign: "center", fontSize: 12, marginTop: 10 }}>
        Swipe or use the buttons · tap a card for the full story
      </p>

      {/* toast feedback */}
      {toast && (
        <div className="fade-up" style={{ position: "fixed", left: 0, right: 0, bottom: 18, display: "flex", justifyContent: "center", zIndex: 60, padding: "0 16px" }}>
          <div className="card" style={{ maxWidth: 440, width: "100%", borderColor: ACTIONS[toast.dir].color }}>
            <div style={{ fontWeight: 700, color: ACTIONS[toast.dir].color }}>
              {toast.dir === "right" ? `Looped in with ${toast.card.name}` :
               toast.dir === "left" ? `Passed on ${toast.card.name}` :
               toast.dir === "up" ? `Saved ${toast.card.name} for later` : `Skipped ${toast.card.name}`}
            </div>
            {toast.dir === "right" && (
              <>
                <div className="label" style={{ marginTop: 10, color: "var(--accent)" }}>Break the ice</div>
                <p style={{ margin: "2px 0 12px", fontSize: 14, lineHeight: 1.5 }}>“{toast.card.icebreaker}”</p>
                <button className="btn-ghost" style={{ fontSize: 13, padding: "8px 12px", borderRadius: 10 }}
                  onClick={() => { navigator.clipboard?.writeText(toast.card.icebreaker).catch(() => {}); setCopied(true); setTimeout(() => setCopied(false), 1600); }}>
                  {copied ? "Copied" : "Copy opener"}
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* expand overlay */}
      {expanded && <ExpandSheet card={card} onClose={() => setExpanded(false)} />}
    </div>
  );
}

function DeckFace({ card, behind, hintDir, hintStrength = 0 }: { card: DeckCard; behind?: boolean; hintDir?: Dir | null; hintStrength?: number }) {
  return (
    <div
      className="card"
      style={{
        position: "absolute", inset: 0, padding: 0, overflow: "hidden", display: "flex", flexDirection: "column",
        transform: behind ? "scale(0.95) translateY(14px)" : "none",
        opacity: behind ? 0.6 : 1, pointerEvents: behind ? "none" : "auto",
      }}
    >
      {/* cover */}
      <div style={{ position: "relative", height: 300, background: `linear-gradient(135deg, ${card.cover[0]}, ${card.cover[1]})`, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <span className="pill" style={{ position: "absolute", top: 14, left: 14, background: "rgba(0,0,0,0.25)", color: "#fff", border: "none" }}>{card.coverLabel}</span>
        <div style={{ position: "absolute", top: 14, right: 14, width: 50, height: 50, borderRadius: "50%", background: "rgba(0,0,0,0.28)", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: 16 }}>
          {card.score}
        </div>
        <div style={{ width: 96, height: 96, borderRadius: "50%", background: "rgba(255,255,255,0.18)", border: "2px solid rgba(255,255,255,0.5)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 34, fontWeight: 800, color: "#fff" }}>
          {card.initials}
        </div>
        {/* direction hint */}
        {hintDir && (
          <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", background: `${ACTIONS[hintDir].color}22`, opacity: hintStrength }}>
            <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 30, letterSpacing: 2, color: ACTIONS[hintDir].color, textTransform: "uppercase", border: `3px solid ${ACTIONS[hintDir].color}`, borderRadius: 12, padding: "6px 16px", transform: "rotate(-8deg)" }}>
              {ACTIONS[hintDir].label}
            </span>
          </div>
        )}
      </div>
      {/* body */}
      <div style={{ padding: 18, flex: 1 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <span style={{ fontWeight: 700, fontSize: 19 }}>{card.name}</span>
          {card.verified && <span className="pill" style={{ color: "var(--good)" }}>✓ ID-checked</span>}
        </div>
        <div className="muted" style={{ fontSize: 13, marginTop: 3 }}>{card.title} · {card.city}</div>
        <p style={{ marginTop: 12, fontSize: 14.5, lineHeight: 1.5, color: VERDICT_COLOR[card.verdict] }}>{card.reason}</p>
        <div style={{ marginTop: 10 }}>
          {card.chips.slice(0, 5).map((c, i) => <span key={i} className="tag">{c}</span>)}
        </div>
      </div>
    </div>
  );
}

function ExpandSheet({ card, onClose }: { card: DeckCard; onClose: () => void }) {
  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, zIndex: 80, background: "rgba(0,0,0,0.55)", backdropFilter: "blur(4px)", display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
      <div className="fade-up" onClick={(e) => e.stopPropagation()} style={{ width: "100%", maxWidth: 520, maxHeight: "92vh", overflowY: "auto", background: "var(--bg-2)", borderTopLeftRadius: 22, borderTopRightRadius: 22, border: "1px solid var(--border)" }}>
        <div style={{ height: 220, background: `linear-gradient(135deg, ${card.cover[0]}, ${card.cover[1]})`, display: "flex", alignItems: "center", justifyContent: "center", position: "relative", borderTopLeftRadius: 22, borderTopRightRadius: 22 }}>
          <button onClick={onClose} className="pill" style={{ position: "absolute", top: 14, right: 14, cursor: "pointer", background: "rgba(0,0,0,0.3)", color: "#fff", border: "none" }}>Close</button>
          <div style={{ width: 92, height: 92, borderRadius: "50%", background: "rgba(255,255,255,0.18)", border: "2px solid rgba(255,255,255,0.5)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 32, fontWeight: 800, color: "#fff" }}>{card.initials}</div>
        </div>
        <div style={{ padding: 20 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start", gap: 12 }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <h2 style={{ fontSize: 22, fontWeight: 700, margin: 0 }}>{card.name}</h2>
                {card.verified && <span className="pill" style={{ color: "var(--good)" }}>✓ ID-checked</span>}
              </div>
              <div className="muted" style={{ fontSize: 13, marginTop: 3 }}>{card.title} · {card.city}</div>
            </div>
            <div style={{ fontWeight: 800, fontSize: 24, color: VERDICT_COLOR[card.verdict] }}>{card.score}%</div>
          </div>

          <p style={{ marginTop: 14, fontSize: 15, lineHeight: 1.5 }}>{card.reason}</p>

          <div className="label" style={{ marginTop: 14 }}>Where you click</div>
          {card.breakdown.map((b) => (
            <div key={b.label} style={{ marginBottom: 9 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 4 }}>
                <span>{b.label}</span><span className="muted">{Math.round(b.score * 100)}%</span>
              </div>
              <div className="bar"><span style={{ width: `${Math.round(b.score * 100)}%` }} /></div>
            </div>
          ))}

          {card.conflicts.length > 0 && (
            <div style={{ marginTop: 14, padding: 14, borderRadius: 12, background: "rgba(232,123,117,0.1)", border: "1px solid rgba(232,123,117,0.3)" }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: "var(--bad)", marginBottom: 6 }}>Where it might fizzle</div>
              <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, lineHeight: 1.6 }} className="muted">
                {card.conflicts.map((c, i) => <li key={i}>{c}</li>)}
              </ul>
            </div>
          )}

          <Link href={`/profile/${card.userId}`} className="btn btn-block" style={{ display: "block", textAlign: "center", marginTop: 18 }}>
            View {card.name}’s profile
          </Link>
        </div>
      </div>
    </div>
  );
}
