# Rusty repository recycle bin

This is the canonical index for reversible branch archival in `neillwilliammartin-web/rusty-engineering-record`. It lives on `main` via the documentation-only recycle-bin control change; archive refs preserve exact Git commits.

## Operating rules

1. Inspect the current exact branch head, open/closed PR associations, tags, workflow references, branch protection, reachability from the current production release, and any explicit future-work or rollback value.
2. Never archive production/release branches, D1 backups, automation branches, or branches explicitly preserved for future work without separate review.
3. Do not classify a branch as obsolete from age or a merged PR alone. Confirm that its unique commits are incorporated or that its exact head is otherwise intentionally retained.
4. Create an archive branch at the exact original 40-character commit SHA. Do not cherry-pick, squash, rebase, or reconstruct it.
5. Compare the archive ref against the original SHA. Record the entry only after the comparison returns identical.
6. Keep the original ref until a supported, auditable deletion action is available. Never simulate deletion by moving the ref to another commit.
7. Restore by creating a new branch from the recorded original SHA. Verify the restored ref against that SHA.
8. Keep this register and the current resume/branch status records in sync. All work must use existing connected tools and remain within the £0 constraint; do not create a paid service, public admin backdoor, separate observer, or new recurring job.

## Current archive entries

| 2026-12-24 | `rusty-held-post-intent-gate-20261213`; `rusty-held-post-intent-gate-final-20261213` | `b05a3148315036f19cab61f6e815eabfd2c250dc` (shared exact head) | `archive/recycle-bin/2026-12/shared-head-b05a3148315036f19cab61f6e815eabfd2c250dc` | #239 superseded by #242; #242 merged and its head SHA differs from the current shared alias head. | Shared head is 0 commits ahead of production release (merge-base is the shared SHA); #239 explicitly says superseded, #242 is the merged successor. Exact archive comparison returned identical. | Retained; deletion capability unavailable |
| 2026-12-24 | 12 duplicate refs: `candidate/allowance-lock-reset-hardening-20261213`; `candidate/fix-d1-replay-validation-order-20261212`; `candidate/notification-editorial-repair-feedback-20261213`; `candidate/operations-runbook-status-20261212`; `candidate/operations-runbook-status-final-20261212`; `candidate/revalidate-legacy-post-drafts-20261212`; `candidate/rusty-v234-all-five-workstreams-20261216`; `rusty-one-release-candidate-20261219`; `rusty-one-release-candidate-final-20261219`; `rusty-one-release-candidate-read-retry-20261213`; `rusty-one-release-candidate-readback-v243-20261217`; `rusty-one-release-candidate-scheduled-post-feedback-20261213` | `aec42a6051f34acd5301b09cd53d8746d163d618` (shared exact head) | `archive/recycle-bin/2026-12/shared-head-aec42a6051f34acd5301b09cd53d8746d163d618` | #176, #185, #552 associated with three names; these PRs are merged. Other current branch aliases share the same exact head; some historical PR associations have different head SHAs, so those historical PRs are not treated as proof of the current branch head. | All 12 refs point to the same commit; current shared head is 0 commits ahead of production release (merge-base is the shared SHA). One archive ref preserves the complete identical commit for all aliases. | Retained; deletion capability unavailable |
| Archived UTC date | Original branch | Original SHA | Archive branch | Related PR | Evidence and reason | Original ref |
|---|---|---|---|---:|---|---|
| 2026-12-24 | `release-marker/profile-b-comment-fairness-20261224` | `78fa354fd44be59130d6822ac1c19cfaf0c806b6` | `archive/recycle-bin/2026-12/release-marker-profile-b-comment-fairness-20261224` | [#1147](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1147) | PR #1147 merged into production release SHA `2fe2bb66833b4812371e5ecae872d2591740660e`; archive comparison returned identical (0 ahead / 0 behind). | Retained; deletion capability unavailable |
| 2026-12-24 | `candidate/rusty-0045-boundary-and-notification-retry-20261224` | `9f13bfd5979afd734134914b5a470d09711550c7` | `archive/recycle-bin/2026-12/candidate-rusty-0045-boundary-and-notification-retry-20261224` | [#1146](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1146) | PR #1146 merged; exact branch head 0 commits ahead / 11 behind production release; archive comparison returned identical. | Retained; deletion capability unavailable |
| 2026-12-24 | `candidate/rusty-commenting-recovery-consolidated-20261224`; `fix/workflow-completion-cap-and-comment-diagnostics-20261224` (same exact SHA) | `3b1b28a6e9b215fe0d7de992db37e7161c0c6172` | `archive/recycle-bin/2026-12/candidate-rusty-commenting-recovery-consolidated-20261224` | — | No PR association found; exact head is an ancestor of current production release (0 ahead / 16 behind); archive comparison returned identical. | Retained; deletion capability unavailable |

## Control capability status

- **Archive exact refs:** available through the connected GitHub branch-creation action; used for all three entries above.
- **Verify archived refs:** available through exact commit comparison; all three returned identical.
- **Restore refs:** available through exact-SHA branch creation.
- **Delete original refs:** not exposed by the currently connected GitHub actions. The GitHub fetch action is read-only; the connected GitHub action catalogue has no delete-branch/delete-ref action.
- Consequently, the original branches are deliberately still present. Do not claim they have been removed. ChatGPT can autonomously discover, assess, archive, index, verify and restore; deletion remains blocked until an approved deletion control is actually available.

## Required audit record

For each entry preserve: UTC date, original branch name, original SHA, archive branch name, related PRs, reachability/unique-commit evidence, tag/workflow/protection checks, rollback/future-work assessment, archive comparison result, original-ref status, and any later restore or deletion event.
