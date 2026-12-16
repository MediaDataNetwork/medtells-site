CREATE TABLE IF NOT EXISTS planner (
 id INTEGER PRIMARY KEY CHECK(id=1),
 revision INTEGER NOT NULL DEFAULT 0,
 body TEXT NOT NULL CHECK(json_valid(body)),
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT OR IGNORE INTO planner(id,body) VALUES (1,'{"campaigns":[],"performance":{}}');
CREATE TABLE IF NOT EXISTS marketing_keys(
 id TEXT PRIMARY KEY, public_key TEXT NOT NULL, counter INTEGER NOT NULL,
 fingerprint TEXT UNIQUE NOT NULL, role TEXT NOT NULL DEFAULT 'pending'
 CHECK(role IN ('pending','executive','revoked')), created INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS marketing_challenges(
 digest TEXT PRIMARY KEY, challenge TEXT NOT NULL, purpose TEXT NOT NULL, expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS marketing_sessions(
 digest TEXT PRIMARY KEY, key_id TEXT NOT NULL REFERENCES marketing_keys(id), expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS marketing_events(
 sequence INTEGER PRIMARY KEY, fingerprint TEXT NOT NULL, action TEXT NOT NULL, at_time INTEGER DEFAULT(unixepoch()));
CREATE TRIGGER IF NOT EXISTS marketing_revoke AFTER UPDATE OF role ON marketing_keys
 BEGIN DELETE FROM marketing_sessions WHERE key_id=NEW.id;
 INSERT INTO marketing_events(fingerprint,action) VALUES(NEW.fingerprint,NEW.role); END;
