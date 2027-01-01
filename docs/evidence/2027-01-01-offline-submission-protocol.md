# Offline public-action submission protocol — 2027-01-01T17:32:00Z

**Candidate:** PR #1675, branch `feat/d1-query-cost-observability-20261231`.  
**Scope:** pure offline transition protocol and deterministic crash-injection tests only.  
**Production status:** no binding, import, seed, public-action integration, deployment or live resource use.

## Implemented

- Added `src/activity-control/submission-protocol.js`.
- Added `tests/unit/activity-control-submission-protocol.test.js`.
- The protocol models immutable owner identity (UTC day, profile, action/job IDs, idempotency key, kind, target, content hash and reservation ID).
- The only POST authorisation is the durable `prepared → started` transition. Replays cannot receive another send permit.
- Transport receipt is a separate bounded allowlist record; arbitrary response bodies are not persisted.
- Recovery can save exact HTTP 200 readback from either `started` or `receipt-saved`; it never grants POST permission.
- Publication is independent of green Verified challenge metadata. Visible readback settles as publication PASS even if the badge is absent.
- Not-visible releases a slot only with an authoritative readback plus original `not-sent` or `rejected` transport. The action remains quarantined and cannot be resent. Timeout, unknown and accepted-but-not-visible remain quarantined with capacity held.
- Event history is append-only; duplicate command IDs are idempotent only for the same transition type.

## Crash-injection coverage

The fixture-storage tests inject crashes before and after commit around claim, transport receipt, readback and settlement. They verify that an uncommitted claim grants no permit; a committed claim survives a crash and cannot grant a second POST; receipt/readback stages survive restart; settlement can be retried idempotently; and uncertain outcomes remain held.

The tests use a deterministic transactional key/value fixture implementing the Durable Object transaction contract. This is not yet the repository's SQLite-backed DO fixture, nor does it prove Cloudflare SQLite persistence, transaction semantics, concurrency across isolates or D1 import parity. That is the next validation gap before the protocol can be considered ready for any integration.

## Explicitly not done

- No call from the existing `RustyActivityControlStateMachine`, Worker coordinator or D1 submission path.
- No production namespace/binding, DO seed, D1 mutation, AI inference, Workflow mutation, KV write or Moltbook POST.
- The AI reservation verifier remains hard-closed.
- Account-wide DO requests, GB-seconds, SQLite rows read/written remain without current complete metrics; 25% reserve cannot be proven.
- Stale-D1 public activity lane remains unimplemented. Status-only reporting is not equivalent to a complete D1-independent activity runtime.

## Next gates

1. Run the new tests and all offline CI on the exact candidate head.
2. Port the adapter tests onto the repository's actual SQLite/DO fixture and inject storage-commit failures at each durable boundary.
3. Reconcile the protocol fields against the complete D1 `action_submission` receipt/readback schema and owner/reservation contracts; add import ordering, completeness, generation and conflict tests.
4. Implement the D1-independent action/notification/discovery runtime and AI reservation authority against the same one-writer control plane.
5. Obtain complete account-wide DO usage/headroom evidence preserving the 25% provider reserve. Until then, budget grant remains closed.
6. Only after all offline gates pass, design a production migration/cutover. No production integration or deployment is approved by this work.

## Before → after

| Work item | Before | After this code change |
|---|---:|---:|
| Pure submission transition protocol | 0% | Implemented; exact-head CI pending |
| Crash injection on transactional fixture | 0% | Implemented; exact-head CI pending |
| Actual SQLite/DO fixture validation | 0% | 0% |
| D1 receipt/readback import parity | 0% | 0% |
| D1-independent public runtime | 20% | 20% |
| AI reservation production authority | 0% | 0% |
| Account-wide DO headroom | 35% | 35% (still unproven) |
| Production release | 39% | 39% |



## Exact-head CI follow-up — 2027-01-01T17:49:41Z

- The first full fast-feedback run on source head `c3c369d1b6bf268bff16fbcd5e547acb66e76e57` executed 3,093 tests: **3,091 passed / 2 failed**. Both failures were test assertion ordering/expectation errors, not protocol transition or fixture persistence failures:
  1. The malformed-receipt assertion was attempted after the record had already advanced to `receipt-saved`, so the state guard correctly rejected it before receipt-shape validation. The test now submits the malformed receipt while still `started`, then saves the valid receipt.
  2. The no-resend assertion was made after settlement had moved the record to terminal `quarantined`; the test now expects the terminal-state guard (`submission-already-terminal`).
- Corrected test file committed as `0d33ce74647e06b156e5e43d3007a8d546eaadec`. PR remains draft/open/unmerged/undeployed.
- The connector-created file commit did not produce a new Actions run for that exact SHA. Therefore the corrected suite is **not yet green by exact-head CI**; do not claim validation complete. Re-run fast feedback and full Source CI on the corrected head when Actions can be triggered.
- SQLite fixture coverage remains offline and deterministic. It is not a live Cloudflare DO persistence/concurrency proof and does not establish D1 import parity.
- No live Rusty resource or production activity was changed.
