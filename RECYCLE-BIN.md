# Rusty repository recycle bin

This is the control index for reversible branch archival in
`neillwilliammartin-web/rusty-engineering-record`.

## Operating rules

- Archive an obsolete branch by creating a new ref at the **exact original commit SHA**.
- Verify the archive ref resolves to that exact SHA before recording it as archived.
- Preserve the original branch until archive verification succeeds and a supported,
  auditable branch-delete operation is available.
- Restore by creating a new branch from the recorded SHA; never reconstruct commits.
- Never archive or remove production/release branches, D1 backups, automation branches,
  or branches explicitly retained as future work without separate review.
- Never infer obsolescence from age or a merged PR alone. Compare the exact branch head
  with the current production release and inspect PR intent and unique commits.
- This index is a ledger, not a substitute for the archived Git ref.

## Archive entries

| Archived on (UTC) | Original branch | Original commit SHA | Archive branch | Related PR | Reason | Original ref |
|---|---|---|---|---:|---|---|
| 2026-12-24 | `release-marker/profile-b-comment-fairness-20261224` | `78fa354fd44be59130d6822ac1c19cfaf0c806b6` | `archive/recycle-bin/2026-12/release-marker-profile-b-comment-fairness-20261224` | [#1147](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1147) | Merged release-marker branch; PR #1147 merged into `rusty-production-release-20261211` at `2fe2bb66833b4812371e5ecae872d2591740660e`. The original commit is retained intact for rollback/audit. | Retained pending verified delete capability |
| 2026-12-24 | `candidate/rusty-0045-boundary-and-notification-retry-20261224` | `9f13bfd5979afd734134914b5a470d09711550c7` | `archive/recycle-bin/2026-12/candidate-rusty-0045-boundary-and-notification-retry-20261224` | [#1146](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1146) | Merged candidate; PR #1146 is merged and the exact branch head is 0 commits ahead / 11 behind the current production release branch. No unique commits remain to preserve outside this exact archive. | Retained pending verified delete capability |
| 2026-12-24 | `candidate/rusty-commenting-recovery-consolidated-20261224` | `3b1b28a6e9b215fe0d7de992db37e7161c0c6172` | `archive/recycle-bin/2026-12/candidate-rusty-commenting-recovery-consolidated-20261224` | — | No PR is associated with this ref; its exact head is already an ancestor of the current production release (0 commits ahead / 16 behind). Exact archive verified. | Retained pending verified delete capability |

## Capability status

- Exact-SHA archive branch creation: available and used.
- Archive ref verification: each entry is compared against its recorded original SHA.
- Restore by exact-SHA branch creation: available.
- Original branch deletion: **not currently exposed by the connected GitHub actions**.
- Therefore, original refs remain in place until a safe supported delete operation is
  available. Do not simulate deletion by moving a branch to another SHA.

## Required record for every future entry

Record the UTC archive date, exact original branch name, exact original head SHA,
archive branch name, related PR(s), evidence/reason for obsolescence, verification
result, and whether the original ref remains or has been removed.
