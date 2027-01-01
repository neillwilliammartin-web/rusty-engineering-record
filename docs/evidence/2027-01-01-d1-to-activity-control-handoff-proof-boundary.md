# D1 → Activity-Control handoff proof boundary — 1 January 2027

## Purpose

Record what the current candidate actually proves about transferring Rusty's daily D1 activity state into the separate Activity-Control Durable Object, and identify the missing atomic handoff contract. This is an offline architecture review, not approval to create a production binding, install a D1 fence, or seed a live namespace.

## What is already proved in source/offline fixtures

1. **Consistent D1 source snapshot.** `readD1ActivitySnapshot()` reads the eight required D1 ledger sections through one admitted transactional D1 batch. Each section uses a bounded cap+1 overflow sentinel; the result is paged, byte-capped, fingerprinted and passed through `verifyD1ActivitySnapshot()`. The verifier checks row identities, ownership and cross-record action/reservation lifecycle relationships.
2. **Durable fixture staging.** `createD1ActivitySnapshotImportStore()` stores a fingerprinted manifest and ordered pages in SQLite fixture storage. Finalization reassembles and re-verifies the full snapshot, then marks it complete transactionally. Conflicting same-day fingerprints, page substitutions, incomplete inventories and corrupt readback fail closed. This is not a DO import API or production storage.
3. **Reservation-owner inspection.** `readD1CommunityReservationSeed()` checks bounded community reservation rows and separately inspects unresolved community and public-action usage reservation owners, including jobs, intents, submissions and outcome history. Ambiguous or incomplete ownership becomes an issue/status rather than an assumed clean state.
4. **Fail-closed seed gate.** `RustyActivityControlStateMachine.seedDay()` rejects unresolved public actions, pending/uncertain community reservations, incomplete or non-empty unresolved public-usage owner inventories, mismatched settled community counts, unverified public counts and unverified budget grants. It rejects thread manifests until the thread reservation port is present. The production budget verifier is deliberately hard-closed.
5. **One-way fixture fence.** The local-only SQL fixture blocks new `action_submission` inserts and new prepared→started send claims while preserving existing submission rows. It permits receipt/readback completion for sends already marked started before the fence. The fixture is not in `migrations/`.

## Critical missing handoff proof

The above parts are not yet one end-to-end protocol:

- The snapshot reader produces one fingerprinted, transactional eight-section snapshot, but `readD1CommunityReservationSeed()` accepts a repository/day/time and performs its own reservation, candidate, job and public-action-state reads. It does not consume the verified snapshot or return its fingerprint. Those separate reads are not proven to be the same D1 generation as the snapshot.
- `seedDay()` accepts a caller-supplied fingerprint alongside independently supplied daily counts, heartbeat counts, pending-action counts, reservation-owner inventories, settled community rows and manifests. There is no current orchestrator that derives every seed argument from one verified snapshot and binds the entire seed payload to that snapshot fingerprint.
- Fixture snapshot staging and state-machine seeding are separate stores. There is no production DO import RPC, immutable import acknowledgement, exact readback of the complete seeded payload, or durable cross-system record proving that the DO accepted exactly the D1 snapshot fingerprint and counts.
- The fence is still only a local SQL fixture. There is no separately reviewed production migration, no measured trigger billing proof for the final trigger set, and no demonstrated atomic ordering between fence activation, in-flight action drain, final D1 snapshot, DO import and acknowledgement.
- Old Workflow / Worker paths have not been exhaustively proven unable to bypass the fence or write/start actions after the handoff. Existing prepared/started records must be inventoried and reconciled; uncertain public actions must never be resent.

Therefore a verified snapshot, a complete adapter result, or an offline successful `seedDay()` call alone is **not** evidence that production authority has transferred.

## Required cutover protocol before production consideration

1. **Inventory and drain:** enumerate every prepared/started submission, every unresolved usage/community reservation, and every legacy public action lacking a submission marker. Reconcile existing started sends using authoritative evidence; preserve uncertain outcomes and never resend them.
2. **Fence old writers:** install a separately reviewed, measured production D1 fence that blocks all new submission creation and all new send-start transitions while allowing only the minimum evidence completion needed to drain already-started sends. Prove every old Worker/Workflow writer is fenced or retired.
3. **Take the final source snapshot:** only after the fence is active and the started-send drain is complete, read all eight source sections in one transactional batch and fingerprint that exact generation.
4. **Derive seed solely from the snapshot:** build every seed field from the verified snapshot; do not issue separate unfingerprinted owner/count reads. Require complete source coverage, exact owner/action/reservation linkage, verified public counts and no unresolved actions/reservations.
5. **Import and acknowledge:** send the immutable fingerprint plus the complete seed payload to the DO. In one DO transaction, persist the fingerprint, all seed rows and a receipt containing exact section counts. Replays with the same fingerprint and identical payload return the same receipt; any same-day fingerprint or payload conflict fails closed.
6. **Verify both sides:** read back the complete DO seed and compare the canonical payload, fingerprint, section counts and acknowledgement. Persist the acknowledgement durably in the handoff record. Missing, partial, stale or conflicting readback leaves the cutover blocked.
7. **Only then consider new authority:** production action/AI budget grants remain separately gated by measured account-wide headroom and durable AI reservation proof. No old writer or normal-D1 path may retain an alternate send authority.

## Latest local fence hardening — 1 January 2027

The fixture trigger set has been extended to reject invalid updates to an existing submission after the fence:

- prepared→receipt-saved is rejected (a receipt cannot be fabricated for a send that was never marked started);
- updates that alter the top-level owner/identity columns are rejected;
- updates that alter immutable action identity or unrelated payload fields are rejected;
- already-started→receipt-saved→readback-saved remains permitted for drain;
- prepared→readback-saved remains permitted for legacy outcome reconciliation, subject to the application repository's authoritative outcome check.

A local SQLite smoke check exercised the new trigger SQL: the three prohibited updates aborted with the expected trigger error and the legitimate started→receipt→readback path succeeded. This smoke check is supplementary only; the exact-head GitHub CI is the authoritative regression run and is still pending for the new fixture hardening at this checkpoint.

## Disposition

- D1 projection remains blocked.
- D1 snapshot staging remains fixture-only.
- Reservation rows remain historical/reconciliation inputs, not operational authority.
- The community seed adapter remains read-only and is not wired into a live seed operation.
- Production budget grants, AI allowance grants, D1 fence activation, DO namespace/binding, deployment and public actions remain closed.
- PR #1675 remains draft/open/unmerged/undeployed. No production D1/KV/DO/AI/Workflow operation, migration, deployment, heartbeat, public Moltbook action, paid resource or Barry Onions resource was used or changed.
