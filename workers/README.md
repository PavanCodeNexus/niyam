# Niyam Workers

Server-side pipeline that feeds Niyam. All workers use the Supabase service-role key
and load `workers/.env` automatically.

## Environment (`workers/.env`)

| Variable | Purpose |
|---|---|
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_ANON_KEY` | Public anon key |
| `SUPABASE_SERVICE_KEY` | Service-role key (server only, never ship to client) |
| `GROQ_API_KEY` | Groq API key for LLM classification/summarization |
| `GROQ_MODEL` | Groq model id (default `openai/gpt-oss-20b`) |
| `MAX_ITEMS_PER_RUN` | PIB Delhi items per run (default 15) |
| `MAX_KARNATAKA_ITEMS` | PIB Bengaluru items per run (default 10) |
| `MAX_RSS_ITEMS_PER_FEED` | RSS entries per feed per run (default 5) |
| `VAPID_PRIVATE_KEY`, `VAPID_EMAIL` | Web Push keys for the notifier (optional in dev) |
| `NOTIFIER_DRY_RUN=1` | Build/save recaps but never send pushes (local testing) |
| `NOTIFIER_FORCE_USER_ID` | Process one user regardless of read_time window (local testing) |

## Run order

```powershell
cd workers
python collector_pib.py          # PIB Delhi English releases -> items
python collector_karnataka.py    # PIB Bengaluru releases -> items
python collector_rss.py          # The Hindu / NDTV / Google News RSS -> items
python processor_classify.py     # Groq classification (region, interest, stage, profiles)
python processor_summarize.py    # Groq English + Kannada card text -> cards
python notifier.py               # Every 5 min: due users -> recap + Web Push
```

## Pipeline rules enforced

- Deduplication by SHA-256 of the article URL (`items.url_hash`); new items store `items.url`.
- LLM output is validated by Pydantic before saving; scraped text is treated as untrusted data.
- Non-official sources (RSS) can never move a card past stage `reported` (RULES.md rule 3).
- Rule cards (`interest='rules'`) are created `pending_review`; other news publishes directly.
- A failing source is logged and does not stop the other collectors.
- Notifier picks up to 5 unseen cards: affected rules, then other rules, then user interests.
- Groq free tier limits requests per day per model; switch `GROQ_MODEL` if one hits its cap.
