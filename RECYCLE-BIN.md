# Rusty repository recycle bin

Canonical reversible archive register for `neillwilliammartin-web/rusty-engineering-record`. Archive refs preserve the exact Git commit; original branch refs remain until a supported, auditable delete-ref action is available.

## Operating rules

1. Inspect the exact branch head, PR history and intent, tags, workflow references, branch protection, reachability from the current production release, and rollback/future-work value.
2. Never archive production/release branches, D1 backups, automation branches, or branches explicitly retained for future work without separate review.
3. Do not infer obsolescence from age or a merged PR alone. Inspect the current branch head and its unique commits.
4. Archive by creating a new ref at the exact original 40-character commit SHA. Never cherry-pick, squash, rebase, or reconstruct.
5. Verify the archive ref resolves to the exact same SHA before recording it.
6. Keep the original ref until a supported delete-ref operation is available. Never simulate deletion by moving a branch to another SHA.
7. Restore by creating a new branch from the recorded original SHA and verifying exact equality.
8. Keep this register, the branch-status record and the resume checkpoint in sync. Stay within the £0 constraint; do not add paid services, public admin backdoors, separate observers or recurring jobs.

## Verified archive entries

| Archived UTC date | Original branch ref(s) | Original commit SHA | Archive ref | Related PR(s) | Evidence / reason | Original ref status |
|---|---|---|---|---|---|---|
| 2026-12-24 | `release-marker/profile-b-comment-fairness-20261224` | `78fa354fd44be59130d6822ac1c19cfaf0c806b6` | `archive/recycle-bin/2026-12/release-marker-profile-b-comment-fairness-20261224` | [#1147](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1147) | PR #1147 merged into production release; archive ref comparison was identical. | Retained; delete action unavailable |
| 2026-12-24 | `candidate/rusty-0045-boundary-and-notification-retry-20261224` | `9f13bfd5979afd734134914b5a470d09711550c7` | `archive/recycle-bin/2026-12/candidate-rusty-0045-boundary-and-notification-retry-20261224` | [#1146](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1146) | PR #1146 merged; original head was 0 commits ahead / 11 behind the then-current production release. Archive ref comparison was identical. | Retained; delete action unavailable |
| 2026-12-24 | `candidate/rusty-commenting-recovery-consolidated-20261224`; `fix/workflow-completion-cap-and-comment-diagnostics-20261224` | `3b1b28a6e9b215fe0d7de992db37e7161c0c6172` | `archive/recycle-bin/2026-12/candidate-rusty-commenting-recovery-consolidated-20261224` | No PR associated with these exact refs | Both refs share the exact commit; source commit was an ancestor of the then-current production release. Archive ref comparison was identical. | Both retained; delete action unavailable |
| 2026-12-24 | 12 branch aliases: `candidate/allowance-lock-reset-hardening-20261213`; `candidate/fix-d1-replay-validation-order-20261212`; `candidate/notification-editorial-repair-feedback-20261213`; `candidate/operations-runbook-status-20261212`; `candidate/operations-runbook-status-final-20261212`; `candidate/revalidate-legacy-post-drafts-20261212`; `candidate/rusty-v234-all-five-workstreams-20261216`; `rusty-one-release-candidate-20261219`; `rusty-one-release-candidate-final-20261219`; `rusty-one-release-candidate-read-retry-20261213`; `rusty-one-release-candidate-readback-v243-20261217`; `rusty-one-release-candidate-scheduled-post-feedback-20261213` | `aec42a6051f34acd5301b09cd53d8746d163d618` | `archive/recycle-bin/2026-12/shared-head-aec42a6051f34acd5301b09cd53d8746d163d618` | PRs #176, #185 and #552 are associated with some aliases; historical PR heads are not treated as proof of current-head identity. | All 12 original aliases shared the exact SHA; archive ref comparison was identical. | All 12 retained; delete action unavailable |
| 2026-12-24 | `rusty-held-post-intent-gate-20261213`; `rusty-held-post-intent-gate-final-20261213` | `b05a3148315036f19cab61f6e815eabfd2c250dc` | `archive/recycle-bin/2026-12/shared-head-b05a3148315036f19cab61f6e815eabfd2c250dc` | [#239](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/239) superseded by [#242](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/242) | Both aliases shared the exact SHA; PR #239 explicitly says superseded by #242. Archive ref comparison was identical. | Both retained; delete action unavailable |
| 2026-12-24 | `feat/rusty-post-variety-ci-final-20261214`; `feat/rusty-post-variety-final-reconciled-20261214` | `dd965d93fe691958f02a19f4757dae0fe8503f3f` | `archive/recycle-bin/2026-12/shared-head-dd965d93fe691958f02a19f4757dae0fe8503f3f` | [#347](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/347) superseded by [#348](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/348); #348 superseded by merged [#350](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/350) | Both original refs share exact SHA. PR descriptions explicitly say superseded; no changes from #347/#348 were deployed. Archive ref comparison was identical. | Both retained; delete action unavailable |
| 2026-12-24 | `feat/rusty-post-variety-humour-routing-20261214`; `feat/rusty-post-variety-humour-routing-final-20261214` | `5df89834bb38e761b0d70b0b20a38f979bbe870f` | `archive/recycle-bin/2026-12/shared-head-5df89834bb38e761b0d70b0b20a38f979bbe870f` | [#344](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/344) superseded by #345 and merged [#350](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/350) | Both original refs share exact SHA. PR #344 explicitly says superseded and no changes deployed; #350 carries the final category cooldown and post-length gate. Archive ref comparison was identical. | Both retained; delete action unavailable |
| 2026-12-24 | `feat/rusty-specialist-ai-mix-20261216`; `feat/rusty-specialist-ai-mix-final-20261216` | `72f6f0ef2f862799682fb8979398bbf3a5edf27e` | `archive/recycle-bin/2026-12/shared-head-72f6f0ef2f862799682fb8979398bbf3a5edf27e` | [#521](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/521); [#530](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/530) | Both PRs closed unmerged. Candidate assigns GPT-OSS/GLM to primary lanes, conflicting with the current Gemma 4 26B default decision. Archived for historical recovery only; not a release recommendation. Archive ref comparison was identical. | Both retained; delete action unavailable |
| 2026-12-24 | `rusty-first-pass-writing-quality-candidate-final-20261217`; `rusty-first-pass-writing-quality-final-v2-20261217` | `cd94d337b9d6a1bd799e2c7f2162ef9b641b370d` | `archive/recycle-bin/2026-12/shared-head-cd94d337b9d6a1bd799e2c7f2162ef9b641b370d` | [#599](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/599) superseded by merged [#600](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/600) | Both refs share the exact merged PR #600 head; #599 explicitly superseded. Archive ref comparison was identical. | Both retained; delete action unavailable |
| 2026-12-24 | `rusty-one-release-candidate-qa-feedback-rss-final2-20261220`; `rusty-one-release-candidate-qa-feedback-rss-verified-20261220` | `fed0537e44bb9d90d291dd8506f7b973d600210b` | `archive/recycle-bin/2026-12/shared-head-fed0537e44bb9d90d291dd8506f7b973d600210b` | [#937](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/937) superseded by merged [#938](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/938) | Both refs share the exact merged PR #938 head; #937 is the superseded prior candidate. Archive ref comparison was identical. | Both retained; delete action unavailable |

## Current control capability

- **Discover and inspect branches / PRs:** available through connected GitHub read actions.
- **Create exact-SHA archive refs:** available; ten archive refs have been created.
- **Verify archive refs:** available; all ten recorded archive refs were compared against their source SHA and returned identical.
- **Restore refs:** available by creating a branch at the recorded SHA.
- **Delete original refs:** not exposed by the currently connected GitHub actions. No original branch has been deleted or rewritten.
- **Autonomous operation:** ChatGPT can discover, assess, archive, index, verify and restore through the connected GitHub actions without routine user intervention. Original-ref deletion remains a documented capability gap until a supported action is available.

## Control PR history

- [#1149](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1149) — canonical recycle-bin register and operating rules; merged.
- [#1150](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1150) — post-merge status checkpoint; merged.
- [#1151](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1151) — first shared duplicate-head group; merged.
- [#1152](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1152) — second shared duplicate-head group; merged.
- [#1153](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1153) — stale documentation correction; closed unmerged because its base moved.
- This PR — corrected complete register and five additional exact-SHA archive refs.

## Required audit record for every future entry

Record the UTC date, original branch name(s), exact original SHA, archive ref, related PRs, unique-commit/reachability evidence, tag and workflow-reference checks, protection status, rollback/future-work assessment, archive comparison result, original-ref status, and any later restore or deletion event.
