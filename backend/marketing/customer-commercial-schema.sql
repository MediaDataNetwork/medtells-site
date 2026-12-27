-- Additive migration for the existing private customer database. Existing tenants
-- retain their current marketing access; only newly provisioned companies are managed.
CREATE TABLE IF NOT EXISTS customer_commercial_tenants (
  tenant_id TEXT PRIMARY KEY REFERENCES customer_tenants(id)
);
CREATE TABLE IF NOT EXISTS customer_service_orders (
  tenant_id TEXT NOT NULL REFERENCES customer_tenants(id),
  service TEXT NOT NULL CHECK(service IN ('healthcare','autism','nonprofit','broadcast','marketing','digital','workflow','education','integration','workforce')),
  state TEXT NOT NULL DEFAULT 'requested' CHECK(state IN ('requested','invoiced','approved','active','delivered','suspended','cancelled')),
  invoice_ref TEXT, invoice_url TEXT, approval_ref TEXT, activation_ref TEXT, delivery_ref TEXT, suspension_ref TEXT,
  revision INTEGER NOT NULL DEFAULT 1 CHECK(revision>0),
  created INTEGER NOT NULL DEFAULT(unixepoch()), updated INTEGER NOT NULL DEFAULT(unixepoch()),
  PRIMARY KEY(tenant_id,service)
);
INSERT OR IGNORE INTO customer_schema_version(version) VALUES(3);
