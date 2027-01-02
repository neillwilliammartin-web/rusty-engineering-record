# 2027-01-01 post-CI D1 / AI / Durable Object blocker checkpoint

**Observed at:** 2027-01-01T18:21:10Z  
**Candidate:** PR #1675, `feat/d1-query-cost-observability-20261231`  
**Exact validated head before this documentation checkpoint:** `00dc15d8b600abfc894c0f76aa343d7251d12ed1`  
**State:** draft, open, unmerged, undeployed. Production release remains 39%.

## Exact-head CI

All five required workflows completed successfully on the exact head:

- Rusty source CI: run 53179148320, attempt 2 — success.
- Rusty fast PR feedback: run 53179148374 — success.
- Offline verification regression checks: run 53179148227 — success.
- First-pass writing regression: run 53179148290 — success.
- Rusty candidate offline CPU profile: run 53179148304 — success.

The Source CI job `test-and-dry-run` completed with success and no failed steps. This closes the current exact-head CI checkpoint only.

## D1 activity lane — source inspection

The current offline Activity-Control state machine already has bounded action manifests, heartbeat lease state, action claims/results, community reservations, notification persistence/cursors and the isolated submission protocol. The D1 community seed adapter now validates pending/uncertain community reservation ownership and public-action usage-reservation ownership against the linked job, intent, submission and outcome lifecycle.

Still not demonstrated as a complete migration/import lane:

1. One complete, bounded, fingerprinted D1 snapshot covering every required source ledger and cursor.
2. A deterministic cross-ledger reconciliation report with source row counts, imported counts, unresolved counts, duplicates, orphans and content hashes.
3. Full notification inbox/page inventory and linked-job import parity.
4. Discovery schedules, candidate queues and joined-conversation cursor lifecycle.
5. A D1-free runtime factory and natural stale-D1 status-only proof.
6. One atomic shared authority for daily caps, heartbeat lease, pacing, claims, community reservations and submission start across normal and stale paths.

The existing `readD1CommunityReservationSeed` is a read-only community/public-action reservation component, not proof of a complete D1-to-DO import.

## AI reservation authority — source inspection

The offline AI ledger enforces a 10,000 daily Neuron ceiling, 6,748 working ceiling, 189 invocation ceiling and configured bucket/parent limits. The adapter has no D1 fallback and validates durable reservation/settlement RPC responses.

Production remains deliberately closed: `RustyActivityControl.seedAiAllowance` throws `account-wide-durable-object-budget-unverified`, and the production state-machine budget-grant verifier is hard-coded to reject. Do not relax either gate until the same authoritative budget grant and atomic reservation authority cover normal and stale public activity, and full Rusty-only provider usage attribution is proven.

## Account-wide Durable Object headroom

The latest recorded current dimension is SQLite storage: 47,702,016 bytes (about 45.49 MiB, 0.89% of 5 GiB). Current account-wide daily request, duration/GB-seconds, SQLite rows-read and rows-written evidence is still absent after 2026-12-08. Analytics absence is not zero usage and does not prove a complete billing watermark.

No production headroom grant can be issued. Preserve the 25% provider reserve. Keep the budget verifier closed until there is a defensible complete account-wide signal or a conservative envelope that accounts for other namespaces and all four missing/current usage dimensions.

## Next implementation sequence

1. Build a pure offline D1 snapshot manifest and reconciliation verifier. It must reject missing/duplicate ledger sections, partial pagination, inconsistent counts, orphaned owner links, unresolved submissions/reservations and fingerprint mismatch. Use fixture repositories only.
2. Add fixtures for notifications, page cursors, discovery state, public-action lifecycle and AI reservation ownership; prove idempotent identical imports and hard failure on conflicting/replayed partial imports.
3. Implement the shared authority transition contract and concurrency/crash tests without production bindings.
4. Keep AI allowance seeding hard-closed in the production wrapper; extend only offline adapter tests until account-wide budget evidence exists.
5. Treat DO requests, duration/GB-seconds, rows read and rows written as unknown until current complete account-wide evidence exists. Do not convert unknown to zero or create a grant from storage-only telemetry.
6. Build a separate D1-free runtime factory and prove with instrumented fixtures that stale activity performs zero D1 calls; natural status-only production proof remains a separate release gate.

## Safety / change record

This checkpoint changed documentation only. No production D1 query or mutation, migration, KV operation, AI inference, Durable Object binding/seed/namespace operation, Worker/Workflow operation, public Moltbook write, deployment, paid resource or Barry Onions resource was used. No POST replay and no production gate was opened.


## 2027-01-01T18:34:29Z UTC — D1 snapshot owner-link validation hardening

### Before
- The offline snapshot verifier checked that usage reservations had an owning job and that a public reservation had some intent and submission for that job.
- It did not prove that the public reservation ID was the exact reservation named by that submission.
- Notification reply ownership and community reservation ownership did not consistently enforce the owner job's action kind and complete lifecycle.

### Change
- Tightened the pure verifier to retain each job's full record and reconcile intent, submission and outcome records against the same owner identity.
- Enforced matching job ID, idempotency key, action kind and source ID for intents.
- Enforced submission action/job/idempotency identity plus matching D1 record parent, state and idempotency metadata.
- Enforced exact usageReservationId equality for ordinaryComments and notificationReplies, the expected job kind, and matching reservation chain membership.
- Enforced notification reply jobs to be notification-reply and community reservation owners to match the reservation action type and have saved intent/submission lifecycle.
- Added fixture cases for a mismatched public usage reservation, wrong notification job kind, wrong community reservation job kind, and a fully linked positive case.

### Exact-head validation
- Tested PR head: 55c46c876ec18bfdfe324341b1a986bc6395e2d5.
- Offline verification regression: passed.
- First-pass writing regression: passed.
- Offline CPU profile: passed.
- Rusty source CI full offline suite: in progress at checkpoint.
- Fast PR feedback: in progress at checkpoint.
- No production D1 export or import was run. The actual D1 snapshot reader/export path is still absent; this is verifier hardening only.

### After / remaining blockers
- The offline snapshot verifier now checks stronger owner and reservation parity, but this does not establish that a complete snapshot can be exported from D1.
- Next implementation unit remains a bounded, source-backed D1 snapshot reader/exporter with complete ledger/page inventory and fixture-backed parity; it must not run against production without fresh authorization.
- AI reservation authority remains offline-only; production allowance seed remains hard-closed.
- Account-wide DO request, duration/GB-seconds, SQLite rows-read and rows-written headroom remains unverified; preserve the 25% reserve and do not infer headroom from storage alone.
- PR #1675 remains draft, unmerged and undeployed.

No production resources, Cloudflare bindings/namespaces, D1/KV rows, AI inference, Workflow runs, public Moltbook writes, deployments, paid resources or Barry Onions resources were used or changed.


## 2027-01-01T18:40:47Z UTC — bounded snapshot export protocol added

### Before
- The D1 snapshot verifier validated complete section/page manifests and cross-ledger owner relationships, but there was no reusable exporter protocol to obtain every section from a revision-pinned source.
- Existing repository read methods are intentionally bounded views; their normal top-N lists cannot be treated as complete migration inventories.

### Change
- Added `src/activity-control/d1-activity-snapshot-exporter.js` with a strict source contract: open a revision-pinned snapshot, count and keyset-page each of the eight required ledgers, re-check the source revision and counts, and always close the snapshot lease.
- Enforced section ceilings, page-size ceiling, page-count ceiling, cursor cycle detection, empty-page continuation rejection, exact source counts, record-type inventory, fingerprinting and the existing full verifier before returning an export.
- Added fixture tests for all eight sections, multi-page runtime rows, count drift, repeated cursors, row overflow, source contract validation and cleanup on invalid leases.
- Hardened cleanup so a lease returned with an invalid revision is still closed.

### Exact-head validation
- Candidate head when recorded: 58039efda68bd46eb085a129245a307fc66c98f5 (PR #1675, draft/open/mergeable).
- Offline verification regression: PASS.
- First-pass writing regression: PASS.
- Full Rusty source CI: running the full offline suite.
- Fast PR feedback: running.
- Offline CPU profile: running.
- No production D1 reads, writes, exports or imports were performed.

### Important boundary / next work
- This is the bounded export protocol and fixture source contract, **not yet a D1-backed source adapter**. No current code path opens a consistent snapshot over the real D1 tables. The adapter must use admitted/cost-bounded queries and prove a genuinely stable source revision across all pages; it must not pretend independent reads are one consistent snapshot.
- The current D1 repository exposes bounded operational/top-N views; those are insufficient as complete import evidence. The next coding unit is the real D1 reader/source lease design plus fixture parity for the eight source tables and all runtime record types.
- AI production reservation authority remains hard-closed. The offline exporter does not grant AI capacity or alter the account-wide gate.
- Account-wide Durable Object requests, duration/GB-seconds, SQLite rows-read and rows-written remain unverified; storage-only telemetry cannot establish headroom. Preserve the protected 25% reserve.
- PR #1675 remains draft, unmerged and undeployed.

No live Cloudflare/D1/KV/AI/DO/Workflow operation, public Moltbook action, deployment, paid resource or Barry Onions resource was used or changed.


## 2027-01-01T18:48:07Z UTC — D1 snapshot exporter query-cost admission corrected

**Before:** The D1 activity snapshot reader used the admitted transactional batch and bounded each table read with a cap-plus-one sentinel. However, the snapshot query catalogue entries did not carry their registered cost bounds into the catalogue. The generic catalogue constructor defaults to no required cost bounds, so the batch could be admitted without reserving the read-cost envelope.

**Change:** Each snapshot read catalogue entry now loads its exact registered bound from `d1-query-cost-policy.js`, verifies that the bound equals its SQL LIMIT and is read-only, and attaches that bound to the admitted entry. Missing or mismatched cost metadata fails closed before the provider batch. Fixture tests now assert all eight per-query reservations and the aggregate 63,108-row read ceiling, with zero writes.

**After:** The exporter still performs one bounded transactional read-only batch; the meter now reserves the aggregate cost before provider execution and records each query reservation. This is an offline fixture/CI result, not a production export.

**Exact branch head at checkpoint:** `cde31c2ca5feaeb4e25ef01ada6eddad212c2b16`.

**Latest-head checks:** Offline verification regression and first-pass writing regression passed. Full source CI, fast PR feedback and offline CPU profile were still running at the checkpoint; no complete green claim is made.

**Unchanged blockers:** A complete production D1 activity-lane import and natural stale-D1 runtime proof remain unproven; production AI reservation authority remains hard-closed; account-wide DO headroom remains unverified. No production resource use, deployment, migration, heartbeat, or public Moltbook write occurred.

## 2027-01-01T18:53:39.284Z UTC — D1 reader query admission and fixture ceiling hardening

**Before:** PR #1675 had a pure snapshot verifier and fixture tests, but no source-backed bounded D1 reader. A separate generic source protocol was not wired to production D1.

**Change:** the branch now contains a D1 reader that runs the eight reviewed ledger reads in one admitted transactional batch. Query IDs are checked against explicit cost-policy bounds. The meter reserves the aggregate worst-case window of 63,108 rows read and zero rows written before executing the batch, and records each query's own bound. Fixture tests cover the section overflow sentinel, snapshot byte ceiling, query inventory, ordered pages and fingerprint verification.

**After / validation state:** source CI, fast PR feedback, offline CPU profile and offline verification regression were still pending on the latest source head at this timestamp; first-pass writing regression had passed. Earlier CPU profile success on a previous head is not substituted for current-head proof.

**Remaining blockers:** complete D1→DO import/reconciliation and natural stale-D1 D1-free runtime proof; production AI reservation authority and provider attribution; account-wide DO requests, GB-seconds and SQLite row headroom. AI seed remains closed. Preserve the 25% provider reserve. No live production resource or public activity was used.



## 2027-01-01T18:57:54Z — D1 fixture import crash matrix expanded

**Before:** The offline importer staged the complete verified snapshot in fixture-only SQLite tables inside one transaction. Its tests injected a crash after a runtime-record section, but did not explicitly exercise the manifest-only boundary, every individual required section boundary, or the pre-commit boundary.

**Change:** Added a crash-injection matrix covering the manifest, each required snapshot section, and the pre-commit point. Every injected failure must roll back the manifest and rows completely; a subsequent clean retry must stage all five fixture rows successfully. Corrected the assertion to compare the exact injected error message, avoiding dynamic regular-expression construction.

**After:** The import staging path has fixture assertions for atomic rollback and restart recovery across all defined transaction checkpoints, in addition to fingerprint tamper, duplicate identity, missing/modified staged row, and idempotent replay checks. This remains fixture-only staging: it does not project data into claimable activity, notification, AI, heartbeat, or pacing state and does not establish production D1 import completeness.

**Exact PR head checked:** `7e58b0aef8d3dcec49332728027532a3f32145fb`.

**Release blockers unchanged:** production D1 activity import and stale-D1 D1-free runtime proof remain open; AI reservation authority remains hard-closed; account-wide Durable Object headroom and provider reserve evidence remain unverified. No production resource, deployment, migration, heartbeat, public Moltbook write, paid resource, or Barry Onions resource was used or changed.


## 2027-01-01T19:02:31Z UTC — fixture-only resumable D1 snapshot import staging

### Before
- The bounded D1 reader produced a fingerprinted, verifier-approved eight-section snapshot, but there was no fixture-tested way to stage its pages durably and resume safely after a partial import.
- Direct activation into the Activity-Control claim/budget authority remains prohibited until source completeness, row parity and the D1-free runtime cutover are proven.

### Change
- Added `src/activity-control/d1-activity-snapshot-import.js`, explicitly restricted to storage marked `fixtureOnly: true`. It stores a per-day immutable manifest and page digests, writes pages in separate transactions, verifies the complete reconstructed snapshot before finalisation, and only exposes a snapshot after complete readback verification.
- Added fixture coverage for every required section, non-empty runtime record preservation, idempotent page replay, conflicting content/fingerprint rejection, missing-page rejection, byte-ceiling rejection, and crashes before/after begin, page and finalise commits.
- Added full stored-row readback checks and tamper detection. The import staging store does not seed budgets, create claims, alter live submission state or make public actions executable.

### Exact-head validation
- Candidate PR #1675 remains open/draft/unmerged/undeployed. Code head recorded: `671ae70ea72335fed04e0da5d4615aa54d5df12d`.
- Offline verification regression: PASS.
- First-pass writing regression: PASS.
- Offline CPU profile and fast PR feedback: running.
- Full source CI: queued at the last status check. No complete green claim is made until it finishes on the exact current head.

### After / remaining blockers
- Fixture-only import staging now has crash-safe page persistence and end-to-end fingerprint/readback verification. It is not a production D1 source adapter or an active DO state import.
- Still required: map and atomically reconcile the verified inventory into the real Activity-Control state tables, prove one atomic authority for lease/caps/pacing/reservations/submission start, and prove stale-D1 discovery/notification/public-action runtime is D1-free.
- Production AI reservation authority remains hard-closed pending complete provider usage attribution and account-wide invocation/Neuron proof.
- Account-wide DO requests, duration/GB-seconds, SQLite rows-read/written remain unverified. Preserve the protected 25% provider reserve; unknown telemetry is not available headroom.
- No production D1/KV/DO/AI/Workflow operation, live binding, migration, deployment, synthetic heartbeat, public Moltbook action, paid resource or Barry Onions resource was used or changed.


## 2027-01-01T19:04:21Z — resumable D1 snapshot import readback and test correction

**Before:** The snapshot import store had been extended to stage verified source pages incrementally, persist per-page digests and reconstruct/re-verify the complete snapshot before marking the import complete. A focused test assertion referred to a fixture variable outside its scope, so the test itself could fail independently of importer behaviour.

**Change:** Corrected the assertion to compare readback rows against the source snapshot fixture. The current branch also contains a one-shot fixture staging readback verifier that checks the persisted snapshot fingerprint, manifest metadata, per-section counts, total rows and exact staged row contents. The resumable import store keeps pages quarantined until all expected pages reconstruct to a snapshot that passes the same D1 verifier.

**After:** Offline import staging and readback integrity are covered by fixture tests; the one-shot staging and resumable page-store are separate offline paths. Neither projects staged data into executable DO action, AI, heartbeat, notification or pacing state. No production import or stale-D1 runtime proof is claimed.

**Exact head at audit:** `dc52486f4b16571514446cb9e79c9fefb572d401`.

**Release blockers unchanged:** complete production D1→DO import and D1-free stale-snapshot runtime path remain unproven; AI reservation authority remains closed pending a durable account-wide grant; account-wide DO usage/headroom evidence remains incomplete. No production calls, deployment, migration, heartbeat, public Moltbook write, paid resource or Barry Onions resource was used or changed.


## 2027-01-01T19:06:18Z — D1 fixture readback tamper coverage

**Before:** Fixture staging readback already verified the reconstructed snapshot fingerprint and every expected row, with a row-content tamper test. Explicit regression coverage for a modified stored manifest snapshot and an extra staged row was absent.

**Change:** Added fixture tests that mutate the stored manifest snapshot JSON and insert an unexpected staged row. Both must cause readback verification to fail closed. The tests use isolated in-memory SQLite only.

**After:** Fixture readback now has direct regression coverage for row-content tampering, manifest tampering and unexpected extra rows, in addition to the resumable importer’s page digest, inventory, crash and replay checks. This proves staging integrity only; it does not project D1 records into the live activity-control schema or establish production import completeness.

**Exact PR head:** `a03764709303d8ff422397b7b77c06755f29cebc`.

**CI at this head:** offline verification and first-pass writing regression passed; fast PR feedback, offline CPU profile and full source CI were running when recorded.

**Release gates unchanged:** D1-to-DO state projection/reconciliation and stale-D1 runtime proof remain incomplete; AI reservation authority remains closed; account-wide DO headroom and provider reserve remain unverified. No production resources, deployment, migration, heartbeat, public Moltbook write, paid resource, or Barry Onions resource was used or changed.


## 2027-01-01T19:12:00Z UTC — latest-head CI status and source-run retry limitation

### Before
- PR #1675 was open/draft/unmerged/undeployed at head `751f83bb054bab3b52e8b5291a3258c5ec725ffb`.
- The earlier source CI attempt had been cancelled; its result could not be counted as a pass.

### Verification
- Offline verification regression: PASS on the exact head.
- First-pass writing regression: PASS on the exact head.
- Candidate offline CPU profile: PASS on the exact head.
- Fast PR feedback: still running at this checkpoint.
- Rusty source CI: cancelled. GitHub refused a retry because the workflow run is not retryable. No source-CI pass is claimed.

### After
- The exporter remains a read-only admitted D1 batch with eight bounded ledger reads and per-ledger overflow sentinels. Its tests cover all eight ledgers, current-day community reservations, refusal without an admitted transactional batch, invalid time, row overflow, byte overflow and reviewed query IDs/cost bounds.
- The fixture-only import store requires explicit `fixtureOnly: true`; no production DO can satisfy that contract accidentally.
- Next source work remains offline: reconcile imported D1 records against Activity-Control's durable record model and prove deterministic, complete mapping before any production integration. Do not add a production seed or bypass the current hard-closed AI grant.
- AI reservation authority and account-wide DO headroom remain unproven. Request, duration/GB-second and SQLite read/write telemetry are still missing; the 25% provider reserve remains protected.
- No production resource, migration, binding, deployment or public action was used or changed.


## 2027-01-01T19:12:02Z UTC — offline AI and Durable Object evidence contracts

### Before
- AI reservation seeding remained hard-closed in `src/activity-control/index.js` with `account-wide-durable-object-budget-unverified`.
- The repository had no pure evidence evaluator for a complete measured AI workload or account-wide Durable Object headroom. Missing provider/account telemetry could not safely be interpreted as zero usage.

### Change
- Added `src/activity-control/ai-workload-proof.js` and unit tests. It requires complete inference-path/profile/workflow coverage, complete provider usage export and durable reservation ledger, unique invocation/reservation/provider identities, measured settled usage, exact provider-to-reservation totals, per-bucket ceilings, and the 189 invocation / 6,748 working-Neuron / 10,000 daily-Neuron ceilings. Both reserved and measured Neurons are bounded.
- Added `src/activity-control/durable-object-budget-proof.js` and unit tests. It requires fresh UTC-day account-wide coverage of all Workers, namespaces and other workloads, source provenance, and all four usage dimensions: requests, GB-seconds, SQLite rows read and SQLite rows written. Projected account usage must stay at or below 75% of each plan limit, preserving the 25% provider reserve.
- Both evaluators return only `eligible-for-independent-review` and hard-code `productionGrantAllowed: false`. They do not grant allowance, access Cloudflare, change DO state or replace independently verified provider evidence.

### Exact-head CI
- Code head: `edad840a8986e25b726b17c3eb1a30caa21776e5`.
- Offline verification regression: PASS.
- First-pass writing regression: PASS.
- Rusty source CI: queued.
- Fast PR feedback and candidate offline CPU profile: running.
- No complete green claim until all workflows finish on the exact current PR head.

### After / remaining blockers
- These are offline evidence contracts, not the missing production evidence itself.
- Still required: source-backed D1 snapshot read evidence from an authorised production export; full cross-ledger mapping into Activity-Control durable state with deterministic parity; and a D1-free stale-D1 runtime proof.
- Still required: real provider usage attribution covering every inference path and a real account-wide DO usage report covering the full UTC day and all namespaces/workloads. No evidence has been supplied to pass either evaluator.
- Production AI seed remains closed. Account-wide DO headroom remains unverified. Preserve the 25% reserve. No production D1/KV/DO/AI/Workflow operation, live binding, migration, deployment, public Moltbook action, paid resource or Barry Onions resource was used or changed.
