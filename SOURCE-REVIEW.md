# Rusty source review notes

This branch integrates the recovered source candidate for review; it is not a production deployment.

## Validation evidence

- Source tree recovered from the persistent Rusty Vercel workspace.
- Offline source suite last run before publishing: 688 passed, 0 failed, 0 skipped.
- Production and isolated Wrangler dry-run builds succeeded.
- Candidate configs declare the deployed two-per-hour Cron cadence `15,45 * * * *`.
- Isolated config uses the isolated D1 database and TEST_KV namespace, a zero-UUID test identity, and public actions disabled.

## Release boundaries

- No live Worker deployment or production D1/KV mutation was performed during source recovery.
- The production config targets the live D1 database and has public actions enabled. It must not be used for isolated testing.
- Only the isolated config may be deployed for the next validation stage.
- The 10 ms Worker CPU gate, real full-day AI usage, integrated 24-hour runtime replay, verification audit, and writing-route coverage remain open.
- The isolated deployment workflow requires the owner to add a suitably scoped `CLOUDFLARE_API_TOKEN` Actions secret.
