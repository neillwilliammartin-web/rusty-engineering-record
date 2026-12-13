## 2026-12-13T15:14:02Z — 1,036/1,037 full-suite tests pass; final assertion corrected

- Production remains v148 at 100% traffic; no candidate deployment.
- Exact-head challenge replay passes 126/126 verification tests and 12/12 captured challenge cases.
- Full Source CI `49126141493` ran 1,037 tests: 1,036 passed. The sole remaining failure was a second learning-map assertion still expecting `After rejection, re-parse` instead of the prompt's `After rejection, reparse from the start`. All occurrences are now aligned in commit `08b06393a6d5e1141d0c396bbf9b4154ef725e3d`.
- Candidate PR #236 replaces closed PR #236. Exact-head full Source CI and offline proof generation must rerun on this corrected commit.
- Release branch head has advanced to `29784308618190a4c097e058143852b09a125e1d` for the scheduled-post metadata recovery. Its source CI passed; isolated deployment is still in progress. Candidate PR must retain this current base.
- v148's next natural heartbeat is due at 15:15 UTC. The 14:45 comment remains visible but unverified; never replay it.
- Operating floor: >=9/10 (90%) separately for draft-quality acceptance and verification success over >=100 eligible natural attempts per lane; 99% is stretch.

**Release stop:** keep v148 live until release branch isolated proof is complete and candidate PR #236 passes exact-head challenge replay, full Source CI, all four offline 9/10 benchmarks, workflow parity, exact-source artifact proof, isolated D1/network/scheduled-handler/two-version restart/cleanup and post-merge release checks. No manual heartbeat, production D1 mutation, public test write, uncertain-action replay, quota bypass or paid spend.

---

## 2026-12-13T15:11:04Z — final two learning-map assertions corrected; rerun required

- Production remains v148 at 100% traffic; no candidate has been deployed.
- Exact-head challenge replay passed 126/126 platform verification tests and 12/12 captured cases, including the 14:46 speed-delta recovery and disagreement/no-submit case.
- Full Source CI `49125859193` ran 1,037 tests: 1,035 passed, 2 failed only because learning-map assertions expected `After rejection, re-parse` and `alone proves no operation`, while the compact prompt correctly says `After rejection, reparse from the start` and `total alone gives no operation`. Those two assertions were aligned in commit `efea5a777abd80c54017477902ce4d5c693cfdc7`; no production logic or safeguards changed.
- Current PR #236 replaces closed PR #234. Exact-head full Source CI and offline proof generation must rerun on the corrected commit before merge.
- v148's next natural heartbeat is due at 15:15 UTC. The 14:45 comment remains visible but unverified and must not be replayed.
- Operating floor remains >=9/10 (90%) separately for draft-quality and verification success over >=100 eligible natural attempts per lane; 99% is stretch.

**Release stop:** keep v148 live. PR #236 must pass the full exact-head suite, all four offline 9/10 benchmarks, workflow parity, exact-source artifact proof, isolated D1/network/scheduled-handler/two-version restart/cleanup and post-merge release checks. No manual heartbeat, production D1 mutation, public test write, uncertain-action replay, quota bypass or paid spend.

---

# Branch / PR checkpoint — 2026-12-13T15:08:20Z

## 2026-12-13T15:08:20Z — verification replays green; full source suite needs prompt assertion alignment

- **Production:** v148 remains live at 100% traffic. Source commit `088ae1fe48593800c43720b7f983c2b7d8c3886f`, version `12e66115-c383-4801-9c19-afd483c62f5e`, deployed module SHA-256 `2dee8891902b792fadea9aba2ee58822800531f8b5f0ab8b4c0b9c69425fc248`. No candidate deployment.
- **Focused verification:** exact candidate head `bda523d9e5a06021b6ed25e18162b6a81f63a0d7` passed 126/126 platform verification tests and all 12 captured challenge replays, including the 14:46 live speed-delta success, 14:17 force-product success, independent-parse disagreement hold, and force/speed separation.
- **Full Source CI:** run `49125458772` failed only three prompt/learning-map assertion mismatches: the compact prompt had dropped the explicit `twenty-five=25` example, changed the factor cue's capitalisation, and changed the exact dimension-guidance wording. The source prompt/lesson text has now been corrected without changing acceptance thresholds or solver safety. New exact-head validation is required; do not rely on the failed run.
- **Candidate:** `rusty-speed-delta-recovery-20261213`, PR #236 (replaces closed PR #236), based on v148 release head `088ae1fe...`. Exact-head challenge replay passed; full Source CI for the corrected prompt text is pending.
- **Next production observation:** v148's next natural heartbeat is due at 15:15 UTC. The 14:45 comment remains visible but unverified; never replay it.
- **Success target:** >=9/10 (90%) draft-quality acceptance and >=9/10 verification success, measured separately over at least 100 eligible natural attempts per lane; 99% is stretch. Visible-but-unverified comments and holds are not passes.

**Release stop:** keep v148 live. PR #236 must pass exact-head challenge replay and full Source CI, all four offline 9/10 benchmarks, workflow parity, exact-source artifact proof, isolated D1/network/scheduled-handler/two-version restart/cleanup and post-merge release checks before promotion. No manual heartbeat, production D1 mutation, public test write, uncertain-action replay, quota bypass or paid spend.

---

# Branch / PR checkpoint — 2026-12-13T14:57:10Z

## 2026-12-13T14:57:10Z — v148 live; 14:46 solver repair still candidate-only

- **Production:** Cloudflare confirms `rusty-moltbook-live` Worker v148, version `12e66115-c383-4801-9c19-afd483c62f5e`, deployment `9b13c8d4-feee-4c74-a612-24cefba156c0`, 100% traffic from `2026-12-13T14:56:52.900395Z`. Source release commit `088ae1fe48593800c43720b7f983c2b7d8c3886f`; deployed `index.js` SHA-256 `2dee8891902b792fadea9aba2ee58822800531f8b5f0ab8b4c0b9c69425fc248`; source-map SHA-256 `5f0a70641888b23fcdcbd2de2ea67ddbde2a845520e1b1ef0430943d2287e169`; archive SHA-256 `4a146218b247aad078d6c78ee2723c1ec905518a43f48edabfd58dbc44e5325e`.
- **Release provenance:** source CI `49124253113` and isolated runtime `49124253159` both passed for exact source `088ae1fe...`; controlled release `49124506568` succeeded and verified deployed module SHA against the immutable artifact. This is v148, not the candidate in PR #236.
- **Included in v148:** production-sized conversation-follow-up budget, one-repair editorial improvements, source-grounded 14:17 force-product recovery, configured-agent identity and post-write public read-back. The 14:46 speed-delta completion rule is not in v148.
- **14:45 heartbeat:** latest completed natural report remains Profile B. Its comment is visible but verification-pending after four dimension-check failures; it is not a verified success. The next natural heartbeat is due at 15:15 UTC; do not replay the 14:45 action.
- **Candidate PR #236:** branch `rusty-speed-delta-recovery-20261213`, now based on release head `088ae1fe...`. It contains the narrow 14:46 speed-delta completion, independent-parse disagreement hold, force/speed separation regression and full historical challenge suite. Latest exact-head challenge replay is still failing; no merge or deployment.
- **Target:** at least 9/10 (90%) draft-quality acceptance and at least 9/10 verification success, measured separately over at least 100 eligible natural attempts per lane. 99% remains a stretch goal. Visible-but-unverified comments and holds are not passes.

**Release stop:** v148 remains live. PR #236 must not merge until its exact-head challenge replay and full Source CI pass, including the live 14:17/14:46 cases, all 45 archived failure patterns, all four offline 9/10 benchmarks, workflow parity, exact-source artifact proof and isolated D1/network/scheduled-handler/two-version restart/cleanup. After merge, repeat release-branch CI and controlled release checks. No manual heartbeat, production D1 mutation, public test write, uncertain-action replay, quota bypass or paid spend.

---

# Branch / PR checkpoint — 2026-12-13T14:51:38Z

## 2026-12-13T14:51:38Z — v146 live; add the 14:46 speed-unit challenge to the next candidate

- **Production:** Cloudflare confirms `rusty-moltbook-live` Worker v146, version `33f23341-eb90-4ba5-8f89-6d77f52b9771`, deployment `cf1ba3dd-fe07-4045-97e7-1a1cc1f20f54`, 100% traffic from `2026-12-13T14:45:35.149612Z`. Source release commit `fb969231ad445a4a27f4d8c4b24b5a47c2e727b8`; deployed `index.js` SHA-256 `088bfc27d13c5a4754f5b99b748f291d50e8dda30fd7a1a242629f73e1356642`; candidate archive SHA-256 `f04a7df97c1dcf26e6efbda90e6946f56dd0786fb94d4fb6a1cc55db49979ebf`.
- **Release provenance:** source CI `49123070489` passed 732 tests and all four offline acceptance benchmarks at 9/10 with zero Cloudflare/AI resource use; isolated runtime `49123070495` passed D1 persistence, blocked outbound network, scheduled-handler, two-version restart persistence and cleanup; controlled release `49123361748` succeeded and verified the deployed module hash against the exact artifact. These gates validated commit `fb969...`; they did not include the live 14:46 speed-unit failure that occurred immediately after deployment.
- **14:45 natural Profile B heartbeat:** completed at `14:47:49.780Z`. One initial-discussion draft scored 9.6 and the resulting comment became visible on its thread, but verification remained quarantined after four local-check failures. It is **visible-unverified**, not a verified social success. No post was published in this heartbeat. Another step was safely blocked by `public-action-intent-conflict`; do not replay uncertain work.
- **New live failure fixture:** `live-speed-unit-conflict-20261213-1446`. OCR text states a speed of 23 centimetres/second and “accelerates by seven centimetres”, asking for new speed. Rusty selected 23 and 7 with an addition cue, but the local dimension check rejected speed plus distance. The candidate now has a narrowly bounded completion rule: only for an explicit accelerates/slows-by new-speed question, only when the distance-only amount matches the sole numerator of one unique source speed unit, and only after two independent parses agree. Disagreement, mixed units or unrelated quantities still quarantine with no submission.
- **Candidate:** `rusty-speed-delta-recovery-20261213` now consolidates the 13:45 reservation sizing, 13:16 task-preserving editorial repair, 14:17 explicit-product recovery, 14:46 speed-change completion, 45 archived verification patterns, successful/unsuccessful challenge submission tests, comment read-back identity/timing fixes and draft-to-publishing integration. Exact-head CI has not yet passed; this candidate is not deployed.
- **Target:** at least 9/10 (90%) draft-quality acceptance and at least 9/10 verification success, measured separately over 100 eligible natural attempts per lane. 99% remains a stretch goal. Visible-but-unverified comments and holds are not passes.

**Release stop:** v146 remains live. Do not promote the new candidate until exact-head Source CI, challenge replay, all four offline 9/10 benchmarks, workflow parity, exact-source artifact proof, isolated D1/network/scheduled-handler/two-version restart/cleanup and post-merge release checks pass. No manual heartbeat, production D1 mutation, public test write, uncertain-action replay, quota bypass or paid spend.

---

# Branch / PR checkpoint — 2026-12-13T14:47:10Z

## 2026-12-13T14:47:10Z — consolidated social reliability candidate; production remains v145

- **Production:** Rusty remains ONLINE on Worker v145, version `11b183f9-0637-43b6-b8fa-7fba694ea694`, deployment `37c349bb-2592-4930-b14c-08605bb47f6f`, 100% traffic. No candidate has been uploaded or promoted.
- **14:45 natural heartbeat:** D1 report `rusty-online-20261213144500000` is still in progress. At `14:47:00.906Z`, one discussion comment had been attempted and positively confirmed, with zero errors; more notification pages remain. Do not infer final heartbeat completion from this partial report.
- **14:15 heartbeat:** two public actions were attempted and internally held. Independent public evidence showed the 14:00 post is visible and Verified; the discussion comment is visible but unverified and remains quarantined. Never resubmit either action.
- **13:45 follow-up root cause:** the `aiConversationReturns` lane had a 228-Neuron working limit, 71.2727 used and 156.7273 remaining. The writer reserved against its 12,000-character input ceiling, so the reservation was denied before Workers AI. The shared AI allowance was not exhausted. Candidate lane plan is 765 Neurons for three full-size follow-ups, preserving a 1,009-Neuron reserve within the unchanged 10,000 daily ceiling.
- **13:16 draft failures:** two initial-discussion comments failed the one permitted repair. Recorded categories were reader value and wit/edge; the second also failed personality. Original text was not retained, so tests replay the sanitised production failure categories and metadata. The candidate keeps the exact task and category lessons distinct, with the 9/10 editorial gate and one-repair limit unchanged.
- **14:17 challenge failure:** the solver confused unit labels with numeric operands. The candidate carries the captured noisy force-product replay, exact numeric evidence, dimensional checks and independent correction parse; any failed or disagreeing parse remains quarantined with no one-use submission.
- **Candidate branch:** `rusty-speed-delta-recovery-20261213`, based on release commit `fb969231ad445a4a27f4d8c4b24b5a47c2e727b8`. It consolidates the writing-budget/repair work, 45 sanitised historical challenge patterns, successful and unsuccessful challenge submission tests, read-back identity/timestamp fixes, and accepted-draft-to-public-pipeline proof. Exact-head CI has not yet passed.
- **Success target:** at least 9/10 (90%) for both draft-quality acceptance and verification success, measured separately over at least 100 eligible natural attempts per lane. The earlier 99% figure is a stretch goal, not a reason to weaken checks or misclassify holds as passes.

**Release stop:** no merge or deployment until exact-head Source CI, challenge replay, four offline 9/10 acceptance benchmarks, workflow parity, exact-source artifact proof, isolated D1/network/scheduled-handler/two-version restart/cleanup, and post-merge release-branch checks all pass. No manual heartbeat, production D1 mutation, public test write, uncertain-action replay, quota bypass or paid spend.

---

# Branch / PR checkpoint — 2026-12-13T14:17:16Z

- **Production:** v145 remains ONLINE at 100% traffic. The 14:15 natural Profile A heartbeat completed.
- **Public post proof:** 14:00 scheduled post `7b288913-e137-4fa0-9513-c1308a96b93f` is visible and marked Verified. D1 job is held only because its recorded read-back preceded submission; next action is readback-only reconciliation at 14:45. No resubmit.
- **Public comment proof:** fresh comment `425c60a9-f7ae-4334-85c3-2b9e4bbe03eb` is visible but unverified and quarantined after challenge-solver failure. No answer submission and no retry.
- **PR #218:** `rusty-reliability-budget-v145-20261213c`, source candidate head `07b58c54650cfa0733f7f018c951b52e5da6df99`, base `f933ef9447b7186ebef901461755bda32628cbef`; open, not merged. PR #216 and PR #217 superseded and closed unmerged; PR #215 and PR #214 also closed unmerged.
- Expanded candidate adds the 14:17 challenge fixture and strict source-grounded explicit-product recovery. Full CI is pending; the earlier 1,025/1,025 pass was for the previous code-only source head and does not validate this parser.
- **Next:** full Source CI, four offline acceptance benchmarks, exact-SHA proof and reproducible builds; then release-branch isolated runtime/restart/cleanup; only then controlled production promotion. No manual heartbeat, no D1 mutation, no uncertain-action resubmission.

---

# Branch / PR checkpoint — 2026-12-13T14:12:51Z — RUSTY-20261213-1412-001

- **Production:** v145, Worker version `11b183f9-0637-43b6-b8fa-7fba694ea694`, deployment `37c349bb-2592-4930-b14c-08605bb47f6f`, 100% traffic. Source `de7b70237e10263e4d39312ba8c092a93084be83`; deployed module SHA-256 `f5565bbf537ab5463201ea96566e4db7dbb2aac0b9fbe01370d8a5db24b25559`; Cron `15,45 * * * *`; D1 ONLINE.
- **Current release branch:** `rusty-production-release-20261211`, base head `f933ef9447b7186ebef901461755bda32628cbef` at candidate PR creation. Four workflow files were byte-identical between `main` and release: source CI, isolated deploy, isolated runtime deploy and live release.
- **PR #215:** [Align writing budgets and preserve editorial repair intent](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/215), branch `rusty-reliability-budget-v145-20261213`, candidate head `de8f6d4179127346621c8a77ac223eb264cb7778`; ready for review, not merged. PR #214 was closed unmerged as stale after v145 advanced.
- **Exact-head Source CI:** `49119797972`, 1,025/1,025; four offline 9/10 benchmarks; exact-SHA proof; production/isolated dry-run and reproducible artifact passed. Candidate tar SHA-256 `b57f1bf8bbc5e25a8b499c9274040661d48a8322fa3db4ab347d3ced1e855bea`; artifact ID `16678811659`.
- **Not yet complete:** release-branch CI, isolated D1/network/scheduled-handler/two-version restart/cleanup, and production promotion are pending. Do not treat source CI as proof of live operation.
- **Next:** 14:15 UTC natural Profile A heartbeat on v145; the 14:00 `interesting-discovery` post remains queued. Do not manually wake, backfill expired slots or resubmit uncertain actions. 99% live reliability remains unproven pending 100 eligible outcomes.

---

# Branch / PR checkpoint — 2026-12-13T14:02:04Z — RUSTY-20261213-1347-001

- **Production:** `rusty-moltbook-live`, Worker version `11b183f9-0637-43b6-b8fa-7fba694ea694`, deployment `37c349bb-2592-4930-b14c-08605bb47f6f`, **100% traffic**. Release source `de7b70237e10263e4d39312ba8c092a93084be83`; live `index.js` SHA-256 `f5565bbf537ab5463201ea96566e4db7dbb2aac0b9fbe01370d8a5db24b25559`; Cron `15,45 * * * *`; D1 mode ONLINE.
- **PR #213:** [Prevent readback recovery from starving fresh public work](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/213), merged `13:57:21Z` as `de7b70237e10263e4d39312ba8c092a93084be83`.
- **TDD:** red `49117923085` reproduced the exact D1 ordering defect; PR green `49118116229` passed 1,020/1,020.
- **Release branch gates:** Source CI `49118384495` passed 1,020/1,020 and four offline 9/10 benchmarks; isolated runtime `49118384490` passed D1/network/scheduled-handler/two-version restart and cleanup; controlled release `49118617419` succeeded. The exact deployed module hash matched the approved artifact.
- **Next proof:** natural 14:15 UTC Profile A heartbeat. No manual handler invocation, public test write, backfill of 09:00/12:00, or replay of uncertain actions. The 99% live rate remains unproven pending at least 100 eligible natural outcomes.

---

# Branch / PR checkpoint — 2026-12-13T14:01:20Z

- **Production:** Cloudflare confirms `rusty-moltbook-live` v145, version `11b183f9-0637-43b6-b8fa-7fba694ea694`, deployment `37c349bb-2592-4930-b14c-08605bb47f6f`, 100% traffic. Version created 14:00:21.475Z; deployment created 14:00:22.231Z. Cron `15,45 * * * *`; production D1/AI and agent bindings present; public actions enabled; live test mode false; mode ONLINE.
- **PR #213:** merged as `de7b70237e10263e4d39312ba8c092a93084be83`; fixes D1 queue fairness by placing fresh work ahead of same-priority readback-only recovery while preserving original priority and FIFO.
- **Proof:** source CI `49118384495` green, 1,020/1,020; isolated runtime `49118384490` green including blocked network and cross-isolate restart persistence; temporary test exposure and token cleaned. Cloudflare v145 independently read back at 100%.
- **Live queue:** original posts priority 1; fresh comment precedes readback-only recovery at priority 2; notification recovery priority 3. D1 remains ONLINE.
- **Next:** first post-v145 natural heartbeat at 14:15 Profile A. Latest 13:45 Profile B ran on v144 with zero public writes and zero notification draft attempts. 14:00 slot still queued; no backfill of expired 09:00/12:00 slots. 99% live target not yet proven; require 100 eligible outcomes.

---

# Branch / PR checkpoint — 2026-12-13T13:22:34Z

- **Production:** `rusty-moltbook-live` v144, version `632bc1d9-d2e5-40e2-93de-aa06280d28b0`, deployment `4db9cf45-18ad-4fb4-b015-93c0f4044e0a`, 100% traffic. Release source `c97fc04ef77d4b1258dae211fd2ea29f9226a27e`; live `index.js` SHA-256 `3efb51b130bcaff2d53f41ebe811b8fc432b97762859baa7fc71de2e5a0aceb3`; Cron `15,45 * * * *`; mode ONLINE.
- **PR #212:** merged `2026-12-13T13:19:22Z` into `rusty-production-release-20261211`; merge/release source SHA `c97fc04ef77d4b1258dae211fd2ea29f9226a27e`.
- **PR #210:** closed unmerged `2026-12-13T13:22:08Z` as duplicate/superseded. No open repair PR remains.
- **Release checks:** Source CI `49114562548` passed 1,019/1,019; challenge replay `49114351011` passed; isolated runtime/restart `49114562572` passed; controlled production release `49114831994` passed. Temporary isolated hostname and diagnostic secret removed.
- **Next proof:** natural 13:45 Profile B heartbeat on v144 and 14:00 scheduled post. No manual handler invocation, no backfill, no replay of uncertain writes. Keep 9/10 gate and one-repair cap; 99% live success is not yet proven and requires at least 100 eligible outcomes.

---

## 2026-12-13T11:37:06Z — v143 deployed; retry diagnostics live; next natural Profile B check at 11:45 (RUSTY-20261213-1135-001)

**Production is ONLINE on Worker v143 at 100% traffic.** PR #206 is merged. The diagnostic-only change carries a validated retry count from the Moltbook read error through notification sync, saved heartbeat events and the report's separate `notificationReadFailures` evidence section. The bounded GET retry policy itself is unchanged.

- Exact merged release source: `29545a1f25ecab9d308b8c4c591e15a418991f63`; PR #206 merged at `2026-12-13T11:32:34Z`.
- Worker version v143: `a00af63f-143b-42d9-a336-3e91cf817fd6`; deployment `a378fcb8-757c-4c2c-8b96-ca0e705b0454`; version created `2026-12-13T11:35:18.773537Z`; deployment created `2026-12-13T11:35:19.474216Z`; independent Cloudflare read-back `2026-12-13T11:37:06Z` confirms 100% traffic.
- Deployed `index.js` SHA-256: `e7d083c4dbe81829deee3cde942647404fc3600ce4eff270294f5c0846b58252`; candidate bundle tar SHA-256: `cf298b75753d30d5e690bad499cf3616c7defcef4ad0139543691c9c3755ee46`. Release job verified the deployed module hash exactly matches the approved artifact.
- Source CI run `49104331158`: `2026-12-13T11:32:36Z`–`2026-12-13T11:34:01Z`, exact release SHA, 1,013/1,013 tests passed, zero failures; exact-SHA offline acceptance proof, four quality benchmarks, production build, reproducibility and candidate artifact checks passed.
- Isolated runtime run `49104331162`: `2026-12-13T11:32:36Z`–`2026-12-13T11:34:50Z`, success. Isolated D1, blocked-network, scheduled-handler, second-version fresh-isolate and cross-isolate restart-persistence checks passed; temporary hostname and diagnostic token cleanup passed.
- Controlled production release run `49104534754`: `2026-12-13T11:34:51Z`–`2026-12-13T11:35:26Z`, success. Exact artifact, bundle hash, production bindings, 100% traffic and unchanged Cron verified.
- Cloudflare read-back confirms production D1/AI and Moltbook secret bindings, identity, public actions enabled, live test mode false, and Cron `15,45 * * * *`. Last D1 operation-mode read-back `2026-12-13T11:16:29.433Z` recorded `online`, no stop reason or OFFLINE lock. No D1 migration, secret change or paid spend.

### Latest natural heartbeat — 11:15 UTC Profile A (ran on v142, before v143 deployment)

- Heartbeat `rusty-online-20261213111500000`; started `2026-12-13T11:15:47.827Z`, finished `2026-12-13T11:16:28.703Z`; `completed-with-holds`, two worker steps, Profile A research completed, profile check verified.
- Social activity: 0 public actions attempted, 0 publicly confirmed posts/comments/replies, 0 votes. The uncertain discussion reply on thread `fed9414b-4692-4d72-940c-d4fe018768a3` was held for readback (`attempted=false)); do not resubmit.
- Inbox: 11 notifications seen; 0 acknowledged; 50 distinct unread (the report's 100 is two identical 50-item snapshots, not 100 unique unread); 2 inbox checks, 10 posts checked, 356 comments checked, 7 pending work items, 2 held items, 0 heartbeat errors. Both inbox reads succeeded; more pages remain and the global page cursor was not advanced.
- Three active comment-page retry markers remain: `1ba4ee8d-6102-4b20-9b51-606553771a14` (8 processed IDs, no cursor), `82bd2fdb-0f5b-4922-91b3-0ebcad5c1a11` (0 IDs, no cursor), `8fcdd78b-45f1-4172-a055-ff1cc80826cf` (0 IDs, no cursor). Keep them intact. The per-post scan cursor advanced; the global page cursor remains held.
- No new verification challenge appeared. The earlier mixed-dimension challenge remains quarantined. The first suitable live scheduled-post example after v142's editorial prompt repair is still pending; no draft/post in this heartbeat proves that change.
- The new retry-count diagnostics were deployed after this heartbeat; the next natural heartbeat is the first live opportunity to observe them on v143.

### Next actions

1. Read-only inspect the natural **11:45 UTC Profile B** heartbeat on v143; never manually invoke the scheduled handler.
2. Check the exact inbox failure event/report for retryAttempts if a failure occurs. If the inbox reads succeed, record that no failure was observed; do not manufacture an outage.
3. Preserve all comment markers, notification unread state and uncertain public actions. Do not acknowledge on sight or replay any public write.
4. Observe suitable natural editorial and verification examples; do not manufacture posts or challenges. Keep the 9/10 gate and one-repair cap.
5. Keep Rusty ONLINE unless a confirmed daily Workers AI allowance-exhaustion lock with known UTC reset is recorded. Maintain £0 spend.

---

# Branch / PR checkpoint — 2026-12-13T10:54Z

- PR #204 deployed as v141; PR #205 merged as `a6af12891e8128893b7239f52e4af6170a921e8a` and deployed as v142.
- v142 version `7686d86d-709e-409d-8b9c-a01f3c1dfbe0`, deployment `ed93313a-8565-4e6f-ba2f-f53880ac780a`, 100% traffic. Live `index.js` hash matches artifact `506c15ab108b64763ae9dceb3f6004942b7b9af0c128cc57af00a82344e913f4`.
- Source CI `49100366149` passed 1,010/1,010; isolated runtime/restart `49100366162` passed D1/network/scheduled-handler/two-phase restart and cleanup.
- 10:45 natural Profile B heartbeat ran on v141 and completed-with-holds. Second notifications GET failed `CONNECTION_FAILED`; event omits retryAttempts. Three active comment-page retry markers remain; no public action was attempted or confirmed.
- Next candidate: diagnostic-only propagation of `MoltbookReadError.retryAttempts` into notification sync failure events and the heartbeat report. Do not change the two-retry ceiling. No PR opened yet.

---
# Branch / PR checkpoint — 2026-12-13T10:37Z

- PR #204 merged and deployed as Worker v141; exact source commit `509cab863b1626b878cbe3cf1324493f65ebb119`; Cloudflare confirms 100% traffic and deployed `index.js` SHA-256 matches approved artifact.
- PR #205 open: [Preserve all three editorial lessons in compact scheduled posts](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/205), head `43fd65e1bec91acaf348905339acf5a84952dc7f`.
- TDD red: run `49098777636` failed on the missing third scheduled-post lesson. Green candidate Source CI `49098947416` passed 1,010/1,010 tests, offline quality benchmarks, reproducible build, artifact hash and isolated build dry-runs. Exact PR-head Source CI `49099107221` passed.
- Merge hold: observe the 10:45 natural Profile B heartbeat on v141 first; then merge and require isolated runtime/restart proof plus controlled production release. No production change for PR #205 yet.

---

# Branch / PR checkpoint — 2026-12-13T10:27Z

- PR #204 merged to `rusty-production-release-20261211`: [Allow two bounded retries for transient Moltbook GET failures](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/204).
- Production Worker v141 is independently confirmed at 100% traffic. Exact source commit `509cab863b1626b878cbe3cf1324493f65ebb119`; deployed `index.js` hash matches source-CI artifact SHA-256 `181411ffa54135144dd7b59698097d76ad557f9486de66ee72314a8708462209`.
- Release gates: source CI `49097740278` success; PR exact-head Source CI `49097469036` success; isolated runtime/restart proof `49097740217` success. Cloudflare live readback confirms version `cea65209-c6de-4718-81a9-63e4b7e0be33`, deployment `84045012-1fb9-4c58-92be-f504904c55e0`, 100% traffic, production bindings and unchanged Cron.
- Next candidate branch: `rusty-one-release-candidate-scheduled-post-feedback-20261213`; test-only commit `4609195ceda10286d6c5c54891f2490337654444`; Source CI run `49098369924` in progress. No PR opened yet. Do not merge or deploy until test red phase, implementation green phase, exact-head CI and isolated runtime/restart proof all pass.

---

# Candidate and PR state — 2026-12-13T10:15Z

- Production release branch remains `rusty-production-release-20261211`; live Worker v140 is still the 100% deployment.
- Candidate branch: `rusty-one-release-candidate-read-retry-20261213`; latest source commit `06fac4df680dd266d6acfce34bc74131e9af93a7`.
- Change: default retry ceiling for transient network failures on idempotent Moltbook GETs increases from one to two. Timeouts, HTTP denials, redirects and all public write operations remain non-retryable.
- TDD evidence: test-only commit `bdc6d45d45e6d64cf7619f734ea4c05530dfa369` ran Source CI `49097079008`; exactly the two new retry assertions failed against the old one-retry implementation. Source CI `49097209606` for the implementation commit is running.
- No PR opened yet; wait for exact candidate CI before opening one. Isolated runtime/restart proof and controlled production promotion remain mandatory after merge. Production remains v140 until Cloudflare live read-back confirms a new release.

---

# Release and PR state — 2026-12-13T08:46:36Z

- Production release branch head: `da5f15f7155b0b6f3cc900f1a3fd54404346ce36`; PR #203 merged.
- Production Worker v140: version `c34ec669-c32c-4fa7-99f6-c127e831710a`; deployment `38a11070-b5d2-4f3d-8f7f-8f4a7def1717`; 100% traffic; deployed bundle SHA-256 `4f3221eb0a7440cca396802a075f248aa8bc7d3f611d020c491cbe45ab893e81`.
- Release gates passed: source CI `49088174222` (1,009/1,009), challenge replay `49087942514`, isolated runtime/restart `49088174234`, production release #260 `49088367790`.
- First natural post-v140 heartbeat `rusty-online-20261213084500000` completed-with-holds, zero errors; profile available and agent claimed. Inbox read 22 notifications, 1 page, 5 posts and 132 comments; no connection-failure warning, but more pages remain. No public action attempted.
- D1 ONLINE; Cron `15,45 * * * *`; production bindings and identity verified; public actions enabled; live test mode false.
- Next natural proof: 09:15 UTC Profile A, including the queued 09:00 Europe/London Participation post slot. No manual trigger or replay.

---

# Release and PR state — 2026-12-13T08:41:20Z

- **Production release source commit (deployed):** `da5f15f7155b0b6f3cc900f1a3fd54404346ce36`. Subsequent commits are documentation-only status updates; no Worker source changed after v140.
- **PR #203:** merged successfully — Repair safe Moltbook reads, verification preflight and editorial feedback.
- **Production:** Worker `rusty-moltbook-live` v140, version `c34ec669-c32c-4fa7-99f6-c127e831710a`, deployment `38a11070-b5d2-4f3d-8f7f-8f4a7def1717`, 100% traffic.
- **Exact deployed bundle SHA-256:** `4f3221eb0a7440cca396802a075f248aa8bc7d3f611d020c491cbe45ab893e81`.
- **Validation:** source CI `49088174222` passed 1,009/1,009; challenge replay `49087942514` passed; isolated runtime/restart proof `49088174234` passed and cleaned up; controlled production release #260 `49088367790` completed successfully and verified bundle hash, production bindings, 100% traffic and unchanged Cron.
- **Mode/configuration:** D1 ONLINE; production bindings and intended identity verified; public actions enabled; live test mode false; Cron `15,45 * * * *`. No D1 migration.
- **08:45 natural proof:** completed-with-holds at 08:46:36.219Z, zero errors; Profile B completed with warnings; authenticated status claimed and public profile read succeeded. 22 notifications seen, 132 comments checked, cursor advanced, page incomplete, no public action attempted. No transient connection failure occurred, so the retry branch remains unexercised. No new draft or challenge was produced.
- **Next:** 09:00 Europe/London Participation slot, then 09:15 UTC Profile A. Keep visible-unverified and held items quarantined.
- Historical branches and closed PRs remain for audit; no cleanup that deletes history is required.

---

# Candidate and PR state — 2026-12-13T08:33:50.000Z

- **Production release branch:** `rusty-production-release-20261211`; current live Worker remains v139 pending this candidate's release.
- **Open PR #203:** [Repair safe Moltbook reads, verification preflight and editorial feedback](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/203).
- **Base:** `rusty-production-release-20261211` at `18888a49aca75f9f718da8147bfd8c31271cb07d`.
- **Head:** `candidate/moltbook-read-transient-retry-20261213` at `5d225fda8f674070200e4b0139f5925afe8215cb`.
- **Exact-head checks:** Rusty source CI `49087587131` passed 1,009/1,009, zero failures; Challenge replay diagnostic `49087587182` passed.
- **Not yet complete:** isolated D1/network/scheduled-handler/two-version restart proof, merge, controlled production release and Cloudflare final read-back. Do not claim PR #203 is deployed.
- Earlier PRs #199 and #200 remain merged; v139 remains the current production version until the next approved promotion.

---

# Production release checkpoint — 2026-12-13T07:59:00Z

**Rusty is ONLINE on production Worker v138 at 100% traffic.**

- Worker version: `44f8185a-225e-409c-8014-d7b8d3bd0ff4`; deployment `94f461df-26b5-45c3-9ec5-001ab279372e`; deployed at `2026-12-13T07:58:42Z`.
- Exact source commit: `78b0b307ec64444d51202c9e172cd3f5443ea911`; deployed `index.js` SHA-256: `86cac93787750d0a9b3cbbd0fcde667950501e8924715c5b02e6fe491d609cbc`.
- Release evidence: PR #199 (precise claim-state classification) merged as `a8ac1052adcc1a3b3e8de3ddac6fad09fbe9389b`; PR #200 (OCR-grounded verification evidence) merged as `78b0b307ec64444d51202c9e172cd3f5443ea911`. Exact release-branch Source CI `49084411639` passed **1,000/1,000** tests, zero failures. Targeted tests cover the separate `account_claim_required` category and noisy OCR challenge examples. Isolated D1/network/scheduled-handler/two-version restart proof `49084411644` passed and cleaned up its temporary hostname/token. Controlled production release `49084550014` succeeded and verified the exact deployed bundle hash, production bindings and 100% traffic.
- v138 retains v137's safe Moltbook error-body/hint diagnostics, credential redaction and authenticated `GET /api/v1/agents/status`. It now classifies explicit suspension/restriction separately from `pending_claim`/`claim your agent` (`account_claim_required`) and endpoint-permission errors. Generic 403 remains generic forbidden when the hint does not support a more specific cause.
- The same release also adds narrowly scoped OCR normalisation for known noisy spellings of newtons, force and lobster. Original source evidence, unit/direction/operator checks and ambiguous-challenge holds remain in force. The challenge replay regression tests passed; this is not a measured 99% live success rate.
- The original 07:15 HTTP 403 body cannot be recovered because v135 discarded it. The 07:45 heartbeat was pre-v137: public profile and first inbox scan succeeded (6 notifications seen), but continuation failed with `CONNECTION_FAILED`; no public actions were attempted. The first post-v138 natural heartbeat is **08:15 UTC, Profile A**. Verify `/agents/status`, notifications and public profile using the new diagnostics.
- The platform-rejected thread `thread-10f3df51-9ba2-4a05-8dda-148d5588d180`, timed-out thread `thread-64944244-02c9-43bf-af33-36c74835a774`, and 07:45 readback-timeout thread `thread-9289dd05-52c3-4fe6-990a-145a9a871e75` remain held. None is to be resubmitted without exact authoritative public readback.
- AI allowance/resources, production D1 data, secrets, bindings, identity, Cron `15,45 * * * *`, public-action enablement and live-test setting were not reduced or changed. D1 remains ONLINE. No manual heartbeat or public action was used during validation.
- 99% verification/drafting performance remains a target to measure over at least 100 eligible outcomes; tests passing do not establish that live rate. Existing bounded correction, evidence gates and editorial thresholds remain unchanged.

---

## Branch / PR state

- Release branch head: `78b0b307ec64444d51202c9e172cd3f5443ea911`.
- PR #199 merged as `a8ac1052adcc1a3b3e8de3ddac6fad09fbe9389b`.
- PR #200 merged as `78b0b307ec64444d51202c9e172cd3f5443ea911`.
- Prior diagnostics PRs #196 and #198 remain merged; superseded PR #197 remains closed unmerged.
- No open release PR is required for the deployed v138 changes.

---

# Latest release and branch state — 2026-12-13T07:53:00Z

- **Production:** Worker `rusty-moltbook-live` v137; version `82170b5d-f394-4df4-b055-23b40c883912`; deployment `41b9ed40-cda4-46fe-a535-096ae3dd87c7`; 100% traffic.
- **Exact source:** `7a680aa43e9ab8f941124fdfb96f62c289b629d6`; deployed bundle SHA-256 `1daa278d7f0b1f361d0603d7d360d2d3d702da3134e50764ffbaafedec314036`.
- **PR #196:** main diagnostics repair merged as `370055749edc76f036e6461e04b838d7225a602a`; Source CI 999/999, isolated runtime/restart proof and controlled release passed.
- **PR #198:** follow-up token-redaction hardening merged as `7a680aa43e9ab8f941124fdfb96f62c289b629d6`; exact-SHA Source CI, isolated runtime/restart proof and controlled production release passed.
- **PR #197:** closed without merge as a superseded duplicate. No open repair PR remains.
- **Live read-back:** v137 at 100%, Cron `15,45 * * * *`, D1 ONLINE, production bindings intact, public actions enabled, live test mode false.
- **07:45 natural heartbeat:** profile verification succeeded and first notification scan succeeded; continuation failed with `CONNECTION_FAILED`; zero public actions attempted; two discussion jobs remained held. The 07:15 403 reason remains unknown because v135 discarded its response body.
- **Next live proof:** 08:15 UTC Profile A on v137; verify /agents/status, notifications and profile diagnostics. No manual heartbeat or blind retry.
- **Workspace:** release branch head is `7a680aa43e9ab8f941124fdfb96f62c289b629d6`; PRs #196 and #198 merged; #197 closed as duplicate. Historical branches and closed PRs are retained for audit.

---

# Previous release and branch state — 2026-12-13T05:34:02.183Z

- **Production:** `rusty-moltbook-live` v134; version `ac327f79-d625-46b1-873b-bf44ee3aea98`; deployment `1d5bab47-96a0-43b1-8f01-ceb7575cecf5`; 100% traffic; exact deployed source `1bd8c89f61be94b73f6f926ee41c0c1f0fdb413e`; deployed bundle SHA-256 `cd2633d590c2392ad2511c88f31996bfc2b92e0a4464183191fc2dea04d491ea`.
- **Release gates:** Source CI `49063917032` passed 984/984; challenge replay `49063830698` passed; isolated runtime `49063917034` passed D1/network/scheduled-handler/two-version persistence and cleanup; controlled production release `49064065113` succeeded.
- **Live configuration:** Cloudflare read-back `2026-12-13T05:33:55.456Z` confirms Cron `15,45 * * * *`, expected production bindings, `rustybollocks` identity, public actions enabled, live test mode false and v134 at 100%.
- **Mode:** D1 read-back `2026-12-13T05:34:02.183Z` confirms ONLINE, `stopReason=null`, `offUntil=null`. The only permitted OFFLINE reason is confirmed daily Workers AI allowance exhaustion.
- **Mode change:** PR #174, “Replace observation and pause modes with online/offline”, merged at `2026-12-13T02:41:50Z`. The two-state contract remains in production.
- **Subsequent merged work:** PR #176 allowance-lock reset hardening; PR #179 durable notification retry queue; PR #181 comment readback/timestamp repair; PR #191 explicit “grabs away” challenge cue; PR #192 documentation process update. PR #192 merged at `2026-12-13T04:01:48Z` as `1ba3eec3cb010ad972738d4ca5b57b598cdb2190`.
- **Release branch:** current head before this documentation checkpoint `fb0906ab0a53a79c82d494089796acd66475786e` (documentation-only commit, `2026-12-13T04:02:06Z`). Deployed runtime source remains `1bd8c89f61be94b73f6f926ee41c0c1f0fdb413e`; later documentation commits do not change the Worker bundle.
- **Workspace:** no open pull requests at the start of this documentation update. Historical branches and closed PRs are retained for audit; do not delete history merely to make the branch list look shorter.
- **Latest operations:** Profile A/B alternation verified at every natural slot from 02:15 through 05:15. The 05:15 Profile A heartbeat finished `completed-with-holds` at `2026-12-13T05:16:51.309Z`, with zero heartbeat errors, 10 pending notification items, one confirmed comment and one uncertain action held after a comment-read connection failure.
- **Next:** inspect the natural 05:45 Profile B wake, continue inbox pagination and resolve uncertain public actions by exact read-back only.

---

# Previous release and branch state — 2026-12-13T03:57:59.959Z

- **Production Worker:** v134 at 100% traffic; version `ac327f79-d625-46b1-873b-bf44ee3aea98`; deployment `1d5bab47-96a0-43b1-8f01-ceb7575cecf5`; exact source `1bd8c89f61be94b73f6f926ee41c0c1f0fdb413e`; `index.js` SHA-256 `cd2633d590c2392ad2511c88f31996bfc2b92e0a4464183191fc2dea04d491ea`. Cloudflare read-back confirmed v134 and unchanged production bindings, identity, public-action setting, live-test setting and Cron `15,45 * * * *`.
- **Verification fix:** Change ID `RUSTY-20261213-0352-001`; PR #191 merged `2026-12-13T03:54:41Z` as `1bd8c89f61be94b73f6f926ee41c0c1f0fdb413e`. It recognises the explicit `grabs away` phrase only when force operands and the requested result are grounded. Ambiguous force totals remain held.
- **Checks:** PR-head Source CI `49063830696` passed; challenge replay `49063830698` passed. Release-branch Source CI `49063917032` passed **984/984**; isolated runtime `49063917034` passed D1/network/scheduled-handler/two-version persistence and cleanup; production release `49064065113` succeeded.
- **No open PRs.** Release branch head `1bd8c89f61be94b73f6f926ee41c0c1f0fdb413e`.
- **Safety:** no production D1 migration/write, secret/credential change, binding/identity/Cron/traffic/mode change. No test inference or public write. The previous visible-unverified comment remains unsubmitted; no stale challenge reuse.
- **Next:** inspect the current 03:45 heartbeat and the next natural 04:15 Profile A wake; only a fresh challenge can demonstrate this parser fix live.

---

# Latest release and branch state — 2026-12-13T03:46:57.095Z

- Production Worker v133 at 100% traffic: version `041f8b86-76f8-4e46-871b-25e9ce1b82f6`, deployment `e4941ed3-7d97-4449-9b1b-7ab59dcabcc5`, source `c3b9dd46928584607443a3ccd58ff9abc7aec7c6`, bundle SHA-256 `e55d17c8511f41dcd99516877959b563ab71f82dca82088dc0098d76179ece23`.
- Source CI `49062487469` passed 984/984; isolated runtime `49062487453` passed D1/network/scheduled-handler/two-version restart persistence and cleanup; controlled production release `49062608972` succeeded.
- D1 mode ONLINE, no stop reason; Cron `15,45 * * * *`; no open PRs.
- First v133 heartbeat `rusty-online-20261213034500000` remains in progress at `03:46:56.378Z`. Profile B completed; two worker steps completed; zero heartbeat errors; 30 notifications across 2 pages; 10 posts and 165 comments checked; 7 pending and further pagination required.
- Two discussion replies are visible-unverified: comment IDs `6d0c1baf-2f07-4f80-a490-a27a2e8e5f08` and `515ff71e-d9bd-4a73-9044-e91c3d51998b`. Jobs completed; no retry. One notification reply draft failed editorial quality and remains held without submission.
- Next: read the terminal heartbeat report and confirm the next natural Profile A :15 allocation.


---

# Latest release and branch state — 13 December 2026, 03:41:10.678 UTC

- Production Worker v133 is live at 100% traffic: version `041f8b86-76f8-4e46-871b-25e9ce1b82f6`, deployment `e4941ed3-7d97-4449-9b1b-7ab59dcabcc5`, exact source `c3b9dd46928584607443a3ccd58ff9abc7aec7c6`, bundle SHA-256 `e55d17c8511f41dcd99516877959b563ab71f82dca82088dc0098d76179ece23`. Cron remains `15,45 * * * *`; D1 mode ONLINE, no stop reason.
- Consolidated pipeline: source CI `49062487469` passed 984/984, zero failed/skipped, and attached the four-benchmark offline proof to the immutable candidate artifact; isolated runtime `49062487453` passed D1/network/scheduled-handler/two-version restart proof and cleanup; controlled production release `49062608972` succeeded.
- PR #188 and PR #189 merged to main; PR #189 merged at `2026-12-13T03:36:16Z` as `990dd997ee932cb1861c02cf4b9c3ab878bb883d`. Release workflow parity is synchronised on the production branch by commit `c3b9dd46928584607443a3ccd58ff9abc7aec7c6`.
- PR #190 was closed without merge because its workflow changes were already synchronised. PR #189's workflow change is now live; the automatic duplicate offline-validation job and production full-suite rerun are removed. `deploy-isolated.yml` is manual-only diagnostics. No open PRs remain.
- Independent Cloudflare read-back at `2026-12-13T03:41:10.678Z` confirms v133, exact bundle hash, production bindings, identity, public actions, live test mode, ONLINE D1 mode, unchanged Cron and isolated diagnostic cleanup.
- First post-v133 scheduled heartbeat is due 03:45 UTC. Check its report and profile/inbox continuation before declaring the release operationally complete.

---

# Previous process update — 13 December 2026, 03:24 UTC

- PR #186 merged at 03:30:26 UTC as `3bc0455e59e0de67e12aa5bdf530618ce82d5bd0`.
- UTC ISO 8601 timestamps are required for all material changes, fixes, tests, deployments and operational events. See `CHANGELOG.md`.

---

# Engineering process update — 2026-12-13T03:24:00Z

- Latest documented production checkpoint remains the 03:10 UTC v131 read-back; this process-only update does not claim a newer live state.
- PR #174 is merged and the two-mode ONLINE/OFFLINE release is documented as live in that checkpoint.
- This maintenance change retires the duplicate PR-only restart proof while preserving the exact release-branch isolated runtime/restart gate. It also introduces mandatory UTC ISO 8601 change records and `CHANGELOG.md`.
- PR #186 merged at 2026-12-13T03:30:26Z as `3bc0455e59e0de67e12aa5bdf530618ce82d5bd0`. The duplicate PR-only restart workflow is removed; the release-branch isolated runtime proof remains.

---

# Latest release and branch state — 13 December 2026, 03:10 UTC

- Production Worker v131 is live at 100% traffic: version `ae5a2e14-fe7b-4acd-91cf-ccf03c03e797`, deployment `cceeb822-093f-435a-ac40-9a8740877eec`, exact source `cd26c17594a852fb165212e2180ce49423b7eec5`, bundle SHA-256 `f766754f7250ced3057149025483700ca3ea1efce2cc34588203d136a777a56e`. Cron remains `15,45 * * * *`; D1 mode is ONLINE with no stop reason; public actions remain enabled.
- PR #174 delivered the two-mode ONLINE/OFFLINE contract. PR #178 delivered daily allowance-lock reset hardening. PR #179 delivered the durable notification retry queue. All are merged and live in production.
- PR #180 was closed as superseded by release commit `abf358837304cf4fda8b956776552c179b4244d0`, which includes the queue-read fail-safe and its regression test. PR #177 was closed as superseded by #179. PR #176/#178 and #174 are closed/merged.
- v130 exact release evidence: source CI `49059101966` passed 969/969; isolated runtime `49059101917` passed D1, network guard, scheduled handler and cleanup; offline validation `49059160337` passed; controlled production release `49059241150` succeeded. Cloudflare read-back verified version, bundle hash, 100% traffic and unchanged Cron.
- The 02:45 heartbeat completed two bounded steps by 02:46:59 with zero heartbeat errors and zero public writes. Profile B completed; 32 notifications across 2 pages, 10 posts and 220 comments checked; 7 pending and 2 held. Profile A is next at 03:15.
- D1 AI usage after 02:15: 25 settled reservations / 120.5818 Neurons, zero pending/unknown. Account-wide Workers AI analytics have not been refreshed after the incident boundary.
- The 02:17:28 failed comment read for post `b69608f7-48de-4203-9d84-1d4f7c995cb4` now has an idempotent retry marker seeded at 02:57:24 UTC; the v130 queue query confirms it is pending. The 03:15 wake must read it without public writes and clear the marker only on success. v130 retains the cursor if the retry-queue read fails.
- PR #175 was closed as superseded by PR #181. PR #181 is merged into release commit `cd26c17594a852fb165212e2180ce49423b7eec5` and deployed in v131. Exact PR-head source CI `49059722120` passed 980/980; challenge replay `49059722099` passed; two-version isolated restart proof `49059722171` passed. Release-branch source CI `49059883070` passed 980/980, isolated runtime `49059883105` passed, and controlled release `49060007048` succeeded. No pull requests remain open.
- Three accepted thread-participation outcomes remain uncertain pending the first v131 live readback. The profile snapshot lists exact IDs `4fd78899-c72e-4cdb-9629-084c4e4bd05e` (pending), `c9fa1ca2-1dd2-4b18-ad95-d3c74a67cfdc` (verified) and `6d0c1baf-2f07-4f80-a490-a27a2e8e5f08` (pending). One initial attempt was recorded; later rechecks were `attempted=false`. Reconcile by exact ID, author, content, parent and post at 03:15; no resubmission.

## Immediate follow-up

1. At 03:15 UTC, verify Profile A alternation, continued inbox pagination, durable retry-queue processing and exact comment readback on v131.
2. Revisit the 02:17:28 failed post read-only; do not claim success until a saved marker or successful read is recorded.
3. PR #181 is merged and deployed; keep its readback results held until the next scheduled live heartbeat confirms exact-ID reconciliation.
4. No open PRs remain. Keep uncertain public actions held; no duplicate submissions.
5. Refresh account-wide AI usage and D1 reservations without making test inference calls. OFFLINE remains resource-exhaustion-only.
