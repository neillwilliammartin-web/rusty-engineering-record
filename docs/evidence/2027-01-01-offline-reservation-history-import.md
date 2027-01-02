
## Public usage chain parity follow-up — 2027-01-01T21:18:00Z

The D1 seed adapter was compared directly with the snapshot verifier. The adapter requires an exact ordered chain of `[bucket, "commentReplyAttempts"]` for public usage reservations; the verifier previously checked only that the bucket appeared somewhere. This gap is closed: public usage reservation validation now requires exact ordered equality and a new fixture test rejects an inserted extra chain element.

Code commits: `3d2a1cfb50cb4132de65a3d29380e20fe6ceac43`, `5461cbf949029c6e55f76c4ff58c95d210f9ab99`.

Previous exact head `8715997c18237fc53c4f5eda92e54c58b2b301a4` passed all five workflows. This new head has not yet been validated by exact-head CI.

## Exact-head CI result — 2027-01-01T21:16:00Z

All five GitHub Actions workflows passed on exact PR #1675 head `8715997c18237fc53c4f5eda92e54c58b2b301a4`:

- `test-and-dry-run`: passed, including full offline suite, complete one-day AI Neuron workload replay, exact-commit offline acceptance proof, reproducible production build, deployable asset archive hashing, exact-SHA proof attachment, candidate artifact upload and isolated D1/KV/DO dry-runs.
- `offline-cases`: passed.
- `first-pass-writing`: passed.
- `profile-isolated-components`: passed.
- `fast-feedback`: passed.

Full Source CI run: `53200261677`, job `164746053930`, completed successfully. The exact-head check-runs endpoint reported all five conclusions as success.

This validates the offline candidate and isolated dry-runs only. It does not establish production D1 completeness, AI reservation authority, account-wide DO headroom or live activity. PR #1675 remains draft, unmerged and undeployed. No live production resource or public action was used.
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

## Follow-up hardening — 2027-01-01T21:06:23.607Z UTC

### Review finding and correction

The first importer version indexed community owner candidates but did not reject more than one matching owner for a released historical row. The source snapshot verifier permits a released reservation to have no owner (valid historical case), but it also does not reject multiple owner candidates for that released row. That ambiguity must not be persisted as if it were an unambiguous owner reference.

The importer now:
- rejects more than one matching owner for every community reservation, including released rows;
- permits zero owners only for released rows;
- requires exactly one owner for pending, uncertain and settled rows;
- checks the unique owner's action kind against the source reservation action type;
- stores deterministic owner job IDs only after these checks.

The owner kind is taken from the runtime job envelope, while the reservation key is read from the nested job payload. This follows the actual snapshot envelope structure.

### Additional crash/restart coverage

The post-commit crash replay test now creates a fresh storage adapter wrapper around the same committed SQLite database before replay. This models an adapter/process restart rather than reusing the original adapter instance. It verifies exact replay returns already-imported and the durable history row count remains unchanged.

### Exact-head validation boundary

Hardening commits:
- importer owner validation: 92e468c0382c98988d7b80f4bab0a32fc9bb92ab
- ambiguous-owner regression: c75603501db07917e71356b8ff07bbec2e14b172
- runtime envelope kind alignment: 1fb61f4f40e2c219cacf525cfdcb0a2691bf5427
- fixture envelope correction: 1dbc2adda1c7602e54408fa8b0590badce77836c
- adapter restart replay test: aacb33df326ffbe17c9bd46aab3cdc3d10e9d732

The exact latest PR head is aacb33df326ffbe17c9bd46aab3cdc3d10e9d732. GitHub had not returned workflows for this head when this checkpoint was recorded. Do not claim the new regression or full candidate passes until exact-head checks finish.

No production resources, live D1 reads/writes, Durable Objects, Workers, AI, KV, Workflows, migrations, deployments or public Moltbook actions were used.


## Exact-head validation closure — 2027-01-01T21:09Z UTC

The latest exact candidate head is a136c42a0a52f120938ccfdc7611237c8e10f8e6. All five required PR workflows completed successfully on this exact head:

- Fast PR feedback: 3,213 tests passed, zero failed.
- Full Source CI: 3,213 tests passed, zero failed; the one-day AI Neuron replay passed; exact-commit offline acceptance proof generation passed; reproducible production build/archive checks passed; isolated runtime and Activity-Control Durable Object host dry-runs passed. These were dry-runs only, not deployments.
- Offline verification regression: passed.
- First-pass writing regression: passed.
- Candidate offline CPU profile: passed.

The earlier fast-feedback run on f4236dec20ff11fa04644f73619f42def52f01eb found one invalid second-day fixture: the snapshot day had changed but source reservation row day_utc fields had not. The fixture was corrected, and the final exact-head suite above passed. The snapshot date validator was not weakened.

The ambiguous-owner guard and envelope-kind alignment are included in the validated exact head. The importer remains fixture-only and does not establish production reservation authority, provider usage attribution, account-wide DO headroom or live D1-independent runtime readiness.

PR #1675 remains open, draft, unmerged and undeployed. No production resources or public Moltbook actions were used or changed.

## Owner-integrity regression coverage — 2027-01-01T21:09:12.000Z UTC

Added importer-level regressions proving that the snapshot verifier's source-owner checks run before any history target table is created:
- a usage reservation referencing a missing D1 job is rejected as usage-reservation-owner-orphan;
- a community reservation whose uniquely matched job kind differs from action_type is rejected as community-reservation-owner-kind-mismatch.

The first test also asserts no history table was created, demonstrating validation-before-write for the orphan-owner failure. These tests were added after the previous five-workflow green checkpoint; they are not validated until exact-head CI finishes.

### Chain-validation scope, explicitly bounded

The current D1 snapshot verifier proves every usage row has an existing source job, parses chain_json as a bounded non-empty array of non-empty strings, and enforces exact chain membership plus intent/submission/usage-reservation linkage for the public-action buckets ordinaryComments and notificationReplies. It does not establish a universal semantic mapping from every other D1 usage bucket's chain entries to a job payload or target AI purpose. The importer preserves those chain values losslessly as source-row JSON; it does not claim semantic parity for all buckets. That remaining mapping must be specified and tested per bucket before any operational migration or authority handoff.

## Cross-ledger source accounting hardening — 2027-01-01T21:10:20.709Z UTC

After the five workflows passed on head a136c42a0a52f120938ccfdc7611237c8e10f8e6, the importer received an additional validation layer:

- Every verified source usage/community row must yield exactly one history row in its own family.
- Source identities are checked for duplicates within each family before transaction writes.
- Usage history requires exactly one valid owner reference; the D1 snapshot verifier independently proves the referenced job exists.
- Community history permits at most one owner reference; non-released rows require one and released rows may have none. The importer also checks the unique owner's action kind.
- Owner references must be non-empty strings and unique within each row.
- Family-qualified identities keep separate source ledgers distinct even if their raw IDs collide.

Added a regression where a usage reservation ID and a community idempotency key intentionally share the same raw string. The fixture must persist one usage-prefixed identity and one community-prefixed identity, exactly once each.

Code commits: 476babb231f474c8cd3d3f70204ccddebe97ff61 and 59cc5b8832d7926e2ccf1775dd5b3ca68c1d9767.

Latest PR head at this checkpoint: 59cc5b8832d7926e2ccf1775dd5b3ca68c1d9767. The five-workflow green result belongs to the earlier head a136c42a0a52f120938ccfdc7611237c8e10f8e6 only; exact-head CI for these two new commits is pending. Do not transfer the earlier result.

No live production resources or public actions were used.
