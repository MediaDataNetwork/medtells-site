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

Changes to a key's role invalidate its sessions. Verify access after deployment using a synthetic draft on two devices. Do not store patient records, passwords or mailing lists. Draft approval alone is a planning label. Exports are unencrypted. Keep them private.

## Scheduled publishing

Apply publishing.sql in the marketing D1 database after schema.sql. Run node test.mjs before releasing. The five-minute Worker cron scans at most ten due jobs per tick, plus expiry and manual reminders. Never store access credentials in the repository, logs, planner, exports or browser. Only approved executive passkeys can operate the queue. Platform authorization is separate. There is no credential collection page or automatic token refresh.

### Connect one account at a time

Use the protected marketing Worker's Settings, Runtime variables and secrets, Add, Secret. Save one JSON secret for each approved business and channel. Use SOCIAL_ followed by the number, an underscore, then FACEBOOK, INSTAGRAM, LINKEDIN or YOUTUBE. For example SOCIAL_2_FACEBOOK belongs exclusively to GreenBridge Mobile. Assign exactly one destination per brand and channel. Check the account ID against the provider before enabling any posts.

| Number | Business |
| --- | --- |
| 0 | MEDTells |
| 1 | GIGANZO |
| 2 | GreenBridge Mobile |
| 3 | StevenCoryell.com |
| 4 | Media Data Network |

| Channel | Secret JSON format and required authorization |
| --- | --- |
| Facebook | {"id":"PAGE_NUMBER","token":"PAGE_ACCESS_TOKEN"} with pages_manage_posts and required Page permissions for text posts |
| LinkedIn | {"id":"urn:li:organization:NUMBER","token":"ACCESS_TOKEN","version":"202611"} with organization posting rights, or authorized person URN and member posting rights |
| Instagram | {"id":"IG_PROFESSIONAL_NUMBER","mediaHost":"media.example.org","token":"ACCESS_TOKEN"} for Instagram Graph via Facebook Login with instagram_content_publish and linked Page permissions |
| YouTube | {"id":"CHANNEL_ID","mediaHost":"media.example.org","token":"ACCESS_TOKEN"} with youtube.upload and youtube.readonly for channel verification and upload |

Use official provider-issued access tokens with minimum scopes and approved application access. Replace expired tokens before delivery. Short-lived credentials may require rotation just before a scheduled post. A configured ID is not proof of current publishing rights. Verify with an authorized pilot per destination. YouTube project review can restrict uploads to private visibility. Check processing, audience and privacy in YouTube Studio. Use LinkedIn's currently supported API version.

For Instagram and YouTube, host an immutable JPEG or MP4 on a trusted, dedicated public HTTPS host you control. Use the lowercase 64-character SHA-256 digest of the exact file as its filename, followed by .jpg or .mp4. Maximum 24 MiB, no redirects, HTTPS default port, no query string, correct Content-Type and Content-Length required. Do not use confidential content. Instagram fetches the public URL independently, so prevent replacements at the host. YouTube uploads use the approved campaign title and body. For other networks the title is an internal label.

### Operation

Set the separate Worker secret DELIVERY_ENABLED to yes only after authorization. All other values disable automatic dispatch. Keep this secret out of wrangler.jsonc. Disable it to block new automated sends. Running requests cannot be recalled. Credentials and this switch are never returned by the API. Sign in, choose the business, save a campaign for Monday, Wednesday or Friday, approve its content, review the account and time, then explicitly authorize the individual public post. A campaign does not repeat. Use a new campaign for each placement. A local approval, import or scheduled ChatGPT draft cannot send a post.

Dates use America/Los_Angeles, including daylight saving. Pick a 5-minute slot at least one minute and at most 90 days ahead. Refresh the queue for current results. Cancel before dispatch. Editing, deleting or revoking a saved campaign cancels waiting jobs. Revoking the approving passkey also cancels its waiting jobs. Scheduled items over 30 minutes late expire. Blocked or expired jobs require fresh scheduling. Accepted indicates an upload receipt only. Review means the outcome is uncertain. Check the destination directly, then create a new draft only if no post exists. Sending older than 15 minutes moves to Review. No blind retries. Each scheduled delivery keeps an approval snapshot and audit history, separate from local JSON backups. The dashboard shows up to 500 entries, prioritizing active items.

TikTok is a manual reminder with caption copying. Create and post the video in the official app and mark it complete. Email and X use manual export. No content is sent from these three channels by this scheduler.


## Central customer commercial lifecycle

Use the existing Master Controller owner session to open Customer administration.
Create a company and issue its one-time enrollment invitation. After the owner
registers a device passkey, the company can select any of the ten existing service
categories in My services. Service orders are scoped to that company. Finance
must issue the real invoice in the existing Stripe account and provide its
hosted invoice link and reference; no Stripe calls or charges are made here.
Open the company's Service orders & fulfillment panel to record the issued
invoice, verify payment or authorized contractual terms, confirm provisioning,
and record completed delivery. The reference fields are for non-sensitive
business references, not patient data, access tokens or credentials.

New companies are subject to the marketing entitlement: activation enables
their private campaign, Drive-reference and manual delivery desk; suspension
or cancellation denies these APIs. Existing companies keep their existing
marketing access. For the other nine categories, activation and delivery are
operator-confirmed external fulfillment records, not automatic provisioning
or proof that partner systems are operational. Revoke access at the relevant
partner before recording suspension. Marking an invoice approved does not
automatically collect funds; cancellation does not issue a refund. The existing
company-wide suspension still invalidates customer sessions.

The idempotent customer-commercial-schema.sql must be applied on the existing
medtells-marketing-db before deploying the Worker. It was applied through the
account-owner D1 console (schema version 3 and both new tables verified). The
Worker deployment credential intentionally lacks D1 import permission. Subsequent
releases deploy the existing Worker without schema writes, and the live sign-in
page fails closed if the migration is absent. No existing rows are copied or
altered; no additional storage, secrets, or billing are required.
The synthetic acceptance tests never contact Stripe or external partners,
publish posts or use real customer data. Live anonymous smoke tests verify
the sign-in UI, service API boundaries, and WebAuthn challenge contracts;
physical passkey enrollment and an actual paid invoice are separate acceptance
activities.
