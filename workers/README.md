# Niyam Workers

Server-side pipeline that feeds Niyam. All workers use the Supabase service-role key
and load `workers/.env` automatically.

## Environment (`workers/.env`)

| Variable | Purpose |
|---|---|
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_ANON_KEY` | Public anon key |
| `SUPABASE_SERVICE_KEY` | Service-role key (server only, never ship to client) |
| `GROQ_API_KEY` | Groq API key (fallback when no Gemini key) |
| `GROQ_MODEL` | Groq model id (default `openai/gpt-oss-20b`) |
| `GEMINI_API_KEY` | Gemini API key (default LLM when set) |
| `GEMINI_MODEL` | Gemini model id (default `gemini-3.5-flash-lite`) |
| `CLASSIFIER_PROVIDER` | Optional override: `gemini` or `groq` (default: Gemini if key set) |
| `MAX_ITEMS_PER_RUN` | PIB Delhi items per run (default 15) |
| `MAX_KARNATAKA_ITEMS` | PIB Bengaluru items per run (default 10) |
| `MAX_RSS_ITEMS_PER_FEED` | RSS entries per feed per run (default 5) |
| `VAPID_PRIVATE_KEY`, `VAPID_EMAIL` | Web Push keys for the notifier (optional in dev) |
| `VAPID_PUBLIC_KEY` | Same public key as frontend `VITE_VAPID_PUBLIC_KEY` (kept here for reference) |
| `NOTIFIER_DRY_RUN=1` | Build/save recaps but never send pushes (local testing) |
| `NOTIFIER_FORCE_USER_ID` | Process one user regardless of read_time window (local testing) |

## Run order

```powershell
cd workers
python collector_pib.py          # PIB Delhi English releases -> items
python collector_karnataka.py    # PIB Bengaluru releases -> items
python collector_rss.py          # The Hindu / NDTV / Google News RSS -> items
python processor_classify.py     # Gemini (or Groq) classification (region, interest, stage, profiles)
python processor_summarize.py    # Gemini (or Groq) English + Kannada card text -> cards
python notifier.py               # Every 5 min: due users -> recap + Web Push
```

## Pipeline rules enforced

- Deduplication by SHA-256 of the article URL (`items.url_hash`); new items store `items.url`.
- LLM output is validated by Pydantic before saving; scraped text is treated as untrusted data.
- Non-official sources (RSS) can never move a card past stage `reported` (RULES.md rule 3).
- Rule cards (`interest='rules'`) are created `pending_review`; other news (including `general` and `alerts`) publishes directly.
- `rules` requires `rule_change=true` (creates/changes a public obligation, right, fee, fine, deadline or scheme). Reports, sales figures, achievements, statistics, event coverage and exam/closure schedules are non-rules; the normalizer downgrades `rule_change=false` + `interest=rules` to `general`.
- Topic precedence: items primarily about tech, sports or entertainment keep that topic even when they change a rule, fee or scheme (entertainment tax, startup tax holiday, EV subsidy, film permissions, sports scholarship); `rules` covers cross-cutting public obligations/rules/schemes.
- Stage cues: drafts/policies released for comments are `reported`; explicit proposals are `proposed`; described/announced schemes or benefits are `announced`; updated/revised/reduced/extended/simplified maps to `changed`.
- `general` is the selectable catch-all topic for non-rule government news; `politics` is only for elections, parties, Parliament/legislature proceedings, budgets and political statements.
- Exam date/schedule changes and school closures/holidays become `interest='alerts'`, `rule_change=false`, `affected_profiles=['student']`; alerts publish directly and are auto-shown to `profile='student'` users (never a selectable interest). Exam center/venue changes are not alerts; they are non-rule general news with stage `changed`.
- Scope is Central + Karnataka only. The classifier emits `in_scope`; obvious Mumbai/Noida/Delhi-local and other-state government stories are marked `in_scope=false`. Out-of-scope items are skipped by summarization and never become cards; `items.in_scope` records this (migration `20270101000006_add_general_alerts_scope.sql`).
- Browse categories: the classifier also emits `news_categories`, a multi-value taxonomy (`politics`, `entertainment`, `sports`, `tech`, `world`, `karnataka`, `bengaluru`, `ai`) stored on `items.news_categories` and copied to `cards.news_categories` by the summarizer. It is separate from `interest` (which drives recap selection and the rules/alerts pipeline); a card can belong to several categories. `world` is international/foreign news (non-rule, browse-only); rules remain Central + Karnataka only. Categories are populated by the classifier and backfilled deterministically from `interest`/`region`/text via `workers/shared/categories.py`; see migration `20270101000007_add_news_categories.sql`.
- A failing source is logged and does not stop the other collectors.
- Notifier picks up to 5 unseen in-scope cards: student alerts only for students, then affected rules, then other rules, then cards matching user interests.
- Push copy follows the user's language (English/Kannada); expired subscriptions (HTTP 404/410) are cleared.
- Run unit tests (notifier, classification guard, API interest validation, recap source names) with `python -m unittest discover -s workers/tests -p "test_*.py" -v` from the repo root.
- Run the live labelled rule-scope eval (18 cases: KVIC, rule/non-rule, student-alert and out-of-scope examples) with `python evals/test_rule_scope.py` from the repo root.
- Run the 30-case classification eval (region, interest, stage) with `python evals/test_classification.py` from the repo root; it passes the source name and uses the configured LLM provider. Labels follow the rubric above (including alerts for exam date changes and topic precedence).
- Gemini is used when `GEMINI_API_KEY` is set; set `CLASSIFIER_PROVIDER=groq` to use Groq instead.
- Free tiers limit requests; both providers retry with backoff on rate limits, and you can switch `GEMINI_MODEL`/`GROQ_MODEL` if one hits its cap.

## Deploying to AWS

`infra/cloudformation.yaml` provisions the EventBridge schedules and Lambda workers:

| Schedule | Lambda(s) | Cadence |
|---|---|---|
| `niyam-collector-15min` | `collector_pib`, `collector_karnataka`, `collector_rss` | every 15 minutes |
| `niyam-classifier-10min` | `processor_classify` | every 10 minutes (`:00, :10, ...`) |
| `niyam-summarizer-10min` | `processor_summarize` | every 10 minutes (`:05, :15, ...`) |
| `niyam-notifier-5min` | `notifier` | every 5 minutes (timed recap + Web Push) |

Package the workers for Lambda from `workers/`; the zip root must contain the
worker modules, `shared/`, and installed dependencies from
`workers/requirements.txt` (for example `pip install -r requirements.txt -t build`
on Linux/Lambda-compatible wheels, copy the worker `.py` files and `shared/` into
`build/`, then zip the contents of `build/` as `workers.zip`). Do not include
`.env` or tests.

```powershell
aws s3 cp workers.zip s3://<your-bucket>/workers.zip
aws cloudformation deploy `
  --template-file infra/cloudformation.yaml `
  --stack-name niyam-workers `
  --capabilities CAPABILITY_NAMED_IAM `
  --parameter-overrides `
    WorkersBucket=<your-bucket> `
    SupabaseUrl=<project-url> `
    SupabaseServiceKey=<service-role-key> `
    LlmProvider=gemini `
    GeminiApiKey=<gemini-key> `
    VapidPrivateKey=<vapid-private-key> `
    VapidEmail=mailto:<admin-email>
```

Provide `GroqApiKey` and set `LlmProvider=groq` to use Groq instead of Gemini.
After deploying, confirm the notifier schedule is enabled and that a real
browser subscription stored on a dev/test user receives a push.
