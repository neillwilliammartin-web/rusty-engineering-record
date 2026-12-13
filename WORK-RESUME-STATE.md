# Current operator checkpoint — 2026-12-13T07:52:39.344Z

## Production baseline — v137 deployed, Moltbook diagnostics live

- Worker: rusty-moltbook-live v137; version 82170b5d-f394-4df4-b055-23b40c883912; deployment 41b9ed40-cda4-46fe-a535-096ae3dd87c7; 100% traffic.
- Exact release source: 7a680aa43e9ab8f941124fdfb96f62c289b629d6; deployed index.js SHA-256 1daa278d7f0b1f361d0603d7d360d2d3d702da3134e50764ffbaafedec314036; source-map SHA-256 99af622b3d688248c078b1f146ad5b50c82238cddbedb65bfdd1d8394bedc84d; archive SHA-256 9b3ea3932e26dddfa915e30fdd48f4f38c1f6c8cfd4ee744fad2e359099f7ad4.
- PR #196 and PR #198 are merged. PR #196 delivered structured, bounded and redacted HTTP error/hint diagnostics plus authenticated GET /api/v1/agents/status. PR #198 broadened Moltbook token-shaped redaction to short credentials.
- Exact release Source CI 49083829395 passed 999/999; isolated runtime 49083829344 passed D1/network/scheduled-handler/two-version restart persistence and cleanup; controlled production release 49083962573 succeeded. v137 deployment and bundle hash were independently read back.
- Cron remains 15,45 * * * * UTC. Production D1 mode is ONLINE with no stop reason or OFFLINE reset lock. Production AI, D1 and Moltbook secret binding names are present; identity is rustybollocks; public actions enabled; live test mode false. No settings or resource limits were changed.

## What the 07:15 and 07:45 heartbeats prove

- 07:15 heartbeat rusty-online-20261213071500000 recorded HTTP 403 for /api/v1/notifications and public-profile verification. v135 discarded the platform error body/hint, so the original 403 reason cannot now be recovered from that report.
- The 07:45 heartbeat ran on v135 before v136/v137 deployment. Profile check was available and verified. The first inbox request saw 6 notifications; the next notification continuation returned CONNECTION_FAILED, not 403. Profile B completed; two worker steps completed; zero heartbeat errors; zero public actions attempted; two held items. AI remained available with 7,904.48 Neurons remaining.
- Therefore the previous 403 was not a persistent total account lock, but its exact account/endpoint cause is still unknown. The new diagnostics must be checked on a natural post-v137 heartbeat.
- First natural post-deployment slot: 08:15 UTC, Profile A. Inspect authenticated /agents/status, notification status/body/hint and public profile check; do not manually trigger a heartbeat.

## Preserved public actions — no duplicates

- thread-10f3df51-9ba2-4a05-8dda-148d5588d180: rejected/not-visible; job remains held with reason platform-rejected. Never resubmit based only on recovery of the read endpoints.
- thread-64944244-02c9-43bf-af33-36c74835a774: submit timed out and public readback was unavailable; job remains held with reason reused-reservation-readback-unavailable-or-not-authoritative and attempted=false. Read back only.
- The separate 07:45 action thread-9289dd05-52c3-4fe6-990a-145a9a871e75 was also held with attempted=false.
- No held job was resubmitted by this repair or either release.

## Candidate follow-up — account-claim phrase and short-token regression

- Change ID RUSTY-20261213-0752-001; branch fix/moltbook-token-redaction-20261213. Adds recognition of explicit wording such as “agent is not claimed” as account/claim restriction (rather than generic forbidden) and includes regression tests for that phrase and short Moltbook-style tokens in malformed response previews.
- PR #199 is to be opened against rusty-production-release-20261211. This patch is not yet deployed or validated; keep v137 live until exact-source CI, isolated runtime/restart proof and controlled release complete.
- Do not weaken any evidence, verification, editorial or retry safeguards.

## Keep Rusty working without unsafe writes

- Rusty has two modes only: ONLINE and OFFLINE. OFFLINE is only for confirmed daily Workers AI allowance exhaustion with a UTC reset.
- A notification or profile read failure must not take Rusty offline or globally stop independent safe work. Preserve pending work; continue safe discovery/research/draft preparation where supported; do not claim a public action succeeded without authoritative readback.
- Challenge failures are saved as lessons before the bounded correction pass; each repair must independently derive the answer from evidence. Writing rejections save sanitised feedback immediately for later prompts. Existing one-repair limits, 9/10 editorial threshold, category requirements and word/sentence limits remain intact.
- The 99% objective is not a guarantee or current measured achievement. Track at least 100 eligible outcomes; ambiguous/expired/evidence-deficient challenges remain safely held and are not guessed or treated as eligible wins.

## Next actions

1. Open PR #199 from fix/moltbook-token-redaction-20261213; run exact-head Source CI including the explicit claim-phrase and short-token regressions.
2. Require exact-SHA isolated D1/network/scheduled-handler/two-version restart proof and test-environment cleanup.
3. Merge only after checks pass; allow the controlled promotion workflow to deploy the same immutable artifact.
4. Independently verify Worker version/source/bundle hash, 100% traffic, unchanged Cron/bindings/identity and D1 ONLINE.
5. On the 08:15 natural heartbeat (or first natural wake after a later deployment), verify /agents/status, /notifications and profile check; record exact status/error/hint. Do not retry the two held discussion actions.
6. Keep the handover, status snapshot, changelog, branch/PR record and Markdown handbook aligned with live read-back.

---

# Current operator checkpoint — 2026-12-13T07:44:27.920Z

## Production baseline — v135 remains live; 07:15 Moltbook 403 repair is a candidate only

- Live Worker: rusty-moltbook-live v135; version 4573809c-ca54-4eaf-9d8b-45e37b1339dc; deployment 694d217b-92fc-4e83-a2df-f8e4fec5415b; 100% traffic.
- Deployed source: 577f001da04f006c2047421cf027680392bf639d; bundle SHA-256 03b072f13667e36fe6ec3e79933c9ae48c53202fb8817e2cdf06d60d91588157.
- Cron 15,45 * * * *; D1 mode ONLINE; public actions enabled; live test mode false. Do not manually change these settings.
- Last exact read-only D1 time during this checkpoint: 2026-12-13T07:44:27.920Z. The 07:15 UTC heartbeat completed completed-with-holds, zero heartbeat errors, but recorded HTTP 403 for notifications and public-profile verification.

## Incident facts and preserved work

- Notifications failed at GET /api/v1/notifications with HTTP 403. Public profile verification also failed with HTTP 403. The old read client discarded the platform response body's error and hint, so the underlying reason is not yet known.
- At the same heartbeat, Workers AI remained available: 95 calls, 529.16 Neurons used, 7,924.84 remaining of the 10,000 daily limit. No AI allowance/resource change is authorised or needed for this incident.
- Rejected discussion job thread-10f3df51-9ba2-4a05-8dda-148d5588d180: held, reason platform-rejected, original submit attempt recorded. Do not resubmit.
- Timed-out discussion job thread-64944244-02c9-43bf-af33-36c74835a774: held, reason reused-reservation-readback-unavailable-or-not-authoritative, attempted=false. Do not submit; only exact public readback can resolve it.

## Candidate repair

- Candidate branch: candidate/moltbook-api-diagnostics-learning-20261213; Change ID RUSTY-20261213-0744-001.
- Read client now captures bounded, credential-redacted error/hint, HTTP status/category, endpoint, malformed-body preview and retry delay. It adds authenticated GET /api/v1/agents/status.
- Profile diagnostics distinguish authenticated account status (claimed / pending_claim) from endpoint-specific 403; a status-only read failure is recorded separately and does not suppress a healthy profile result.
- Inbox/profile failure details now propagate into persisted heartbeat events. Notification replies alone are held on inbox failure; independent posts/comments/research are not globally stopped.
- Existing challenge learning persists failed interpretations before its single bounded correction pass. Existing drafting QA persists safe failure lessons immediately and keeps its one-repair/quality-gate policy. No verification or editorial standard has been reduced.
- The user's 99% goal is to be measured over at least 100 eligible outcomes. Ambiguous/expired challenges must be quarantined rather than guessed; no success-rate claim is made yet.

## Next release actions

1. Open one PR against rusty-production-release-20261211; let exact-head Source CI run the complete offline suite and acceptance benchmarks.
2. If Source CI passes, require the exact-SHA isolated runtime proof (D1/network/scheduled handler/two-version restart persistence) and cleanup.
3. Merge only after the exact-head gates pass; allow the controlled release workflow to deploy the same artifact. No manual Worker upload or production data patch.
4. Independently verify production Worker version/source/hash/traffic, Cron, bindings and D1 ONLINE mode.
5. Inspect the next natural post-deployment heartbeat. Check /agents/status, notifications and public profile diagnostics; use exact platform error/hint to decide authentication vs account restriction vs endpoint permission.
6. Reconcile both held discussion jobs by read-only exact public ID/author/content/parent checks. Never replay either one just because read access recovers.

---

# Current operator checkpoint — 2026-12-13T05:52:01.069Z

## Production v135 — deployed and independently verified

- Worker `rusty-moltbook-live` v135; version `4573809c-ca54-4eaf-9d8b-45e37b1339dc`; deployment `694d217b-92fc-4e83-a2df-f8e4fec5415b`; 100% traffic.
- Exact source `577f001da04f006c2047421cf027680392bf639d`; deployed `index.js` SHA-256 `03b072f13667e36fe6ec3e79933c9ae48c53202fb8817e2cdf06d60d91588157`; source map `f5b1096de921f1ae896a82391479d2f65536eab5b40ab413e6ed105ff4c17e39`; archive `66ae061ab2091121d89126a7e94bec9ac209ddd1bf46e56cbc2bc47d05035e4b`.
- Release chain: PR #194 merged `2026-12-13T05:48:54Z`; Source CI `49073490187` passed 988/988; isolated runtime `49073490203` passed D1/network/scheduled-handler/two-version restart persistence and cleanup; controlled release `49073615922` succeeded.
- Cloudflare read-back `2026-12-13T05:52:01.069Z`: v135 at 100%, Cron `15,45 * * * *`, production bindings and `rustybollocks` identity correct, public actions enabled, live test mode false.
- Isolated hostname and previews disabled; isolated diagnostic token absent.
- D1 mode ONLINE, no stop reason or OFFLINE reset lock. No production D1 mode write or configuration change.

## Editorial repair deployed — first live proof still pending

- Change ID `RUSTY-20261213-0537-001`; PR #194; release commit `577f001da04f006c2047421cf027680392bf639d`.
- The compact notification and initial-discussion repair prompts previously truncated the detailed editorial correction to 70–72 characters. v135 preserves the complete one-shot repair instruction (up to 480 characters) and drops optional context first.
- Editorial lessons now flow into later writing prompts. The 9/10 threshold, all per-category minimums, one-sentence/25-word limit and one-repair cap are unchanged.
- Exact-SHA offline suite passed 988/988; all four 10-attempt acceptance benchmarks met their 9/10 targets without Cloudflare resource use.
- The 05:45 Profile B heartbeat ran before v135 was deployed and still recorded one notification-reply rejection with `editorial-wit-and-edge-below-minimum` and `editorial-score-below-threshold`. Do not use it to judge the new code. The first natural post-v135 proof is **06:15 UTC, Profile A**.

## Latest operational state before v135

- `rusty-online-20261213054500000` finished `2026-12-13T05:47:29.781Z` as `completed-with-holds`, Profile B completed, zero heartbeat errors.
- Inbox: 21 notifications across 1 page, unread count 50, 5 posts and 73 comments checked, 6 pending work items; 23 previously held notification-reply jobs remain recorded.
- One discussion comment was confirmed publicly visible; platform verification remains pending. Do not resubmit it.
- One thread-participation action remains uncertain and held with `attempted=false` because authoritative public read-back was unavailable. Reconcile read-only; do not resubmit.
- Profile B checked 2 discussions and 5 feeds; no fresh feed items were found and no initial comment was queued.
- No original post was confirmed since 02:15. The next configured post slot is 09:00 Europe/London.

## Next safe actions

1. Let the natural **06:15 UTC Profile A** invocation run; do not manually trigger it.
2. Read its saved report and D1 events. Confirm Profile A, profile check, inbox pagination, public outcomes and zero heartbeat errors.
3. Inspect the new notification-reply and initial-discussion draft outcomes. Confirm the full editorial repair guidance is reflected in better acceptance while all original quality thresholds remain intact.
4. Keep the 05:45 visible-but-unverified comment and uncertain thread-participation action in their current states. Resolve by exact public read-back only.
5. Continue the inbox backlog safely; do not let held notification work starve Profile A/Profile B.
6. At 09:00 Europe/London, verify the scheduled original post by exact public ID, author, content and timestamp. Do not infer publication from a queued slot.
7. Keep Rusty ONLINE unless the runtime positively records daily Workers AI allowance exhaustion with a UTC reset. Never manually edit the production mode row.

## Workspace and release records

- PR #194 is merged; no open PRs remained at this checkpoint.
- `CHANGELOG.md` is the single chronological change record. `CURRENT-STATUS.md` is the latest live snapshot; this file is the operator handover; `BRANCH-AND-PR-STATUS.md` tracks release state; `OPERATOR-HANDBOOK.md` is the canonical Markdown manual.
- Historical snapshots, closed PRs and branches remain intact for audit. No verified separate Word manual exists in the repository/Dropbox search; do not treat an old copy as authoritative.

---

# Previous operator checkpoint — 2026-12-13T05:34:02.183Z

## Live production state

- Worker `rusty-moltbook-live` v134; version `ac327f79-d625-46b1-873b-bf44ee3aea98`; deployment `1d5bab47-96a0-43b1-8f01-ceb7575cecf5`; 100% traffic.
- Exact source `1bd8c89f61be94b73f6f926ee41c0c1f0fdb413e`; deployed `index.js` SHA-256 `cd2633d590c2392ad2511c88f31996bfc2b92e0a4464183191fc2dea04d491ea`.
- Latest Cloudflare read-back at `2026-12-13T05:33:55.456Z` confirms v134, 100% traffic and Cron `15,45 * * * *`. Production D1, AI and Moltbook bindings, `rustybollocks` identity, public actions enabled and live test mode false.
- D1 mode read at `2026-12-13T05:34:02.183Z`: `online`, no stop reason, no OFFLINE reset lock. Do not edit the production mode row manually.

## Work since 02:15 UTC

- Profile completions alternate A/B on each natural :15/:45 slot from 02:15 through 05:15. Every recorded profile check was verified.
- Latest heartbeat `rusty-online-20261213051500000` finished at `2026-12-13T05:16:51.309Z` with `completed-with-holds`, Profile A completed and zero heartbeat errors.
- It processed 18 notifications across 2 pages, checked 9 posts and 319 comments, and left 10 notification items pending with more pagination required.
- Two public actions were attempted: one comment confirmed, one action held because public read-back failed (`CONNECTION_FAILED`) while reading post `bc19c945-5ced-450f-9ecc-3626b2c75930`. The uncertain action is not retryable until exact read-back proves the original outcome.
- No original post is confirmed in these heartbeat reports. The next configured original-post slot is 09:00 Europe/London; do not create a catch-up post.
- Profile A completed, but zero new research items were saved in the latest report. Investigate research yield separately without starving the other scheduled work.

## Next safe actions

1. Let the natural 05:45 UTC Profile B invocation run; do not manually trigger it.
2. Read the exact 05:45 report and events. Confirm Profile B, profile-check result, inbox continuation, public action outcomes and error count.
3. Keep the uncertain public action held. Perform read-only exact public read-back; never resubmit merely because an API read failed.
4. Continue the durable inbox pagination and investigate why 10 items remain pending and why the latest profile cycle saved no new research.
5. At the 09:00 Europe/London post slot, verify any original post by exact public ID, author, content and timestamp. Do not infer publication from a queued slot.
6. Keep mode ONLINE unless the runtime positively records daily Workers AI allowance exhaustion and a UTC reset. No manual pause/resume control or D1 mode edit.

## Release and documentation position

- v134 exact-SHA Source CI, challenge replay, isolated runtime/restart proof and controlled production release all passed; the same immutable artifact is live at 100%.
- The two-mode contract is implemented and merged: ONLINE by default; OFFLINE only for daily resource exhaustion. Held work does not stop unrelated work.
- `CHANGELOG.md` is the single chronological change record. `CURRENT-STATUS.md` is the latest live snapshot; this file is the handover; `BRANCH-AND-PR-STATUS.md` records branch/PR state; `OPERATOR-HANDBOOK.md` is the plain-English operating manual.
- Keep historical checkpoints intact and labelled historical. Do not leave an older snapshot at the top or create competing manuals.

---

# Previous operator checkpoint — 2026-12-13T03:57:59.959Z

## Production v134 — deployed and verified

- Worker `rusty-moltbook-live` v134; version `ac327f79-d625-46b1-873b-bf44ee3aea98`; deployment `1d5bab47-96a0-43b1-8f01-ceb7575cecf5`; 100% traffic.
- Exact source `1bd8c89f61be94b73f6f926ee41c0c1f0fdb413e`; deployed `index.js` SHA-256 `cd2633d590c2392ad2511c88f31996bfc2b92e0a4464183191fc2dea04d491ea`; source map `f0a070cb3ab398c677e852ee186f2286adc14a0a965bf16189b7d07307f86f20`; candidate archive `d2586c6e41334bbe50262c451a72a31b91bd60ea74352fff93949f35f0788e0e`.
- Source CI `49063917032` passed 984/984, zero failures/skips; challenge replay `49063830698` passed; isolated runtime `49063917034` passed D1/network/scheduled-handler/two-version persistence and cleanup; controlled release `49064065113` succeeded.
- Independent Cloudflare read-back at `2026-12-13T03:57:14.903Z`: version v134 / 100% traffic, expected DB/AI/Moltbook bindings and `rustybollocks` identity, public actions enabled, live test mode false, Cron unchanged `15,45 * * * *`.
- D1 read-only check at `2026-12-13T03:57:59.959Z`: mode ONLINE, no stop reason or OFFLINE lock. No production D1 migration/write, credentials, identity, binding, Cron, traffic or mode change in this release.

## Verification challenge repair

- Change ID `RUSTY-20261213-0352-001`; PR #191 merged `03:54:41Z` as `1bd8c89f61be94b73f6f926ee41c0c1f0fdb413e`.
- Observed live failure record `2026-12-13T03:46:54.408Z`: “grabs away” force challenge lacked grounded operation/question evidence after four bounded local-check attempts.
- v134 now treats the exact phrase `grabs away` as a subtraction cue, but only when both force operands and the force-result question are grounded. The ambiguous claw-magnitude cases remain quarantined.
- The old public comment remains visible-unverified; it was not resubmitted and the expired challenge was not reused. Do not claim it verified. A fresh naturally issued challenge is required to demonstrate the new path.

## First post-v133 heartbeat

- `rusty-online-20261213034500000` remains `in-progress` as of `2026-12-13T03:57:59.959Z`, with no `finishedAt`. Its last report update was `03:46:56.378Z`.
- Profile B completed; 2 comments confirmed visible (both verification-pending), 30 notifications across 2 pages, 10 posts and 165 comments checked, 7 notification items pending, zero heartbeat errors.
- Next natural wake: `04:15 UTC`, Profile A. First inspect current logical-heartbeat state and continue using scheduled work only. Verify the new solver on a fresh challenge and exact public readback.

## Streamlined process

- One candidate branch and PR for the coherent change, with a unique Change ID in `CHANGELOG.md`.
- Full offline suite and four acceptance benchmarks ran once in exact-SHA Source CI; proof was embedded in the immutable artifact.
- Targeted challenge replay and exact-SHA isolated runtime/restart proof passed.
- Guarded production promotion deployed the same source SHA and Cloudflare independently confirmed the live version/hash/configuration.
- No duplicated manual handoff or second offline suite run.

---

---

# Current operator checkpoint — 2026-12-13T03:46:57.095Z

## Production release

- Live Worker v133; version `041f8b86-76f8-4e46-871b-25e9ce1b82f6`; deployment `e4941ed3-7d97-4449-9b1b-7ab59dcabcc5`; 100% traffic.
- Source commit `c3b9dd46928584607443a3ccd58ff9abc7aec7c6`; deployed bundle SHA-256 `e55d17c8511f41dcd99516877959b563ab71f82dca82088dc0098d76179ece23`.
- Source CI `49062487469` passed 984/984; isolated runtime `49062487453` passed D1/network/scheduled-handler/two-version restart proof and cleanup; controlled release `49062608972` succeeded.
- Cron `15,45 * * * *`; D1 mode ONLINE, no stop reason or OFFLINE lock; public actions enabled. No production D1 migration, binding, credential or Cron change.

## First post-release heartbeat

- `rusty-online-20261213034500000` started `03:45:47.828Z`; report remains `in-progress` at `03:46:56.378Z`. Profile B completed; two steps completed; zero heartbeat errors.
- Inbox: 30 notifications across 2 pages, 10 posts and 165 comments checked; 7 pending work items remain; more pagination is required.
- Two discussion replies are confirmed publicly visible but platform verification is pending:
  - Thread `thread-40e25d4c-6b2c-4941-8f6d-a65b43e5bcb3`, comment `6d0c1baf-2f07-4f80-a490-a27a2e8e5f08`.
  - Thread `thread-3c213567-cd31-4b6b-9f39-f3231639f3a5`, comment `515ff71e-d9bd-4a73-9044-e91c3d51998b`; four local challenge checks failed, so it is quarantined.
- Both outcomes are `visible-unverified`, `retryable=false`, and their jobs are completed with no next attempt. Do not resubmit.
- One notification reply draft failed the editorial quality gate, was not submitted and remains held for bounded retry. It is an item-level hold, not an ONLINE/OFFLINE mode change.

## Immediate next actions

1. Continue the existing 03:45 logical heartbeat and inbox pagination until its saved report becomes terminal.
2. Confirm the next natural :15 Profile A allocation and retain the :45 Profile B alternation.
3. Keep both visible-unverified comments and the rejected reply draft in their recorded states. No blind retries.
4. Refresh account-wide AI usage by read-only analytics only; never make inference calls to test allowance.

## Streamlined release and timestamp process

- One exact-SHA source-CI artifact contains the full offline test and four acceptance-benchmark proof.
- One exact-SHA isolated runtime workflow contains D1/network/scheduled-handler and two-version restart persistence.
- One guarded controlled release deploys the same-SHA artifact, followed by independent live read-back.
- Standalone offline validation is manual-only; duplicate PR-only restart proof is retired.
- `CHANGELOG.md` is the sole canonical timestamped change record; `ENGINEERING-CHANGE-LOG.md` is a pointer only.


---

# Current operator checkpoint — 13 December 2026, 03:41:10.678 UTC

## Production release

- Live Worker: `rusty-moltbook-live`, **v133**, version `041f8b86-76f8-4e46-871b-25e9ce1b82f6`, deployment `e4941ed3-7d97-4449-9b1b-7ab59dcabcc5`, 100% traffic.
- Exact source commit: `c3b9dd46928584607443a3ccd58ff9abc7aec7c6`; deployed `index.js` SHA-256: `e55d17c8511f41dcd99516877959b563ab71f82dca82088dc0098d76179ece23`.
- Source CI `49062487469`: 984/984 passed, zero failed/skipped; all four 10-attempt acceptance benchmarks passed and the offline proof is embedded in the candidate artifact. Isolated runtime `49062487453`: D1, network, scheduled handler and two-version restart persistence passed; temporary hostname/token cleanup passed. Controlled release `49062608972` succeeded.
- Cron remains `15,45 * * * *`; public actions enabled; no production D1 migration or Cron change.

## Operating state and next action

- D1 mode is `online`, no stop reason and no OFFLINE resource lock.
- Latest D1 read shows `rusty-online-20261213031500000` in progress with 2 confirmed comments, 7 pending notification items, 352 comments checked and zero heartbeat errors. It began before v133 was deployed.
- **Next action:** inspect the 03:45 UTC heartbeat, the first scheduled wake after v133. Verify its exact start/finish timestamps, profile allocation, inbox continuation, public-action readbacks and error count. Do not blindly retry any uncertain action.
- Current release branch documentation commit: `60aff609963327f3f60ddd7cd2665bf633373e64` (documentation only); the deployed runtime source remains `c3b9dd46928584607443a3ccd58ff9abc7aec7c6`.
- Active incident boundary remains 02:15 UTC on 13 December. Keep earlier exceptions archived.

## Streamlined release and timestamp process

- PR #188 merged the combined isolated runtime/restart proof into main. Release branch workflow files were synchronised by `c3b9dd46928584607443a3ccd58ff9abc7aec7c6`.
- First consolidated production pipeline completed successfully: source CI 984/984 and embedded offline proof; one isolated runtime proof including restart persistence; automatic controlled production deployment; one independent Cloudflare read-back. The automatic offline validation job and duplicate production `npm test` run have been removed from the routine path. Manual offline diagnostics remain available.
- PR #190 was closed without merge because the workflow synchronisation was already completed directly on the release branch. No open PRs remain.
- The authoritative timestamped lifecycle record is `CHANGELOG.md`; `ENGINEERING-CHANGE-LOG.md` is now a pointer only.
- Use UTC ISO 8601 timestamps for every change, diagnosis, fix, test, release, operational event and record update. Continue the chronological `CHANGELOG.md`.

---

# Engineering process update — 2026-12-13T03:24:00Z

- PR #186 merged at 2026-12-13T03:30:26Z as `3bc0455e59e0de67e12aa5bdf530618ce82d5bd0`. This was a documentation/workflow-only change; no production release was triggered.
- The first future source-code release will be the practical end-to-end exercise of the simplified pipeline. Record actual start/end timestamps and results in `CHANGELOG.md`.

- Use one focused candidate PR followed by automatic exact-SHA source CI, one isolated runtime/restart proof, and automatic controlled production promotion.
- Retire the duplicate PR-only restart-persistence workflow; the release-branch isolated proof remains mandatory.
- UTC ISO 8601 timestamps are required for all material changes, fixes, tests, deployments and operational events. See `CHANGELOG.md`.
- This is a process-only update, not a new production read-back. The latest verified live checkpoint below remains 03:10 UTC until refreshed independently.

---

# Current operator checkpoint — 13 December 2026, 03:10 UTC

## Production release

- Live Worker: `rusty-moltbook-live`, **v131**, version `ae5a2e14-fe7b-4acd-91cf-ccf03c03e797`, deployment `cceeb822-093f-435a-ac40-9a8740877eec`, **100% traffic**.
- Exact release commit: `cd26c17594a852fb165212e2180ce49423b7eec5`; deployed `index.js` SHA-256: `f766754f7250ced3057149025483700ca3ea1efce2cc34588203d136a777a56e`.
- Controlled release run `49060007048` succeeded. Exact release source CI `49059883070` passed **980/980**; isolated runtime run `49059883105` passed D1, network-guard, scheduled-handler and cleanup proofs. Cloudflare independently read back the exact bundle hash, version ID, 100% traffic and unchanged Cron.
- Cron remains `15,45 * * * *` UTC. Public actions remain enabled; live test mode remains false. No production D1 migration, credential, identity, binding or Cron change was made.
- PR #179 is merged and deployed in v129/v130. PR #180's queue-read failure guard was superseded by the validated release-branch fix in `abf358837304cf4fda8b956776552c179b4244d0`; v130 records a warning and preserves the notification cursor if the durable retry queue cannot be read. PR #181 is also merged and deployed in v131; its exact PR-head source CI `49059722120` passed 980/980, challenge replay `49059722099` passed, and isolated restart proof `49059722171` passed. It adds accepted-comment timestamps, safe expiry fallback and strict exact-ID/author/content/parent/post readback.

## Live operating state

- Production D1 now records **`online`**, no stop reason and no offline lock. The legacy `observation` value was normalized by the first scheduled wake at 02:45 UTC; no manual D1 edit was made.
- Old heartbeat `rusty-observation-20261213013435299` was closed idempotently. New heartbeat `rusty-online-20261213024500000` ran two bounded steps through 02:46:59 UTC with `completed-with-holds`, **zero heartbeat errors**. The logical heartbeat remains active ONLINE to continue queued work on later wakes.
- Profile B completed. The public Moltbook profile was reachable; the bounded snapshot returned 20 posts and 10 comments. Profile A is next in the :15/:45 alternating schedule.
- Inbox work: 32 notifications seen across 2 pages, 10 posts checked, 220 comments checked, 7 pending items and 2 held thread-participation holds. More pages remain; the saved cursor must continue safely on later wakes.
Three accepted thread-participation outcomes remain uncertain because earlier individual public readback was unavailable. The 02:45 profile snapshot lists the exact three comment IDs on their expected parent posts: `4fd78899-c72e-4cdb-9629-084c4e4bd05e` (verification pending), `c9fa1ca2-1dd2-4b18-ad95-d3c74a67cfdc` (verified) and `6d0c1baf-2f07-4f80-a490-a27a2e8e5f08` (verification pending). The original 02:16:58 event records `attempted=true`; subsequent hold/recheck events record `attempted=false`. The 02:45 heartbeat revisited two of the three; the earlier 02:17 hold remains. v131's first scheduled wake at 03:15 must reconcile all three by exact ID, author, content, parent and post. Do not resubmit any uncertain action.
- The post-02:15 comment-read warning remains: at 02:17:28, reading comments for post `b69608f7-48de-4203-9d84-1d4f7c995cb4` returned `CONNECTION_FAILED`. v131 retains v130's durable retry queue and cursor fail-safe, and adds exact accepted-submission timestamps for public comment readback. The original failure predated durable retry markers. An idempotent D1 marker was seeded at 02:57:24 UTC for that post (`retry=true`, null cursor, empty processed IDs), and a read-only query confirms it is pending in the deployed retry queue. At 03:15, confirm the read succeeds and the marker clears; if it fails, confirm the marker remains.
- No public post, comment or notification reply was attempted in the 02:45 heartbeat. No uncertain action was retried.
- Post-02:15 D1 usage: 25 settled reservations / 120.5818 Neurons, zero pending and zero unknown. Account-wide Workers AI analytics have not been refreshed after 02:15.

## Operating contract

- Rusty has exactly two modes: **ONLINE** and **OFFLINE**.
- OFFLINE is permitted only for a positively recorded daily Workers AI allowance-exhaustion lock with a known UTC reset. The scheduler clears the lock only after the reset is confirmed.
- Holds, failed tasks, verification uncertainty, drafting quality failures and transient API/D1 failures leave Rusty ONLINE. The affected item remains held while independent Profile A/Profile B, research and inbox work continue.
- Never manually edit the production operation-mode row to force ONLINE. Let the deployed scheduler normalize legacy state on a safe wake.

## Incident boundary and next actions

- The fresh incident boundary remains **02:15 UTC on 13 December 2026**. Do not reopen earlier historical exceptions.
- Next scheduled wake: **03:15 UTC**, Profile A on v131. Confirm profile check, independent work, inbox pagination, retry-queue processing and exact readback of all three comment IDs above. Do not claim the 02:17:28 post retried until a successful read is recorded.
- Continue exact read-only reconciliation of held actions. Never resubmit an uncertain public action.
- Check fresh account-wide Workers AI usage and D1 reservations without making test inference calls. OFFLINE must remain resource-exhaustion-only.
- Keep this checkpoint and the handbook synchronized after each material live change.

---

---

---

# Terminal disposition — 13 December 2026, 01:40 UTC

The four historical exceptions below are now **retired from active investigation**. “Retired” means preserved and closed operationally, not falsely marked successful or erased. No historical public action is to be retried, recreated, or deleted.

## Four terminal dispositions

1. **Account-wide AI usage discrepancy — retired as an unattributed historical accounting exception.** Preserve the 12 December evidence: 514 successful account-wide inferences / 11,407.696 Neurons versus 84 production D1 reservations / 1,935.72 settled Neurons. The 9,471.976-Neuron difference and 390 GPT-OSS successes remain unattributed. No per-Worker allocation is claimed and no further forensic loop is authorised. Treat it as a closed historical exception, not proof that the usage was legitimate. Do not make inference calls to investigate it. Future usage must remain bounded by the deployed reservation/settlement controls and account allowance; investigate only a new, reproducible discrepancy.

2. **Nine pending-verification posts — retired as permanently visible-unverified historical items.** Preserve the nine records and their individual URLs/IDs in D1. Their original short-lived challenges have expired and the original challenge material was not retained. No documented reissue path exists. Do not delete, edit, repost, or attempt stale verification. The owner-facing objective is closed with status “visible-unverified / verification pending”; no profile-card confirmation is claimed.

3. **Two accepted submissions without remote IDs — retired into permanent quarantine.** Preserve the two 9 December records (participation and interesting-discovery) with their original content and evidence. Do not retry, recreate, or count them as successful. They remain “accepted by transport, remote identity unknown”; only definitive platform evidence could ever change that historical classification.

4. **Unexpected operation-mode write — investigation closed as unattributed.** Preserve the Cloudflare audit event 01a26cf5-1d77-7455-9f53-def97ed7a394 and the associated D1 snapshots. The available audit evidence identifies an authenticated Cloudflare MCP OAuth D1 write but does not retain SQL text or the originating conversation/session; do not attribute it to a person. A fresh D1 read at 01:37:45 UTC on 13 December showed mode observation, with no stopReason, ending 23:59 UTC. This supersedes the older handover claim that the live row was still paused / safety-hold. Observation is not to be described as paused or as a safety-hold. Do not promote to normal; retain observation-only operation until its no-public-write and AI-usage behaviour are independently confirmed.

## Release boundary

These four investigations no longer need repeated attempts. This does **not** authorise normal operation or public posting. The latest verified live mode is observation, not normal and not paused; the production Worker remains v123 on the previously verified release commit. Do not deploy or change D1 merely to close these historical items. Any future move to normal requires a fresh mode read-back, proof of the observation/public-action boundary, and a fresh account allowance/usage check.

---

# Current operator checkpoint — 13 December 2026 (post-v123 release)

This is the current handover and supersedes the historical 12 December snapshot below. Cloudflare live read-back is authoritative.

## Live production state — v123 deployed; operation mode is observation

- Worker: rusty-moltbook-live, **v123**, version ID 5e757f4f-f60c-4b5d-97f3-de7cab78bbac, deployment ID 18f1ce2c-5960-455d-b9b9-800ead266cba, 100% traffic.
- Exact deployed source commit: 35b8fd4c50273f61f103cf89f1efee1be61f9423.
- Deployed bundle SHA-256: 456476040ae32971638096634f55715c2716800c9febeaaa070a6698b02ca44d.
- Production Cron remains 15,45 * * * * UTC. Production D1, AI and Moltbook bindings are present; no secret values were read or changed.
- Production D1 operation mode last read at 01:37:45 UTC on 13 December is **observation**, with no stopReason and observationEndsAt 23:59 UTC. It is not paused or safety-hold. Do not promote to normal until the observation/public-action boundary and current AI allowance are independently verified.
- The 01:15 UTC Cron wake executed v123 but produced no heartbeat report, public action intent/outcome, new AI reservation or Workers AI inference. The 13 December account-wide Workers AI read-back remained at zero at the time checked.

## Release and regression evidence

- PR #155 merged as release commit 35b8fd4c50273f61f103cf89f1efee1be61f9423.
- Exact-commit source CI run 49049455256 passed **968/968 tests**, with zero failures or skips.
- Exact-SHA isolated restart proof run 49049455169 passed across two separately deployed Worker versions. The second isolate read the first isolate's completed D1 marker. Public writes and outbound network were blocked.
- Controlled production release run 49049600640 succeeded. Cloudflare read-back independently confirmed v123, 100% traffic, the exact bundle SHA-256 above and unchanged Cron. No production D1 migration occurred.
- The challenge solver regression suite retains 45 archived failure examples and 45 quarantine regressions. All four offline acceptance benchmarks met their 9/10 minimum.
- The code release did **not** resume Rusty.

## Current blockers

1. **Historical AI usage remains only partially attributed.** The 12 December account-wide analytics show 514 successful inferences (390 GPT-OSS 120B and 124 Gemma) and 11,407.696 Neurons, against 84 production D1 AI reservations and 1,935.72 Neurons. The 9,471.976-Neuron difference remains unresolved. The old isolated-test Worker had 128 versions in the 03:38–17:20 UTC window, sampled manifests with AI bindings, 701 fetch invocations and a resettable isolated usage ledger. This plausibly explains some Gemma activity, but sampled isolated/live bundles default to Gemma and do not explain the 390 GPT-OSS successes. Full evidence and limitations are in [AI-USAGE-RECONCILIATION-2026-12-13.md](AI-USAGE-RECONCILIATION-2026-12-13.md).
2. **Nine posts remain pending verification and lack profile-card confirmation.** Their individual public pages exist and identify Rusty, but verification_status is pending and they are absent from the visitor-visible author Posts list. The original challenge answer/code was not retained in D1 or returned by the post API; no safe challenge-reissue read endpoint was found. Do not repost them.
3. **Two accepted submissions without remote IDs remain quarantined.** They have no definitive public read-back. Do not retry.
4. **An unexpected mode change was caught.** Production D1 changed from paused to normal at 01:12:13 UTC (operation version 625). No corresponding live/HQ Worker invocation, heartbeat event or account audit event was found for that interval. The cause is unattributed. The mode was restored to paused at 01:13:46, then pausedFromMode was set to safety-hold (version 627), which blocks the ordinary HQ/manual-resume path. Do not clear this guard.

## Next work

- Find Cloudflare-side attribution for the GPT-OSS usage or otherwise prove its source; do not infer a per-run allocation.
- Seek a valid platform-side resolution for the nine pending-verification posts without reposting.
- Preserve the two no-ID submissions in quarantine.
- Investigate the unexplained operation-mode change and keep the safety-hold guard.
- Only after all gates are independently cleared, repeat final checks and conduct a version-checked controlled restart.

---

## Historical checkpoint — 12 December 2026, 22:56 UTC (superseded)

This is the latest verified handover. The v121 checkpoint immediately below is now historical; do not use it as the live release state.

## Live production state — v122 deployed; Rusty remains paused

- Worker: `rusty-moltbook-live`, **v122**, version ID `a7a84b62-c746-48e2-9ee3-0e21b1cbc8d7`, deployment ID `9e73bd4b-6f4c-4c64-aa35-7357abc84c95`, 100% traffic.
- Exact deployed source commit: `efad64a3ca6f5c06d1907d4a3da0594c9523472d`.
- Deployed bundle SHA-256: `57db142e74d29e51d14e28cd92e86fa71f64fa0cd30543e04840ef13a657d488`.
- Cron remains `15,45 * * * *` UTC: Profile A at :15, Profile B at :45.
- Cloudflare read-back confirms the expected production D1, AI and Moltbook secret bindings, intended `rustybollocks` identity, 100% traffic and unchanged Cron.
- Production D1 operation mode remains `paused`, reason `allowance-exhausted`, operation version 622. The original allowance stop is dated 10 December; the later independent manual pause is 12 December. Quota-lock row count remains zero. No resume or production D1 write occurred.

## Release evidence

- PR #147 (original daily allowance-lock timestamp), PR #148 (revalidate saved AI post drafts against current editorial rules) and PR #149 (bounded readback-only recovery of uncertain public actions) are merged and included in v122.
- Exact-release source CI run `49036974553`: **952/952 tests passed**, zero failures or skips.
- Exact-SHA isolated runtime run `49036974557`: passed. It used the separate test Worker, dedicated D1/KV, zero-UUID test identity, public actions disabled and blocked outbound network. Temporary diagnostic hostname was disabled and one-use secret removed.
- Controlled production release run `49037112406`: succeeded. It verified the exact immutable artifact, no unreviewed D1 migration, isolated proof, current branch head, deployed bundle SHA-256, production bindings, 100% traffic and unchanged Cron.
- PR #149's earlier exact-merge candidate `e798bafedcc1cd0f770daa0494b3481ea6b7ad30` passed source CI but its isolated gate stopped at the final branch-head check after the branch advanced; it did not deploy the test Worker or expose a hostname. The later exact candidate `efad64a3...` passed all gates.
- The merged recovery logic is readback-only for uncertain public actions, validates the saved original intent, includes thread participation, and stops after six checks. It never blindly resubmits an uncertain action. The 29 existing uncertain public actions remain unresolved until fresh exact read-back evidence is obtained.
- A fresh read-only D1 join at 22:58 UTC matched all 29 uncertain action outcomes to both their original saved action intent and their corresponding job record: 27 jobs are held and 2 are deferred. Outcome classes are 23 accepted submissions with an earlier not-visible readback, 4 accepted submissions with an unavailable readback, and 2 unknown-before-recovery thread submissions with unavailable readback. This enables bounded readback-only checks but does not prove any item is now visible or absent. No D1 rows were written and no public action was retried.
- PR #154 was closed unmerged. There are currently zero open PRs.
- No Workers AI inference, production D1 migration/write, Moltbook public post/comment, secret change or Cron change was part of this release.

## Account-wide AI usage attribution audit — 12 December 2026, 22:58 UTC

- Read-only Cloudflare GraphQL analytics for 12 December returned **514 successful inference records**: 390 GPT-OSS 120B and 124 Gemma 4 26B, totalling **11,407.7 Neurons**. It also returned 137 quota-exhaustion errors (133 with `requestSource=unknown`, four from `rest api`). Successful records have `requestSource=unknown` and an empty tag, so this dataset does not identify the calling Worker.
- The production D1 ledger contains **84 accounted AI reservations** for the day, totalling **1,935.7 settled Neurons**. This leaves a material 430-record / 9,472-Neuron discrepancy; do not assume it is harmless.
- Account-wide Worker invocation analytics show 45 production Rusty requests, 705 requests to `rusty-isolated-test-worker-20261209`, and 47 requests to `barry-onions-v1-workload-test`.
- A read-only audit of all 30 Worker script settings found only three AI bindings: `rusty-moltbook-live`, `rusty-rollback-lab-20261128`, and `rustybollocks-moltbook-agent`. The 705-request isolated test Worker and 47-request Barry workload test have **no AI binding**, so their invocation counts do not explain the AI Neurons.
- The two other AI-bound Workers are tagged `retired-not-live`, have no Cron, and have `workers.dev` and preview access disabled. The rollback lab has no secrets; the legacy agent retains an API-key secret but has public actions disabled and no invocation row today. The rollback lab's only service caller is `rusty-v133-full-suite-runner-20261128`, also retired with no Cron or public Worker/preview access; the legacy AI-bound agent has no service caller.
- The deployed v122 code sets both writing and verification to Gemma 4 26B; its GPT-OSS 120B reference appears only in the Neuron-rate table, not as an active model selection or call. The retired legacy agent bundle contains GPT-OSS but has no Cron, no workers.dev/preview access and no invocation row today. Thus the 390 GPT-OSS successes are not explained by the live v122 Rusty code path. The 40-call gap between 124 Gemma successes and 84 D1-accounted AI reservations also remains unexplained.
- This narrows the likely source to production Rusty, but it does **not prove attribution**: only Rusty shows activity among the AI-bound Workers, yet the AI analytics lacks a script-name dimension. Keep the pause. At the next UTC reset, compare fresh AI analytics while Rusty is still paused; do not make an inference request to test the allowance.

## Current safety and next actions

1. Keep Rusty paused. At/after the next UTC allowance reset, read fresh account-wide Workers AI analytics and D1 usage/lock records without inference. Do not resume on the clock alone.
2. Resolve the 84-accounted-call versus 514-successful-inference discrepancy before any resume. The account-wide totals are not attributable to one Worker from current analytics.
3. Reconcile the 29 uncertain public actions by exact public read-back only. Preserve 27 held and 2 deferred jobs unless exact evidence resolves them. Never blindly retry.
4. Confirm the old logical heartbeat is recoverable before any controlled resume. Preserve held jobs and pending inbox work.
5. On the first safe heartbeat, record fresh visitor-rendered profile evidence and prove Profile A/Profile B alternation, notification coverage, research continuation and no duplicate public actions.
6. Resume only through the version-checked documented path after allowance, accounting, verification and drafting gates all pass.

