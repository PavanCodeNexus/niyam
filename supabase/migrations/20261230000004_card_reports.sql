-- card_reports table: stores user-reported mistakes on cards
-- Referenced by POST /api/v1/cards/{id}/report (API.md)

CREATE TABLE card_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  card_id UUID NOT NULL REFERENCES cards(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  reason TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Every table gets Row Level Security in the same migration (RULES.md)
ALTER TABLE card_reports ENABLE ROW LEVEL SECURITY;

-- No public policies: only the API (service role) reads/writes.
-- RLS enabled with no policies means the Supabase Data API denies access.

CREATE INDEX idx_card_reports_card ON card_reports(card_id);
