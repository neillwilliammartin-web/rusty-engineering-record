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
