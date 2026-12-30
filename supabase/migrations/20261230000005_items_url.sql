-- items.url: canonical source article URL
-- RULES.md rule 1: no card without a source link.
-- Collectors store the article URL here; backend returns it in card/recap sources.

ALTER TABLE items ADD COLUMN IF NOT EXISTS url TEXT;

CREATE INDEX IF NOT EXISTS idx_items_url ON items(url);
