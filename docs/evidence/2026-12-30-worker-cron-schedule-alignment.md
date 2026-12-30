# Worker Cron schedule alignment

**Pre-change audit:** 2026-12-30T05:38:02Z UTC  
**Candidate:** PR #1611, exact CI head `4ba09683e3789d6d208c82c5a685da43f67c93b7`  
**Scope:** Candidate-only code/config/test correction. No live Worker schedule, Cloudflare resource, GitHub scheduled poller, production D1, heartbeat or public action changed.

## Evidence read

- Production-release branch/default `wrangler.production-live.jsonc`: natural Worker Cron `15,45 * * * *`.
- `wrangler.production-stage.jsonc`: natural Worker Cron `15,45 * * * *`.
- `.github/workflows/deploy-live-release.yml` embedded release verifier: both staging and live configs must preserve `15,45 * * * *`; stage verification also checks `cron == "15,45 * * * *"`.
- `src/worker/scheduled-handler.js`: candidate had changed `OFFICIAL_CRON` and payload slot validation to `:10/:40`.
- `tests/worker/scheduled-handler.test.js`: fixture and tests mixed `:10/:40` event times with `:15/:45` deterministic IDs.
- PR #1611 description and poller evidence: the account-wide poller runs at `:10/:40`, five minutes before the natural Worker slots at `:15/:45`.

## Finding

The candidate accidentally changed the production Worker Cron to the poller's `:10/:40` schedule. This conflicts with the unchanged production release verifier, staging config and the documented five-minute poller lead. It also causes the scheduled-handler tests and offline CPU workflow to fail before exercising the intended candidate.

## Planned correction

Restore the Worker Cron and logical heartbeat slots to `:15/:45`; keep the separate account-wide poller at `:10/:40`. Align `OFFICIAL_CRON`, slot validation, profile mapping, production-live Wrangler config and test fixtures. Do not change the poller schedule or release workflow policy.

## Safety

This is a source/config correction inside the draft PR only. No production Cron setting or scheduled workflow was changed.
