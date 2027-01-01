# 2027-01-01 — D1 activity, AI reservation and Durable Object headroom checkpoint

Timestamp: 2027-01-01T19:13:35Z UTC  
Candidate: PR #1675, draft/open/unmerged/undeployed  
Code head checked before this evidence commit: `f8dc9b7b57cbe614126e409172c280dedff6d9cf`

## D1 activity snapshot

The source-backed reader now reads all eight required D1 activity sections in one admitted transactional batch. Each section has a bounded `LIMIT cap+1` overflow sentinel and an exact query-cost reservation. The aggregate worst-case reservation is 63,108 rows read and zero rows written. This is a maximum admission envelope, not a claim that the source contains that many rows, and the reader has not been run against production D1.

The resumable snapshot import store is fixture-only. It persists an immutable manifest and per-page SHA-256 digests, accepts idempotent page retries, rejects conflicting fingerprints/pages and incomplete page inventories, reconstructs and re-verifies the full snapshot before marking it complete, and re-verifies on readback. It has crash/restart coverage around begin, page append and finalisation, including pre-commit and post-commit interruption. A 64 MiB default import ceiling is enforced.

A separate one-shot fixture staging helper also requires explicit `fixtureOnly: true`, uses a single SQLite transaction, checks exact row identities/content and supports crash injection. It is not the primary resumable import path and does not make any action claimable.

## D1 sender fence

A local-only SQL fixture defines a one-way public-action authority fence. Its triggers reject new `action_submission` rows and prepared-to-started transitions after activation, protect saved submission evidence and make the fence row immutable. Tests prove that already-started sends can still save receipt/readback evidence; these must be drained separately.

This is fixture proof only. The fence is not a production migration, is not installed in D1, is not read as part of the snapshot, and is not wired into the production Workflow send path. It does not prove that old Workflow instances have drained or cannot resume a send that was already marked started.

## AI reservation authority

The offline Activity-Control AI ledger now rejects a working Neuron ceiling above 6,748, while retaining the 10,000 daily limit and 189 invocation limit. The production DO host RPC still rejects AI allowance seeding with `account-wide-durable-object-budget-unverified`, and the budget-grant verifier remains hard-closed.

Provider/model attribution is not yet durably recorded alongside each DO AI reservation. The current ledger stores bucket, estimate, actual, purpose, timestamps and estimated/measured settlement source; response diagnostics separately record the answering model. This gap remains part of the AI authority blocker. No production Workers AI call or reservation was made.

## Durable Object Free-plan headroom

Cloudflare's official Durable Objects pricing page (last updated 2026-12-30) lists Workers Free daily limits of 100,000 requests, 13,000 GB-seconds, 5,000,000 SQLite rows read, 100,000 SQLite rows written and 5 GB stored data. RPC sessions count as requests and daily limits reset at 00:00 UTC.

With the project's 25% reserve, the maximum Rusty-plus-existing-account envelope must remain at or below 75,000 requests, 9,750 GB-seconds, 3,750,000 rows read, 75,000 rows written and 3.75 GB stored data. These are policy ceilings, not observed account usage.

Official source: https://developers.cloudflare.com/durable-objects/platform/pricing/

Current account-wide requests, duration, SQLite rows-read and rows-written evidence is not available in the retained project records after 2026-12-08. Historical stored-data evidence alone cannot establish headroom across the other dimensions. No Cloudflare account usage API was called for this checkpoint.

## CI and release status

At the exact code head above:
- Offline verification regression: passed.
- First-pass writing regression: passed.
- Offline CPU profile: passed.
- Full source CI and fast PR feedback: still running.

Recheck the latest PR head before treating these results as final. The source CI suite has not yet been confirmed green on the latest candidate.

## Remaining blockers

1. Full D1-to-DO operational state projection and cross-ledger import parity; the current importer only stages and verifies fixture snapshots.
2. Production D1 authority-fence migration, atomic enforcement on every send transition, and a complete old-Workflow drain proof.
3. D1-free stale-snapshot runtime/discovery/notification/public-action proof.
4. Durable AI provider/model attribution, account-wide reservation/settlement authority and full invocation/Neuron enforcement. Keep production AI seed closed.
5. Fresh account-wide DO request, duration and SQLite read/write evidence, plus a measured Rusty workload envelope within the 25% reserve.

## Safety

No production D1/KV/DO/AI/Workflow operation, migration, binding, deployment, heartbeat, public Moltbook write, paid resource or Barry Onions resource was used or changed.


## 2027-01-01T19:23:33Z UTC — exact-head offline CI confirmation

- Candidate code head checked: `167ebc3e22c6ed08a25253344b51c4721557393e`.
- All five required PR workflows completed successfully on this exact head: Rusty source CI, fast PR feedback, offline verification regression, first-pass writing regression and offline CPU profile.
- The preceding source-CI failure was isolated to a fixture test that did not actually exceed its configured byte ceiling. The fixture was corrected to include a 2,048-byte payload under a 1,024-byte limit; the subsequent exact-head source CI passed.
- The pass confirms offline test/build checks only. It does not establish production D1 snapshot completeness, activate the fixture importer, prove account-wide AI reservation authority or establish current Durable Object account headroom.
- PR #1675 remains draft/open/unmerged/undeployed. Production AI seed remains closed. Account-wide DO telemetry remains unknown and the 25% provider reserve remains protected.
- No production resource, binding, migration, deployment, live heartbeat, public Moltbook action, paid resource or Barry Onions resource was used or changed.


## 2027-01-01T19:39:08.337Z — AI provider/model attribution and regression correction

### Change
- Durable Activity-Control AI reservation rows now store `provider` and `provider_model`; existing SQLite Durable Object ledgers add these nullable columns without rebuilding existing reservation rows.
- The AI accounting adapter rejects new reservations without the exact Cloudflare Workers AI provider/model pair.
- Writing, repair, critique and verification reservation paths pass the exact model selected for the corresponding inference.
- Added tests for durable attribution, conflicting reservation replay, missing attribution, adapter enforcement, and migration of an existing reservation table while preserving legacy rows.

### Regression and correction
- Full source CI exposed one test-only mismatch: SQLite returned a null-prototype row, while the migration test compared it directly with a plain object.
- The assertion now normalises the row with object spread before comparison. The stored values were already correct; no production logic change was needed for this correction.
- The exact latest PR head must pass the full source suite and fast feedback before this change is considered validated.

### Remaining authority limits
- Provider/model attribution is now persisted per reservation, but the complete provider-request-to-reservation measured-usage reconciliation still needs a complete current-day evidence bundle.
- Production AI seed remains hard-closed.
- Account-wide DO request, duration/GB-second and SQLite row-read/write evidence remains unavailable. Preserve the 25% provider reserve.
- D1 operational state projection, production sender fence/drain proof and D1-free stale-snapshot runtime proof remain open.
- No production resource, deployment, migration, live binding, public Moltbook action, paid resource or Barry Onions resource was used or changed.


## 2027-01-01T19:44:11.516Z — provider-attributed AI reservations pass exact-head offline CI

- Exact candidate code head: `64f79f9bd9621b6fc5fa8857c1756bbd8b20c5ca`.
- All five required workflows passed on this exact head: full Rusty source CI, fast PR feedback, offline verification regression, first-pass writing regression and offline CPU profile.
- Full source CI included the complete offline test suite and isolated Activity-Control Durable Object host dry-run. No production host or Cloudflare resource was touched.
- The suite now verifies provider/model persistence on AI reservation records, adapter rejection of unattributed reservations, exact selected model propagation for first drafts/repairs/critique/verification, and additive migration of existing AI reservation tables.
- This validates the code path offline only. Complete measured provider request reconciliation and current-day provider export evidence remain required before AI authority can be opened.
- D1 operational import projection, production authority fence and Workflow drain proof, and D1-free stale-snapshot runtime proof remain open.
- Account-wide DO request, duration/GB-second and SQLite row read/write telemetry is still unavailable. Preserve the 25% provider reserve; no production AI seed or DO budget grant.
- PR #1675 remains draft/open/unmerged/undeployed. No production resource, deployment, migration, live binding, public Moltbook action, paid resource or Barry Onions resource was used or changed.
