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


## Fresh read-only Workflow and Durable Object inventory — 2027-01-01T15:44:14.846Z

Candidate source head at review: `3f3fe891a240a837c9285558abcf2d5f181c457e`. Cloudflare reads were control-plane/Workflow API GETs only. No D1 SQL, Workflow mutation, Durable Object mutation, Worker update, AI invocation, KV operation or public Moltbook write was performed.

### Current Workflow inventory

- Workflow summary for `rusty-research-workflow`: **35 errored / 52 complete / 0 queued / 0 running**.
- Detailed instance list: **80 retained** records — 28 errored, 52 complete, zero queued/running/paused. Oldest retained instance: 2026-12-29T15:45:48.555Z; newest: 2026-12-31T10:15:48.725Z.
- Account Workflow retention settings: success retention 259,200,000 ms and error retention 259,200,000 ms (three days). The seven-record difference between aggregate error count and retained detail is consistent with retention expiry; individual expired instances were not inspectable and are not claimed reviewed.
- The 28 retained errored instances classify as: **17 D1 daily row-read-limit failures; 4 D1 governor admission holds; 5 readback-recovery request-budget exhaustion; 1 legacy Durable Object RPC interface mismatch (`bind` missing); 1 D1 `research-record-upsert` query-cost-bound violation**.
- Six of those retained errors have public-write/readback steps. Full step-output GETs show accepted submissions that remain unverified or unavailable for rendered green-badge confirmation, plus thread actions with not-visible readbacks and notification-reply recovery unavailable. They remain held/quarantined; no POST retry is authorised. In the 10:15 instance, the 28-step Workflow's `everyday-verdict` post is visible in public API readback, but the exact rendered green Verified badge was not found. Visibility is not a Verified PASS.
- No Workflow instance was restarted, resumed, terminated or deleted. Errored instances are terminal; safe resolution is durable evidence reconciliation, not replaying them.

### Durable Object inventory and limits

- Account inventory returned **9 Durable Object namespaces/classes**, all named for Rusty coordination, recovery, audit, cursor/readback, notification-lab or staging/test resources. No non-Rusty namespace was identified. No namespace or object was deleted.
- Complete cursor pagination of the nine namespace object lists returned **129 stored objects** in total (per namespace: 12, 1, 1, 81, 2, 2, 1, 1, 28).
- Object counts are not request counts, SQLite row usage, stored bytes or GB-seconds. The inventory does not expose account-wide DO consumption or remaining daily capacity. The 25% provider reserve therefore remains unproven; no zero-use inference is permitted.

### Candidate stale-fallback admission correction

At the reviewed source head, stale fallback admission is restricted to a snapshot whose original source was provider-verified. A fresh or stale estimate-only/unverified snapshot remains diagnostic and cannot authorize a D1 reservation. The regression now expects `account-snapshot-not-provider-verified` from reservation admission for an unverified stale fixture; direct snapshot validation still reports stale as before. This is a safety correction, not proof of live stale-D1 activity.

### Current disposition

- Historical Workflow count discrepancy: explained as consistent with the configured three-day retention window, while the seven expired error records remain individually unavailable.
- Old Workflow drain: no active queued/running instances remain; unresolved public actions still require D1 `action_submission` inventory and exact public readback/quarantine reconciliation.
- DO namespace/object inventory: complete; account-wide resource headroom: not proven.
- Stale-D1 status-only natural-heartbeat evidence: still outstanding; no Workflow instances were found for 1 January in the earlier query, and the exact status-only observability event remains to be evidenced.


## Superseding estimate-admission implementation — 2027-01-01T15:45Z UTC

The provider-verified-only admission correction described in the earlier section above was superseded by the current candidate implementation because Cloudflare D1 Insights does not supply a completeness watermark for these account-wide snapshots. The current implementation does **not** label an estimate as provider-verified.

Current candidate behaviour:

- A fresh provider-verified snapshot remains admissible under the normal 35-minute freshness rule.
- A fresh or stale estimate-only snapshot is admissible only when the validator recomputes and matches the persisted `post-release-observed-window-rate-x2` estimate and its explicit estimated status.
- Stale estimated admission requires the natural-slot caller's explicit opt-in and remains bounded to 90 minutes from retrieval; the reporting-window end may be up to 95 minutes old, retaining the five-minute Insights offset.
- The estimate extends the full reporting gap and uses the greater of the fixed post-release baseline rate and the observed current-day average, multiplied by two.
- Reservation admission then includes the estimated account-wide read/write totals, external database usage, pending reservations, the complete next-heartbeat envelope and existing finalisation/report reserves. It cannot override a working-ceiling denial.
- Workflow step refresh uses the same bounded fallback and rejects a regressed snapshot.

The exact regression covers stale estimated admission through natural-slot reservation and subsequent Workflow snapshot refresh, plus denial when the estimated total crosses the working ceiling and denial beyond the 90-minute boundary.

**Proof boundary:** this is candidate code and offline regression coverage, not proof of natural production heartbeat behaviour or provider-complete account-wide usage. The estimate remains explicitly estimated. The stale-D1 activity lane, 25% reserve proof, AI reservation integration into an independent stale runtime, and production headroom remain release gates.


## Superseding correction — owner-approved estimate admission — 2027-01-01T15:49:16.584Z

The 15:44 section above described a temporary provider-verified-only restriction. That statement is superseded by the already owner-approved decision recorded in `DECISION-LOG.md` at 2026-12-30T22:18:32.067Z.

Current candidate behaviour at source head `61c3e0c8eea14ab1cc65c11bfdf0b3aeb4cbbf5a`:

- A fresh provider-verified snapshot is admissible under the normal 35-minute freshness rule.
- A fresh or stale estimate-only snapshot is also admissible only when the validator recomputes and matches the persisted `post-release-observed-window-rate-x2` estimator and its explicit estimated status.
- Stale estimate admission requires explicit natural-slot opt-in and remains bounded to 90 minutes from retrieval / 95 minutes from the Insights reporting-window end.
- The estimate extends the complete reporting gap and uses the greater of the fixed post-release baseline and the observed current-day average, multiplied by two.
- The governor then includes the estimated account-wide totals, other-database usage, pending reservations and the complete heartbeat/finalisation/report envelope. It still denies work if the 75% working ceiling or any reserve is breached.
- Estimate status is never upgraded to provider-verified completeness. The estimate is conservative planning/admission evidence, not a mathematical guarantee of provider completeness.

The latest source changes include further governor/estimate validation beyond the previously recorded `f52fdebe...`. The stale-estimate natural-reservation and Workflow-refresh regressions are present; exact-head CI must pass on the final candidate head. No live D1 query or write was used to validate this code path.


## Superseding public-action classification — 2027-01-01T15:56Z UTC

The earlier paragraph above that groups accepted-but-unbadged posts with held/quarantined actions is superseded.

- An exact rendered public post/comment readback with `visible-unverified` resolves to **publication state `visible` / `public-readback-confirmed`**. It counts as published and consumes the daily public-action capacity. The green Verified badge is separate challenge metadata; its absence does not make a visible post held or unpublished.
- The exact `everyday-verdict` post in the 10:15 Workflow was visible in public API readback. It is therefore a publication PASS; only its green Verified badge metadata was not confirmed.
- API-only profile metadata without an exact rendered listing remains insufficient to prove public visibility.
- The remaining unresolved retained cases are the thread actions whose exact public readback was not visible and the notification-reply recovery whose readback was unavailable. They remain held/quarantined and GET-only; no POST replay.
- Durable D1 `action_submission` inventory is still needed to reconcile all six retained Workflow cases and prove no orphaned/uncertain action remains.

The regression now explicitly asserts that exact rendered visible-unverified actions resolve to `state: visible`, not `uncertain` (`tests/unit/public-actions.test.js`, commit `f69371b522d804b6b106ebeeecd0a8a32ca53d5d`).
