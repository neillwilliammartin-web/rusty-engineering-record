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


## Post-change evidence — 2026-12-30T05:38:53Z UTC

- Restored `OFFICIAL_CRON` and logical slot validation/profile mapping to :15/:45.
- Restored `wrangler.production-live.jsonc` to :15/:45; staging was already :15/:45.
- Updated scheduled-handler fixtures and tests to use :15/:45 delivery times and deterministic IDs.
- Candidate source commit: `b6da6d40fcdfd7a8d5efe3dd0637c5216e8b0e0a`.
- Candidate config commit: `f460b797abdea4ad99cc24e1c8c473490eb72a74`.
- Candidate test commit: `e27d2523f58015eafe3c6da01a4b90148cf8f4df`.
- The separate account-wide poller remains on :10/:40; no poller or production schedule was changed.
- Exact-head CI rerun is pending. No live Worker Cron or Cloudflare configuration was modified.


Final fixture sweep — 2026-12-30T05:39:08Z UTC: one remaining `tick()` fixture at :10 was found after the first pass and corrected to :15. Test commit: `c6399bcdebbec5a75469810f75030df9e33c06ad`. Timestamp strings representing unrelated event data were intentionally left unchanged.
