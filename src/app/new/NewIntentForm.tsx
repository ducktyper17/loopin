"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { getCategory, FieldDef } from "@/lib/categories";

export default function NewIntentForm({ categoryKey }: { categoryKey: string }) {
  const cfg = getCategory(categoryKey);
  const router = useRouter();

  const [name, setName] = useState("");
  const [city, setCity] = useState("Plano");
  const [verified, setVerified] = useState(true);
  const [title, setTitle] = useState("");
  const [rawText, setRawText] = useState("");
  const [vibeText, setVibeText] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [budgetMin, setBudgetMin] = useState("");
  const [budgetMax, setBudgetMax] = useState("");
  const [requireVerified, setRequireVerified] = useState(cfg.key === "travel");
  const [attrs, setAttrs] = useState<Record<string, unknown>>({});
  const [extracting, setExtracting] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const setAttr = (k: string, v: unknown) => setAttrs((a) => ({ ...a, [k]: v }));

  async function magicFill() {
    if (!rawText.trim()) return;
    setExtracting(true);
    try {
      const res = await fetch("/api/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category: cfg.key, text: rawText }),
      });
      const data = await res.json();
      setAttrs((a) => ({ ...a, ...(data.attributes ?? {}) }));
      if (data.vibe_text) setVibeText(data.vibe_text);
      if (data.budget_min != null) setBudgetMin(String(data.budget_min));
      if (data.budget_max != null) setBudgetMax(String(data.budget_max));
      if (!title) setTitle(rawText.slice(0, 60));
    } finally {
      setExtracting(false);
    }
  }

  async function submit() {
    setSubmitting(true);
    try {
      const res = await fetch("/api/intents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name, city, verified, category: cfg.key,
          title: title || rawText.slice(0, 60) || `${cfg.label} plan`,
          raw_text: rawText, vibe_text: vibeText || rawText,
          starts_at: startsAt || null, ends_at: endsAt || null,
          budget_min: budgetMin ? Number(budgetMin) : null,
          budget_max: budgetMax ? Number(budgetMax) : null,
          require_verified: requireVerified,
          attributes: attrs,
        }),
      });
      const data = await res.json();
      if (data.id) router.push(`/matches/${data.id}`);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="container fade-up" style={{ maxWidth: 640 }}>
      <a href="/" className="muted" style={{ fontSize: 13 }}>← back</a>
      <h1 style={{ fontSize: 28, fontWeight: 700, marginTop: 12, display: "flex", alignItems: "center", gap: 10 }}>
        Set up your {cfg.label} loop
      </h1>
      <p className="muted" style={{ fontSize: 15, marginBottom: 22 }}>{cfg.tagline}</p>

      {/* Magic: one sentence -> structured card */}
      <div
        className="card"
        style={{
          marginBottom: 18,
          borderColor: "color-mix(in oklab, var(--accent) 40%, transparent)",
          boxShadow: "0 18px 60px -24px rgba(139,92,246,0.5)",
        }}
      >
        <label className="label" style={{ fontSize: 13, color: "var(--text)", fontWeight: 600 }}>Say it in a sentence, we’ll sort the rest</label>
        <textarea
          rows={2}
          placeholder={"e.g. " + exampleFor(cfg.key)}
          value={rawText}
          onChange={(e) => setRawText(e.target.value)}
        />
        <button className="btn" style={{ marginTop: 12 }} onClick={magicFill} disabled={extracting || !rawText.trim()}>
          {extracting ? "Reading the room…" : "Fill it in for me →"}
        </button>
        <p className="muted" style={{ fontSize: 12, marginTop: 10 }}>
          We turn your sentence into a real plan, then match on the details, not just a photo.
        </p>
      </div>

      {/* Structured fields from the category config */}
      <div className="card" style={{ marginBottom: 18, display: "grid", gap: 14 }}>
        <Row label="Title">
          <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Short title" />
        </Row>

        {cfg.fields.map((f) => (
          <Row key={f.key} label={f.label + (f.unit ? ` (${f.unit})` : "")}>
            <FieldInput field={f} value={attrs[f.key]} onChange={(v) => setAttr(f.key, v)} />
          </Row>
        ))}

        <Row label="When">
          <div className="row-2">
            <input className="input" type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} />
            <input className="input" type="datetime-local" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} />
          </div>
        </Row>

        {(cfg.key === "travel") && (
          <Row label="Budget ($)">
            <div className="row-2">
              <input className="input" type="number" placeholder="min" value={budgetMin} onChange={(e) => setBudgetMin(e.target.value)} />
              <input className="input" type="number" placeholder="max" value={budgetMax} onChange={(e) => setBudgetMax(e.target.value)} />
            </div>
          </Row>
        )}

        <Row label="Your vibe: a sentence about what you're after">
          <textarea rows={2} value={vibeText} onChange={(e) => setVibeText(e.target.value)} />
        </Row>
      </div>

      {/* Who you are */}
      <div className="card" style={{ marginBottom: 18, display: "grid", gap: 14 }}>
        <Row label="Your name">
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" />
        </Row>
        <Row label="City">
          <input className="input" value={city} onFocus={(e) => e.target.select()} onChange={(e) => setCity(e.target.value)} />
        </Row>
        <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
          <label style={{ fontSize: 14, display: "flex", gap: 8, alignItems: "center" }}>
            <input type="checkbox" checked={verified} onChange={(e) => setVerified(e.target.checked)} /> ID-verified <span className="muted">(mocked in demo)</span>
          </label>
          <label style={{ fontSize: 14, display: "flex", gap: 8, alignItems: "center" }}>
            <input type="checkbox" checked={requireVerified} onChange={(e) => setRequireVerified(e.target.checked)} /> Only match me with ID-verified people
          </label>
        </div>
      </div>

      <button className="btn btn-block" onClick={submit} disabled={submitting || !name.trim()}>
        {submitting ? "Finding your people…" : "Find my people →"}
      </button>
    </main>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="label">{label}</label>
      {children}
    </div>
  );
}

function FieldInput({ field, value, onChange }: { field: FieldDef; value: unknown; onChange: (v: unknown) => void }) {
  if (field.type === "number") {
    return <input className="input" type="number" value={value != null ? String(value) : ""} onChange={(e) => onChange(e.target.value ? Number(e.target.value) : null)} />;
  }
  if (field.type === "single") {
    if (field.options) {
      return (
        <select className="select" value={(value as string) ?? ""} onChange={(e) => onChange(e.target.value || null)}>
          <option value="">-</option>
          {field.options.map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
      );
    }
    return <input className="input" value={(value as string) ?? ""} onChange={(e) => onChange(e.target.value)} />;
  }
  // tags
  const selected = Array.isArray(value) ? (value as string[]) : [];
  // Freeform tags (no preset options, e.g. the custom category): comma-separated text.
  if (!field.options || field.options.length === 0) {
    return (
      <input
        className="input"
        placeholder="e.g. food, ramen, foodie - comma separated"
        value={selected.join(", ")}
        onChange={(e) => onChange(e.target.value.split(",").map((s) => s.trim()).filter(Boolean))}
      />
    );
  }
  const toggle = (o: string) => onChange(selected.includes(o) ? selected.filter((x) => x !== o) : [...selected, o]);
  return (
    <div>
      {(field.options ?? []).map((o) => (
        <button
          key={o}
          type="button"
          onClick={() => toggle(o)}
          className="tag"
          style={{
            cursor: "pointer",
            borderColor: selected.includes(o) ? "var(--accent)" : "var(--border)",
            color: selected.includes(o) ? "var(--text)" : "var(--muted)",
            background: selected.includes(o) ? "color-mix(in oklab, var(--accent) 22%, transparent)" : "var(--glass-2)",
          }}
        >
          {selected.includes(o) ? "✓ " : ""}{o}
        </button>
      ))}
    </div>
  );
}

function exampleFor(key: string): string {
  if (key === "sports") return "Need a pickleball partner Saturday morning, intermediate, casual, doubles";
  if (key === "travel") return "Yellowstone July 3–7, budget $400–600, early mornings, moderate hikes, split car and hotel";
  return "Coffee near Plano this evening, chill chat about startups and AI, 30–45 min";
}
