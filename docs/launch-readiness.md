# MEDTells pre-launch gate — 2026-12-04

Approved scope for an informational preview only, pending owner release decision. No clinical records, child cloud accounts, covert location monitoring, or payment processing. This is engineering documentation, not legal approval.

| Gate | Evidence / acceptance criteria |
|---|---|
| Adult registration | Select and configure separate customer identity provider, verified email, session expiry, account recovery, revocation, role checks. Existing administrator identity is not customer registration. |
| Family link | Adult-authorized, expiring single-use invite; per-family isolation, explicit acceptance, revocation, audit and deletion. No real child data before consent review. |
| Remote settings | Server-authorized parent roles and versioned settings. Test cross-family denial, unauthorized writes, stale/revoked sessions and device offline behavior. Local PIN is not secure authentication. |
| Mobile enrollment | Written provider approval of $9.99 price, data allotment, network, fees, compatible devices, renewal/cancellation, checkout and test purchase/refund. No charge until approved. |
| Privacy | Counsel review COPPA applicability, parental consent, state privacy and applicable HIPAA/FTC breach rules; data inventory, retention/deletion, vendor contracts and incident response. |
| Master Controller | Separate staff-only readiness dashboard; role-based permissions and no raw child data. |
| Navigation | Run scripts/audit_site.py, live route/redirect checks, manual links and keyboard focus. |
| PWA | Test iOS Safari, Android Chrome, desktop, offline reload, screen-reader, reduced motion, update and cache behavior. |
| Support | Verify inbox, ticket acknowledgement, sender identity, SPF/DKIM/DMARC, delivery and retry using authorized test messages. |
| Analytics | No child profiling, location, cross-site identifiers or sensitive form logging. Use aggregate metrics after privacy review; validate attribution with provider. |
| TV rights | Record asset and source, copyright owner, license, territory, term, captions, synthetic voice/image rights and permission to stream. External official links are not retransmission permission. |
| Recovery | Preserve pre-launch Git reference; export D1 to approved restricted storage; document recovery objectives; restore into isolated test environment and verify. No customer data in public Git. |

## External dependencies
Cloudflare runtime and secret access; chosen customer identity provider; GreenBridge commercial approval and checkout; counsel approval; verified email provider; media rights documentation. Do not mark these passed from source changes alone.
