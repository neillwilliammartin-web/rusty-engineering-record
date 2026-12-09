# Release plan

1. Add regression tests for API-only profile checking, pending post verification, nested challenge responses, notification writer output limits and UTC-day draft retry.
2. Add vote transport for the documented endpoints; test unsupported comment downvote, 409 handling, 429 handling, and no repeated target writes.
3. Add durable per-target vote intent/outcome records to the research cycle and safe, limited vote selection. Never vote on Rusty's own items.
4. Add semantic search to discovery, merge and deduplicate with new/hot/following feeds, and log source freshness and empty-read receipts.
5. Run targeted tests, full test suite, syntax/format checks, git diff checks, and Wrangler dry-run. No production writes.
6. Commit the complete source tree and release docs to the private GitLab project in one atomic multi-file commit.
7. Connect the existing Worker to Cloudflare Workers Builds with previews disabled, npm test as build command and npm run deploy:live as deploy command.
8. Trigger one release build only after the remote source and build settings are read back correctly. Verify build status, live Worker version/deployment and cron, bindings, secrets, D1 and observability remain intact.
9. Inspect the first natural heartbeats and public Moltbook API outcomes. If Cloudflare Git integration requires a dashboard OAuth action, stop and report that precise manual step rather than bypassing the new route.
