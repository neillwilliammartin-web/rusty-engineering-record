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

## What this does not prove

This is a read-only reconciliation view, not a durable target reservation store and not the atomic eight-section production projection. It does not establish AI provider-usage reconciliation, reservation settlement parity, account-wide Durable Object headroom or production runtime integration. The projection planner must continue to classify both reservation sections as historical-only, and the overall projection remains blocked by unsupported runtime mappings.

## Validation status at 2027-01-01T20:30Z

The implementation and four fixture tests have been committed to PR #1675. GitHub had not yet returned a workflow run for the exact new head when this record was written. Therefore no test or CI pass is claimed for this slice until exact-head workflows complete.

No production D1/KV/DO/AI/Workflow operation, migration, deployment, heartbeat, public Moltbook action, paid resource or Barry Onions resource was used or changed.
