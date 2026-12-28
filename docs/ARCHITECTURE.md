# Niyam: Architecture

```mermaid
flowchart TD
  S[PIB, Karnataka releases, RSS] --> C[Collector Lambda]
  C --> D[(Supabase Postgres + pgvector)]
  D --> P[AI processor Lambda]
  P --> D
  P --> R[Admin review]
  R --> D
  E[EventBridge timer] --> N[Recap and push Lambda]
  N --> D
  N --> W[Web Push service]
  W --> A[PWA]
  A <--> API[FastAPI]
  API <--> D
```

## Pipeline
`collected -> deduplicated -> classified -> summarized -> review -> published`

- Rule items need review before publishing.
- Other news publishes as headline, short summary and link.

## Notification logic
1. A timer runs every 5 minutes.
2. It finds users whose reading time is due and not yet sent today.
3. It picks up to 5 unseen items: affected rules first, then other rules, then interests.
4. It saves the recap and sends the push.

A unique key on (user, date) stops duplicate notifications.

## Data model
| Table | Main fields |
|---|---|
| users | id, token_hash, language, profile, read_time, push_subscription |
| interests | user_id, name |
| sources | id, name, url, type, last_ok_at |
| items | id, source_id, url_hash, title, excerpt, published_at, embedding |
| cards | id, interest, region, stage, affects, effective_date, status |
| card_text | card_id, language, headline, summary, action |
| card_sources | card_id, item_id |
| card_history | card_id, old_stage, new_stage, changed_at |
| recaps | id, user_id, date, card_ids, opened_at, completed_at |

## Database access
- Only the API and workers read or write the database.
- Row Level Security is on for all tables, with no public policies.

## Folder structure
```
niyam/
  web/        # PWA
  api/        # FastAPI
  workers/    # collector, processor, notifier
  infra/      # AWS setup
  supabase/   # SQL migrations and seed data
  evals/      # labelled rules
  docs/
```
