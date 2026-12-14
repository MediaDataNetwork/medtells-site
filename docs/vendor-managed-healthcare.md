# MEDTells vendor-managed healthcare operating standard
Effective development policy: 2026-12-14. Proposed operating model; legal and operational review remains outstanding.
MEDTells provides nonclinical software, business administration, education and public navigation. Clinical functionality and PHI are to remain directly in the provider's or approved vendor's own environment. No claim of HIPAA exemption, certification or vendor compliance is made.
## Mandatory release gates
- No MEDTells service may create, receive, maintain, transmit or access PHI on behalf of a covered entity or business associate without a separate approved architecture and applicable agreements. Encrypted PHI, indirect identifiers, metadata, patient tokens and patient-specific status are not exceptions.
- No patient identity or clinical credentials, EHR proxies, patient-level callbacks, clinical API/AI processing, health record uploads, patient messaging, clinical forms, patient-specific appointment or invoice records, or PHI in Git, logs, analytics, support tickets, email, browser storage or caches. Existing demonstrations use fictitious inputs only; do not delete existing user data without an authorized retention and remediation decision.
- Direct handoff only to verified vendor-controlled HTTPS portal via a static allowlisted URL without query, fragment, patient identity, credentials, referral IDs or tracking. No iframe, reverse proxy, shared patient SSO, or return callback through MEDTells. Use noreferrer/noopener and no-referrer; do not send vendor traffic through MEDTells analytics.
- Vendor approval requires documented ownership, privacy/security review, data flow, applicable provider/vendor BAA and roles, confirmation of permitted compensation, signed scope, incident responsibilities, and counsel review. No portal is approved merely because its vendor is listed.
- MEDTells administrative support is business-only; never request screenshots or access to clinical systems. Escalate accidental PHI to designated privacy lead; restrict access and follow approved incident/retention process without forwarding or copying.
- Public forms, child/family local data, analytics, logs, network traces, support, billing, partner integrations and authenticated environments must be tested with synthetic data before release. Check COPPA, applicable consumer health and state privacy laws independently.
- If actual operations require PHI or a covered function, halt that launch and assess MEDTells' own HIPAA obligations. Vendor compliance is not transferable.
## References
https://www.hhs.gov/hipaa/for-professionals/faq/is-software-vendor-business-associate/index.html
https://www.hhs.gov/hipaa/for-professionals/privacy/guidance/business-associates/index.html
## Release status
Nonclinical public content may continue. Existing public interactive tools require separate review; clinical launch remains blocked. No vendor portal or executed agreement has been verified in this change.