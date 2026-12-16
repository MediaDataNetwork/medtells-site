# Private marketing workspace

The public GitHub Pages planner is local only. The separate Worker serves the same assets on its own origin and keeps shared data in one D1 document with revision checks. Every allowed executive can read and replace all five brands. Approval labels never send content. No clinical or sensitive records.

1. From this folder in a private checkout, copy wrangler.example.jsonc to a local wrangler.jsonc. Never commit the local configuration. Use Wrangler 4 in the intended Cloudflare account. Create a dedicated medtells-marketing-db or confirm the existing database is dedicated and empty. Enter its ID and apply schema.sql with wrangler d1 execute medtells-marketing-db --remote --file=schema.sql.
2. Deploy with wrangler deploy. With no Access settings the Worker denies every request. Enable Cloudflare Access on this Worker for individually allowed executive email addresses only. Verify the application audience and team issuer.
3. Set ACCESS_ISSUER (https://TEAM.cloudflareaccess.com with no trailing slash), ACCESS_AUD and EXECUTIVE_EMAILS (comma separated) via Wrangler secret put or the Worker dashboard. Keep run_worker_first enabled. Never serve the D1 API from GitHub Pages.
4. Verify anonymous, unauthorized and signed-in sessions against / and /api/planner. Test cross-device save and stale-write rejection using synthetic data. After acceptance add the verified private Worker link alongside the local planner on the staff landing page. Public and private data never sync automatically. Export a backup before replacing data.
