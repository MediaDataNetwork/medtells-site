-- Optional owner-only pointer. Never store credentials or document contents here.
CREATE TABLE IF NOT EXISTS executive_sources (
  name TEXT PRIMARY KEY CHECK(name='knowledge'),
  document_id TEXT NOT NULL CHECK(length(document_id) BETWEEN 20 AND 100 AND document_id NOT GLOB '*[^A-Za-z0-9_-]*')
);
