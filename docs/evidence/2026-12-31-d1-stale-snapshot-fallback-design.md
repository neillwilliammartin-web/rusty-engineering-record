# D1 stale-snapshot fallback and status-only heartbeat — design evidence

**Decision recorded:** 2026-12-31T10:03:10.271Z UTC in `DECISION-LOG.md` on `main`.
**Candidate base:** `84e9c9de8041a45dc81d41e65ebcdeef0fb1793f` on `rusty-production-release-20261211`.

## Why this exists

The account-wide D1 reconciliation job is scheduled every 30 minutes, but GitHub Actions scheduling can be delayed. A natural Worker heartbeat can therefore find the newest available snapshot older than the normal 35-minute freshness limit. The current handler stops before creating the durable Workflow, even when a conservative account-wide estimate could still leave enough headroom.

## Fallback rule

- Keep the existing 35-minute normal freshness limit.
- Permit the newest persisted snapshot as a fallback only up to 90 minutes after retrieval. The reporting-window end may be up to five minutes older, matching the Insights offset.
- Recheck schema, counters, exact UTC window, retrieval/window ordering, monotonicity and the existing explicit estimate fields. Missing, malformed, regressed, incomplete or over-age snapshots remain rejected.
- Extend the conservative estimate horizon to cover the full gap from the Insights window end to the current evaluation time, with the existing observed-rate maximum and x2 multiplier. Persisted estimates are still validated against their original retrieval-time calculation before the live fallback estimate is recomputed.
- Keep all account-wide D1 databases in the totals. The primary/other-database split is diagnostic only; it is not a split between people. No additional allowance is invented for other account users, but other databases' measured consumption is never discarded.

## Safety rules unchanged

- The 25% Cloudflare Free reserve and 75% working ceilings remain unchanged.
- Local primary usage, other-database usage, in-flight/unknown reservations, poller overhead, per-step limits, minimum work/finalization/settlement reserves and monotonicity checks remain in force.
- A stale fallback is still an estimate, never provider-verified completeness.
- D1 work is admitted only if the complete reservation leaves the required headroom. No stale snapshot can override a budget denial.
- If the snapshot cannot safely admit D1 work, the scheduled Worker emits a status-only record for the natural slot. It does not create a Workflow, claim research completed, or perform public actions. The existing one-send, no-retry, content-free PostHog summary is reused; no additional request is introduced.
- No schema migration, production D1/KV operation, synthetic heartbeat, manual Workflow dispatch, public Moltbook action, Cron/binding/secret/model change or production experiment is part of this candidate.

## Offline acceptance coverage

Tests cover normal freshness, explicit fallback opt-in, full-gap tail growth, exact 90-minute boundary, expiry, regression rejection, account-wide other-database usage, reservation metadata, Workflow snapshot refresh and truthful status-only behaviour. Exact-head CI remains the authority for test results; this document does not claim tests have passed.


## Live production review — 2027-01-01T15:29:47Z UTC

Read-only Cloudflare API evidence on 1 January found no Workflow instances for the UTC day through 15:28:53Z, and no queued or running instances. The production Worker invocation analytics nevertheless show natural Cron invocations through 15:15Z, each with one subrequest. This is consistent with preflight returning before Workflow creation, but does not by itself prove that a durable status-only report was emitted. The exact status-only event still needs Worker Observability log evidence.

The 31 December Workflow history exposes two distinct causes:
- 09:15, 08:15, 06:45 and 05:45 were safely held by the account-wide D1 governor; settlement succeeded and no ordinary work was admitted.
- 10:15 reached 28 durable steps and then failed because deployed `research-record-upsert` reserved 1 read while provider metadata reported 2 reads / 4 writes. The candidate source now reserves 2 reads / 7 writes and has a regression test. This closes the known candidate cost-bound defect, not live production proof.

The Workflow summary currently reports 35 errored / 52 complete and zero queued/running. The API status-filter endpoint returns 28 errored instances. The 7-instance discrepancy is unresolved; do not claim exhaustive Workflow inventory/drain until reconciled. No instance was restarted, terminated or deleted.

At 2027-01-01T15:26:57Z, account-wide D1 Insights reports 123 reads / 15 writes for `rusty-balls-v1-live`, 712 / 52 for `rustybollocks-live-candidate-test`, 5,255 / 0 for `rusty-release-restore-scratch`, and 577 / 0 for `rusty-isolated-clean-test-20261210`. These are current reported usage totals, not a balance or completeness watermark.

**Decision:** retain the 35-minute normal freshness and 90-minute explicitly opted-in fallback limits. The stale fallback remains a candidate-only design until natural production heartbeats prove the correct path. No live D1 SQL, Worker/Workflow mutation, migration, deployment, AI invocation or public Moltbook action occurred.
