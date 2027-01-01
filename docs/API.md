# Niyam: API

Base path: `/api/v1`. JSON only. Users send `Authorization: Bearer <device_token>`. Admin routes use a Supabase Auth token with an admin role.

Clients use this API only, not the Supabase Data API.

Selectable user interests are `rules`, `general`, `politics`, `sports`, `tech`
and `entertainment`. `alerts` is server-assigned for students (exam date
changes and school closures) and is rejected if sent in `interests`. Card
payloads may return `interest` as `general` or `alerts`; alerts never carry a
stage badge in the UI.

| Method | Path | Purpose |
|---|---|---|
| POST | /users | Create anonymous user, returns token |
| GET / PATCH / DELETE | /users/me | Read, update or delete own data |
| PUT | /users/me/push-subscription | Save Web Push subscription |
| GET | /recaps/today | Today's cards |
| POST | /recaps/{id}/events | Record opened or completed |
| GET | /cards/important | Extra published cards for Home (not in today's recap) |
| GET | /cards/{id} | Card, sources and history |
| POST | /cards/{id}/report | Report a mistake |
| POST | /forward-check | Phase 2: check a message |
| GET | /admin/queue | Cards waiting for review |
| PATCH | /admin/cards/{id} | Approve, edit or reject |

## Examples
`POST /users`
```json
{"language": "kn", "interests": ["rules", "sports"], "profile": ["rider"], "read_time": "22:00"}
```

`GET /recaps/today` returns the user's saved recap for the current IST date.
When no recap has been generated yet it returns `{"id": "", "date": "<today>",
"cards": []}`; the client keeps showing the latest saved recap until a new one
is generated. Sample data:
```json
{
  "id": "rec_123",
  "date": "2026-12-28",
  "cards": [{
    "id": "card_9",
    "stage": "proposed",
    "headline": "Licence penalty points proposed",
    "affects_you": "yes",
    "reason": "You ride a two-wheeler",
    "sources": [{"name": "Example source", "url": "https://example.com"}]
  }]
}
```

`GET /cards/important` returns up to 5 published, in-scope cards that are not
in today's recap, newest first. Rules are always eligible, student alerts are
included only for `profile = student`, and other cards match the user's saved
interests. Each card uses the same shape as a card in `GET /recaps/today`.
```json
{
  "cards": [{
    "id": "card_9",
    "interest": "rules",
    "region": "central",
    "stage": "proposed",
    "headline": "Licence penalty points proposed",
    "summary": "Short summary",
    "affects_you": "yes",
    "reason": "You ride a two-wheeler",
    "sources": [{"name": "Example source", "url": "https://example.com"}]
  }]
}
```

## Errors
`{"error": {"code": "invalid_time", "message": "read_time must be HH:MM"}}`

Status codes: 400 bad input, 401 no token, 403 not admin, 404 not found, 429 too many requests.
