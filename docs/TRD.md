# Niyam: Technical Requirements (TRD)

## Stack
| Part | Choice | Why |
|---|---|---|
| PWA | React, Vite, Tailwind, Framer Motion | Fast to build, smooth story transitions |
| API | Python, FastAPI | Reuses Python pipeline skills |
| Database | Supabase (Postgres + pgvector) | Managed Postgres with similarity search and Row Level Security |
| LLM | Groq-hosted model, name set in config | Fast; easy to swap |
| Jobs | AWS EventBridge + Lambda | Scheduled, no server to keep running |
| Push | Web Push with VAPID keys | Works without an app store |

## Functional requirements
- Collect from PIB, Karnataka government press releases and news RSS every 15 to 30 minutes.
- Remove duplicates by URL hash, then by embedding similarity.
- Classify region, interest, stage and affected profiles.
- Summarize in English and Kannada.
- Build each user's recap before their chosen time.

## Non-functional requirements
| Area | Requirement |
|---|---|
| Performance | API p95 under 500 ms; first screen under 3 s on 4G |
| Offline | Last recap readable offline |
| Security | HTTPS only, secrets in AWS Secrets Manager, rate limits, admin login with Supabase Auth and MFA |
| Privacy | No name or phone; user can delete their data |
| Reliability | A failing source must not stop the others |

## Supabase setup
- Enable the `vector` extension.
- Keep schema changes as SQL migrations in `supabase/migrations/`.
- Lambda connects through the shared pooler in transaction mode (port 6543), with SSL required, prepared statements off and a small client pool.
- Enable Row Level Security on every table. With no policies, the Supabase Data API denies access.
- The PWA calls only FastAPI. It never gets a database password or secret key.
- Use separate Supabase projects for development and production.

## Platform limits
- iPhone needs the PWA added to the Home Screen for push (iOS 16.4+).
- Share-to-app works on Android installed PWAs, not on iPhone.

## Testing
- Unit tests for stage logic and recap selection.
- An evaluation set of 30 hand-labelled rules, run after every prompt or model change.
