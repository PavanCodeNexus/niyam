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
- LLM workers default to Gemini when `GEMINI_API_KEY` is set, otherwise Groq (`CLASSIFIER_PROVIDER` overrides).

### Rule scope (classification)
- The classifier emits `rule_change` alongside `interest`. `rule_change` is true
  only when an item creates or changes a public obligation, right, fee, fine,
  deadline or scheme. Reports, achievements, sales figures, statistics,
  rankings, speeches, statements, event coverage, police operations, project
  approvals, exam schedules/postponements and school closure orders are
  non-rules. Non-rules use `general` by default, with `politics`, `sports`,
  `tech` and `entertainment` for their specific topics.
- `general` is the selectable catch-all topic for non-rule government news and
  replaces the old `politics` fallback. `politics` stays for elections, parties,
  Parliament/legislature proceedings, budgets and political statements.
- Exam date/schedule changes and school closures/holidays are not rules. They
  are server-assigned `interest = alerts`, `rule_change = false`, with
  `affected_profiles = ["student"]`, and publish directly (no admin review).
  Alerts are not a selectable user interest; the notifier automatically shows
  them to users with `profile = student`.
- `interest = rules` is only valid when `rule_change` is true. A guard in
  `normalize_classification` moves any output with `rule_change=false` and
  `interest=rules` to `general`, so contradictory model output cannot create a
  rule card.
- Topic precedence: an item primarily about tech, sports or entertainment keeps
  that topic even when it changes a rule, fee or scheme (for example
  entertainment tax, startup tax holiday, EV subsidy, film shooting
  permissions or a sports scholarship). `rules` covers cross-cutting public
  rules, obligations and schemes. Stage labels follow the text: a draft or
  policy released for comments is `reported` (not `proposed`), an explicitly
  proposed bill/proposal is `proposed`, a described/announced scheme or benefit
  is `announced`, and wording such as updated, revised, reduced, extended,
  simplified or changed maps to `changed`. Exam center/venue changes are not
  student alerts (alerts are only exam date/timing changes and school closures).
- The 30-case classification eval is labelled against this rubric and passes
  source context; `evals/test_classification.py` uses the configured provider.
- Scope is Central government + Karnataka for rules, plus world/international
  news as non-rule browse categories. The classifier emits `in_scope`; a
  deterministic guard catches obvious Mumbai/Noida/Delhi-local and other-state
  government stories. Out-of-scope items are marked `items.in_scope = false`
  and are never summarized into cards; the notifier also excludes any legacy
  card linked to an out-of-scope item.
- Only `rules` cards carry a lifecycle stage badge or rule track in the UI.
  Non-rule cards, including `alerts`, show only their interest label (alerts use
  a highlighted "Alerts" label badge) and never show a stage badge or rule track.
- Labelled rule-vs-non-rule/scope cases live in
  `evals/rule_scope_evaluation_set.json` (includes the KVIC sales-report case,
  student alerts and out-of-scope examples), with the live runner
  `evals/test_rule_scope.py` and unit tests in
  `workers/tests/test_classification.py`.

### Source names in recaps and card detail
- `sources[].name` in recap and card detail payloads is resolved from the
  `sources` table via the linked item's `source_id`
  (`backend/services/source_names.py`). It is the publication name, never the
  scraped item title.

## Notification logic
1. A timer runs every 5 minutes.
2. It finds users whose reading time is due and not yet sent today.
3. It picks up to 5 unseen in-scope items: student alerts (only for `profile = student`), then affected rules, then other rules, then cards matching the user's interests (`rules`, `general`, `politics`, `sports`, `tech`, `entertainment`).
4. It saves the recap and sends the push in the user's language (English/Kannada).

A unique key on (user, date) stops duplicate notifications. Expired push subscriptions (HTTP 404/410) are removed.

## Recap availability
Home and Story/Recap resolve the recap through `resolveCurrentRecap`
(`frontend/src/lib/recap.js`). If today's recap has no published cards yet, the
client falls back to the newest saved recap date that still hydrates published
cards, so the last recap stays readable until a new one is generated. A fallback
is cached under its own date key, never as "today", so the new recap replaces it
as soon as it arrives.

## Important news on Home
`GET /api/v1/cards/important` returns up to 5 published, in-scope cards not in
today's recap, newest first (`cards`, the personalised "All" feed). Rules are
always eligible, student alerts are included only for `profile = student`, and
other topics match the user's saved interests
(`backend/routes/cards.py`). The response also includes `by_category`: up to 5
cards per browse category (`politics`, `entertainment`, `sports`, `tech`,
`world`, `karnataka`, `bengaluru`, `ai`), newest first, excluding today's
recap; category tabs show all published cards in that category regardless of
saved interests, and alerts are excluded. Each card carries `news_categories`.
The Home list is supplementary: if the request fails, the section stays hidden
and the recap still loads.

## Data model
| Table | Main fields |
|---|---|
| users | id, token_hash, language, profile, read_time, push_subscription |
| interests | user_id, name (`rules`, `general`, `politics`, `sports`, `tech`, `entertainment`; `alerts` is server-assigned, not selectable) |
| sources | id, name, url, type, last_ok_at |
| items | id, source_id, url_hash, title, excerpt, published_at, embedding, in_scope, news_categories |
| cards | id, interest (`rules`, `general`, `politics`, `sports`, `tech`, `entertainment`, `alerts`), region, stage, affects, effective_date, status, news_categories |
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
  frontend/   # PWA
  backend/    # FastAPI
  workers/    # collector, processor, notifier
  infra/      # AWS setup
  supabase/   # SQL migrations and seed data
  database/   # schema/seed files
  evals/      # labelled rules and classification evals
  docs/
```
