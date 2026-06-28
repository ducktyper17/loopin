"use client";

import { useState } from "react";

export default function JoinButton() {
  const [joined, setJoined] = useState(false);
  return joined ? (
    <span className="pill" style={{ color: "var(--good)" }}>You’re in the crew</span>
  ) : (
    <button className="btn" onClick={() => setJoined(true)}>Join the crew</button>
  );
}
