// Visual helpers for the swipe deck and profiles. No real photos yet, so we
// generate warm gradient "covers" seeded by name, plus monogram avatars.
// (Drop real images in here later; the card shape stays the same.)

const PALETTE: [string, string][] = [
  ["#f0846a", "#e6b15c"],
  ["#6ab3d6", "#74c098"],
  ["#e08a9e", "#f0846a"],
  ["#74c098", "#6ab3d6"],
  ["#e6b15c", "#e08a9e"],
  ["#b08adf", "#6ab3d6"],
];

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) >>> 0;
  return h;
}

export function coverFor(seed: string): [string, string] {
  return PALETTE[hash(seed) % PALETTE.length];
}

export function initials(name: string): string {
  return name.replace(/\(.*?\)/g, "").trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
}

// A short, human label for the card cover, pulled from the plan's key attribute.
export function coverLabel(categoryKey: string, attrs: Record<string, unknown>): string {
  const v = (k: string) => (attrs[k] as string) || "";
  switch (categoryKey) {
    case "travel": return v("destination") || "Travel";
    case "sports": return v("sport") || "Sports";
    case "coffee": {
      const t = attrs.topics as string[] | undefined;
      return t && t.length ? t[0] : "Coffee";
    }
    case "custom": return v("activity") || "Plan";
    default: return "Plan";
  }
}
