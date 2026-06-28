// Shared demo seed data. Used by both the embedded PGlite auto-seed (local dev)
// and the standalone pg/Aurora seed script. Tuned so the demo shows, per category:
//   (1) a great match, (2) a good-with-caveats match,
//   (3) a deliberately BAD match the honesty layer flags "don't recommend".

export type Seed = {
  name: string;
  city: string;
  verified: boolean;
  bio: string;
  intent: {
    category: string;
    title: string;
    raw_text: string;
    city: string;
    starts_at?: string;
    ends_at?: string;
    budget_min?: number;
    budget_max?: number;
    require_verified?: boolean;
    attributes: Record<string, unknown>;
    vibe_text: string;
  };
};

export const SEEDS: Seed[] = [
  // ---------- TRAVEL ----------
  {
    name: "You (Sakshi)", city: "Plano", verified: true,
    bio: "Planning Yellowstone in July.",
    intent: {
      category: "travel", title: "Yellowstone + Grand Teton, early July",
      raw_text: "Yellowstone July 3–7, budget trip, early mornings, moderate hikes, split car and hotel",
      city: "Plano", starts_at: "2026-07-03", ends_at: "2026-07-07",
      budget_min: 400, budget_max: 600, require_verified: true,
      attributes: { destination: "Yellowstone", pace: "early-riser", activities: ["hiking", "sunrise", "nature", "photography"], split: ["car", "hotel"], planning_style: "fixed-itinerary" },
      vibe_text: "I love quiet sunrise hikes, packing the day with nature, keeping it budget and well-planned. Safety matters to me.",
    },
  },
  {
    name: "Aarav", city: "Plano", verified: true,
    bio: "Nature + early mornings.",
    intent: {
      category: "travel", title: "Yellowstone road trip, first week of July",
      raw_text: "Yellowstone trip July 4-7, budget lodging, sunrise spots and moderate hikes, happy to split car/hotel",
      city: "Plano", starts_at: "2026-07-04", ends_at: "2026-07-07",
      budget_min: 450, budget_max: 650, require_verified: true,
      attributes: { destination: "Yellowstone", pace: "early-riser", activities: ["hiking", "sunrise", "nature"], split: ["car", "hotel", "fuel"], planning_style: "fixed-itinerary" },
      vibe_text: "I love quiet sunrise hikes packed with nature, keeping it budget and well-planned, and safety matters to me too.",
    },
  },
  {
    name: "Maya", city: "Plano", verified: true,
    bio: "Luxury slow travel.", // verified, so she passes the safety filter and surfaces as a budget-mismatch caution
    intent: {
      category: "travel", title: "Yellowstone, relaxed luxury week",
      raw_text: "Yellowstone July 3-8, nice hotels, relaxed late mornings, spa and scenic drives, spontaneous",
      city: "Plano", starts_at: "2026-07-03", ends_at: "2026-07-08",
      budget_min: 1500, budget_max: 2200, require_verified: false,
      attributes: { destination: "Yellowstone", pace: "relaxed", activities: ["food", "nature", "museums"], split: ["car"], planning_style: "spontaneous" },
      vibe_text: "I like sleeping in, nice hotels, good food and going with the flow. Not a fan of rigid plans or early alarms.",
    },
  },

  // ---------- SPORTS ----------
  {
    name: "You (Sakshi)", city: "Plano", verified: true, bio: "Casual pickleball.",
    intent: {
      category: "sports", title: "Pickleball this Saturday morning",
      raw_text: "Need a pickleball partner Saturday morning, intermediate, casual not too competitive, doubles",
      city: "Plano", starts_at: "2026-06-27T08:00:00Z", ends_at: "2026-06-27T11:00:00Z",
      attributes: { sport: "pickleball", skill: 3, competitiveness: "casual", format: "doubles" },
      vibe_text: "Just want a fun rally, laugh a bit, get a sweat in. Not keeping score too seriously.",
    },
  },
  {
    name: "Rohan", city: "Plano", verified: true, bio: "Weekend pickler.",
    intent: {
      category: "sports", title: "Saturday AM pickleball",
      raw_text: "Looking for casual pickleball Saturday morning, intermediate level, prefer doubles",
      city: "Plano", starts_at: "2026-06-27T08:30:00Z", ends_at: "2026-06-27T10:30:00Z",
      attributes: { sport: "pickleball", skill: 3, competitiveness: "casual", format: "doubles" },
      vibe_text: "Chill weekend hitting, here for fun and a good rally rather than tournament intensity.",
    },
  },
  {
    name: "Dimitri", city: "Plano", verified: true, bio: "Ranked competitive.",
    intent: {
      category: "sports", title: "Competitive singles practice",
      raw_text: "Need a hard pickleball practice partner Saturday, advanced, competitive singles only",
      city: "Plano", starts_at: "2026-06-27T09:00:00Z", ends_at: "2026-06-27T11:00:00Z",
      attributes: { sport: "pickleball", skill: 5, competitiveness: "competitive", format: "singles" },
      vibe_text: "Training for a tournament. I want intense, fast, competitive games and serious drilling.",
    },
  },

  // ---------- COFFEE ----------
  {
    name: "You (Sakshi)", city: "Plano", verified: true, bio: "Startup coffee chats.",
    intent: {
      category: "coffee", title: "Coffee near Legacy West this evening",
      raw_text: "Coffee near Plano this evening, chill conversation about startups and AI, 30-45 min",
      city: "Plano", starts_at: "2026-06-22T23:00:00Z", ends_at: "2026-06-23T01:00:00Z",
      attributes: { topics: ["startups", "ai", "career"], conversation_style: "chill", duration_min: 45, time_of_day: "evening" },
      vibe_text: "Low-key evening coffee, trading notes on building startups and AI. Relaxed, curious, no pitch energy.",
    },
  },
  {
    name: "Priya", city: "Plano", verified: false, bio: "Indie hacker.",
    intent: {
      category: "coffee", title: "Evening founder coffee",
      raw_text: "Want a relaxed evening coffee to talk AI and startups, around 40 minutes",
      city: "Plano", starts_at: "2026-06-22T23:30:00Z", ends_at: "2026-06-23T01:30:00Z",
      attributes: { topics: ["ai", "startups", "design"], conversation_style: "chill", duration_min: 40, time_of_day: "evening" },
      vibe_text: "Easy evening chat about shipping products and AI, swapping ideas over a slow coffee.",
    },
  },
  {
    name: "Greg", city: "Plano", verified: false, bio: "Sales energy.",
    intent: {
      category: "coffee", title: "Quick high-energy networking",
      raw_text: "Morning networking coffee, high energy, crypto and sales, quick 15 minutes",
      city: "Plano", starts_at: "2026-06-22T13:00:00Z", ends_at: "2026-06-22T15:00:00Z",
      attributes: { topics: ["crypto", "career"], conversation_style: "high-energy", duration_min: 15, time_of_day: "morning" },
      vibe_text: "Fast, high-energy networking. I like to keep it short, punchy, and transactional.",
    },
  },

  // ---------- CUSTOM ("anything else") ----------
  {
    name: "Nadia", city: "Plano", verified: true, bio: "New in town, loves food.",
    intent: {
      category: "custom", title: "Try a new ramen place this weekend",
      raw_text: "Feeling like trying a new ramen spot this Saturday evening, would love a foodie buddy to go with",
      city: "Plano", starts_at: "2026-06-27T23:00:00Z", ends_at: "2026-06-28T02:00:00Z",
      attributes: { activity: "try a new ramen place", interests: ["food", "ramen", "foodie", "restaurant"], mode: "go together (1:1)" },
      vibe_text: "Just moved here and want a relaxed foodie buddy to explore new restaurants and ramen spots with on weekends.",
    },
  },
  {
    name: "Tom", city: "Plano", verified: true, bio: "Always hunting new eats.",
    intent: {
      category: "custom", title: "Foodie partner for new restaurants",
      raw_text: "Looking for a chill foodie partner to try new restaurants and a ramen place this weekend",
      city: "Plano", starts_at: "2026-06-27T22:00:00Z", ends_at: "2026-06-28T01:00:00Z",
      attributes: { activity: "explore new restaurants", interests: ["food", "ramen", "restaurant", "foodie"], mode: "go together (1:1)" },
      vibe_text: "Relaxed foodie who loves discovering new restaurants and ramen spots on the weekend with good company.",
    },
  },
  {
    name: "Lena", city: "Plano", verified: true, bio: "Sci-fi reader.",
    intent: {
      category: "custom", title: "Start a sci-fi book club",
      raw_text: "Want to start or join a small sci-fi book club that meets monthly, casual and friendly",
      city: "Plano", starts_at: "2026-07-05T18:00:00Z", ends_at: "2026-07-05T20:00:00Z",
      attributes: { activity: "sci-fi book club", interests: ["books", "scifi", "reading", "bookclub"], mode: "attend as a group" },
      vibe_text: "Looking for a friendly monthly sci-fi book club to discuss reads over coffee. Casual, welcoming, no pressure.",
    },
  },
  {
    name: "Marcus", city: "Plano", verified: false, bio: "Motorsport fan.",
    intent: {
      category: "custom", title: "F1 Austin GP watch crew",
      raw_text: "Anyone want to form a group to watch the F1 Austin Grand Prix, sports bar, big race energy",
      city: "Plano", starts_at: "2026-10-25T18:00:00Z", ends_at: "2026-10-25T22:00:00Z",
      attributes: { activity: "watch the F1 Austin GP", interests: ["f1", "motorsport", "racing", "sports"], mode: "attend as a group" },
      vibe_text: "Big F1 fan looking for a fun group to watch the Austin Grand Prix at a sports bar with proper race-day energy.",
    },
  },
];
