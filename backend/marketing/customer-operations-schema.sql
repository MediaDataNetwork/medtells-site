-- Additive customer operations migration. Media stays in the customer's own Google Drive.
CREATE TABLE IF NOT EXISTS customer_drive_assets (
 tenant_id TEXT NOT NULL REFERENCES customer_tenants(id), id TEXT NOT NULL, drive_id TEXT NOT NULL,
 name TEXT NOT NULL, kind TEXT NOT NULL CHECK(kind IN ('video','image','document','other')),
 created INTEGER NOT NULL DEFAULT(unixepoch()), actor TEXT NOT NULL,
 PRIMARY KEY(tenant_id,id), UNIQUE(tenant_id,drive_id)
);
CREATE TABLE IF NOT EXISTS customer_campaign_media (
 tenant_id TEXT NOT NULL, campaign_id TEXT NOT NULL, asset_id TEXT NOT NULL,
 PRIMARY KEY(tenant_id,campaign_id),
 FOREIGN KEY(tenant_id,campaign_id) REFERENCES customer_campaigns(tenant_id,id),
 FOREIGN KEY(tenant_id,asset_id) REFERENCES customer_drive_assets(tenant_id,id)
);
CREATE TABLE IF NOT EXISTS customer_manual_deliveries (
 tenant_id TEXT NOT NULL, id TEXT NOT NULL, campaign_id TEXT NOT NULL, campaign_revision INTEGER NOT NULL,
 title TEXT NOT NULL, channel TEXT NOT NULL, scheduled INTEGER NOT NULL, state TEXT NOT NULL DEFAULT 'planned' CHECK(state IN ('planned','reported','cancelled')),
 actor TEXT NOT NULL, created INTEGER NOT NULL DEFAULT(unixepoch()), reported INTEGER, receipt TEXT,
 PRIMARY KEY(tenant_id,id),
 FOREIGN KEY(tenant_id,campaign_id) REFERENCES customer_campaigns(tenant_id,id)
);
CREATE UNIQUE INDEX IF NOT EXISTS customer_manual_one_active ON customer_manual_deliveries(tenant_id,campaign_id,campaign_revision) WHERE state!='cancelled';
CREATE INDEX IF NOT EXISTS customer_manual_calendar ON customer_manual_deliveries(tenant_id,scheduled);
INSERT OR IGNORE INTO customer_schema_version(version) VALUES(2);
