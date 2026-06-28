# LoopIn - 3-minute demo video script

Keep it under 3:00 (hard limit). Screen-record the live app; talk over it. Two demo loops
to show: **sports** (best for the honesty moment) and a **custom F1 crew** (shows the platform
breadth). Use the seeded data so it's reproducible.

---

### 0:00–0:30 - The problem, who it's for, why it matters (talk over the homepage)
> "In real life you constantly need someone for one specific thing - a coffee, a tennis game,
> a trip, a watch party. **This is for solo travelers, people new to a city, and anyone who
> skips things they'd enjoy just because they have no one to go with.** Today that means messy
> WhatsApp groups and asking around, and the wrong partner wastes money, ruins the plan, or
> feels unsafe. Dating apps are profile-first, Meetup is group-first. LoopIn is **plan-first**:
> you post a plan, and the right person comes to you."

Show the homepage: "Don't do it solo. Get looped in." and the category tiles.
*(Required points covered: problem, target audience, why it matters.)*

### 0:25–1:00 - Post a plan (one sentence → structured card)
Click **Sports**. In the magic box type:
> *"casual pickleball saturday morning, intermediate, doubles"*
Click **Fill it in for me** → fields populate. Add a name, hit **Find my people**.
> "I describe it in one sentence and it becomes a structured plan. We match on these details,
> not a photo."

### 1:00–1:40 - The swipe deck + why you click
Land on the deck. Swipe / tap the top card (Rohan).
> "Matches come one at a time. Rohan's a strong match - and tapping the card shows exactly
> *why*: same sport, same skill level, similar vibe. Every point traces to a real field. No
> black box."
Show the breakdown bars in the expanded sheet.

### 1:40–2:10 - The honesty moment (the differentiator)
Swipe to the next card (Dimitri).
> "Here's what makes LoopIn different. Most apps hide bad matches to keep you swiping. LoopIn
> tells you the truth - 'we'd skip this one' - and exactly why: big skill gap, he's competitive,
> you're casual, he wants singles. An app that tells you *no* is one you can trust."

### 2:10–2:35 - Loop in + profile
Swipe right on Rohan → "Looped in" + the **icebreaker** appears.
> "When you connect, we hand you an opener built from what you actually share."
Tap **View profile** → show the portfolio with their open loops.
*(Optional: open the custom **F1 crew** loop to show the group "Crew forming" view - proves it's
not just 1:1.)*

### 2:35–3:00 - The AWS Database implementation + platform (close strong)
> "Here's the implementation. **Amazon Aurora PostgreSQL isn't just storage - it's the matching
> engine.** Every match runs in one Aurora query: hard filters as SQL `WHERE`, soft ranking over
> a JSONB `attributes` column, and **vibe similarity with the pgvector extension** -
> `1 - (embedding <=> query)`. A category is just a config object, so a new vertical is a row,
> not new code. We start with plans you don't want to do alone; the vision is the compatibility
> layer for real life."

Show the architecture diagram for the last 5 seconds.
*(Required point covered: the AWS Database implementation.)*

---

**Checklist before recording**
- [ ] `npm run dev` (or the deployed Vercel URL) loaded, seeded data visible
- [ ] Light or dark theme picked (dark reads better on video)
- [ ] Sports loop + custom F1 loop both ready
- [ ] Architecture PNG exported from `ARCHITECTURE.md`
