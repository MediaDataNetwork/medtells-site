# MEDTells executive marketing workspace

Deploy this directory with Wrangler using Node 24 and the checked-in configuration. Install with npm ci and test with node test.mjs. Apply schema.sql only to medtells-marketing-db. The public planner remains browser-only. The Worker serves the private planner on a separate origin with its own MEDTells passkeys. The Master Controller is a navigation entry point. No employee session is implicitly trusted.

## Owner approval

Only enroll on the production marketing Worker from a trusted device. Request executive access, verify user presence on the device and compare the entire public request fingerprint directly with the owner. A pending registration never grants access. Never approve by recency, email claim or name. Only after owner verification, run this parameterized operation in the dedicated database using the exact 32 hexadecimal character request ID in place of the placeholder.

```sql
UPDATE marketing_keys SET role='executive' WHERE fingerprint='REPLACE_WITH_VERIFIED_FINGERPRINT' AND role='pending' AND created>unixepoch()-86400 RETURNING fingerprint;
```

Check exactly one result. Sign in with the approved passkey. Each executive has full read and write permission across all five brands. Registration expires after one day. Sessions last one hour. For loss or replacement, revoke the old entry and reverify the new request separately.

```sql
UPDATE marketing_keys SET role='revoked' WHERE fingerprint='REPLACE_WITH_VERIFIED_FINGERPRINT' RETURNING fingerprint;
```

Changes to a key's role invalidate its sessions. Verify access after deployment using a synthetic draft on two devices. Do not store patient records, passwords or mailing lists. No campaigns are sent. An approval is a planning label. Exports are unencrypted. Keep them private.
