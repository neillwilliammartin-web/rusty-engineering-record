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
