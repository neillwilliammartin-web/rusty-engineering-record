# Migration 0013 post-apply verification repair — pre-change audit

- timestamp_utc: 2026-12-31T03:46:25.673Z
- event_type: investigation decision / pre-patch audit
- production migration workflow: run 52895917887, attempt 1, dispatched by the repository owner on 2026-12-31T03:43:25Z.
- reviewed source commit: cb8d021a37207ac9932770f5f981008bd37be7d3.
- target: production D1 database rusty-balls-v1-live (7d3e71bd-77c5-4840-9e72-f38686a900b6).

## Confirmed evidence

- The manual workflow's account-wide reserve preflight passed. It reported 327,567 rows read and 13,501 written in the returned daily usage window, with a conservative five-minute tail estimate of 7,483 reads and 309 writes. Projected migration totals were 377,042 reads and 16,446 writes, below the protected 3,750,000 read / 75,000 write working ceilings.
- The preflight confirmed migration 0012 was recorded and migration 0013 was not recorded before application.
- Wrangler explicitly reported that migration 0013 was applied successfully to the named production D1 database.
- The following final verification step then exited 1. The available runner log does not identify which jq predicate failed and does not print the returned readback payload. Therefore the exact cause of the verification failure is not yet established.
- The migration was applied; do not rerun the migration workflow. Its preflight is intentionally designed to refuse an already-recorded migration.
- Local SQLite reproduction confirms the migration SQL creates the intended partial index and that the indexed query plan names that index. This is offline evidence only, not production readback.

## Decision and safety boundary

- Repair verification in repository code only. Add a separate manual-only, read-only verification workflow and a deterministic parser with explicit failure reasons.
- The new workflow must not contain Wrangler migration commands, SQL writes, Worker deployment, Workflow dispatch to production runtime, or Moltbook actions.
- No new production D1 query is authorised by this engineering change. A fresh explicit owner approval is required before dispatching the new read-only verifier.
- Keep PR #1611 draft/open/unmerged/undeployed. Do not merge, deploy, or rerun migration 0013.
- Preserve £0, Cloudflare Free, Gemma 4 26B, and all existing safety gates.

## Validation plan

- Add fixture-driven tests for the migration ledger, index name, exact stored SQL definition, query-plan index usage, malformed responses, and fail-closed behaviour.
- Add workflow-policy tests proving manual-only owner gating and proving the verifier has read-only SQL only.
- Run the targeted tests and exact-head source CI. Offline tests do not substitute for production verification.
