-- All tables from ARCHITECTURE.md data model
-- Row Level Security enabled on every table (TRD.md §33)

-- users table
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  token_hash TEXT NOT NULL UNIQUE,
  language TEXT NOT NULL DEFAULT 'en',
  profile TEXT, -- 'rider', 'student', 'rural', null if unset
  read_time TIME NOT NULL DEFAULT '08:00', -- IST time zone
  push_subscription JSONB, -- Web Push subscription object
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- Policy: users can only read/update their own data
CREATE POLICY "users_own_data" ON users
  FOR ALL USING (auth.uid()::text = id::text);

-- interests table
CREATE TABLE interests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (name IN ('rules', 'politics', 'sports', 'tech', 'entertainment')),
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, name)
);

ALTER TABLE interests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "interests_own_data" ON interests
  FOR ALL USING (auth.uid()::text = user_id::text);

-- sources table
CREATE TABLE sources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  url TEXT NOT NULL UNIQUE,
  type TEXT NOT NULL CHECK (type IN ('pib', 'karnataka_release', 'rss', 'gazette')),
  last_ok_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE sources ENABLE ROW LEVEL SECURITY;

CREATE POLICY "sources_read" ON sources
  FOR SELECT USING (true);

-- items table (collected raw items)
CREATE TABLE items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_id UUID NOT NULL REFERENCES sources(id) ON DELETE CASCADE,
  url_hash TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  excerpt TEXT,
  published_at TIMESTAMPTZ NOT NULL,
  embedding vector(768),
  region TEXT CHECK (region IN ('central', 'karnataka')),
  interest TEXT CHECK (interest IN ('rules', 'politics', 'sports', 'tech', 'entertainment')),
  stage TEXT CHECK (stage IN ('reported', 'announced', 'proposed', 'passed', 'notified', 'in_force', 'changed', 'withdrawn')),
  affected_profiles TEXT[], -- e.g. ['rider', 'student']
  affects_you_reason TEXT,
  fetched_at TIMESTAMPTZ DEFAULT now(),
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "items_read" ON items
  FOR SELECT USING (true);

CREATE INDEX idx_items_url_hash ON items(url_hash);
CREATE INDEX idx_items_region ON items(region);
CREATE INDEX idx_items_interest ON items(interest);
CREATE INDEX idx_items_stage ON items(stage);
CREATE INDEX idx_items_embedding ON items USING ivfflat (embedding vector_cosine_ops)
  WITH (lists = 100);

-- cards table (classified and summarized cards)
CREATE TABLE cards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  interest TEXT NOT NULL CHECK (interest IN ('rules', 'politics', 'sports', 'tech', 'entertainment')),
  region TEXT NOT NULL CHECK (region IN ('central', 'karnataka')),
  stage TEXT NOT NULL CHECK (stage IN ('reported', 'announced', 'proposed', 'passed', 'notified', 'in_force', 'changed', 'withdrawn')),
  affects TEXT CHECK (affects IN ('yes', 'no', 'maybe')),
  effective_date DATE,
  status TEXT NOT NULL DEFAULT 'pending_review' CHECK (status IN ('pending_review', 'proposed', 'published', 'withdrawn', 'rejected')),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE cards ENABLE ROW LEVEL SECURITY;

CREATE POLICY "cards_read_published" ON cards
  FOR SELECT USING (status = 'published');

CREATE INDEX idx_cards_stage ON cards(stage);
CREATE INDEX idx_cards_interest ON cards(interest);
CREATE INDEX idx_cards_region ON cards(region);
CREATE INDEX idx_cards_status ON cards(status);

-- card_text table (multilingual headline, summary, action)
CREATE TABLE card_text (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  card_id UUID NOT NULL REFERENCES cards(id) ON DELETE CASCADE,
  language TEXT NOT NULL CHECK (language IN ('en', 'kn')),
  headline TEXT NOT NULL,
  summary TEXT NOT NULL,
  action TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(card_id, language)
);

ALTER TABLE card_text ENABLE ROW LEVEL SECURITY;

CREATE POLICY "card_text_read_published" ON card_text
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM cards WHERE cards.id = card_text.card_id AND cards.status = 'published')
  );

-- card_sources table (link cards to items)
CREATE TABLE card_sources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  card_id UUID NOT NULL REFERENCES cards(id) ON DELETE CASCADE,
  item_id UUID NOT NULL REFERENCES items(id) ON DELETE CASCADE,
  UNIQUE(card_id, item_id)
);

ALTER TABLE card_sources ENABLE ROW LEVEL SECURITY;

CREATE POLICY "card_sources_read" ON card_sources
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM cards WHERE cards.id = card_sources.card_id AND cards.status = 'published')
  );

-- card_history table (track stage changes for audit)
CREATE TABLE card_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  card_id UUID NOT NULL REFERENCES cards(id) ON DELETE CASCADE,
  old_stage TEXT,
  new_stage TEXT,
  changed_at TIMESTAMPTZ DEFAULT now(),
  changed_by TEXT
);

ALTER TABLE card_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "card_history_read" ON card_history
  FOR SELECT USING (true);

CREATE INDEX idx_card_history_card ON card_history(card_id);

-- recaps table (per-user daily recap)
CREATE TABLE recaps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  card_ids UUID[] NOT NULL DEFAULT '{}',
  opened_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, date)
);

ALTER TABLE recaps ENABLE ROW LEVEL SECURITY;

CREATE POLICY "recaps_own_data" ON recaps
  FOR ALL USING (auth.uid()::text = user_id::text);

CREATE INDEX idx_recaps_user_date ON recaps(user_id, date);

-- Updated at trigger for cards
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_cards_updated_at BEFORE UPDATE ON cards
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
