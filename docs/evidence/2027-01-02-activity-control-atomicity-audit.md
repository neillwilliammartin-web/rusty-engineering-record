# 2027-01-02 — Activity-Control atomic claim and live-port audit

## Scope

Read-only source audit of the current candidate's Activity-Control state machine, submission protocol store, Worker entrypoint, runtime factory and production Wrangler config. No live Cloudflare calls, D1/DO writes, binding changes or deployment.

## What is already atomic

RustyActivityControlStateMachine.claimAction() uses one transactionSync() to verify:

- the current UTC day and unexpired seeded budget grant;
- ownership and expiry of the active heartbeat lease;
- prepared action identity, profile, day and expiry;
- daily post/comment caps and the shared comment/reply budget;
- per-heartbeat comment/reply cap;
- profile comment pacing and global public-action spacing;
- the action's prepared→started transition and claim token;
- shared pacing timestamp and post cooldown state.

For a thread action it also validates the linked reservation, changes pending→started and reads the reservation/budget back before returning. A throw inside this transaction rolls back the action claim and pacing writes.

## Split authority that remains

The current public wrapper exposes separate calls:

- prepareAction() — stores the action manifest in one transaction;
- reserveCommunityAction() — validates owner job/intent and reserves the daily slot in a separate transaction; it does not require the active heartbeat lease;
- claimAction() — validates lease/caps/pacing and starts the action in a separate transaction; only thread reservations are consumed in this transaction;
- prepareSubmission() — creates the prepared submission marker in its own transaction;
- applySubmission() — applies the submission transition in its own transaction.

There is no combined transaction that starts the action, changes the community reservation to started, persists the one-way send permit and transitions the submission marker from prepared→started. A failure between those operations can leave a partial durable state even though no POST should be allowed. The ordinary-comment and notification-reply reservation linkage is not yet proven equivalent to the thread path.

## Production wiring status

- wrangler.production-live.jsonc contains D1, AI and Workflow bindings, but no Activity-Control Durable Object binding.
- src/activity-control/index.js exports a plain RustyActivityControl class, not a DurableObject subclass; its default fetch handler returns 404.
- src/worker/index.js exports the retired RustyCoordination class (410) and no Activity-Control class.
- src/worker/runtime-factory.js has no Activity-Control port binding.
- The wrapper constructs RustyActivityControlStateMachine with verifyBudgetGrant: () => false. seedDay() therefore fails closed with account-wide-durable-object-budget-unverified. No seed or public action can be authorised by this class in production.

## Required implementation

1. Define and validate one owner identity spanning action manifest, job, action intent, community reservation and submission record: day, profile, action/job IDs, idempotency key, action kind, target, content hash and reservation ID.
2. Refactor submission protocol storage to expose a transaction-internal transition primitive that does not open a nested transaction.
3. Add one Activity-Control method that, inside a single SQLite transaction:
   - verifies current day, unexpired budget grant and active heartbeat lease;
   - verifies action/job/intent/reservation ownership;
   - checks daily, per-heartbeat, profile and global pacing limits;
   - changes reservation pending→started for every community kind;
   - changes action prepared→started;
   - changes submission prepared→started and persists one unique send permit;
   - reads back all three records and returns POST permission only after all agree.
4. Exact command replay must return no second POST permit. Changed owner, reservation, target, content hash or permit must conflict.
5. Inject crashes before and after each write. Every failure must roll back all writes; restart/replay must preserve one coherent state.
6. Make the Worker-facing port expose only the atomic method for send authority. Legacy separate claim/start routes must not authorise POST.
7. Keep the production DO binding absent and budget verifier closed until account-wide quota/headroom proof, import parity and explicit user approval.

## Acceptance

- No partial action/reservation/submission state after any injected failure.
- Exactly one durable send permit for one command; replay never returns a second permit.
- All profiles and action kinds share the same daily/heartbeat/pacing authority.
- Ordinary comment, notification reply and thread reservations are owner-bound and transition atomically with action/submission.
- No legacy entrypoint can start a public action outside the atomic port.
- All tests use local fixture SQLite; no production D1/KV/DO/AI/Workflow resource is consumed.

## Progress

Job 10 remains 20%. The audit identifies the existing atomic sub-transaction and the missing cross-record transaction; implementation and crash/replay proof are still required.


## 2027-01-02T01:45:00Z UTC — transaction-internal submission primitive

- Refactored the submission protocol store to expose read/apply primitives that operate inside an existing SQLite transaction without opening a nested transaction. The public store methods retain their own transaction wrapper and delegate to the same primitive.
- Added a DO-SQLite test that calls the new primitive inside an outer transaction, injects a pre-commit crash, confirms the submission remains prepared, then commits the prepared→started transition and verifies exact replay returns postAllowed=false.
- This is the first reusable building block for the cross-record Activity-Control transaction. It does not yet integrate action claim, reservation start and submission start into one operation; Job 10 remains 20% pending that combined method and full crash matrix.


## 2027-01-02T01:47:00Z UTC — transaction-internal primitive passed exact-head CI

- Exported readSubmissionInTransaction() and applySubmissionInTransaction() so the submission protocol can be read or transitioned inside a caller-owned DO SQLite transaction without nesting transactionSync(). Existing public store get/apply methods wrap and delegate to these same primitives.
- Added a crash-injection test: apply prepared→started inside an outer transaction, throw before commit, and confirm state remains prepared; then commit the same transition and confirm exact replay is idempotent and returns postAllowed=false.
- All five required workflows passed on exact head `865a3d5aed03bb9f5fdf6578adff9dbd28e5269e`; Source CI 3,306/3,306 passed. Artifact retained. This is a tested building block only; no combined claim/send authority or live DO binding exists yet.
- Job 10 advances to **25%**. The production budget verifier remains closed and no production resource was used.
