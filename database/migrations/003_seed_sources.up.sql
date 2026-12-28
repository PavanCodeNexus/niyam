-- Seed initial sources for collectors

INSERT INTO sources (id, name, url, type, last_ok_at) VALUES
  ('00000000-0000-0000-0000-000000000001', 'Press Information Bureau (PIB)', 'https://pib.gov.in/PressReleasePage.aspx', 'pib', NULL),
  ('00000000-0000-0000-0000-000000000002', 'Karnataka Government Press Releases', 'https://www.karnataka.gov.in/', 'karnataka_release', NULL),
  ('00000000-0000-0000-0000-000000000003', 'News RSS - Traffic', 'https://example.com/rss/traffic', 'rss', NULL),
  ('00000000-0000-0000-0000-000000000004', 'Karnataka Gazette', 'https://egazette.karnataka.gov.in/', 'gazette', NULL)
ON CONFLICT (url) DO NOTHING;
