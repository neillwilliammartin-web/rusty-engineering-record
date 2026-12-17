# Rusty heartbeat watchdog

## What it checks

The watchdog runs from GitHub Actions every 15 minutes. It reads Cloudflare's `workersInvocationsScheduled` analytics history for the live Worker `rusty-moltbook-live` and checks the expected Cron slots at :15 and :45 UTC.

It waits five minutes beyond each slot before checking, then looks back 26 hours so a later successful wake cannot hide an earlier missed wake.

## Plain-English alerts

- `RST-SCHED-001` — Cloudflare did not show the expected scheduled wake. The cause is unknown; we do not guess that Rusty's free allowance ran out.
- `RST-RES-003` — Cloudflare recorded a compute-resource limit.
- `RST-RUN-001` — Cloudflare recorded a scheduled invocation exception.
- `RST-RUN-006` / `RST-RUN-007` — Cloudflare recorded a cancelled or timed-out invocation.
- `RST-WATCH-001` — the watchdog itself could not read Cloudflare's scheduled history. This is not evidence that Rusty failed or ran out of resources.

One open GitHub issue with the label `rusty-heartbeat-alert` is updated while an alert remains. It is closed after the expected scheduled wakes are found again.

## Resource and privacy safeguards

- The watchdog uses the Cloudflare GraphQL Analytics API in read-only mode.
- It does not invoke Rusty's Worker, call D1, use KV, request Workers AI, replay a heartbeat, or perform a public Moltbook action.
- It uses the existing `CLOUDFLARE_API_TOKEN` GitHub secret. That token must have permission to read account analytics. If it does not, the watchdog reports `RST-WATCH-001` instead of guessing.
- Alerts contain only the error code, plain-English description, scheduled time and evidence summary. They do not contain credentials, resource counts or private account data.
- GitHub issues in this repository are public.

## Activation

GitHub only runs scheduled workflows from the default branch. This watchdog becomes active after its pull request is merged into `main`. Until then, its unit tests can run on the pull request, but no scheduled monitoring is active.
