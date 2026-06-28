# LoopIn - Deploy runbook (Vercel + Amazon Aurora PostgreSQL)

The app is build-clean and self-initializing: on first connect to Aurora it creates the
schema (idempotent) and seeds demo data if empty. You need ~3 hands-on steps.

---

## Step 1 - Provision Amazon Aurora PostgreSQL

1. RDS console → **Create database** → **Amazon Aurora** → **PostgreSQL-Compatible**.
   - Engine version **15.3 or newer** (required for `pgvector` + `gen_random_uuid()`).
   - Template: **Serverless v2** (cheapest for a demo; 0.5–1 ACU is plenty).
   - Set a master username/password. Note them.
2. Connectivity: **Public access = Yes** (simplest for the demo), and edit the cluster's
   **security group** to allow inbound `5432` from your IP (for seeding) and from anywhere
   `0.0.0.0/0` *only if* you accept the risk for a short-lived demo (or use RDS Proxy).
3. After it's **Available**, copy the **writer endpoint**:
   `your-cluster.cluster-xxxx.us-east-1.rds.amazonaws.com`

Your connection string:
```
postgresql://MASTER_USER:PASSWORD@WRITER_ENDPOINT:5432/postgres
```

> pgvector: the app runs `CREATE EXTENSION IF NOT EXISTS vector;`. On Aurora 15.3+ this
> works for the master user. If it errors, run that one statement once via the RDS Query
> Editor or `psql` as the master user, then re-run the seed.

## Step 2 - Initialize + seed Aurora (one command, from your machine)

```bash
cd loopin
USE_PG=true DATABASE_SSL=true \
DATABASE_URL="postgresql://MASTER_USER:PASSWORD@WRITER_ENDPOINT:5432/postgres" \
npm run seed
```
Expect:
```
Seeded:
  coffee: 3
  custom: 4
  sports: 3
  travel: 3
```
**Screenshot this**, plus the RDS console showing the cluster - that's the required
"screenshot proving AWS Database usage" deliverable.

## Step 3 - Deploy to Vercel

1. Push this repo to GitHub.
2. Vercel → **New Project** → import the repo. Framework auto-detects **Next.js**. Root = `loopin/`.
3. **Environment variables** (Production):
   | Key | Value |
   |---|---|
   | `USE_PG` | `true` |
   | `DATABASE_URL` | your Aurora connection string |
   | `DATABASE_SSL` | `true` |
   | `ANTHROPIC_API_KEY` | *(optional - enables LLM sentence→card; heuristic fallback works without it)* |
4. **Deploy.** Record the **published URL** and your **Vercel Team ID** (Settings → General) for the submission.

## Notes / gotchas

- **Connections:** Vercel serverless can open many short-lived `pg` pools. For a demo this is
  fine on Serverless v2; for scale, front Aurora with **RDS Proxy** and point `DATABASE_URL` at it.
- **Re-seed/reset Aurora** anytime by re-running the Step 2 command (it truncates first).
- **Local dev** needs none of this - `npm run dev` uses embedded PGlite and auto-seeds.
- Seed rows use **stable IDs**, so shared/demo links are reproducible across environments.
