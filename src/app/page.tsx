import Link from "next/link";
import { CATEGORY_LIST } from "@/lib/categories";
import { listIntents } from "@/lib/matches";
import { IntentRow } from "@/lib/engine";

export const dynamic = "force-dynamic";

const ACCENT: Record<string, string> = {
  coffee: "var(--c-coffee)",
  sports: "var(--c-sports)",
  travel: "var(--c-travel)",
  custom: "var(--c-custom)",
};

export default async function Home() {
  let intents: IntentRow[] = [];
  let dbError = false;
  try {
    intents = await listIntents();
  } catch {
    dbError = true;
  }

  const byCat: Record<string, IntentRow[]> = {};
  for (const it of intents) (byCat[it.category] ??= []).push(it);

  return (
    <main className="container">
      {/* Hero */}
      <section className="fade-up" style={{ margin: "32px 0 44px" }}>
        <div className="pill" style={{ marginBottom: 18 }}>no swiping, just plans</div>
        <h1 style={{ fontSize: "clamp(36px, 7vw, 60px)", fontWeight: 700, lineHeight: 1.04, margin: 0 }}>
          Don’t do it solo.<br />
          <span className="grad-text">Get looped in.</span>
        </h1>
        <p className="muted" style={{ marginTop: 18, fontSize: 17, maxWidth: 600, lineHeight: 1.55 }}>
          Post a plan (coffee, courts, a trip, a watch party) and we’ll loop you in with
          someone who actually fits. No endless profiles, no third wheels. And if they’re not
          your person, we’ll say so.
        </p>
      </section>

      <h2 style={{ fontSize: 13, textTransform: "uppercase", letterSpacing: 1.5, color: "var(--muted)", marginBottom: 14 }}>
        What are you in the mood for?
      </h2>
      <div className="fade-up" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 14, marginBottom: 44 }}>
        {CATEGORY_LIST.filter((c) => c.key !== "custom").map((c) => (
          <Link
            key={c.key}
            href={`/new?category=${c.key}`}
            className="card tile"
            style={{ display: "block", ["--tile-accent" as string]: ACCENT[c.key] }}
          >
            <div className="tile-icon">{c.icon}</div>
            <div style={{ fontWeight: 700, marginTop: 14, fontSize: 16 }}>{c.label}</div>
            <div className="muted" style={{ fontSize: 13, marginTop: 4, lineHeight: 1.4 }}>{c.tagline}</div>
          </Link>
        ))}
        <Link
          href="/new?category=custom"
          className="card tile"
          style={{ display: "block", borderStyle: "dashed", ["--tile-accent" as string]: ACCENT.custom }}
        >
          <div className="tile-icon">+</div>
          <div style={{ fontWeight: 700, marginTop: 14, fontSize: 16 }}>Start your own loop →</div>
          <div className="muted" style={{ fontSize: 13, marginTop: 4, lineHeight: 1.4 }}>
            A new restaurant, a book club, an F1 race… anything you’d rather not solo.
          </div>
        </Link>
      </div>

      {dbError && (
        <div className="card" style={{ borderColor: "var(--warn)", marginBottom: 24 }}>
          <strong>Database not reachable.</strong>
          <p className="muted" style={{ marginTop: 6, fontSize: 13 }}>
            Run <code>npm run dev</code> and the embedded database auto-seeds on first load.
          </p>
        </div>
      )}

      {CATEGORY_LIST.map((c) =>
        byCat[c.key]?.length ? (
          <section key={c.key} style={{ marginBottom: 30 }}>
            <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 12, display: "flex", alignItems: "center", gap: 8 }}>
              {c.label}
              <span className="faint" style={{ fontWeight: 400, fontSize: 13 }}>· live loops</span>
            </h3>
            <div style={{ display: "grid", gap: 10 }}>
              {byCat[c.key].map((it) => (
                <Link
                  key={it.id}
                  href={`/matches/${it.id}`}
                  className="card"
                  style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", padding: 16 }}
                >
                  <div>
                    <div style={{ fontWeight: 600 }}>{it.title}</div>
                    <div className="muted" style={{ fontSize: 13, marginTop: 3 }}>
                      {it.name} · {it.city} {it.verified ? "· ✓ ID-checked" : ""}
                    </div>
                  </div>
                  <span className="pill">see matches →</span>
                </Link>
              ))}
            </div>
          </section>
        ) : null
      )}
    </main>
  );
}
