"use client";

import Link from "next/link";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="container" style={{ textAlign: "center", paddingTop: 80 }}>
      <div className="card" style={{ maxWidth: 460, margin: "0 auto" }}>
        <h1 style={{ fontSize: 36, fontWeight: 700, margin: 0 }}>Knot in the loop.</h1>
        <p className="muted" style={{ marginTop: 12, fontSize: 15, lineHeight: 1.55 }}>
          Something went sideways on our end. Give it another go.
        </p>
        <div style={{ display: "flex", gap: 10, justifyContent: "center", marginTop: 20 }}>
          <button className="btn" onClick={reset}>Try again</button>
          <Link href="/" className="btn btn-ghost">Back to plans</Link>
        </div>
      </div>
    </main>
  );
}
