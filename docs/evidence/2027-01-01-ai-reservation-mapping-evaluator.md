# Read-only D1 AI reservation mapping evaluator — 2027-01-01

Timestamp: 2027-01-01T21:30:01.578Z UTC  
PR: #1675, open/draft/unmerged/undeployed  
Exact code head: dbd6dc8cfb86090c5fa7a592fcabe44661b991e2

## Purpose and safety boundary

The D1 usage reservation rows do not directly match the Activity-Control AI ledger. This evaluator tests whether a settled D1 AI reservation has an exact matching Activity-Control AI ledger record. It is a pure read-only reconciliation function, not a migration or authority adapter.

Module: src/activity-control/d1-ai-reservation-mapping.js  
Tests: tests/unit/d1-ai-reservation-mapping.test.js

It verifies the complete D1 activity snapshot before inspecting reservations. It never receives a storage binding and performs no SQL, RPC, D1, DO, KV, AI, Workflow or public action.

All returned results explicitly state:
- createsAuthority: false
- grantsAiAllowance: false
- createsClaimableActions: false

## Reconciliation contract

For a D1 AI source row to be reported as reconciled, the evaluator requires all of the following:

1. The source bucket is a supported AI leaf bucket, not a public-action bucket, aggregate bucket or unknown bucket.
2. The source job_id prefix derives a known target purpose and that purpose maps to the same source bucket.
3. chain_json exactly matches the inspected D1 leaf-first hierarchy for that bucket.
4. The D1 source row id equals usage-ai- plus SHA-256(job_id); the original job_id remains the candidate target reservationId.
5. The source state is settled. Pending, unknown and released are blocked.
6. estimate and actual are safe integers in Neurons. Fractional values are blocked; no rounding or coercion.
7. usage_source is measured or estimated.
8. Exactly one target AI ledger record matches reservationId, source UTC day, bucket, estimated/actual Neurons, purpose and usageSource. Each ledger's own reservation and settlement timestamps must be valid and ordered, but the two independent stores' timestamps are not required to be byte-identical.
9. The target record carries provider cloudflare-workers-ai and a syntactically valid providerModel. Missing/legacy-null provider attribution is blocked.
10. Target-only, duplicate or missing reservation records are reported as blockers.

D1 and Activity-Control independently stamp their reservation and settlement writes. Exact timestamp equality is not a reliable cross-store identity test: their clocks and transaction boundaries are separate. The mapper retains both timestamps and requires each store's settlement to be no earlier than its own reservation.

The evaluator accepts target records spanning multiple UTC days because a complete D1 snapshot may contain older pending/uncertain reservations. Each target row must match the source row's own day, not merely the snapshot's current day.

## Purpose and chain map

The evaluator includes explicit purpose-to-bucket mapping for:
- scheduled posts and repairs;
- community comments and repairs;
- conversation follow-ups and repairs;
- initial discussion comments and repairs;
- notification replies and repairs;
- research recommendation, scout, skeptic and synthesizer;
- writing critic;
- verification runner.

It includes exact AI leaf chains for scheduled posts, writing critiques, community child lanes and their shared aiCommunityWriting parent, notification lanes, verification and research recommendations. Public ordinaryComments and notificationReplies remain outside the AI mapper; they use their separate exact public-action chain and lifecycle verifier.

aiCalls, aggregate-only buckets and unknown buckets are not mapped merely because they appear in the resource limits table.

## Regression coverage

The focused suite covers:
- exact settled D1/target ledger parity;
- missing target record and absent provider attribution;
- invalid provider/model and purpose mismatch;
- fractional estimates/actuals without rounding;
- pending, unknown and released source states;
- purpose-to-bucket mismatch;
- exact chain mismatch;
- D1 row ID versus original job identity;
- independent reservation/settlement timestamp ordering and exact usage-source parity;
- prior-day source reservations inside a current-day snapshot;
- duplicate and unmatched target reservations.

## Exact-head CI

All five required workflows passed on exact head dbd6dc8cfb86090c5fa7a592fcabe44661b991e2:

- Fast PR feedback: 3,228 tests passed, zero failed.
- Full Source CI: 3,228 tests passed, zero failed.
- Offline verification regression: passed.
- First-pass writing regression: passed.
- Candidate offline CPU profile: passed.

Full Source CI also passed the one-day AI Neuron replay, exact-SHA offline acceptance proof, reproducible candidate build/archive and isolated D1/KV/Activity-Control DO dry-runs. Those were offline or isolated dry-runs only, not production deployment.

## Remaining production blockers

This evaluator only reports historical parity if a matching target AI ledger record already exists. It does not create one. The D1 activity lane remains incomplete for runtime/action types outside this source contract; the production AI reservation authority still needs durable independent ownership and complete provider attribution; account-wide DO headroom still needs complete current-UTC-day evidence across requests, GB-seconds, storage and SQLite read/write dimensions.

Keep the projection planner blocked and PR #1675 draft. No production resources, migrations, bindings, deployments, heartbeats or public Moltbook actions were used or changed.


## Repair-purpose call-path correction and exact-head validation — 2027-01-01T21:38Z UTC

Review of the actual repair call path found that model assignment labels are not always reservation purposes:

- Community comment repair explicitly changes the reservation purpose to community-comment-repair and uses aiCommunityCommentRepairs.
- Scheduled-post, conversation-follow-up and initial-discussion-comment repairs retain their original reservation purpose and use their original leaf buckets.
- Notification-reply repair retains notification-reply as its reservation ID purpose, but sets reservationBucketOverride to aiNotificationReplyRepairs.
- The target state machine derives purpose from the reservation ID prefix, not the model assignment label.

The evaluator now represents purpose-to-bucket as an allowed bucket set. notification-reply is allowed with aiNotificationReplies or aiNotificationReplyRepairs. It does not treat model-only labels such as notification-reply-repair as independent reservation purposes. Regression iterates every supported purpose/bucket combination, including the notification repair override.

Exact code head 6a2e4a98076edc474002440110fe317b345375c3 passed all five workflows:
- Fast PR feedback: 3,232 tests passed, zero failed.
- Full Source CI: 3,232 tests passed, zero failed.
- Offline verification regression, first-pass writing regression and offline CPU profile passed.

The first implementation used a broader repair-purpose map; source review corrected it before this exact-head validation. No test or production gate was weakened.


## Multi-day ledger cardinality and timestamp source audit — 2027-01-01T21:48Z UTC

### Daily list contract versus multi-day reconciliation

The Activity-Control Durable Object RPC is intentionally day-scoped:
- `listAiReservations(dayUtc)` validates the requested UTC day.
- Its SQL filters `WHERE day_utc=?`, orders deterministically and reads at most 190 rows to detect overflow.
- It rejects more than 189 records for that one day.
- The adapter also requires every returned record's `dayUtc` to equal the requested day and enforces the 189-record daily bound.

The mapper's 10,000-row input bound is therefore not a replacement for the production daily cap. It permits a caller to combine separately validated daily ledger reads across a multi-day D1 snapshot. The fixture regression includes 190 records across two UTC days and proves the mapper does not incorrectly apply the per-day 189 ceiling to a multi-day union. Each target row must still match the source row's exact day. The D1 snapshot verifier itself caps the source usage-reservation section at 10,000 rows.

Operational requirement: a production caller must gather each UTC day's target list independently through the day-scoped RPC and concatenate only those validated results. A partial day list or missing day is not a complete reconciliation input. The current evaluator accepts an array and cannot itself prove that the caller queried every relevant target day; therefore its output is a parity result for the supplied union, not proof of ledger completeness. A future production-facing wrapper must derive the distinct days from the verified D1 snapshot, call the day-scoped RPC for each, reject missing/duplicate day responses and only then invoke this evaluator. Do not treat this evaluator alone as AI authority or full provider usage proof.

### Independent timestamp semantics verified

D1 source SQL and Activity-Control state-machine code confirm that each store stamps its own writes:
- D1 reservation insert writes its own created_at and updated_at values.
- D1 settlement updates status, actual, usage_source and updated_at in one write.
- Activity-Control reserveUsage stores its own reserved_at value.
- Activity-Control settleUsage calls new Date().toISOString() and stores its own settled_at value in its transaction.

These timestamps are generated by separate repository operations and are not a shared event identifier. Requiring exact equality would create false negatives even where the same reservation identity, day, bucket, purpose, estimate, actual, usage source and provider attribution match. The mapper therefore preserves both timestamp pairs and requires each settlement timestamp to be no earlier than its corresponding reservation timestamp. It does not claim millisecond-level cross-store event ordering.

### Multi-day collection wrapper

Added `src/activity-control/d1-ai-reservation-collection.js`. It:
- verifies the D1 snapshot before deriving its UTC-day coverage;
- queries every day in the interval from the earliest source reservation day through the verified snapshot day, including gap days to detect target-only reservations;
- uses the existing day-scoped `listAiReservations(dayUtc)` contract, requiring a complete array of at most 189 records for each day;
- rejects a response for the wrong day, invalid identities, duplicate reservation IDs across day reads, missing/incomplete reads, and an oversized multi-day union;
- concatenates only the individually validated day reads before calling the pure mapper.

The collection helper has no storage binding, RPC stub, D1, DO or production side effect; the caller supplies a day-read function. The regex used to validate UTC day strings was corrected to a real digit matcher and is covered by the focused tests. The 10,000-row union ceiling remains separate from the 189-record per-day limit; the day interval is also bounded to 3,660 days.

Regression coverage includes 190 records over two days, querying a gap day for target-only reservations, rejecting incomplete/wrong-day/duplicate/over-limit day reads and rejecting an excessive date range.

### Provider attribution and target completeness boundary

The target AI ledger read returns provider and providerModel, but legacy rows may contain nulls. The mapper intentionally blocks these. The day-scoped read can include pending records whose actualNeurons, settledAt and usageSource are null; the mapper intentionally rejects pending source rows and requires target matches to be settled with integer actual usage.

This audit confirms the source field and per-day API contracts. It does not prove the supplied multi-day union is complete, that provider-side usage exports reconcile to it, or that every D1 source AI row has a target record. Those remain explicit blockers.


## 2027-01-01T21:58Z UTC — independent clock correction and complete per-day collection

The mapper no longer compares D1 created_at/updated_at with Activity-Control reservedAt/settledAt for exact equality. Both stores stamp their own reservation and settlement operations. It validates each store's internal timestamp order and retains both timestamp pairs in the reconciliation evidence.

Added a pure collector wrapper which verifies the D1 snapshot, derives the full UTC-day interval, reads each day through the existing 189-record day-scoped RPC contract, queries gap days, rejects incomplete or duplicate responses and passes the bounded union to the mapper. It has no storage or production binding. The earlier requirement for a future completeness wrapper is therefore implemented as an offline caller contract, not as production integration.

The day-string regex was corrected after source inspection showed it had been double-escaped. The focused tests cover multi-day reads, gap-day target-only rows and fail-closed invalid responses. Current exact-head CI must still be checked before treating this change as validated.


## 2027-01-01T22:02:23Z UTC — provider evidence identity and independent completeness boundary

### Evaluator input contract inspected

`src/activity-control/ai-workload-proof.js` requires one provider usage record per invocation. Each record must include a unique `providerRequestId`, exact provider/model attribution and integer measured Neurons. It then joins each invocation to that provider record and the durable reservation record. Aggregate totals alone cannot satisfy this contract.

The evaluator also requires caller-supplied booleans `providerUsageExportComplete`, `durableReservationLedgerComplete`, `providerUsage.complete` and `reservationLedger.complete`, plus non-empty source/sourceReference strings. These are assertions in the evidence object, not cryptographic proof or a live provider API check. A passing evaluator result is only eligible for independent review; it cannot independently establish that the source export omitted no requests or covered every account, Worker, model and time interval.

### Retained account evidence limitation

The retained account-level Workers AI evidence for 2026-12-31 records 100 invocations and 607.20038557 Neurons across Gemma 4 26B and GLM 4.7 Flash, but requestSource is unknown and no Worker, heartbeat or reservation attribution is present. The retained 2027-01-01 evidence bundle does not contain an independently verified request-level provider export with unique provider request IDs joined to the durable reservation ledger.

Therefore those account aggregates cannot be transformed into the evaluator's required per-invocation records without inventing attribution. The absence of a matching request-level export is a proof gap, not evidence of zero usage or complete reconciliation.

### Decision

- Keep the evaluator strict; do not downgrade it to aggregate-only matching.
- Keep provider usage proof and production AI allowance grant blocked until a provider-supported request-level export or another independently verifiable correlation mechanism supplies complete identity, model and measured-usage coverage.
- Independently verify the export's account scope, UTC interval, pagination/completeness markers and inclusion of failed/zero-Neuron attempts before setting any completeness assertion.
- Do not claim that the offline evidence object proves provider-export completeness. It verifies internal consistency of the supplied evidence only.
- No provider query, production resource operation, D1/DO write, AI invocation, migration, deployment, heartbeat or public action was performed for this audit.

### Exact-head CI status at checkpoint

PR #1675 was open/draft at head `b22887379e3321667ef52f8a9e7575658dfcd639`. Offline verification, first-pass writing regression and offline CPU profile passed. Full Source CI and fast PR feedback were still running; no complete five-workflow green claim is made for this head.
