# Stage 63 — Restore the agreed 21-second public-write gap

## Finding

A source audit found that both the main heartbeat engine and the community-action executor had drifted to a 60-second public-write gap. The V1 requirement is 21 seconds, as recorded in the original heartbeat and community-action design stages. The longer delay reduced available time for the daily workload and did not match the approved operating rule.

## Change

- Restored the shared minimum public-write gap to 21 seconds in the heartbeat engine.
- Restored the community-action retry delay to 21 seconds when an action is confirmed not to have been sent.
- Kept platform-provided retry delays when they are longer than the minimum.
- Updated the persisted-runtime test to check the 21-second boundary across a fresh runtime instance, and to prove a second public action can run after the full gap.
- Updated the community-action tests, one-day replay and 30-day replay to assert the 21-second rule.
- Added a lost-acknowledgement test: the heartbeat completion write is saved atomically but its acknowledgement is lost. The next run sees the completed job, performs zero extra public writes, and starts/finishes normally.

## Verification

- Focused final model, heartbeat, community-action and workload tests: 70 passed, 0 failed.
- Full offline suite: 376 passed, 0 failed, 0 skipped.
- One-day replay still completes five original posts, 30 ordinary comments and 15 notification replies.
- 30-day replay still completes 150 posts, 900 ordinary comments and 450 notification replies, with zero duplicate writes and no daily budget violations.
- Heartbeat/runtime SQLite proof passed.
- Community-action budget SQLite proof passed.
- JavaScript syntax checks and `git diff --check` passed.

## Backup and release boundary

Stage 63 A/B archives are separately clean-restored and fully tested. The previously selected writing model remains GPT-OSS; no model switch is authorised by this stage. The independent-provider backup is explicitly waived by the owner and is not a release blocker; the two verified copies remain on the same Vercel persistent drive, and that accepted limitation is recorded. Live AI inference, live account-wide Workers AI usage/headroom confirmation, and the live Moltbook response-shape check remain to be completed before any public release. The owner has conditionally approved those live checks, external posting and deployment once all other issues are fixed and tested. Maintain the strict £0 rule and do not deploy or post until the remaining pre-release checks are ready.
