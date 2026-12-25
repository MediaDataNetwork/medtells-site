PRAGMA foreign_keys=ON;
CREATE TABLE customer_billing_accounts (
 org_id TEXT PRIMARY KEY REFERENCES organizations(id),
 provider_customer_id TEXT NOT NULL UNIQUE,
 provider_subscription_id TEXT UNIQUE,
 environment TEXT NOT NULL CHECK(environment='test'),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE customer_billing_events (
 event_id TEXT PRIMARY KEY,
 org_id TEXT NOT NULL REFERENCES organizations(id),
 event_type TEXT NOT NULL,
 provider_created INTEGER NOT NULL,
 received_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE customer_service_requests (
 id TEXT PRIMARY KEY,
 org_id TEXT NOT NULL REFERENCES organizations(id),
 requested_by TEXT NOT NULL,
 service_code TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'requested' CHECK(status IN ('requested','approved','implementing','delivered','cancelled')),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(org_id,requested_by) REFERENCES memberships(org_id,subject)
);
CREATE INDEX customer_service_org ON customer_service_requests(org_id,status);
