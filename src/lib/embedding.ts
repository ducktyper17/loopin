// Lightweight, fully-local text embedding (hashing trick) so the pgvector
// cosine-similarity path works end-to-end with zero external API/keys.
// In production this is swappable for a real embeddings provider (e.g. Voyage AI);
// the schema column and the SQL `<=>` query stay identical.

const DIM = 256;

const STOP = new Set([
  "the", "a", "an", "and", "or", "to", "of", "in", "on", "for", "with",
  "is", "are", "i", "im", "im", "my", "me", "we", "you", "at", "be", "this",
]);

function tokens(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length > 1 && !STOP.has(t));
}

// Deterministic 32-bit hash (FNV-1a).
function hash(token: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < token.length; i++) {
    h ^= token.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export function embed(text: string): number[] {
  const v = new Array<number>(DIM).fill(0);
  const toks = tokens(text);
  for (const t of toks) {
    const h = hash(t);
    const idx = h % DIM;
    const sign = (h & 1) === 0 ? 1 : -1; // signed hashing reduces collisions
    v[idx] += sign;
  }
  // L2 normalize so cosine distance is meaningful.
  const norm = Math.sqrt(v.reduce((s, x) => s + x * x, 0)) || 1;
  return v.map((x) => x / norm);
}

// pgvector literal: '[0.1,0.2,...]'
export function toVectorLiteral(vec: number[]): string {
  return `[${vec.map((x) => x.toFixed(6)).join(",")}]`;
}
