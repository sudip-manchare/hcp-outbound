# FalsePay

**Open Payments review for clinicians.** FalsePay finds the industry payments reported under a doctor's name that look unusual, explains in plain language why they stand out, and helps the doctor prepare a dispute before the record goes public.

Live demo: [falsepay.health](https://www.falsepay.health) · Devpost: [devpost.com/software/falsepay](https://devpost.com/software/falsepay)

---

## The problem

Under the Sunshine Act, drug and medical-device manufacturers must report every meal, consulting fee, trip and research payment they give to a physician. CMS publishes these records in the public **Open Payments** database, where patients, journalists and attorneys can search them.

Records are often wrong: a sales rep logs a dinner the doctor never attended, or a payment lands under the wrong NPI. Doctors get a short 45-day window each year to dispute entries. In practice, most never look, because the raw data is hard to read and nothing tells them which entries deserve attention.

For companies trying to reach physicians, the usual cold outreach ("try our product") rarely gets a response.

## How FalsePay solves it

FalsePay turns outreach into something useful to the doctor: *"Here is what was reported under your NPI, and here are the entries worth a second look."*

1. **Sync CMS records.** Payments are pulled from the official CMS Open Payments API and stored.
2. **AI flags outliers.** An anomaly model (Isolation Forest) scores every payment on amount, frequency, timing, manufacturer concentration and specialty fit. Gemini can add a plain-language explanation for any flagged record.
3. **Verify the clinician.** Identity, credentials and specialty come live from the NPPES NPI Registry.
4. **Review and dispute.** A doctor opens a secure, time-limited audit link with no login, reviews their payments, and generates a draft dispute notice citing 42 CFR § 403.908.
5. **Ongoing monitoring.** The doctor can opt in to future alerts, giving a trusted, consent-based channel instead of cold messages.

A flag is a prompt to double-check, **never a finding of fraud**. Every dispute is a draft the doctor reviews; nothing is filed automatically.

---

## Technical details

| Layer | Stack |
|---|---|
| Frontend | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Framer Motion |
| Backend | Python 3.12, FastAPI, Pydantic, httpx |
| Database | MongoDB Atlas (Motor + Beanie), Atlas Vector Search |
| AI / ML | scikit-learn Isolation Forest, 384-dim feature-hashed product embeddings, Google Gemini (`gemini-2.5-flash`) |
| Data sources | CMS Open Payments API, NPPES NPI Registry API (both public, no key) |
| Testing | pytest + mongomock-motor (backend), Vitest + Testing Library, Playwright (frontend) |
| Deployment | Docker images for each service, run as non-root, with health checks |

```
frontend/   Next.js app: review queue, clinician workspace, /audit/[token] physician portal
backend/
  app/main.py        API routes
  app/services/      CMS ingestion, NPPES lookup, risk triage, Gemini, campaigns
  app/models/        Beanie documents and API schemas
  scripts/           DB init, CMS ingestion, re-scoring CLIs
  tests/             pytest suite (runs offline)
```

**Key ideas**

- **Specialty mismatch.** Each payment's product is embedded, and Atlas `$vectorSearch` measures how often similar products go to *other* specialties. An orthopedic spine product on a cardiologist's record scores high.
- **Explainable triage.** The model's inputs are returned as readable "signals" next to the score. Gemini only receives the payment and model evidence, not contact details or the full roster.
- **Secure audit links.** Tokens are random, HMAC-prefixed, bound to one NPI, stored only as a SHA-256 hash, and deleted automatically by a MongoDB TTL index when they expire.
- **Idempotent ingestion.** Records are upserted on `(raw_cms_record_id, payment_date)`, so re-running an import never overwrites local review state.

**Main API routes**

| Route | Purpose | Auth |
|---|---|---|
| `GET /health` | Liveness check | Public |
| `GET /api/doctors/enrich/{npi}` | Live NPPES lookup | Public |
| `GET /api/doctors` | Review queue grouped by clinician | Admin key |
| `POST /api/ingestions/cms` | Pull a CMS page and store new records | Admin key |
| `POST /api/stored-payments/{id}/risk-triage` | Score and explain one payment | Admin key |
| `POST /api/campaign/dispatch` | Mint an audit link and outreach preview | Admin key |
| `GET /api/audit/{token}` | Physician audit card | Audit token |
| `POST /api/dispute/generate` | Draft a dispute notice | Audit token |

See [backend/README.md](backend/README.md) for ingestion, scoring and Gemini details.

---

## How to run

### Prerequisites

- Node.js 22+ and npm
- Python 3.12
- A MongoDB Atlas cluster (Vector Search is needed for mismatch scoring), with your IP allowed under Network Access

### 1. Backend

```bash
cd backend
cp .env.example .env          # set MONGODB_URI; optionally GEMINI_API_KEY
python3.12 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt

python -m scripts.init_mongo_db                 # once per new database
python -m scripts.ingest_cms_open_payments     # loads 1,000 CMS records and scores them
uvicorn app.main:app --reload                   # http://localhost:8000
```

Adding `--reset` to the ingest command wipes every FalsePay collection first, including review status, saved disputes and issued audit links. Use it only on a throwaway database.

### 2. Frontend

```bash
cd frontend
cp .env.example .env.local    # NEXT_PUBLIC_API_URL=http://localhost:8000
npm install
npm run dev                   # http://localhost:3000
```

### 3. Tests

```bash
cd backend && pytest                       # offline, uses mongomock
cd frontend && npm run type-check && npm test && npm run build
```

### Docker

```bash
docker build -t falsepay-backend ./backend
docker run --rm --env-file backend/.env --env APP_ENV=production \
  --publish 127.0.0.1:8000:8000 falsepay-backend

docker build --build-arg NEXT_PUBLIC_API_URL=https://your-backend.example.com \
  -t falsepay-frontend ./frontend
docker run --rm --publish 127.0.0.1:3000:3000 falsepay-frontend
```

In production set `APP_ENV=production`, a strong `SECRET_KEY`, `API_KEYS`, and `CORS_ORIGINS=["https://your-frontend.example.com"]`. `NEXT_PUBLIC_API_URL` is baked in at build time, so rebuild the frontend when it changes.

---

## CI/CD and infrastructure changes since inception

There is no automated CI workflow (no GitHub Actions) yet. PRs are checked by Devin Review, and build and test checks are run by hand. Changes to how the project is built and shipped:

| Date | Change |
|---|---|
| 2026-09-19 | Project started as a hackathon build. Implementation plan written; FastAPI backend and Next.js frontend scaffolded. |
| 2026-09-19 | Dockerfiles added for both services: multi-stage Next.js standalone build, non-root users, `/health` healthcheck, `.dockerignore` excluding `.env` files. Vitest and Playwright configured. |
| 2026-09-20 | Node.js 24.x set as the engine, with `@types/node` updated. Project renamed from HCP Outbound to FalsePay. |
| 2026-11-01 | Campaign and dispute endpoints added. Admin `X-API-Key` auth, security headers, a restricted CORS header list, and a startup check that refuses the default `SECRET_KEY` in production. |
| 2026-11-23 | Database migrated from Tiger Data PostgreSQL (TimescaleDB + pgvector) to MongoDB Atlas (Motor + Beanie + Atlas Vector Search) ([PR #1](https://github.com/sudip-manchare/hcp-outbound/pull/1)). Tests moved to run offline on mongomock-motor; explicit `init_mongo_db` step added. |
| 2026-12-04 | Frontend redesigned with a simpler dark layout and theme tokens ([PR #2](https://github.com/sudip-manchare/hcp-outbound/pull/2)). |

**Known issues**

- `frontend/package-lock.json` is out of sync with `package.json`, so `npm ci` (used by the frontend Dockerfile) fails. Run `npm install` and commit the updated lockfile.
- `package.json` requires Node 24.x, but the frontend Dockerfile uses `node:22-alpine`.
- The frontend doesn't send the admin API key, so admin routes are open in development and unusable in production. Dashboard login is the next step.
- `pytest` is installed in the production backend image; it should move to a dev-only requirements file.

---

## Learnings

- **Trust is the product.** A doctor only engages if it's clear what data is shown, where it came from, and what a flag means.
- **"AI-powered" must not mean "AI decides."** Models highlight records for review; the doctor makes the call, and disputes stay drafts.
- **Public data needs context.** A payment amount alone means little. Registry identity, timing, manufacturer and specialty fit make it understandable.
- **Security and UX go together.** No-login links are easy to use, but they need expiry, hashing, NPI binding and scoped access to be safe.
- **Pick the database for the workload you have.** Moving from PostgreSQL/TimescaleDB to MongoDB Atlas let one service handle documents, TTL expiry and vector search.
- **Keep tests offline.** Running pytest on mongomock made tests fast and independent of cloud credentials.
- **Plain language beats jargon.** The UI redesign replaced terms like "outliers" with "flagged" and "Need review", and put the key numbers first.
- **Make the build reproducible early.** A drifting lockfile and mismatched Node versions break Docker builds quietly; automated CI would catch them.

## Disclaimer

FalsePay is a review aid. A flagged payment is not a determination of fraud or wrongdoing. Data comes from CMS Open Payments and the NPPES NPI Registry.
