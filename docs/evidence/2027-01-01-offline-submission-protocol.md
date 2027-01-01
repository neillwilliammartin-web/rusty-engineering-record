# Offline public-action submission protocol — 2027-01-01

**Recorded:** 2027-01-01T18:01:00Z  
**Candidate:** PR #1675, branch `feat/d1-query-cost-observability-20261231`  
**Exact tested head:** `63056b5684585989a2a6e812811cecad7c637b2b`  
**Scope:** pure offline state transitions and SQLite-backed Durable Object storage fixture only.

## Implemented

- `src/activity-control/submission-protocol.js` defines a deterministic append-only transition reducer and a SQL-backed persistence adapter. It performs no network I/O.
- The store uses the Durable Object storage shape already used by this repository: `storage.sql.exec(...)` and synchronous `storage.transactionSync(() => ...)`. It does not assume a transaction object is passed to the callback.
- State is persisted in `rusty_activity_submissions`, keyed by immutable action ID, with owner JSON, status and complete event-history JSON.
- Immutable owner identity includes UTC day, profile, action ID, job ID, idempotency key, action kind, target, content hash and a required exact reservation ID.
- The durable `prepared → started` claim is the one-way send-permit boundary. Replaying a started action cannot create a second permit.
- Transport outcomes remain distinct: `not-sent`, `rejected`, `accepted`, `timeout`, `unknown`. Receipts are allowlisted (status code, remote ID and request ID); arbitrary response bodies are rejected.
- Authoritative rendered HTTP 200 readback binds profile, kind, target, content hash and timestamp. Public visibility is publication PASS independently of green Verified challenge metadata.
- Settlement is reservation-bound. Accepted/timeout/unknown not-visible outcomes remain quarantined and keep capacity. Only authoritative not-visible readback with original `not-sent` or `rejected` transport can release the daily slot; the action remains unclaimable.
- Quarantine remains GET-recoverable. A later exact rendered GET may resolve visibility, but never reopens POST.
- The isolated `RustyActivityControl` host exposes prepare/apply/get protocol methods. The live Worker has no binding to this host and the production budget verifier remains closed.

## SQLite fixture and crash-injection coverage

- `tests/worker/submission-protocol.test.js` uses Node `DatabaseSync` with a `sql.exec` adapter and synchronous `BEGIN IMMEDIATE` / commit / rollback fixture, matching the repository's Durable Object storage contract.
- `tests/unit/submission-protocol.test.js` also exercises the reducer and storage adapter against SQLite.
- Tests inject failures before commit and after commit, reconstruct the protocol store after restart, and verify durable state at every boundary:
  - before claim commit: rollback leaves `prepared`;
  - after claim commit, before POST: state is `started`, GET-only, no second send permit;
  - after external POST, before receipt: state remains `started`, no replay;
  - after receipt commit: `receipt-saved` survives restart;
  - after readback commit: `readback-saved` survives restart and settlement only is permitted;
  - after settlement commit: published state survives restart and settlement replay is idempotent.
- Additional checks cover duplicate prepare, immutable-owner conflict, exact reservation ID, command-ID idempotency/conflict, serialised competing claims, bounded receipts, all five transport classes, visible-without-badge publication, uncertain outcomes, not-visible release conditions, and quarantine GET recovery.

## Exact-head validation

- Fast PR feedback run `53176962891`, job `164671701295`: **3,106 passed / 0 failed / 0 skipped**, including both submission protocol test files; duration 95.2 seconds.
- Offline verification regression `53176963104`: passed.
- Offline CPU profile `53176962895`: passed.
- First-pass writing regression `53176962897`: passed.
- Full Source CI run `53176962879` was cancelled during its first attempt and the same exact-head job was restarted as job `164672354711`; it was still running at the time of this note. Do not claim the complete Source CI/build proof has passed until that job completes.

## Explicitly not done / remaining release gates

- No D1→DO import fence, generation/completeness validation, or parity proof against every `action_submission` field.
- The reducer is not yet atomically combined with the existing DO `claimAction` caps/lease/pacing/community-reservation checks. The send-permit interface is an offline protocol boundary, not proof of shared production action authority.
- No D1-independent notification/discovery/public activity runtime or stale-D1 execution path.
- AI reservation primitives remain offline-only; the production wrapper still rejects allowance seeding and there is no live AI reservation binding.
- Account-wide DO requests, GB-seconds, SQLite rows read/written still lack a current complete usage watermark. Storage alone is not enough to prove the 25% provider reserve.
- No production namespace/binding, DO seed, D1 mutation, migration, Worker/Workflow change, AI inference, public Moltbook POST or deployment occurred.

## Before → after

| Work item | Before | After this slice |
|---|---:|---:|
| Pure submission transition protocol | 0% | Implemented |
| SQLite-backed DO storage adapter | 0% | Implemented |
| Crash injection and restart recovery | 0% | 6 durable boundaries exercised |
| Exact-head fast offline suite | Pending | 3,106/3,106 pass |
| D1 import and authority parity | 0% | 0% |
| D1-independent public runtime | 20% | 20% |
| Production AI reservation authority | 0% | 0% |
| Account-wide DO headroom | 35% | 35% (unproven) |
| Production release | 39% | 39% |


## Final Source CI completion — 2027-01-01T18:02:00Z UTC

The full Source CI run completed successfully on exact tested code head `63056b5684585989a2a6e812811cecad7c637b2b`:

- Full offline suite: **3,106 passed / 0 failed** (includes both submission-protocol test files and the SQLite-backed isolated DO wrapper crash/restart test).
- One-day AI Neuron workload replay: passed (offline only).
- Exact-commit offline acceptance proof generation: passed.
- Production build dry-run: passed; repeated build was byte-for-byte reproducible.
- Deployable asset hashing/archive reproducibility and exact prebuilt upload dry-run: passed.
- Isolated build, isolated runtime with test D1/KV bindings, and isolated Activity-Control DO host build: passed. No deployment or namespace creation.
- Fast PR feedback: passed; offline verification, first-pass writing and offline CPU profile all passed on the same tested head.

This closes the offline implementation/fixture-validation gate for the pure submission protocol. It does **not** close D1→DO import parity, shared cap/lease/heartbeat authority, the D1-independent stale activity runtime, production AI reservation authority, natural status-only runtime proof, or account-wide DO headroom. No production integration or deployment was performed.


## D1 receipt compatibility and latest exact-head validation — 2027-01-01T18:14:00Z UTC

**Exact tested code head:** `e6a34eadaae9b61bf2dbb908ef58a09a6fbc0bce`.

Latest protocol refinement:
- Aligns transport receipts with the existing D1 `createPublicActionSubmissionReceipt` contract: explicit transport outcome plus the same allowlisted `submissionResult` fields. Arbitrary body/challenge data is not persisted.
- Allows a null reservation for `post` actions, which have no D1 usage-reservation row; non-post actions still require their exact reservation identity.
- Keeps a not-sent post attempt's daily post slot reserved; only eligible non-post not-sent/rejected outcomes can release a slot, and no quarantined action can be POSTed again.
- Added tests for D1-shaped receipt sanitisation, post reservation semantics and crash recovery.

Exact-head checks on `e6a34eadaae9b61bf2dbb908ef58a09a6fbc0bce`:
- Full Source CI `53178519394`, job `164676683841`: **3,109 passed / 0 failed**; one-day AI Neuron replay, exact-commit proof generation, production build dry-run, byte-for-byte reproducibility, artifact hashing/archive and isolated D1/KV/DO host build all passed.
- Fast PR feedback `53178519382`, job `164676641465`: passed.
- Offline CPU profile `53178519367`: passed.
- Offline verification regression `53178519385`: passed.
- First-pass writing regression `53178519389`: passed.

The pure protocol and SQLite fixture-validation gate is complete offline. This does not authorize integration: the reducer is still not atomic with `claimAction` caps/lease/pacing/community reservation; no D1→DO import fence or complete action_submission parity exists; no D1-independent stale activity runtime exists; production AI allowance remains hard-closed; and account-wide DO request/GB-second/SQLite-row headroom and the 25% reserve remain unproven. No live production resources, Worker binding, namespace, D1/KV/DO write, Workflow, AI inference, public action or deployment was changed.


## D1 compatibility and exact-head validation — 2027-01-01T18:12:00Z UTC

**Exact tested source head:** `e6a34eadaae9b61bf2dbb908ef58a09a6fbc0bce`.  
**PR:** #1675 remains draft, open, unmerged and undeployed.

### Offline submission protocol

- Pure transition reducer persisted through the isolated `RustyActivityControl` host and the SQLite-backed Durable Object storage API (`storage.sql.exec` + `storage.transactionSync`).
- Crash injection covers before-commit rollback, after-commit recovery, process/store reopen, receipt persistence, authoritative rendered GET recovery, settlement replay, and one-time POST permit.
- D1 action-kind parity: `ordinary-comment`, `notification-reply`, `thread-participation`, `post`.
- Reservation parity: original posts require null usage reservation; the other three action kinds require an exact reservation ID.
- Receipt parity uses `createPublicActionSubmissionReceipt` and the D1 transport vocabulary: accepted, not-sent, rejected, timeout, disabled, unknown-before-recovery.
- Prepared no-send completion now requires an exact D1 outcome identity, matching idempotency key, transport, not-visible resolution, unavailable readback evidence, and matching reservation ownership. It never authorises POST; only a proven pre-submit non-post reservation can be released.
- Visible exact public readback remains publication PASS independent of challenge badge metadata. Uncertain or unavailable readback remains GET-only.

### Exact-head CI — all passed

| Workflow | Result |
|---|---|
| Rusty Source CI | PASS — run `53178519394` |
| Rusty fast PR feedback | PASS — run `53178519382` |
| Offline verification regression | PASS — run `53178519385` |
| First-pass writing regression | PASS — run `53178519389` |
| Offline CPU profile | PASS — run `53178519367` |

Source CI full offline suite: **3,109 passed, 0 failed, 0 cancelled, 0 skipped**. One-day AI Neuron replay, exact-SHA acceptance proof, reproducible production build, deployable archive/hash, exact prebuilt upload dry-run, isolated D1/KV runtime build and isolated Activity-Control DO host build passed. No deployment or live resources.

### Account-wide Durable Object analytics

Read-only GraphQL query across all 9 namespaces returned current SQLite storage of **47,702,016 bytes** (about 45.49 MiB), largest namespace **22,933,504 bytes**, approximately **0.89%** of the Free 5 GB total storage allowance. Invocation and periodic datasets (requests, wall time/duration, CPU time, rows read/written) returned records only through **2026-12-08**; no newer records were returned for 2026-12-09 through 2027-01-01. Missing analytics are not treated as zero. Storage headroom is evidenced; daily request/duration/row headroom remains unproven.

### Remaining deployment blockers

1. Complete D1→DO submission import, outcome reconciliation, completeness and conflict/generation handling. The protocol is not yet the shared production owner.
2. One atomic authority for heartbeat lease, action claim, reservation and submission start; current reducer/SQLite fixture does not yet prove this integrated boundary.
3. Full D1-independent stale activity runtime, including notification/discovery, drafting, public-action submission and natural heartbeat continuation.
4. Production AI reservation authority remains closed. Offline ledger tests cover 10,000 Neurons/day, 6,748 working Neurons, 189 invocations, bucket/parent limits and measured settlement, but production seed remains rejected until account-wide DO headroom is proven.
5. Account-wide DO requests, duration/GB-seconds and SQLite rows read/written need fresh complete evidence. Storage-only evidence does not establish daily capacity.
6. Fresh production migration ledger, D1 authority fence, Workflow terminal-error reconciliation, and dependency install-script advisory follow-up remain separate release checks.

**Before → after:** pure submission protocol and SQLite crash fixture: 0% → implemented and validated offline; D1 field/receipt compatibility: partial; D1 import and shared claim authority: still open; D1-independent runtime: 20%; production AI authority: 0%; account-wide DO headroom: storage 0.89%, daily usage unproven; production release remains **39%**. No production integration, binding, seed, deployment or public action.


## 2027-01-01T18:16:00Z UTC — D1 receipt parity and no-send evidence hardening

- Exact code head: `113793d7d697ad1247ce8ec48d2e19fca464d506` (the current PR head after the subsequent docs-only checkpoint is `39fdbc1a870818e6b2cf22d40f737d636cb4dc6c`).
- D1 parity now uses the repository's `createPublicActionSubmissionReceipt` sanitizer and actual action kinds: `ordinary-comment`, `notification-reply`, `thread-participation`, and `post`. Non-post actions require their exact usage reservation; original posts have no comment reservation and cannot release a post slot on a no-send outcome.
- Pre-submit no-send is a distinct transition allowed only before `started`; it checks exact action/idempotency identity and D1 outcome evidence, uses a constrained reason code, and stores only the explicit allowlist (action ID, idempotency key, transport outcome, readback summary, reservation reference and recorded time). Caller-supplied API keys, challenge answers, response bodies and unknown nested fields are discarded.
- New regression: `tests/unit/submission-protocol-no-send-sanitization.test.js` proves unknown fields are not persisted and free-form reason text / mismatched owner evidence are rejected.
- Latest exact-code fast PR feedback `53178873940`, job `164677765183`: **3,111 passed / 0 failed / 0 skipped**. Offline verification `53178874024`, first-pass writing `53178873911`, and CPU profile `53178873909` passed. Source CI `53178873964` was cancelled before jobs started; prior Source CI on code head `e6a34eadaae9b61bf2dbb908ef58a09a6fbc0bce` passed 3,109 tests, the one-day AI workload replay, reproducible production build, archive/hash, prebuilt-upload dry-run and isolated D1/KV + DO host builds. The latest no-send changes are covered by the 3,111-test fast suite, but latest-head Source CI/build proof remains pending.
- No production Worker/DO binding, D1/KV/AI/Workflow mutation, namespace operation, public Moltbook action or deployment occurred. PR #1675 remains draft/open/unmerged/undeployed. Release remains 39%.


## 2027-01-01T18:20:00Z UTC — latest exact-head validation and D1 no-send hardening

- **Exact PR head:** `00dc15d8b600abfc894c0f76aa343d7251d12ed1` (PR #1675, still draft/open/unmerged/undeployed).
- The pure reducer and SQLite-backed Durable Object storage adapter are covered by both `tests/unit/submission-protocol.test.js`, `tests/unit/submission-protocol-no-send-sanitization.test.js` and `tests/worker/submission-protocol.test.js`.
- D1-compatible identities use `ordinary-comment`, `notification-reply`, `thread-participation` and `post`. Comment/reply/thread actions require their exact usage-reservation ID; original posts have no comment reservation and cannot release a post-attempt slot on a no-send outcome.
- The pre-submit no-send transition is permitted only while `prepared`, before any POST claim. It requires the exact D1 action ID, idempotency key, transport class, no-public-readback evidence, reservation reference and recorded time. The reason is a bounded machine code. Persisted outcome evidence is reconstructed from an allowlist; unknown fields, API keys, challenge answers and arbitrary bodies are not retained.
- Crash tests cover rollback before claim commit; restart after claim commit; injected crash after POST before receipt; restart after receipt commit; restart after authoritative readback; and restart/replay after settlement commit. Duplicate prepare, immutable-owner conflicts, serialized competing claims, transport outcomes, publication-vs-badge semantics, quarantine and reservation settlement are also covered.
- **Exact-head CI all PASS:** Source CI run `53179148320`, job `164679261356` (full offline test suite, one-day AI Neuron replay, exact-commit acceptance proof, reproducible production build/archive, isolated D1/KV and DO host builds); fast PR feedback run `53179148374`, job `164678612524` (**3,111 passed / 0 failed**); offline verification `53179148227`; first-pass writing `53179148290`; offline CPU profile `53179148304`.
- This validates the offline protocol and its SQLite fixture only. It does not prove production DO persistence under Cloudflare, D1→DO import completeness, cross-isolate production claim atomicity, shared lease/cap/pacing authority, or live public-action runtime.
- **Still blocked:** stale-D1 D1-independent public activity and natural status-only proof; complete D1→DO import/outcome reconciliation and shared claim authority; production AI reservation binding/provider attribution; account-wide DO requests, GB-seconds and SQLite rows-read/written watermark plus 25% reserve proof. Current storage observation remains 47,702,016 bytes (~45.49 MiB; ~0.95% of decimal 5 GB); missing request/compute/row data is not zero usage.
- No production Worker/DO binding, D1/KV/AI/Workflow mutation, namespace operation, public Moltbook action, deployment or paid resource use occurred. Production release remains 39% and blocked.

## 2027-01-01T20:35:28Z UTC — command-ID payload conflict hardening

**Before:** The reducer treated any repeated `commandId` with the same transition type as an idempotent replay. It did not compare the transition's meaningful input. A caller could therefore reuse a prior `claim-send` command ID with a different send permit and receive an idempotent response rather than an explicit conflict.

**Change:** Each newly appended transition event now stores a replay signature built only from the command's allowlisted semantic fields. Exact replay returns idempotently; reuse of the same command ID with a different permit, receipt, readback proof or no-send evidence fails with `command-id-conflict`. Receipt and readback signatures use their existing sanitizers; no arbitrary request body or unknown nested fields are persisted in the signature.

**Regression:** `tests/unit/submission-protocol.test.js` now verifies that the original permit is accepted once, exact replay is idempotent and non-authorising, and a substituted permit using the same command ID is rejected without changing the durable permit.

**Validation:** Latest code/test head `02ddd041f62f35be5c388e85c67f925b55f63581`. Exact-head CI had not yet appeared at the time of this record. No test pass is claimed for this change.

**Compatibility:** Existing records without a replay signature fail closed on command-ID reuse rather than silently assuming that a same-type command is identical. This is an offline protocol refinement only; it does not enable production import or authority.

### Replay-signature coverage extension — 2027-01-01T20:36:17Z UTC

Added further regression coverage for same-command-ID payload substitution after the send claim:
- An exact transport-receipt replay is idempotent; changing the accepted receipt's remote ID with the same command ID fails with `command-id-conflict`.
- An exact authoritative-readback replay is idempotent; changing the readback remote ID with the same command ID fails with `command-id-conflict`.
- The originally persisted receipt/readback identity remains unchanged after rejected substitutions.

This extends the initial send-permit replay test. Exact-head CI for the combined protocol and test changes remains pending; no pass is claimed.

### Pre-submit no-send replay coverage — 2027-01-01T20:38:51Z UTC

Added a further command-ID replay regression for the pre-submit no-send path. An exact no-send command replay is idempotent; changing its reason under the same command ID fails with `command-id-conflict`. The persisted readback reason remains the original value after rejection. This exercises the no-send signature's reason and evidence identity fields. Exact-head CI for this new test is pending; no pass is claimed.

### Worker-fixture replay regression alignment — 2027-01-01T20:41:25Z UTC

**Review finding:** A worker/SQLite fixture test still encoded the old behaviour: it expected the same command ID with a different send permit to return idempotently. That contradicted the new command-signature guard and the unit regression.

**Change:** Updated the worker-fixture test to require exact same-payload replay to remain idempotent and non-authorising, while a substituted permit under the same command ID throws `command-id-conflict`. Cross-type command-ID reuse remains rejected.

**Validation:** This is a test-only consistency correction. The previous Source CI run was still in progress when the mismatch was found; its outcome cannot validate this corrected head. New exact-head CI is required. No production integration or resources used.
