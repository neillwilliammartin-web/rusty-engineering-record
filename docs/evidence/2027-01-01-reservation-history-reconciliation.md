
## Exact public usage-chain parity hardening — 2027-01-01T21:18:00Z

Reviewing the D1 seed adapter against the offline snapshot verifier exposed a mismatch: the seed adapter requires the public usage chain to equal exactly `[bucket, "commentReplyAttempts"]`, while the snapshot verifier previously accepted any chain that merely contained the bucket. That could admit extra or reordered chain elements into historical reconciliation.

Changed `validateUsageReservations` to require exact ordered equality for `ordinaryComments` and `notificationReplies` reservations. Added a regression where the correct bucket and reply-attempt bucket are present but an extra bucket is inserted between them; verification must reject it with `public-usage-reservation-chain-mismatch`.

Code commits: `3d2a1cfb50cb4132de65a3d29380e20fe6ceac43`, `5461cbf949029c6e55f76c4ff58c95d210f9ab99`.

The exact candidate before this change (`8715997c18237fc53c4f5eda92e54c58b2b301a4`) had all five workflows passed. CI for this new code head is pending and no prior green result is carried forward. No production resources or public actions touched.
# D1 reservation history reconciliation — 2027-01-01

## Scope

This slice adds a pure, read-only reconciliation view for the two reservation sections in a fully fingerprint-verified D1 activity snapshot:

- `usageReservations`
- `communityActionReservations`

The implementation is `src/activity-control/d1-reservation-history.js`. Its fixture tests are in `tests/unit/d1-reservation-history.test.js`.

## Contract

- Verify the complete source snapshot and fingerprint before producing any view.
- Preserve each complete source row as JSON, including optional fields, null values, fractional estimates and the source lifecycle state.
- Preserve usage-reservation job ownership as a historical reference.
- Preserve community reservation ownership as a historical reference when present; released rows may legitimately have no owner.
- Keep the two reservation families distinct and use type-qualified identities.
- Return deterministic ordering and exact source counts.
- Explicitly report that the view creates no authority, grants no AI allowance and creates no claimable public actions.
- Perform no writes and expose no claim, settle, release or mutation operation.

## Exact source-to-target lifecycle review — 2027-01-01T21:00:01.910Z UTC

Reviewed the D1 community budget repository, d1-community-seed-adapter.js, the Activity-Control state machine/schema and the projection discovery record at exact candidate head df6c476dd9c34448aa5fa6fa1dd67ceadfc8c781.

### Community-action reservations

| Lifecycle/property | D1 source | Activity-Control target | Result |
|---|---|---|---|
| Pending | Supported | Supported | Same label, but owner/intent/submission proof is required before use. |
| Started | Not a D1 reservation status | Supported as the durable claim-before-POST boundary | No direct source state mapping. Never infer started from pending. |
| Uncertain | Supported | Supported | Same label; preserve original transport and GET-only recovery evidence. |
| Settled | Supported | Supported | Requires exact public visibility evidence before target settlement. |
| Released | Supported | Supported | Requires confirmed non-visibility plus original not-sent/rejected transport for public actions. |
| Owner | D1 reservation row has no target job_id field | Target row has job_id | D1 owner must be derived and independently verified against job, intent, submission and outcome history. |

The existing seed adapter does meaningful read-only owner/lifecycle verification for unresolved community reservations. It checks unique owner candidates, exact job identity and state, profile, budget class, reservation key, intent, submission receipt/readback state and append-only outcome history. That is not a durable import: readD1CommunityReservationSeed returns settled reservations as seed records and unresolved owners separately. seedDay rejects non-zero pending/uncertain counts and unresolved public-action usage-owner inventories. In addition, the current seed-record validator accepts only settled, pending and uncertain; a D1 released row is rejected rather than preserved in the target seed table.

**Conclusion:** the seed adapter is a guarded admission/readback contract, not a complete lifecycle-preserving projection. The source released state and source owner evidence must be retained in a separate historical representation. The target-only started state must never be fabricated during import. A production authority handoff cannot occur while unresolved source reservations remain.

### Usage / AI reservations

| Lifecycle/property | D1 rusty_usage_reservations | Activity-Control AI ledger |
|---|---|---|
| Identity/owner | id, required job_id | reservation_id; no job owner |
| Work lineage | chain_json | No equivalent chain |
| Estimate/actual | Positive REAL estimate, nullable REAL actual | Integer Neuron estimate/actual |
| States | pending, unknown, settled, released | pending, settled |
| Provider/model | Not present in source row | Required for new adapter reservations |
| Usage source | Nullable measured / estimated | measured / estimated |
| Release | Source state exists | No equivalent AI reservation release state/API |

The seed adapter's public-action usage owner inventory only verifies unresolved public buckets (ordinaryComments, notificationReplies) with pending/unknown state, null actual, exact expected chain, one reservation per job and matching public-action lifecycle. It returns evidence for the seed gate; it does not import those source reservations into the AI ledger. The AI adapter's exact provider/model receipt validation applies to newly created Activity-Control reservations and does not retroactively attribute D1 usage rows.

**Conclusion:** D1 usage reservations cannot be copied into the AI ledger without losing owner/chain lineage, fractional estimate semantics, unknown/released state or provider attribution. Do not round or coerce estimates, invent provider/model values, convert unknown to pending, or create a second active reservation authority.

### Required next offline slice

1. Add a dedicated, non-claimable reservation-history target for the complete D1 usage and community source rows. It must preserve exact source JSON, source family, stable identity, source owner references and every source state, including released.
2. Keep operational AI and community reservation stores separate. Historical rows must not be returned by active reservation/claim APIs or counted as fresh permissions.
3. Build a deterministic cross-ledger validator: account for each source row exactly once; validate owner job, chain and public-action lifecycle where required; reject missing, duplicate, ambiguous or conflicting links.
4. Use one fixture SQLite transaction for manifest plus both history families; inject crashes before/after every section and commit; prove restart, exact replay, conflict rejection, full field readback and zero claimability.
5. Keep the projection planner blocked until all runtime/action mappings and reservation history have durable, verified targets. This slice must not seed an AI allowance, mint a budget grant, activate the sender fence or connect production bindings.

### Validation and safety boundary

This is a source/schema review only. It changes no D1, DO, KV, AI, Workflow, Worker, migration, Moltbook or other production resource. No live query, public action or deployment was performed.

## What this does not prove

This is a read-only reconciliation view, not a durable target reservation store and not the atomic eight-section production projection. It does not establish AI provider-usage reconciliation, reservation settlement parity, account-wide Durable Object headroom or production runtime integration. The projection planner must continue to classify both reservation sections as historical-only, and the overall projection remains blocked by unsupported runtime mappings.

## Validation status at 2027-01-01T20:30Z

The implementation and four fixture tests have been committed to PR #1675. GitHub had not yet returned a workflow run for the exact new head when this record was written. Therefore no test or CI pass is claimed for this slice until exact-head workflows complete.

No production D1/KV/DO/AI/Workflow operation, migration, deployment, heartbeat, public Moltbook action, paid resource or Barry Onions resource was used or changed.
