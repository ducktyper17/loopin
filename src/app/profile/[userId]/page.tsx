import Link from "next/link";
import { notFound } from "next/navigation";
import { getUserProfile } from "@/lib/matches";
import { getCategory } from "@/lib/categories";
import { coverFor, initials } from "@/lib/cards";

export const dynamic = "force-dynamic";

export default async function ProfilePage({ params }: { params: Promise<{ userId: string }> }) {
  const { userId } = await params;
  const profile = await getUserProfile(userId);
  if (!profile) notFound();

  const name = profile.name.replace(/\(.*?\)/g, "").trim();
  const cover = coverFor(profile.name + profile.id);

  return (
    <main className="container" style={{ maxWidth: 640 }}>
      <Link href="/" className="muted" style={{ fontSize: 13 }}>← all plans</Link>

      <div className="card fade-up" style={{ marginTop: 14, padding: 0, overflow: "hidden" }}>
        <div style={{ height: 160, background: `linear-gradient(135deg, ${cover[0]}, ${cover[1]})` }} />
        <div style={{ padding: 20, marginTop: -54 }}>
          <div style={{ width: 84, height: 84, borderRadius: "50%", background: "var(--bg-2)", border: "3px solid var(--bg-2)", boxShadow: "0 0 0 1px var(--border)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 30, fontWeight: 800 }}>
            {initials(profile.name)}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
            <h1 style={{ fontSize: 24, fontWeight: 700, margin: 0 }}>{name}</h1>
            {profile.verified && <span className="pill" style={{ color: "var(--good)" }}>✓ ID-checked</span>}
          </div>
          <div className="muted" style={{ fontSize: 14, marginTop: 4 }}>{profile.city}</div>
          {profile.bio && <p style={{ marginTop: 12, fontSize: 14.5, lineHeight: 1.55 }}>{profile.bio}</p>}
        </div>
      </div>

      <h2 style={{ fontSize: 13, textTransform: "uppercase", letterSpacing: 1.5, color: "var(--muted)", margin: "26px 0 12px" }}>
        {name}’s open loops
      </h2>
      <div style={{ display: "grid", gap: 10 }}>
        {profile.loops.map((l) => {
          const cfg = getCategory(l.category);
          return (
            <Link key={l.id} href={`/matches/${l.id}`} className="card" style={{ display: "block", padding: 16 }}>
              <div className="pill" style={{ marginBottom: 8 }}>{cfg.label}</div>
              <div style={{ fontWeight: 600 }}>{l.title}</div>
              <div className="muted" style={{ fontSize: 13, marginTop: 3, lineHeight: 1.5 }}>{l.vibe_text}</div>
            </Link>
          );
        })}
        {profile.loops.length === 0 && <div className="card muted">No open loops right now.</div>}
      </div>
    </main>
  );
}
