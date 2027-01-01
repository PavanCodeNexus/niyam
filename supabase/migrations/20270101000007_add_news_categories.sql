-- Multi-value browse categories for Home's Important news tabs.
--
-- news_categories is separate from interest (which drives recap selection and
-- the rules/alerts pipeline): a card can belong to several categories, e.g.
-- a Karnataka politics story is both "politics" and "karnataka", and an AI
-- policy story can be both "tech" and "ai". Values are lowercase and validated
-- by the workers before saving; the check constraint rejects unknown tags.

ALTER TABLE items
  ADD COLUMN IF NOT EXISTS news_categories TEXT[] NOT NULL DEFAULT '{}';

ALTER TABLE cards
  ADD COLUMN IF NOT EXISTS news_categories TEXT[] NOT NULL DEFAULT '{}';

ALTER TABLE items DROP CONSTRAINT IF EXISTS items_news_categories_check;
ALTER TABLE items ADD CONSTRAINT items_news_categories_check
  CHECK (
    news_categories <@ ARRAY[
      'politics', 'entertainment', 'sports', 'tech',
      'world', 'karnataka', 'bengaluru', 'ai'
    ]::TEXT[]
  );

ALTER TABLE cards DROP CONSTRAINT IF EXISTS cards_news_categories_check;
ALTER TABLE cards ADD CONSTRAINT cards_news_categories_check
  CHECK (
    news_categories <@ ARRAY[
      'politics', 'entertainment', 'sports', 'tech',
      'world', 'karnataka', 'bengaluru', 'ai'
    ]::TEXT[]
  );

CREATE INDEX IF NOT EXISTS idx_items_news_categories
  ON items USING GIN (news_categories);

CREATE INDEX IF NOT EXISTS idx_cards_news_categories
  ON cards USING GIN (news_categories);
