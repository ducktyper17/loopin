# LoopIn - Architecture

> **`architecture.png` (in this folder) is the rendered diagram, ready to upload to Devpost.**
> The Mermaid and ASCII versions below are the source / fallbacks.

![LoopIn architecture](./architecture.png)

## Diagram (Mermaid)

```mermaid
flowchart TD
  U[User browser<br/>phone or desktop] -->|HTTPS| V

  subgraph Vercel["Vercel - Next.js 16 App Router"]
    V[Server Components<br/>+ Route Handlers]
    UI[Swipe deck · create-loop form<br/>profiles · theme]
    ENG[Matching engine<br/>config-driven, 3 layers]
    EMB[Embedding + icebreaker<br/>helpers]
    V --- UI
    V --- ENG
    V --- EMB
  end

  V -->|"SQL ($1,$2 params)"| DL[Data layer<br/>dual-driver]
  DL -->|production: USE_PG| AUR[(Amazon Aurora PostgreSQL<br/>+ pgvector)]
  DL -.->|local dev| PG[(PGlite - embedded<br/>WASM Postgres + pgvector)]

  ENG -->|"hard filters (WHERE)"| AUR
  ENG -->|"soft scoring over attributes JSONB"| AUR
  ENG -->|"vibe cosine: embedding <=> query"| AUR

  EMB -.->|optional, when keyed| CL[Anthropic Claude<br/>sentence to card · phrase icebreaker]

  classDef db fill:#1d1813,stroke:#f0846a,color:#ece4d8;
  class AUR,PG db;
```

## Diagram (ASCII fallback)

```
          User (phone / desktop)
                   |  HTTPS
                   v
  +-------------------------------------------+
  |  Vercel  -  Next.js 16 (App Router)        |
  |                                           |
  |  Server Components + Route Handlers        |
  |   - swipe deck / create-loop form          |
  |   - profiles / theme                       |
  |   - matching engine (config-driven)        |
  |   - embedding + icebreaker helpers ........|...> Anthropic Claude
  +-------------------------------------------+        (optional: sentence->card,
                   |  SQL ($1,$2 params)                 phrase icebreaker)
                   v
        +---------------------------+
        |  Data layer (dual-driver) |
        +---------------------------+
            |                    |
   prod: USE_PG            local dev (default)
            v                    v
  Amazon Aurora PostgreSQL   PGlite (embedded
  + pgvector                 WASM Postgres + pgvector)
```

## Why the database matters (not just storage)

The Aurora cluster **is** the matching engine, in one query path:

1. **Hard filters** run as SQL `WHERE` (time overlap, verified-only, city) - impossible
   matches never leave the database.
2. **Soft scoring** ranks over the `attributes` JSONB column (skill, pace, topics, etc.).
3. **Vibe similarity** is **pgvector cosine** - `1 - (embedding <=> $query)` - for the
   fuzzy 20% that structured fields can't capture.

A category is a config object; the engine is generic, so adding a new vertical is a row,
not new code. The same SQL runs on PGlite locally and Aurora in production - only the
connection string changes.

## Tables

`users`, `intents` (one table for every category; per-category fields in `attributes` JSONB;
`embedding vector(256)`), `decisions` (swipes), `messages`.
