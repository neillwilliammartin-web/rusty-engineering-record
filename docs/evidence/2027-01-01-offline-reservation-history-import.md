# Offline reservation-history fixture importer — 2027-01-01

## Purpose

Add a fixture-only, non-claimable target for the two D1 reservation source families after the lifecycle mismatch review. Do not copy historical D1 reservations into the operational Activity-Control AI or community reservation stores.

## Implementation

- Module: src/activity-control/offline-d1-reservation-history.js
- Tests: tests/unit/offline-d1-reservation-history.test.js
- The importer requires storage.fixtureOnly === true and a SQLite exec/transactionSync interface.
- It verifies the complete fingerprinted eight-section D1 snapshot before writing.
- It stores usage and community rows in a separate history table, keyed by family and type-qualified source identity.
- Every source row is preserved as JSON, including all lifecycle states, nullable values, fractional estimates and optional extension fields.
- Usage owner references retain the source job_id. Community owner references are derived from matching job payload reservation keys and sorted deterministically; released rows with no owner preserve an empty owner-reference list.
- A separate import manifest records UTC day, source fingerprint, exact family counts and import timestamp.
- One SQLite transaction contains manifest and both history families. Exact replay verifies all row fields. A changed same-day fingerprint, different-day import, non-empty target or tampered readback fails closed.
- Explicit result flags remain false: createsAuthority, grantsAiAllowance and createsClaimableActions. The fixture creates only the two history tables; it does not create operational AI/community reservation tables or expose claim/settle/release APIs.

## Crash and replay coverage

Tests cover interruption after manifest, after usage rows, after community rows and before commit; each pre-commit interruption must roll back the manifest and every history row. A post-commit crash is recovered by exact replay. Additional checks cover fractional estimate preservation, released lifecycle preservation, extension fields, owner references, fingerprint conflict, target tampering, non-fixture storage and second-day rejection.

## Validation checkpoint

Code/test head: f4236dec20ff11fa04644f73619f42def52f01eb.

At 2027-01-01T21:03Z, the exact-head PR checks showed:
- First-pass writing: passed.
- Offline verification: passed.
- Offline CPU profile: passed.
- Fast PR feedback: running.
- Full Source CI: running; targeted research/editorial regressions passed, dependency advisory gate passed, and the full offline test suite was running.

Do not claim the new importer tests or full candidate are green until both running workflows finish on this exact head. If any test fails, fix the fixture/code without weakening the snapshot verifier or safety assertions, then rerun exact-head CI.

## Boundary

This is offline fixture storage only. It does not wire the importer into the live Worker or production Durable Object, create a namespace/binding, seed a daily budget, grant AI allowance, create public-action claims or perform any production operation. PR #1675 remains draft, unmerged and undeployed.
