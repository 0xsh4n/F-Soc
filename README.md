# F-SOC — Security Engineering Assessment Network

A local-first **VAPT & Security Engineering Morning Assessment Platform**. Each morning it
generates a personalized, adaptive security assessment across 19 domains (web, API, auth,
cloud, AD, Linux, mobile, DevSecOps, containers, LLM security, bug bounty, and more),
grades your answers with senior-engineer explanations, tracks your skill profile, and
pulls **live threat intelligence** from the CISA KEV catalog.

It is designed for a single security professional running locally, but architected to grow
into a multi-user internal platform.

> ⚠️ This is a defensive **training/readiness** tool. Questions teach testing methodology
> and remediation — not operational attacks against third parties.

---

## Highlights

- 🔐 **Real auth** — register + login by Employee ID *or* email, JWT in an HTTP-only cookie, bcrypt hashing, protected routes.
- 🧠 **Adaptive assessment engine** — question mix weighted by role + your weak areas; difficulty tracks per-category performance.
- 🤖 **AI abstraction layer** (OpenRouter, OpenAI-compatible) with `generateQuestions`, `analyzeAnswer`, `generateExplanation`, briefings & summaries — and **graceful fallback** to a curated local bank when AI is unavailable.
- 📡 **Live threat intel** — CISA KEV feed with detection/mitigation context, cached and refreshed hourly.
- 📊 **Progress telemetry** — score history, domain radar, category heatmap, streaks, skill levels.
- 🎨 **Polished terminal-grade UI** — dark, restrained red/green accents, monospace technical blocks, subtle scanlines.
- 🧩 **Zero-setup dev** — if MongoDB isn't running, the server boots an **in-memory MongoDB** automatically and seeds itself.

---

## Architecture

```
f-soc/
├── shared/          # Types & taxonomy shared by client and server
├── server/          # Express + TypeScript API, Mongoose models, services
│   └── src/
│       ├── config/          # env, db (with in-memory fallback)
│       ├── models/          # User, Question, Assessment, SkillProfile, NewsItem, Settings, AuditLog, AIRequest
│       ├── middleware/       # auth, error, rate limit, sanitize, audit
│       ├── services/        # ai/ (AIService + OpenRouter provider), assessment, scoring, skill, news, roleWeights
│       ├── controllers/     # route handlers
│       ├── routes/          # REST endpoints
│       └── seed/            # curated question bank + news + seed script
└── client/          # React + Vite + Tailwind + Recharts
    └── src/
        ├── pages/          # Login, Register, Dashboard, Assessment, QuestionBank, ThreatIntel, Progress, WeakAreas, Tools, Settings
        ├── components/     # Layout, primitives, CodeBlock
        ├── context/        # AuthContext
        └── api/            # axios client
```

**Layering:** routes → controllers → services → models. The AI provider is isolated behind
`AIService`, so OpenRouter can be swapped without touching the app.

---

## Requirements

- **Node.js ≥ 20** (tested on Node 24)
- **npm ≥ 9**
- **MongoDB** *(optional in dev)* — Docker, a local install, or Atlas. Without it, dev uses an in-memory MongoDB.

---

## Quick start

```bash
# 1. Install (root installs all workspaces)
npm install

# 2. Configure the server environment
cp .env.example server/.env
#    Edit server/.env — set a strong JWT_SECRET. Leave OPENROUTER_API_KEY blank to run on the local bank.

# 3. Run both API and UI
npm run dev
```

- UI:  http://localhost:5173
- API: http://localhost:4000/api

On first boot with an empty database, the server **auto-seeds** the admin account, the
question bank, and fallback news. You can also seed explicitly:

```bash
npm run seed
```

### Default local admin

Provisioned from `server/.env` by the seed script (change these!):

| Field       | Default                 |
|-------------|-------------------------|
| Employee ID | `SEC-001`               |
| Email       | `admin@security.local`  |
| Password    | `ADMIN_PASSWORD` in env |

You can also **Register** a new operator from the login screen.

---

## MongoDB setup (optional for dev, required for prod)

**Docker (recommended):**

```bash
docker compose up -d          # starts mongo:7 on 127.0.0.1:27017
```

Then in `server/.env`:

```
MONGODB_URI=mongodb://127.0.0.1:27017/fsoc
```

If the URI is unreachable **in development**, the server prints a notice and starts an
in-memory MongoDB instead (data is not persisted between restarts). In **production**
(`NODE_ENV=production`) an unreachable database is a hard failure.

---

## OpenRouter / AI configuration

The platform runs fully without AI (curated bank). To enable dynamic generation and
short-answer evaluation, set in `server/.env`:

```
OPENROUTER_API_KEY=sk-or-...
OPENROUTER_MODEL=meta-llama/llama-3.3-70b-instruct:free   # any OpenRouter model id
```

- The key lives **only** on the server and is never exposed to the browser.
- `AIService` returns structured JSON that is **validated with Zod** before it touches the
  database; malformed responses are rejected and the app falls back to the local bank.
- Duplicate questions are prevented with a content hash.

The **AI ENGINE** indicator (sidebar) and `/api/health` show `online` vs `fallback`.

---

## Environment variables

| Variable              | Purpose                                             |
|-----------------------|-----------------------------------------------------|
| `PORT`                | API port (default 4000)                             |
| `NODE_ENV`            | `development` / `production`                        |
| `CLIENT_ORIGIN`       | Allowed CORS origin (default `http://localhost:5173`)|
| `MONGODB_URI`         | Mongo connection string                             |
| `JWT_SECRET`          | **Required** — long random string (`openssl rand -hex 48`) |
| `JWT_EXPIRES_IN`      | Token lifetime (default `7d`)                       |
| `COOKIE_SECURE`       | `true` behind HTTPS                                 |
| `OPENROUTER_API_KEY`  | Blank = local bank only                             |
| `OPENROUTER_BASE_URL` | OpenAI-compatible base URL                          |
| `OPENROUTER_MODEL`    | Model id                                            |
| `ADMIN_EMAIL` / `ADMIN_EMPLOYEE_ID` / `ADMIN_PASSWORD` / `ADMIN_NAME` | Seeded admin |

Never commit `server/.env`. See `.gitignore`.

---

## Commands

| Command                     | Description                                  |
|-----------------------------|----------------------------------------------|
| `npm run dev`               | Run API + UI together                        |
| `npm run dev -w server`     | API only                                     |
| `npm run dev -w client`     | UI only                                      |
| `npm run seed`              | Seed admin + question bank + news            |
| `npm run typecheck`         | Typecheck server and client                  |
| `npm run build`             | Production build of client                   |

---

## API overview

```
POST   /api/auth/register        POST /api/auth/login       POST /api/auth/logout
GET    /api/auth/me
GET    /api/dashboard            GET  /api/dashboard/briefing
GET    /api/assessment/today     POST /api/assessment/start
POST   /api/assessment/:id/answer  POST /api/assessment/:id/complete   GET /api/assessment/:id
GET    /api/questions   POST /api/questions   PUT /api/questions/:id   DELETE /api/questions/:id
PATCH  /api/questions/:id/flags  POST /api/questions/:id/regenerate    GET /api/questions/stats
GET    /api/progress    GET  /api/skills
GET    /api/news
GET    /api/settings    PUT  /api/settings
POST   /api/ai/generate POST /api/ai/evaluate
GET    /api/health
```

All non-auth routes require a valid session.

---

## Security notes (the app treats itself as a security product)

- Passwords hashed with **bcrypt** (cost 12); never stored or returned in plaintext.
- **JWT** in an HTTP-only, SameSite=Lax cookie (Bearer fallback for tooling).
- **helmet** security headers, **CORS** locked to `CLIENT_ORIGIN` with credentials.
- **Rate limiting**: global, stricter on auth (30/15 min) and AI (20/min) routes.
- Mongo operator-injection **sanitization** on request bodies/params.
- **Zod** validation on every write; centralized error handling (no stack leaks).
- **Audit log** of auth and assessment events.
- AI API keys and DB credentials stay server-side; nothing sensitive reaches the browser.

---

## Extensibility (built-in seams, not yet implemented)

Multi-tenant `ownerId` scoping on questions, per-user `Settings`, role-based weighting,
an `AuditLog`, and a provider-agnostic `AIService` are already in place — so teams,
manager dashboards, scheduled assessments, SSO/LDAP, company question banks, and
Dockerized deployment can be layered on without rearchitecting.

---

## Troubleshooting

| Symptom | Fix |
|--------|-----|
| `Instance failed to start within Xms` (in-memory Mongo) | Cold start can be slow; the server retries 3×. Or run real Mongo via `docker compose up -d`. |
| Login returns 500 right after starting | The API may still be booting the in-memory DB (~15–20s). Wait for the banner / `GET /api/health` → `online`. |
| AI features disabled | Set `OPENROUTER_API_KEY`; check the sidebar **AI ENGINE** indicator. |
| Port in use (`EADDRINUSE :4000`) | Another server instance is running — stop it, or change `PORT`. |
| Threat intel shows `offline` | The CISA KEV fetch failed (no network); curated fallback intel is shown. |

---

## License

Internal / educational use.
