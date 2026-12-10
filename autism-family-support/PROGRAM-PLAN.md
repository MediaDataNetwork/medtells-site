# MEDTells Autism Family Support Fund — proposed launch plan

Status: development preview only. No donations, grant applications or disbursements are accepted. Ladies Turn Global is a proposed partner, not a confirmed fiscal sponsor. No claim of charitable status or deductibility.

## Governance before launch
1. Confirm legal recipient, exact legal name/EIN, IRS eligibility, state solicitation registrations and applicable requirements for online fundraising. Confirm board authorization and written fiscal sponsorship or other appropriate agreement. The charity must retain discretion and control over charitable funds.
2. Approve a restricted program budget, objective eligibility criteria, independent review committee, conflicts policy and awards process. MEDTells is a for-profit service provider, not the charitable donation recipient. No exclusive purchasing requirement; related-party transactions require independent fair-value review and written approval.
3. Define an open charitable class of autistic individuals and families with documented financial or access needs. Set award limits, review intervals, renewal criteria, privacy and retention policies, appeals and safeguarding. No earmarking for named individuals.
4. Approve donor-facing legal disclosures, refund policy, cancellation controls, donation receipts, accounting and aggregate impact reporting.

## Platform modules (future authenticated backend)
- Donor checkout: $14 recurring default; other monthly and one-time amounts. Charity-owned hosted checkout, verified webhooks, idempotent event ledger, cancellations, refunds, receipts. No commercial order or entitlement creation.
- Family support: consent-based confidential intake, minimum necessary data, eligibility verification, case ID, requested assistance, award decision, renewal, appeals. Never gather clinical records in public forms or expose identities to donors.
- Service catalog: eligible approved providers, cost and category, documented benefit, independent purchase authorization; allow external providers.
- Fund accounting: separate restricted-fund ledger, actual cleared donations net of refunds, fees and reserves, awards committed, disbursements paid, reconciliation and audit. Keep donor and family records access-separated; no automatic transfer to MEDTells.
- Monthly grant administration: approved term, capped amount, verified provider invoices or documented reimbursements, dual approval before disbursement, proof of service and renewal review. Never promise funding beyond cleared available funds.
- Impact dashboard: publish only aggregate, privacy-reviewed figures, distinguishing gifts, fees, approved grants, actual disbursements and families supported. Suppress small groups where identification is possible.

## Suggested flow
Donor -> approved nonprofit payment service -> restricted ledger -> independently approved award -> invoice or reimbursement -> disbursement -> reconciled impact report.
Family -> confidential intake -> eligibility review -> award -> eligible services -> periodic review.

## Launch gate
Until written agreement, charity verification, privacy/security review, approved payment destination and end-to-end acceptance tests are complete, donation buttons and intake remain disabled. No Stripe changes or production Worker changes are needed for this web preview.
