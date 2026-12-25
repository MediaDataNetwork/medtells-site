# MEDTells master production readiness

Baseline: 2026-12-25. Evidence-based release gates; no blanket certification.

| Gate | Required evidence | Status |
|---|---|---|
| Production verification | All current main workflows green; live deployment matches commit | Passed for verified publication workflow 51837357137 and TV catalog 51837357071, commit 2c031fbb801a7e5a8d2b4c070e609f3f4e19ef4e; other workflow coverage remains to be inventoried|
| Platform testing | Route inventory, desktop/mobile accessibility, button and API contract tests, synthetic end-to-end customer workflows | Partial |
| Security | Owner and customer isolation, negative authorization tests, secret review, data protection and privacy assessment | Pending |
| Intellectual property | Dependency notices, asset rights register, provider terms, trademark/patent counsel review | Preliminary marketing inventory only; see marketing-v2-ip-compliance.md |
| Commercial readiness | Sandbox onboarding, billing, cancellation, support and delivery tests; no real charges without approval | Pending |
| Marketing 2.0 | Complete isolated branch, functional tests, approval, rollback plan | In development |
| Disaster recovery | Encrypted backups, documented retention, isolated restore drill and measured RPO/RTO | Pending |

Never use live patient records in tests. No Vertex AI. No unauthorized expenditure, publication or destructive restoration. Preserve production until validated. Record evidence URLs, commit, date, scope and unresolved issues for each gate. Legal and clinical compliance require qualified review.
