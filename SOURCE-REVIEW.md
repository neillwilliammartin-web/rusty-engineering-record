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


## Isolated scheduled-path correction — 2026-12-10

Review found the isolated entrypoint did not export a scheduled handler even though its Wrangler config declared Cron triggers. This would have made a deployment unsuitable for scheduled CPU validation. The entrypoint now wires `createScheduledHandler` through `createWorker` and the D1-only `readOperationModePreflight`, while creating the runtime with the isolated fake AI binding and outbound-fetch blocker. Public actions remain disabled.

A regression test calls the isolated scheduled entrypoint with an off-mode D1 marker and proves it returns `stay-off` with zero runtime steps and zero public writes. Latest GitHub Actions run [48572339753](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48572339753) passed:
- **689 tests passed, 0 failed, 0 skipped**.
- Production dry-run passed (725.48 KiB / 176.03 KiB gzip).
- Isolated dry-run passed (733.62 KiB / 178.09 KiB gzip); isolated D1, TEST_KV and public-actions=false were confirmed.
- No deployment occurred.

The candidate is now eligible for the next isolated-only deployment gate, subject to owner adding the `CLOUDFLARE_API_TOKEN` Actions secret and approving the manual workflow. It is not ready for live deployment. Actual scheduled CPU behaviour still requires deployment and Cloudflare telemetry.
