# MEDTells executive workspace

The Master report entry uses the existing owner sign-in. The extra short-lived cookie selects one fixed destination and grants no access. The protected Marketing Orchestrator also links to /executive. Only a live Master owner session can open it. Refreshing reads D1 again. Print from the browser for a local copy.

The report counts drafts, approvals, scheduled work, and items awaiting manual handling or review. Request counts cover current campaigns and may include repeat visits. Manual sales and revenue are not reconciled transactions. Missing data displays a dash.

## Google Drive

Apply executive.sql to the marketing D1 database and insert the owner-approved document ID under knowledge in executive_sources. Keep the value out of version control. If unavailable, the report opens a title search. The document opens at Google with the viewer’s own Google permissions. The Worker does not fetch, copy, index, or embed its contents.

## Gemini

Gemini web opens separately without a referrer or report payload. The report runs entirely on MEDTells infrastructure. No model or credential is needed for reporting.

The optional Vertex AI route accepts two fixed public tasks. It cannot accept reports or custom prompts. It is disabled by default. Do not enable it until the owner has authorized paid use and confirmed the designated existing project. No new billing account or API key is provisioned here.

For a separately authorized, time-limited pilot only, set a short-lived Google OAuth access token as the VERTEX_ACCESS_TOKEN Worker secret using an authorized project identity with billing status read and model invocation access. Set GEMINI_MODEL to an available Gemini model in the global region. GEMINI_PUBLIC_TASKS must explicitly equal approved. Each task checks the pinned project and active billing first. Remove the approval flag to disable access. Tokens expire. Persistent paid operation would require a managed identity with automatic renewal. Never commit credentials.

Run node executive.test.mjs, node owner-sso.test.mjs and node publishing.test.mjs with dependencies installed. Tests use in-memory data and simulated providers.

## Single report pilot

The protected /report-review page previews aggregate counts locally. No model is invoked on page load. The separate pilot route requires the exact flag GEMINI_REPORT_PILOT=one-reviewed-request and a short-lived VERTEX_ACCESS_TOKEN secret. Leave general public tasks disabled. Only activate after independently verifying active project billing and the current pricing against the approved ceiling. Never connect a billing account by default.

The optional reference requires a separate read-only DRIVE_READ_TOKEN secret for the approved source and APPROVED_KB_SHA256 matching the trimmed text/plain export. Do not set these for unreviewed documents. A changed file or changed preview blocks sending. No audience or campaign copy is included.

One model attempt is reserved in D1 before transmission, including ambiguous outcomes. Do not clear the reservation. Global Gemini 3.1 Flash-Lite uses a maximum of 8192 input bytes and 512 output tokens for one candidate with no tools. No Google Cloud account-wide spending limit is set. Remove pilot settings after testing.
