-- Add the general fallback/news interest, student alerts, and an explicit
-- out-of-scope marker for collected items (Central + Karnataka only).
--
-- general: selectable catch-all for non-rule government news (replaces the
--          old politics fallback; politics remains for political news).
-- alerts:  server-assigned student alerts (exam date changes, school closures).
--          Not a user-selectable interest and never a rule card.
-- in_scope: false marks items whose main subject is another state/city or
--           otherwise outside Central + Karnataka scope; they are skipped by
--           summarization and never become cards.

ALTER TABLE interests DROP CONSTRAINT IF EXISTS interests_name_check;
ALTER TABLE interests ADD CONSTRAINT interests_name_check
  CHECK (name IN ('rules', 'general', 'politics', 'sports', 'tech', 'entertainment'));

ALTER TABLE items DROP CONSTRAINT IF EXISTS items_interest_check;
ALTER TABLE items ADD CONSTRAINT items_interest_check
  CHECK (interest IN ('rules', 'general', 'politics', 'sports', 'tech', 'entertainment', 'alerts'));

ALTER TABLE items
  ADD COLUMN IF NOT EXISTS in_scope BOOLEAN NOT NULL DEFAULT true;

CREATE INDEX IF NOT EXISTS idx_items_in_scope ON items(in_scope);

ALTER TABLE cards DROP CONSTRAINT IF EXISTS cards_interest_check;
ALTER TABLE cards ADD CONSTRAINT cards_interest_check
  CHECK (interest IN ('rules', 'general', 'politics', 'sports', 'tech', 'entertainment', 'alerts'));
