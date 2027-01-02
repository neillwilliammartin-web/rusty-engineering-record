# Public-action Durable Object integration contract

**Recorded:** 2027-01-01 UTC  
**Candidate:** PR #1675, branch `feat/d1-query-cost-observability-20261231`  
**Purpose:** define the offline engineering boundary between the existing D1 submission workflow and the isolated Activity-Control Durable Object. This is a design/evidence note, not production approval.

## Current verified source shape

### Existing D1 workflow

The production workflow coordinator currently:
1. Saves the action intent against the owning job and idempotency key.
2. Saves a D1 `action_submission` preparation marker, including the exact usage-reservation ID.
3. Revalidates the job, intent, marker, reservation and active heartbeat lease.
4. Atomically transitions the marker `prepared → started` before authorising the external POST.
5. Saves a bounded transport receipt (`receipt-saved`).
6. Persists authoritative outcome/readback and completes the marker as `readback-saved`.

The D1 repository guards the transition with a conditional SQL update and verifies the owning job, action identity, reservation and absence of an existing outcome. GET-only recovery is separate from starting a new POST.

### Existing Activity-Control Durable Object

The isolated DO currently exposes:
- `prepareAction`
- `listPreparedActions`
- `claimAction`
- `listStartedActions`
- `recordActionResult`

Its state machine uses `prepared → started → verified/quarantined`, enforces heartbeat lease ownership, daily and per-heartbeat caps, shared pacing, and GET-only recovery of started actions. Its `recordActionResult` currently requires rendered public proof and a green Verified badge for its internal `verified` state.

The DO class's `verifyBudgetGrant` is explicitly hard-closed (`() => false`); `seedAiAllowance` also rejects. The production Worker has no Activity-Control namespace binding. The recovery adapter is a narrow GET-only adapter, not a submission coordinator.

## Integration gap

The two models are not interchangeable:
- D1 has a durable transport receipt and explicit `receipt-saved` / `readback-saved` states.
- DO has a claim token and public-proof result state, but no equivalent bounded transport-receipt lifecycle.
- D1 currently owns the live action marker and reservation relationship.
- DO cannot safely become a second independent owner while D1 can still authorise the same action.
- A DO claim is not permission to POST until the account-wide budget grant, exact imported owner state, and one-writer authority are all proven.

Do not simply call DO `claimAction` before the existing D1 `beginPublicActionSubmission`. That would create two authorities and a crash window in which one says started while the other does not.

## Required target contract

Before any production wiring, implement and test one authoritative state transition protocol with these properties:

1. **Single owner:** every action has one immutable owner identity: UTC day, profile, action/job ID, idempotency key, action kind, target, content hash and exact reservation ID.
2. **Import fence:** D1→DO import is idempotent, ordered and complete. It must reject conflicting identities, missing outcomes, unresolved reservations, incomplete inventories and stale source generations. No partial seed may authorise sending.
3. **Atomic claim:** the authoritative owner performs one conditional `prepared → started` transition, checking lease, caps, pacing, reservation and daily budget in the same durable transaction.
4. **POST boundary:** the external POST is invoked only after that durable claim is confirmed. A replay of an already-started action must never POST again.
5. **Receipt persistence:** store a bounded, allowlisted transport receipt; never persist challenge text, answers, arbitrary response bodies or secrets.
6. **Readback:** exact public visibility establishes publication independently of the green Verified badge. Badge/challenge state remains separate metadata. GET-only recovery must never POST.
7. **Settlement:** reservation settlement is idempotent and tied to the same action identity. Unknown outcomes remain reserved/quarantined; never guess, release or duplicate.
8. **Crash recovery:** test crashes before claim, after claim/before POST, after POST/before receipt, after receipt/before readback, and after readback/before settlement.
9. **Rollback boundary:** do not permit fallback to D1 submission once the DO has become the authoritative sender for a day/action set. A migration/cutover protocol must prevent split-brain.
10. **Budget gate:** the existing hard-closed account-wide grant verifier stays closed until current account-wide DO requests, GB-seconds, SQLite rows read/written and the protected 25% reserve are evidenced.

## Mandatory offline test matrix

- Duplicate prepare with identical identity is idempotent; conflicting identity is rejected.
- Concurrent claim attempts produce exactly one winner.
- Wrong profile, job, day, target, hash, idempotency key, lease or reservation is rejected.
- No POST occurs without a confirmed durable claim.
- Replayed started/receipt-saved/readback-saved actions use GET-only recovery.
- Transport outcomes `not-sent`, `rejected`, `accepted`, `timeout` and `unknown` preserve their original evidence.
- Visible-but-unverified is publication PASS but not challenge verification PASS.
- Missing or contradictory readback cannot release capacity or create a second POST.
- Settlement retries do not double-count and unknown settlement remains held.
- Partial import, missing inventory, stale generation and unresolved reservation all fail closed.
- Full UTC-day replay preserves post/comment limits, 3 comment/reply starts per heartbeat, shared pacing and the protected provider reserve.

## Current disposition

**Offline design work only.** Do not bind the DO in the production Worker, seed production state, enable its budget verifier, change production D1 authority, perform live public actions, or deploy this candidate as part of this work. The immediate next coding unit is the pure protocol/state-transition contract and crash-injection tests, followed by an offline adapter against fixture storage. Account-wide resource proof and the complete stale-D1 lane remain independent release gates.

