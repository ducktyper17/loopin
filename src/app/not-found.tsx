import Link from "next/link";

export default function NotFound() {
  return (
    <main className="container" style={{ textAlign: "center", paddingTop: 80 }}>
      <div className="card" style={{ maxWidth: 460, margin: "0 auto" }}>
        <h1 style={{ fontSize: 40, fontWeight: 700, margin: 0 }}>Loose end.</h1>
        <p className="muted" style={{ marginTop: 12, fontSize: 15, lineHeight: 1.55 }}>
          This loop doesn’t exist, or it’s already been closed. No worries, plenty more to start.
        </p>
        <Link href="/" className="btn" style={{ display: "inline-block", marginTop: 20 }}>
          Back to your plans
        </Link>
      </div>
    </main>
  );
}
