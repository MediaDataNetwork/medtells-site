CREATE TABLE IF NOT EXISTS planner (
 id INTEGER PRIMARY KEY CHECK(id=1),
 revision INTEGER NOT NULL DEFAULT 0,
 body TEXT NOT NULL CHECK(json_valid(body)),
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT OR IGNORE INTO planner(id,body) VALUES (1,'{"campaigns":[],"performance":{}}');
