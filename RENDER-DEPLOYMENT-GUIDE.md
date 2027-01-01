# Niyam on Render — Deployment Guide

Deploy Niyam's frontend, backend API, and scheduled workers using the actual repository layout and configuration.

## 1. Prerequisites

- Supabase project with all migrations in `supabase/migrations/` applied (`supabase db push --remote`).
- LLM API key: `GEMINI_API_KEY` (default) or `GROQ_API_KEY`.
- Web Push VAPID keys (optional; generate with `npx web-push generate-vapid-keys`).
- GitHub repo connected to Render.

## 2. Service 1: Frontend (Static Site)

- **Root Directory:** `frontend`
- **Build Command:** `npm install && npm run build`
- **Publish Directory:** `dist`
- **Environment Variables:**
  - `VITE_API_BASE` = `https://<your-backend>.onrender.com` (no trailing slash; set after backend is live, then redeploy)
  - `VITE_VAPID_PUBLIC_KEY` = `<your-vapid-public-key>` (optional; leave empty to disable push button)
- **Important:** Do **not** add `GEMINI_API_KEY`, `VITE_GEMINI_API_KEY`, `GROQ_API_KEY`, or `SUPABASE_SERVICE_KEY` to the frontend. Vite exposes all `VITE_*` variables publicly.
- **SPA Rewrite Rule** (Render dashboard → Static Site → Redirects/Rewrites):
  - Source: `/*` → Destination: `/index.html` → Action: `Rewrite`

## 3. Service 2: Backend API (Web Service)

- **Root Directory:** `backend`
- **Runtime:** Python 3
- **Build Command:** `pip install -r requirements.txt`
- **Start Command:** `uvicorn main:app --host 0.0.0.0 --port $PORT`
- **Health Check Path:** `/health`
- **Environment Variables** (see `backend/.env.example`):
  - `SUPABASE_URL` = `https://<your-project>.supabase.co`
  - `SUPABASE_ANON_KEY` = `<your-anon-key>`
  - `SUPABASE_SERVICE_KEY` = `<your-service-role-key>`
  - `CORS_ORIGINS` = `https://<your-frontend>.onrender.com` (comma-separated if multiple origins)
  - `ENVIRONMENT` = `production`
  - Optional: `VAPID_PRIVATE_KEY`, `VAPID_PUBLIC_KEY`, `VAPID_EMAIL`

## 4. Workers (Scheduled Pipeline)

The pipeline has **6 scripts** in `workers/` (see `workers/.env.example` for all env vars):

| Stage | Script(s) | Recommended Cadence |
|---|---|---|
| Collectors | `collector_pib.py`, `collector_karnataka.py`, `collector_rss.py` | Every 15 min |
| Classifier | `processor_classify.py` | Every 10 min (`:00, :10, ...`) |
| Summarizer | `processor_summarize.py` | Every 10 min (`:05, :15, ...`) |
| Notifier | `notifier.py` | Every 5 min |

On Render, **Cron Jobs** (not continuous Background Workers) are used for scheduled scripts. Set:
- **Root Directory:** `workers`
- **Build Command:** `pip install -r requirements.txt`
- **Start Command:** e.g. `python collector_pib.py && python collector_karnataka.py && python collector_rss.py`
- **Environment Variables:** `SUPABASE_URL`, `SUPABASE_SERVICE_KEY`, `GEMINI_API_KEY` (or `GROQ_API_KEY` + `CLASSIFIER_PROVIDER=groq`), `VAPID_PRIVATE_KEY`, `VAPID_PUBLIC_KEY`, `VAPID_EMAIL`.

> **Free alternative:** Deploy the workers to AWS EventBridge + Lambda with `infra/cloudformation.yaml` (see `workers/README.md`) or trigger them on a schedule via GitHub Actions.

## 5. Post-Deploy Verification

1. `GET https://<your-backend>.onrender.com/health` returns `{"status": "healthy", "service": "niyam-api"}`.
2. Open your frontend URL and verify there are no CORS or console errors.
3. Run the collectors, classifier, and summarizer once and confirm published cards appear on Home.
4. Set `VITE_VAPID_PUBLIC_KEY` (frontend) and `VAPID_*` (workers) if enabling Web Push notifications.
