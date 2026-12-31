# Rusty current handover — 2026-12-31T09:06:04.750Z UTC

## Current checkpoint

## 2026-12-31T09:06:04.750Z UTC — exact 05:15 pre-Workflow deferral proven; PR #1669 under validation

- Current production release branch head: `98d7b6bac1dac1e2b925f815ca38f1560597c704` (PR #1668 merge).
- PR #1668 fixed the exact D1 governor initialisation step classifier. Its merge-head Source CI run 52935483600 and first-pass writing run 52935483636 both passed. The controlled release run 52935483598 failed only at the final Workflow CPU evidence check.
- The 05:15 UTC Cron was not missing: natural Worker invocation completed successfully at 7 ms CPU. Cloudflare Workers Observability independently returned one exact event for Worker version `d9035d8e-8cb4-4d2d-844d-a649979ecad5`: status `d1-budget-deferred`, reason `d1-account-usage-snapshot-stale`, error `RST-RES-006`, zero Workflow steps and zero public writes. Exact Workflow instance lookup for `rusty-online-20261231051500000` returned HTTP 404 / `workflows.api.error.instance.not_found`. Full evidence: `docs/evidence/2026-12-31-exact-pre-workflow-d1-deferral.md`.
- PR #1669 is the sole open runtime/release-verifier candidate: branch `fix/rusty-preworkflow-deferral-release-gate-20261231`, exact head `8b648c28bc4fc55d015d8c0f13c0b46b8fb1459e`, base `rusty-production-release-20261211` at `98d7b6bac1dac1e2b925f815ca38f1560597c704`. It records one immutable exact deferral and tests that every other missing Workflow remains a hard blocker; missing CPU stays unavailable, never PASS.
- Exact-head CI is queued, not passed: Source CI 52936568105; fast PR feedback 52936568127; offline CPU profile 52936568121; first-pass writing 52936568110. PR #1669 is open, mergeable and unmerged.
- Production remains Worker version `d9035d8e-8cb4-4d2d-844d-a649979ecad5`, deployment `e24e2c24-3acb-4c27-9d25-7e2dafcdeaf7`, 100% traffic; Cron remains `15,45 * * * *`. Workflow `rusty-research-workflow` remains version `da65d955-0d89-409b-89d5-fac30d2faa50`, with 87 complete, 53 errored, zero queued/running/paused/waiting/unknown. No deployment has occurred for PR #1668 or #1669.
- The old 04:03 handover's “fresh explicit approval required” sentence is superseded by the standing owner authority in `AGENTS.md` (recorded 2026-12-23T23:20:27Z), which authorises safe investigation, implementation, testing, merge and deployment without repeated per-release approval. User also explicitly instructed “Investigate fix test and deploy”. No further approval prompt is needed for a routine safe release.
- Safety remains unchanged: £0 / Cloudflare Free, Gemma 4 26B, public-only, unchanged limits/reserves/Cron/bindings/secrets, no synthetic heartbeat/challenge replay/blind public retry/manual restart/pause, no D1 writes/migrations, and manual owner-triggered emergency rollback only.
- Next: wait for all four exact-head checks on `8b648c28...`; resolve any failures on the same candidate; only merge when every required gate passes. Then allow the normal controlled release workflow to deploy and independently verify exact Worker version/source/bundle, 100% traffic, Workflow resource and unchanged Cron. Natural heartbeat and rendered public-item acceptance remain separate after deployment.

---

## Resume instruction

Continue from PR #1669 and its exact head. Do not reopen old PRs, create a parallel candidate, run a synthetic heartbeat, change production resources or claim release success before Cloudflare read-back.
