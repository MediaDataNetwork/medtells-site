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
