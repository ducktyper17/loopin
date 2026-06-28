# LoopIn - Devpost submission copy

## Quick-fill fields (paste straight into Devpost)

- **Project name:** LoopIn
- **Tagline (<= 60 chars):** `Post a plan. Get looped in with someone who fits.` (49 chars)
- **Elevator pitch:** LoopIn is plan-first matching: post what you want to do (coffee, sports, travel, anything) and a database-backed engine finds the right person, shows you exactly why you fit, and is honest enough to tell you who to skip.
- **Track:** Monetizable B2C
- **AWS Database used:** Amazon Aurora PostgreSQL (with the `pgvector` extension)
- **Try it out:** `<your Vercel URL>` · **Vercel Team ID:** `<from Settings > General>`
- **Built with:** next.js, react, typescript, amazon-aurora, postgresql, pgvector, vercel, anthropic-claude

---

## Inspiration

In real life people constantly need a *temporary* partner for one specific thing: a coffee,
a tennis match, a trip, a watch party, trying a new restaurant. Today that happens through
messy WhatsApp groups, Reddit threads, and awkwardly asking around. Dating apps are
profile-first. Meetup is group-first. Both make you browse people and hope. We wanted the
opposite: **plan-first.** You post what you want to do, and the right person comes to you.

## What it does

LoopIn matches people on **intent**, not photos. You post a "loop" (coffee / sports / travel /
anything), and a config-driven engine finds compatible people and is **honest about fit** -
it will tell you who to skip and *why*. You browse matches as a calm swipe deck (swipe right
to loop in, left to pass, up to save, down to skip), tap any card for the full compatibility
breakdown, and open a person's profile to see all their loops. When you connect, we hand you a
grounded **icebreaker** built from what you actually have in common.

The honesty layer is the differentiator: most apps hide bad matches to maximize swipes; LoopIn
shows a "we'd skip this one" card with concrete reasons (budget mismatch, skill gap, different
pace). That builds trust - the real currency for meeting a stranger.

## How we built it

- **Frontend / hosting:** Next.js 16 (App Router) on **Vercel**.
- **Database:** **Amazon Aurora PostgreSQL + pgvector.** The DB isn't just storage - it *is*
  the matching engine: hard constraints as SQL `WHERE`, soft ranking over an `attributes`
  JSONB column, and **vibe similarity via pgvector cosine** (`embedding <=> query`) for the
  fuzzy part structured fields can't capture.
- **The engine:** every category is a declarative config object; the engine is generic and
  never names a category - so "pickleball", "roommate", or "F1 watch party" is a new config,
  not new code. Three layers: hard filters → transparent weighted score → conflict/honesty rules.
- **AI:** Anthropic Claude turns a one-sentence plan into a structured card and phrases
  icebreakers - but the **database decides**; the LLM only translates the math into English.
- **Dev experience:** the same SQL runs on embedded PGlite locally (zero setup) and Aurora in
  production; only the connection string changes.

## How Aurora powers it (the "database matters" point)

```sql
SELECT *, 1 - (embedding <=> $query_vec) AS vibe_sim
FROM intents
WHERE category = $1 AND status = 'open'
  AND tstzrange(starts_at, ends_at) && tstzrange($from_start, $from_end);
```
Hard filters, JSONB soft-ranking inputs, and pgvector vibe similarity all come from one Aurora
query path. Adding a vertical doesn't touch the schema - it's one config object.

## Challenges we ran into

- Making "explainable compatibility" real rather than a black box - solved with a transparent
  three-layer engine where every point of the score traces to a field.
- Keeping a data-dense matching UI calm - solved with a low-contrast warm theme and a
  one-card-at-a-time swipe deck instead of a wall of results.
- A turnkey local-to-Aurora story - solved with a dual-driver data layer and a bundled,
  idempotent schema that self-initializes on first connect.

## Accomplishments we're proud of

- An honest matching engine that will tell you *not* to meet someone.
- One engine, many verticals - proven across coffee, sports, travel, and a freeform "anything."
- Full journey: post a plan → swipe image cards → expand for detail → view a profile/portfolio.

## What we learned

The hard part of matching isn't the swipe - it's **trust and explainability**. Surfacing why a
match works (and when it won't) is worth more than another recommendation.

## What's next

Real ID verification, persistent identity + "my loops", saved/passed lists, real-time chat after
connecting, a refine/filter bar, and swapping the local embedding for a production embeddings
model (e.g. Voyage AI) behind the same pgvector query.

## Built with

`next.js` `react` `typescript` `amazon-aurora` `postgresql` `pgvector` `vercel` `anthropic-claude`
