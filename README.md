# Niyam

A PWA that sends a short, story-style news recap at the user's chosen time, with government rules that affect them as the standout. Scope: Central + Karnataka, English + Kannada.

**Phase 1 (MVP)** — do not build Phase 2 or 3 features unless asked.

## Repository Structure

```
niyam/
├── backend/           # FastAPI API (routes, models, services)
├── database/          # Database notes + seed data (migrations live in supabase/migrations/)
├── docs/              # All project markdown (PRD, FEATURES, TRD, ARCHITECTURE, API, UIUX, RULES, AGENT)
├── evals/             # 30 hand-labelled rules evaluation set + tests
├── frontend/          # React + Vite + Tailwind PWA
├── infra/             # AWS CloudFormation + deploy configs
├── supabase/          # Supabase project files (migrations per TRD.md)
│   └── migrations/    # SQL migrations (vector extension, tables + RLS, seed sources)
├── workers/           # Lambda workers (collectors, processor, notifier)
└── .gitignore
```

## Build Order (from AGENT.md)

1. Project folders, Supabase project and schema migrations
2. PIB collector
3. Karnataka releases and news RSS collectors
4. Deduplication, classification and summaries
5. Admin review
6. API
7. PWA: onboarding and story recap
8. Timed push notifications
9. Testing with real users

## Key Documents (in docs/)

| File | Purpose |
|------|---------|
| `PRD.md` | Product requirements |
| `FEATURES.md` | Phases and done-when checks |
| `TRD.md` | Stack and technical requirements |
| `ARCHITECTURE.md` | Pipeline, data model, folders |
| `API.md` | Endpoints and errors |
| `UIUX.md` | Screens, styles, accessibility |
| `RULES.md` | Content, security and coding rules |
| `AGENT.md` | Instructions for AI coding agents |

## Backend Stack

- **API**: Python, FastAPI
- **Database**: Supabase (Postgres + pgvector)
- **LLM**: Groq-hosted model
- **Jobs**: AWS EventBridge + Lambda
- **Push**: Web Push with VAPID keys

## Frontend Stack

- **PWA**: React, Vite, Tailwind, Framer Motion
- **Theme**: Claude dark UI (`21st.dev/@serafimcloud/themes/claude`) over the Spectrum app-background gradient (`linear-gradient(to right, #f8f8ff, #ffa500, #8a2be2)`, fallback `#8a2be2`, with a dark readability veil) — cream text, coral `#D97757` accent; no navy blue (tokens in `docs/UIUX.md`).
- **UI primitives**: `frontend/src/components/` (`GlassCard`, `StageBadge`, `RuleTrack`) and `src/components/ui/` — adapted 21st.dev components in JSX: `LiquidGlass.jsx` (Home hero, Story card, Detail header, End card) and `ImageStreamHero.jsx` (Home hero backdrop with local `/stream/*.svg` Claude-toned tiles, no remote photos).

## Getting Started

### 1. Database
```bash
# Migrations live in supabase/migrations/ (required by Supabase CLI, per TRD.md)
supabase link --project-ref <your-project-ref>
supabase db push --remote
```

### 2. Backend
```bash
cd backend
cp .env.example .env
# Edit .env with your keys
pip install -r requirements.txt
uvicorn main:app --reload
```

### 3. Workers
```bash
cd workers
cp .env.example .env
# Run collectors
python collector_pib.py
python collector_karnataka.py
python collector_rss.py
# Run processor
python processor_classify.py
python processor_summarize.py
# Run notifier
python notifier.py
```

### 4. Frontend
```bash
cd frontend
cp .env.example .env
# VITE_API_BASE: backend URL (or leave empty behind a reverse proxy)
# VITE_VAPID_PUBLIC_KEY: public Push key (optional; notifications stay off until set)
npm install
npm run dev        # http://localhost:5173, proxies /api to http://127.0.0.1:8000
npm run build      # production PWA in dist/ (service worker included)
npm run preview    # serve the production build at http://localhost:4173
```

## Rules (must follow)

- No card without a source link
- Never invent dates, fines, or reference numbers
- Only an official source can move a card past "reported"
- If unsure, answer "Can't verify"
- Validate all LLM output against a schema before saving
- Hash device tokens, no secrets in Git
- Row Level Security on all tables

## Evaluation Set

30 hand-labelled rules in `evals/30_rules_evaluation_set.json`.
Run `evals/test_classification.py` after every prompt or model change.
