CREATE TABLE IF NOT EXISTS deliveries (
 id TEXT PRIMARY KEY, campaign TEXT NOT NULL, brand INTEGER NOT NULL, channel TEXT NOT NULL,
 target TEXT NOT NULL, snapshot TEXT NOT NULL, media TEXT NOT NULL, due INTEGER NOT NULL,
 owner TEXT NOT NULL, state TEXT NOT NULL, receipt TEXT, updated INTEGER NOT NULL DEFAULT(unixepoch())
);
CREATE INDEX IF NOT EXISTS dispatch_due ON deliveries(state,due);
CREATE UNIQUE INDEX IF NOT EXISTS dispatch_one ON deliveries(campaign) WHERE state IN ('Scheduled','Sending','Review','Accepted','Posted','Manual','Completed');
CREATE TRIGGER IF NOT EXISTS dispatch_change AFTER UPDATE OF body ON planner BEGIN
 UPDATE deliveries SET state='Cancelled',updated=unixepoch() WHERE state IN ('Scheduled','Manual') AND NOT EXISTS(
 SELECT 1 FROM json_each(NEW.body,'$.campaigns') c WHERE json_extract(c.value,'$.id')=campaign AND c.value=snapshot);
END;
CREATE TRIGGER IF NOT EXISTS dispatch_revoke AFTER UPDATE OF role ON marketing_keys WHEN NEW.role!='executive' BEGIN
 UPDATE deliveries SET state='Cancelled',updated=unixepoch() WHERE owner=NEW.fingerprint AND state IN ('Scheduled','Manual');
END;
CREATE TRIGGER IF NOT EXISTS dispatch_create AFTER INSERT ON deliveries BEGIN
 INSERT INTO marketing_events(fingerprint,action) VALUES(NEW.owner,'approved '||NEW.id); END;
CREATE TRIGGER IF NOT EXISTS dispatch_audit AFTER UPDATE OF state ON deliveries BEGIN
 INSERT INTO marketing_events(fingerprint,action) VALUES(NEW.owner,NEW.state||' '||NEW.id); END;
