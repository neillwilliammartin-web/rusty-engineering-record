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
