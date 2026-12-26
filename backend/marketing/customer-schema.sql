-- Additive, idempotent migration. Never copies or changes executive data.
CREATE TABLE IF NOT EXISTS customer_tenants (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','suspended')), created INTEGER NOT NULL DEFAULT(unixepoch())
);
CREATE TABLE IF NOT EXISTS customer_members (
  id TEXT PRIMARY KEY, tenant_id TEXT NOT NULL REFERENCES customer_tenants(id), name TEXT NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('owner','editor','viewer')), status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','suspended')), created INTEGER NOT NULL DEFAULT(unixepoch()),
  UNIQUE(tenant_id,id)
);
CREATE TABLE IF NOT EXISTS customer_keys (
  id TEXT PRIMARY KEY, member_id TEXT NOT NULL REFERENCES customer_members(id), public_key TEXT NOT NULL, counter INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS customer_invites (
  digest TEXT PRIMARY KEY, tenant_id TEXT NOT NULL REFERENCES customer_tenants(id),
  role TEXT NOT NULL CHECK(role IN ('owner','editor','viewer')), expires INTEGER NOT NULL, consumed_member TEXT, created INTEGER NOT NULL DEFAULT(unixepoch())
);
CREATE INDEX IF NOT EXISTS customer_invites_tenant ON customer_invites(tenant_id,expires);
CREATE TABLE IF NOT EXISTS customer_challenges (
  digest TEXT PRIMARY KEY, challenge TEXT NOT NULL, purpose TEXT NOT NULL CHECK(purpose IN ('register','login')), invite_digest TEXT REFERENCES customer_invites(digest), expires INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS customer_sessions (
  digest TEXT PRIMARY KEY, member_id TEXT NOT NULL REFERENCES customer_members(id), expires INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS customer_sessions_member ON customer_sessions(member_id,expires);
CREATE TABLE IF NOT EXISTS customer_campaigns (
  tenant_id TEXT NOT NULL REFERENCES customer_tenants(id), id TEXT NOT NULL, title TEXT NOT NULL, content TEXT NOT NULL,
  channel TEXT NOT NULL, planned_date TEXT NOT NULL, state TEXT NOT NULL DEFAULT 'draft' CHECK(state IN ('draft','ready','archived')),
  revision INTEGER NOT NULL DEFAULT 1, created INTEGER NOT NULL DEFAULT(unixepoch()), updated INTEGER NOT NULL DEFAULT(unixepoch()), PRIMARY KEY(tenant_id,id)
);
CREATE INDEX IF NOT EXISTS customer_campaigns_tenant ON customer_campaigns(tenant_id,updated DESC);
CREATE TABLE IF NOT EXISTS customer_audit (
  event_id INTEGER PRIMARY KEY, tenant_id TEXT NOT NULL REFERENCES customer_tenants(id),
  actor TEXT NOT NULL, action TEXT NOT NULL, target TEXT, created INTEGER NOT NULL DEFAULT(unixepoch())
);
CREATE INDEX IF NOT EXISTS customer_audit_tenant ON customer_audit(tenant_id,event_id DESC);
CREATE TABLE IF NOT EXISTS customer_schema_version (version INTEGER PRIMARY KEY);
INSERT OR IGNORE INTO customer_schema_version(version) VALUES(1);
