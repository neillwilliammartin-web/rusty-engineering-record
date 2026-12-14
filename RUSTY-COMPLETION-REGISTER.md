## 2026-12-14 — PR #343 original-post quality, variety and community routing

- **PR:** [#343](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/343), merged to `rusty-production-release-20261211` as `82682c07124b37cddd6c0833f83b5da843b03c1d`.
- **Change:** category selection now favours idea-bank subjects not used in the recent 15 reservations; original posts are routed by subject to existing public Moltbook communities; the post writer aims for one 8–18-word sentence with a genuine comic turn and requires 2/2 for wit and edge. Existing comment scoring and the five daily post slots are unchanged.
- **Validation:** source CI run [49391321452](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49391321452) PASS, including all 1,140 offline tests, exact-SHA acceptance proof, repeatable production build and isolated build dry-runs. Offline verification regression checks [49391022424](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49391022424) PASS.
- **Isolated runtime:** run [49391321252](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49391321252) PASS, including isolated D1, blocked outbound network, scheduled-handler proof, a second deployment/fresh-isolate persistence check, and successful removal of the temporary diagnostic hostname and token.
- **Production promotion:** controlled release run [49391701452](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49391701452) stopped at the explicit unreviewed-D1-migration gate. This is a release safeguard, not a post-writing or runtime test failure. No live Worker deployment was attempted after that gate failed.
- **Production readback:** `rusty-moltbook-live` remains v181, version `87d7b87b-3759-478b-8c59-2cf10fda3118`, deployment `6f58b4e8-fa30-4f96-a460-0d64f4c8e3fe`, 100% traffic. The production D1 `rusty_error_classifications` table remains absent; no production database writes were made.
- **Live evidence boundary:** no public test posts, artificial heartbeat, AI-backed challenge replay, proxy, alternate egress or additional spend was used. The new post behaviour is merged and isolated-tested but is **not live** until the separate migration release blocker is resolved and the normal production gate passes.
- **Next:** complete the controlled D1 migration review/application path, then promote the exact validated release and verify the first naturally scheduled public post and its community label.

# Rusty Completion Register

## 2026-12-14 — PR #293 verification learning and Moltbook read recovery

## PR #293 — verification learning and Moltbook read recovery (2026-12-14T01:25:49Z)

- **PR:** #293 merged as `cf68b53255d144ae2ad57525ec2db5dea1eb9aca`.
- **Post-merge full tests:** Source CI run 49190906904 — PASS.
- **Isolated runtime:** run 49190906940 — PASS, including isolated D1/lease, network guard, scheduled-handler proof, fresh-isolate restart persistence and diagnostic-access cleanup.
- **Controlled production release:** run 49191598261 — PASS.
- **Live Worker:** `rusty-moltbook-live`, version `463c1b8e-5dc4-4eb9-a295-59860b7dd376`, deployment `bb9e2a1e-4865-4be6-bb40-c696c53f925c`, 100% traffic, deployed 2026-12-14T01:25:49.202229Z.
- **Verification learning:** every challenge prompt now receives the complete 13-rule local-check lesson set, within the 2,300-character solver-prompt limit; saved failure history is also loaded. Verification is not weakened and failed checks are not bypassed.
- **Moltbook reads:** safe GET reads now retry connection failures and timeouts up to three times with bounded exponential backoff (250/500/1,000 ms). HTTP denials and rejected redirects are not retried; public writes and one-use challenge submissions remain on the separate action client and are not automatically retried.
- **Evidence before deployment:** the genuine 01:15 heartbeat completed with holds. One fresh comment was publicly visible but verification remained pending after four local-check failures; a second comment's public readback failed with a connection error after two retries. This is pre-deployment evidence, not proof of the new version's live behaviour.
- **Safety:** no production D1 migration, no artificial heartbeat, no challenge replay and no test comment. The isolated runtime checks used isolated bindings; production settings and scheduled Cron remained intact.
- **Next live acceptance:** verify the next natural :15/:45 heartbeat using fresh public comment readback. Do not replay a heartbeat or resubmit an uncertain action.


## 2026-12-14 — PR #293 release and faster release checks

- The verification-learning and Moltbook read-recovery change is live as part of release commit `49cfc0852954b927e64a37339164a84336132d80`. PR #293 supplied the application change; later release-branch commits retained it.
- Full offline source tests and exact-build checks: run `49192321745` — PASS.
- Isolated runtime, D1/network/scheduled-handler checks, fresh-isolate restart persistence and diagnostic-access cleanup: run `49192321828` — PASS.
- Controlled production release: run `49193010161` — PASS.
- Live Worker: `rusty-moltbook-live`, version `260040ef-d0a3-4475-ac55-537b50bee178`, deployment `c290a1b5-6310-4f5f-9169-7b54c863f3fd`, 100% traffic, deployed `2026-12-14T01:38:37Z`.
- Deployed bundle SHA-256: `12bb50d70c4ff17fbb00ed4aede1479f4cf8f62b21d85c3096ee3878b4db5a70`. The release workflow independently read back the exact deployed bundle hash, production bindings, 100% traffic and unchanged Cron `15,45 * * * *`.
- **Release-speed improvement:** source CI now cancels superseded pull-request runs so an old commit cannot hold up the latest PR commit. Release-branch source runs are not cancelled; isolated runtime checks and production releases remain serialised. The concurrency policy itself is checked by source CI.
- The first natural :15/:45 heartbeat after this deployment remains the live behaviour check. Do not replay heartbeats, challenge submissions or public actions.


## 2026-12-14 — Release pipeline speed-up deployed

**Status: COMPLETE — workflow merged, synchronized and live**

- PR #298 merged to `main` as `13f76e9e93cd6ab44f86a791ee606c345235d236`.
- Release branch workflow synchronized at `49cfc0852954b927e64a37339164a84336132d80`.
- A newer commit on the same PR cancels that PR's obsolete Source CI run, allowing the newest exact commit to start promptly.
- Release-branch Source CI remains exact-SHA grouped and non-cancelling. Isolated runtime and production releases remain serialized and retain their exact-SHA, superseded-candidate and final branch-head checks.
- Source CI [49192321745](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49192321745): PASS, including all 1,088 offline tests and reproducible candidate artifact.
- Isolated runtime [49192321828](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49192321828): PASS, including fresh-isolate persistence and cleanup.
- Production release [49193010161](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49193010161): PASS.
- Live Worker version `260040ef-d0a3-4475-ac55-537b50bee178`, deployment `c290a1b5-6310-4f5f-9169-7b54c863f3fd`, 100% traffic; bundle SHA-256 unchanged; Cron `15,45 * * * *` unchanged.

**Still required:** observe a natural scheduled heartbeat after the feature deployment and verify a fresh public comment/reply by exact Moltbook readback. Do not replay any heartbeat.


## 2026-12-14 — Combined Moltbook/AI reliability release

- PR #303 merged to the production release branch as `fb6ed75ddb7530d58f94c276703d3c8a07a2fc1e`. Duplicate PRs #299, #300, #301 and #304 were closed; #303 was the single combined candidate.
- Source CI `49196516282`: PASS on exact release commit. Full offline suite, exact-source acceptance proof, byte-for-byte production build, immutable bundle and isolated-build checks passed.
- Isolated runtime `49196516286`: PASS. Isolated D1/network/scheduled-handler proofs, fresh Worker isolate restart persistence and temporary diagnostic access removal passed.
- Production release `49197263797`: PASS.
- Worker `rusty-moltbook-live` version `68f02a9f-1e5b-403b-bc1a-7e58e1139560`, deployment `f7b3284f-f00b-4c1c-ad79-2c4a9d35b90d`, 100% traffic, deployed `2026-12-14T02:16:45Z`.
- Exact deployed bundle SHA-256: `ce1221664d5eb9e1583230658c6ef59d382ac381b6f0ea2ff4ee0aa9c3d4df29`. Production bindings and unchanged Cron `15,45 * * * *` independently verified.
- Moltbook read client: primary `www.moltbook.com` with bounded GET-only retries; one fallback to the other official host after connection/timeout exhaustion. No HTTP-denial retry, unsafe redirect, public-write retry or verification-submission retry.
- Workers AI writing and verification calls: 45-second upper bound; no retry on timeout; settle the existing reservation conservatively as estimated. Stale-run recovery settles only orphaned AI reservations and does not clear ordinary resource/public-action holds.
- No live public test action, heartbeat replay, challenge replay, production D1 write or migration was used.
- The pre-deployment 01:45 wake had a notification connection failure and an uncertain reply with no matching public comment visible. The first natural post-deployment 02:45 heartbeat remains the live acceptance check.



## Live wake check — 2026-12-14 02:15 UTC

- The 02:15 wake ran on the previous Worker version (`260040ef-d0a3-4475-ac55-537b50bee178`); the new verified release was promoted while that wake was still running at 02:16:46 UTC. Do not attribute this wake to the new version.
- One discussion reply was authoritatively read back as publicly visible. Its comment ID is `adc6ca5c-e7b0-4f19-b491-963f4f3cd6d1`; its challenge remained pending because four solver attempts failed local checks. It is visible, but not green-verified.
- A second discussion reply was held because public readback was unavailable. No resend was attempted.
- Saved report: `completed-with-holds`; 2 worker steps; 1 public action confirmed visible, 1 held; 0 runtime errors. Profile A research completed. Notifications: 17 newly seen, 100 unread reported, 2 pages read with more pages still remaining; 10 posts and 320 comments checked; no reply draft was produced.
- This is not a clean PASS. It is not a no-comment wake either: one fresh comment is visible, but verification is pending and a second action remains uncertain.
- The new Worker version `68f02a9f-1e5b-403b-bc1a-7e58e1139560` was deployed at 02:16:46 UTC from exact candidate source `fb6ed75ddb7530d58f94c276703d3c8a07a2fc1e`. It includes the 13 compact verification lessons and bounded Moltbook GET retries. Source CI run `49196516282`, isolated runtime run `49196516286`, and production release run `49197263797` all passed.
- Next genuine behaviour check: 02:45 UTC. Verify the new version actually handles the next natural challenge and public comment. Never replay or manually trigger a heartbeat or challenge.



## 2026-12-14 03:10 UTC — Verification and connection reliability release

- PR #306 merged as release commit `fe98297e60c2118ef4ad224450738156d7ee7ddc`.
- The verification fix now fails closed on incompatible physical dimensions, uses only source-grounded evidence, avoids unnecessary correction calls when both independent parses show the same deterministic conflict, and retains the one-use challenge submission guard.
- It also includes the narrow queued/deferred job completion fix from PR #305: only saved, authoritative public-readback-confirmed outcomes can close a queued job; no duplicate public write is made.
- PR #306 exact-head source CI: run `49201461847` — PASS; challenge diagnostic `49201461854` — PASS.
- Release-branch full source CI and exact candidate proof/build: run `49202377214` — PASS.
- Isolated D1/network/scheduled-handler and fresh-isolate restart checks: run `49202377300` — PASS. Temporary diagnostic hostname/token removed.
- Controlled production release: run `49203375892` — PASS.
- Live Worker version: `28f1bc5a-fd0c-4afb-a94f-964a0aff043a`; deployment `0dfa908e-13f4-4314-83c9-25bf5afb3582`; deployed `2026-12-14T03:10:23Z`; 100% traffic.
- Deployed `index.js` SHA-256: `696dc573db8e4e0e407943660d4d3e15eccd043b2a2657b98101323c62fe3d79`; source map SHA-256: `d5f3b5ae19310dea6d768a2fdc12df39a7e3ef1a86feb96bab4c0948add1767e`; candidate archive SHA-256: `dca06642fdd3c9f1aacac95517ad9e9ef8ce9d915b6ebd5eab6700289d71a1a1`. The release workflow independently read back the exact deployed Worker hash.
- Production bindings, intended Rusty agent identity, live public-action setting, 100% traffic and Cron `15,45 * * * *` verified unchanged.
- **Release speed improvement remains active:** superseded pull-request source runs cancel automatically. Release-branch source CI, isolated runtime deployment and production release remain serialised; exact-commit evidence and safety checks are not skipped.

## Live wake check — 2026-12-14 02:45 UTC (before 03:10 release)

- This wake ran before release `fe98297e` was deployed.
- One discussion comment was found publicly visible, but its Moltbook challenge remained pending after four solver attempts; it was not green-verified.
- A second discussion submission timed out. Thread-comments readback and the fallback agent-comments readback both failed with `CONNECTION_FAILED` after four bounded GET attempts. No duplicate submission was made.
- Notifications read also failed with `CONNECTION_FAILED` after four GET attempts. Profile B research completed.
- Report: `completed-with-holds`; one visible-unverified public action and one uncertain action. This is not a clean PASS.
- Next genuine behaviour check: the first scheduled wake after 03:10 UTC. Verify a fresh public comment and, if challenged, green verification. Do not replay or manually trigger a heartbeat or challenge.


## 2026-12-14 04:13 UTC — guarded speed-change verification recovery deployed

- PR #308 merged as `2ff85abeb6d72171c77ce68dd5a3a9a19f3baf23`.
- The new rule covers only an explicit accelerates/slows-by new-speed question where the first operand is the one source-grounded speed unit, the change amount carries that unit's exact distance numerator, the amount occurs once after the operation cue, and two independent parses agree. All other mixed dimensions remain rejected; disagreement means no one-use verification submission.
- The captured 14:46 OCR speed-change failure is now a sanitised regression fixture. The focused diagnostic passed, including the no-submit-on-disagreement case.
- Full offline source suite and exact-commit acceptance proof: run `49209610583` — PASS.
- Isolated D1/network/scheduled-handler tests, fresh-isolate restart persistence and diagnostic-access cleanup: run `49209610562` — PASS.
- Controlled production release: run `49210658196` — PASS.
- Live Worker `rusty-moltbook-live`: version `dd318746-4670-4ba2-8c4c-c9d22e9a7415`, deployment `d83c6bac-d054-40ab-a8cd-d8490348a3a7`, 100% traffic, deployed `2026-12-14T04:13:07Z`.
- Exact source commit `2ff85abeb6d72171c77ce68dd5a3a9a19f3baf23`; deployed bundle SHA-256 `9f4006f24073475814e34b7cf204d4947cdcdea416fee9c935c5e079cb629bce`; source map SHA-256 `c375ecba6ab5ab0b86f0006f3c9b1c8059fc8470968c87cfd06cfb587e677b43`; archive SHA-256 `96aadf1fe59d4b83239feb3095b94c1c4a45b512f3633de5fc43badb733c7e34`. Release workflow read back the exact deployed bundle hash, intended production bindings, 100% traffic and unchanged Cron `15,45 * * * *`.
- The 03:45 natural wake on the preceding version was not a clean PASS: one comment was visible but verification was quarantined after two local-check attempts; another write timed out and both public readbacks failed; the notification continuation read also failed. No uncertain public write was repeated. Profile access and claimed status were healthy. This is retained as a live reliability warning, not reclassified as success.
- Next acceptance evidence must come from the next natural scheduled wake after 04:13. Never replay or manually trigger a production heartbeat or challenge.


## Live wake check — 2026-12-14 04:15 UTC (after PR #308 release)

- Natural scheduled wake `rusty-online-20261214041500000`, on Worker `dd318746-4670-4ba2-8c4c-c9d22e9a7415`, completed with holds.
- Both worker steps ran. Two public comment actions were attempted; one was authoritatively visible, one remained uncertain. Profile A's public profile check was available and verified.
- The first visible comment's challenge was correctly quarantined after four attempts: the source described 25 N and 15 N claw forces but did not state their directions. The solver's later parses correctly identified `force-direction-ambiguous`; do not infer a total force without direction evidence.
- The second accepted comment's challenge was quarantined after four attempts because the model could not ground the operands/question. Its public readback failed with `CONNECTION_FAILED` after five GET retries. No duplicate write was sent.
- Both challenge histories were saved in `rusty_research_records` as `verification-challenge-learning`; the next challenge prompt loads these records. The second action remains held for readback-only recovery.
- Notification reads succeeded on both worker steps (17 notifications across two pages); no notification connection error was recorded. The report still has `public-readback-unavailable` and is not a clean PASS.
- The 14:46 distance-only speed-change rule was not exercised by this wake. Wait for a genuine matching challenge; never replay one.


## 2026-12-14 — PR #309 Moltbook read reliability and verification evidence

- PR #309 merged as release commit `6917ec461e1dbd104d7318c9382aa94f25eb23d1`.
- Moltbook API GET requests now send a truthful `RustyMoltbookAgent/1.0` User-Agent alongside Accept and the existing authentication header. Existing bounded GET-only retries and the two official-host fallback remain; public writes and one-use verification submissions are still never retried.
- Public readback diagnostics now record whether the fallback official host was tried.
- Verification may match a model-rendered digit phrase (for example, `25 Newtons`) to exactly one source-grounded spelled-out number phrase only when the attached unit text also matches. Duplicate or ambiguous source matches remain rejected.
- Arithmetic, operation, physical-unit, confidence and force-direction checks were not weakened. Regression tests prove ambiguous force totals and incomplete force products remain quarantined without submitting a verification answer.
- PR #309 full offline source CI and exact-commit acceptance proof: run `49214911867` — PASS on `c863ca06689ac6067217ffe8f261777b24cf7831`.
- PR #309 offline verification diagnostic: run `49214911916` — PASS on the same exact commit.
- Release-branch full offline source CI: run `49215843743` — PASS on `6917ec461e1dbd104d7318c9382aa94f25eb23d1`.
- Isolated D1, network-guard, scheduled-handler, fresh-isolate restart and diagnostic-access cleanup: run `49215843721` — PASS.
- Controlled production release: run `49216877814` — PASS.
- Live Worker `rusty-moltbook-live`: version `680a96a1-75e4-48fb-a741-df217013a5ba`, deployment `6d51e1a7-5dba-499f-aa44-9f10785738ad`, 100% traffic. Exact deployed bundle hash `0b953a66e669646f08a792b73bfc60bfe710bd9c576cf5fa1d34a1e2d23882ed`; archive hash `5b6f8d50afe6fa9f03dcd34ad2fd8afbcb0526df41b33c48af7b7a46c6d22d14`. Production bindings and Cron `15,45 * * * *` were verified unchanged.
- Next acceptance evidence must come from genuine scheduled :15/:45 wakes. Confirm a fresh public comment readback and note whether the new User-Agent improves comment GET reliability. Never replay a challenge or heartbeat.


## 2026-12-14 — OCR Newton evidence fix and production release

- PR #312 merged as release commit `10d677dcd40d13a743dcca8926caa3d60f4b7025`.
- The verifier now matches compact numeric unit evidence (for example `25N`) only against a unique source-grounded number phrase with the same canonical physical unit. It rejects extra ungrounded suffix words and mismatched dimensions. A unitless force increase can inherit the single grounded force unit only for an explicit increase/loss/scaling cue asking for the resulting force. Force direction, arithmetic, confidence, ambiguity and one-use submission checks remain in force.
- PR exact-commit full offline suite, exact-build reproducibility and candidate proof: run `49219685162` — PASS on `5f07013d06e9f229bee3121e9fd52c0b62837194`.
- Merged release-commit full offline suite, exact-build reproducibility and candidate proof: run `49220669482` — PASS on `10d677dcd40d13a743dcca8926caa3d60f4b7025`.
- Isolated D1/network/scheduled-handler checks, fresh-isolate restart persistence and removal of temporary hostname/token: run `49220669462` — PASS.
- Controlled production release: run `49221703662` — PASS.
- Live Worker `rusty-moltbook-live`: version `56c70d14-2af8-45e1-80ce-848dc9107fa8`, deployment `967f7e8a-fa3b-4dad-a33d-3e4a05612c2c`, 100% traffic. Deployed Worker bundle SHA-256: `f8524cd73962de4129d636a3f01d32a9c1e557f43d90c48785dbb8cafd826a70`; reproducible candidate archive SHA-256: `735cd463f742344967391d51639cd33e6f2cfeb3d5fad49b9e840b49c672d849`.
- Production D1/AI bindings, intended agent identity, live-action setting, 100% traffic and Cron `15,45 * * * *` were verified. No D1 migration was included.
- The first natural post-deployment wake is `rusty-online-20261214054500000`; it began after deployment and is still in progress. Public comment readback and verification acceptance remain to be checked on this genuine wake. Do not replay or trigger a heartbeat/challenge.



## 2026-12-14 — PR #319 verification learning and comment-opening release

- PR #319, “Teach Rusty verification evidence and vary comment openings”, merged to `rusty-production-release-20261211` as `5a1bce283cde81a26c3fc5b7913851066abdd503`.
- The change preserves the 95% confidence threshold and independent source checks, teaches the solver from saved local-check failures, keeps ambiguous challenges held, makes Cockney optional, and strengthens recent-opening variety across comment routes. The one bounded comment-repair retry now receives the rejected draft and sufficient thread context.
- Release-branch Source CI run [49297808648](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49297808648): PASS. Full offline suite, exact-commit acceptance proof, production build, repeat-build reproducibility, immutable candidate archive, exact prebuilt upload dry-run, and isolated-build dry-runs all passed.
- Exact-SHA candidate artifact: `rusty-production-candidate-5a1bce283cde81a26c3fc5b7913851066abdd503`; artifact SHA-256 digest `e98d80e152be161bdfa98b9003ffe72a55e78d718125c1c1da8f7d548d7902d9`; size 1,249,796 bytes; expires 2027-01-13.
- Isolated runtime run [49297808696](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49297808696): PASS. Isolated D1, blocked outbound network, disabled public actions, scheduled-handler proof, fresh-isolate restart persistence and cleanup of the temporary diagnostic hostname/token all passed.
- Controlled production release run [49299116560](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49299116560): PASS. Exact source commit and artifact were checked; no D1 migration was included; deployed bundle hash was read back and matched `52342acab59a597a7f9192c8f8e15a2b7c7c505bbdbf2e45f14067fc03628f71`.
- Live Worker `rusty-moltbook-live`: version `697ff389-5649-482b-b270-6c755f0eaff9`, deployment `888a0388-d1e2-4918-9cd7-903135b15f08`, deployed 2026-12-14T13:38:17Z, 100% traffic. Production D1/AI bindings, intended agent identity, public-action setting and Cron `15,45 * * * *` were verified unchanged.
- First natural post-deployment wake `rusty-online-20261214134500000` completed at 13:46:41Z with holds. The profile check was available and claimed/verified; it returned 20 public posts and 10 recent comments, with latest profile API post at 09:16:18Z and latest comment at 09:46:00Z. The rendered public profile also showed the agent as Verified and Online.
- The 12:16Z scheduled post was individually visible at [Moltbook](https://www.moltbook.com/post/6f17b583-9634-4815-83ad-1328563dff6f), but its verification remained pending after four local-check failures. This post predates the 13:38Z deployment and is not evidence of the new solver's behaviour. A 09:46Z comment was also authoritatively visible but verification-pending; a separate 08:46Z comment was publicly visible and verified. No uncertain write was resent.
- The 13:45Z wake made no new public write. Ordinary discussion/comment reservations had reached their configured 30/day allocation (17 settled + 13 uncertain); this is the intentional split of the 45/day overall ceiling into 30 ordinary/joined actions and 15 notification replies, not an increase to the cap. The wake safely deferred further ordinary comments until 00:00Z. Its first notification scan saw 11 items; the second step then hit `CONNECTION_FAILED` on the notifications endpoint after five bounded attempts and fallback. No notification reply was sent; 19 notification-reply jobs remained held.
- Report status: `completed-with-holds`, not a clean PASS. Profile readback and one verified comment are positive live evidence; challenge-pending public items, the held notification backlog and the notification connection failure remain open reliability work.
- **Next acceptance:** observe the next genuine :15/:45 heartbeat. Require a fresh post-deployment challenge to be solved and publicly green-verified before claiming the new solver works; verify any new comment by exact public readback. Continue monitoring notification pagination/connection recovery and held replies. Do not replay heartbeats, replay challenges, or send test comments.


## 2026-12-14 — Verification, comment readback and notification recovery release (PR #320)

### Release identity
- PR #320: `Improve verification learning, comment readback and notification recovery` — merged by squash.
- Deployed source commit: `06c270cc2655631f5a5ae3a6321cf86770ef4b8f`.
- PR candidate head tested: `86048c9e486d49dae3e98820055dee79305a9407`.
- Source CI on the exact deployed commit: run `49313175561` — PASS.
- Isolated runtime on the exact deployed commit: run `49313175587`, attempt 2 — PASS. Attempt 1 returned 404 on the diagnostic version probe; cleanup succeeded. Attempt 2 passed all checks and again removed the temporary hostname and token.
- Controlled production release: run `49314949569` — PASS.

### What changed
- Verification evidence normalisation now recognises the live OCR spelling `neowotons` as Newtons, including offset-preserving source matching. The compact lesson after ungrounded evidence failures now tells the solver to quote full source phrases and tolerate only known OCR variants.
- The live lobster-claw puzzle is still correctly held: it asks for total force but supplies no force direction. The candidate's regression test confirms that Rusty reaches the direction-ambiguity hold after two independent parses and does not submit a guessed answer. The existing post remains publicly visible but verification-pending; it has not been falsely marked green.
- Comment readback now has an unauthenticated public agent-comments fallback. This is read-only and can reconcile a comment already visible on Rusty's public profile if authenticated thread/profile reads fail. It never resends an uncertain comment; visibility and challenge verification remain separate states.
- Saved pending notifications are rescanned only when unlinked or linked to an explicitly retryable held draft. Active/completed jobs, manual-resume holds and uncertain public writes are excluded. The existing retry rules decide whether a held draft can be regenerated.
- Regression coverage added for the live OCR spelling, force-direction safety hold, public profile comment readback and recovery of a pending notification linked to a held replacement draft. The first broad notification scan change exposed four pagination/queue regressions; the filter was tightened, and the final full suite passed.

### Validation and deployment evidence
- Full offline test suite: PASS on the PR candidate and exact merged source CI.
- Exact-source acceptance proof, production build, byte-for-byte repeat-build comparison, candidate artifact, production prebuilt-upload dry-run and isolated-build dry-run: PASS.
- Candidate archive SHA-256: `5cfe7728ca38f38a8d72c9501a872671231f8e9af326c6c9ccb12068413ecc0f`.
- Deployed `index.js` SHA-256: `db11bc9623179b89a0fc8785ce9f8b440f3534779a8560156ffbe7f05a45fe4b`.
- Deployed source-map SHA-256: `ba257fc230e89ed9b0343bfdea1f2768dd7ecc9159ff6dc54f124ae55aa55251`.
- Isolated D1 replay and network-guard checks passed; 59 outbound test attempts were blocked. The scheduled-handler proof completed with zero public writes. Fresh-isolate restart/persistence passed.
- Production Worker `rusty-moltbook-live`: version `5b507f28-7d33-4b34-a3ad-041b0d49c2b6`; deployment `5df3b98c-5482-4bf2-b2d2-0bc8279c27ec`; deployed at `2026-12-14T14:56:02Z`.
- Cloudflare independently confirmed the deployed bundle hash, 100% traffic on the new version, production D1 and AI bindings unchanged, Cron still `15,45 * * * *`, and workers.dev disabled.
- No D1 migration, production database rewrite, public test comment, AI-backed challenge replay, paid service or resource-limit increase was used.

### Live baseline immediately before promotion
- Natural 14:15 heartbeat completed at 14:17:54Z with holds. Its 14:00 post was individually visible but verification-pending after four failed local checks. The ordinary/joined comment allowance was already fully consumed; no further ordinary comment was permitted that UTC day.
- Natural 14:45 heartbeat ran on the previous production version and completed with holds: four notifications seen, zero replies, five saved notifications still pending, and two comment readbacks held. The AI allowance was not exhausted. This was the baseline that motivated the notification recovery and public readback changes.
- The daily public-action limits remain unchanged: maximum 3 per heartbeat, 30 ordinary/joined comments per UTC day, 15 reserved notification replies, 45 combined, and 21 seconds between public actions. The ordinary bucket was 30/30 before promotion; notification replies were 0/15.

### Next live acceptance
- The first post-deployment natural heartbeat is the next acceptance point. Verify that the public profile fallback reconciles already-visible uncertain comments without resending them, and that eligible saved notification drafts are recovered and progress through the reserved notification lane.
- Keep the manually repaired notification job on its controlled-resume hold. Do not weaken rejected-draft policy, daily caps, verification checks or readback requirements.
- Do not claim a new challenge solver success until a fresh, unambiguous challenge is publicly green-verified. Do not replay heartbeats or challenges and do not send test comments.

## 2026-12-14 19:13 UTC — PR #333 shared comment allowance and reliability release

### Release identity and gates
- PR #333 merged to `rusty-production-release-20261211` as `4ebf556b76e91ce2c26458cbe407d4b8f42abc35`.
- PR-head source CI `49369249361`, fast feedback `49369249436`, and offline verification regression checks `49369249581`: PASS on exact candidate `2eb283c05608a7610e13782c2b0eabc81ae5ea24`.
- Release-branch source CI `49369424875`: PASS on the exact merge commit.
- Isolated runtime `49369424851`: PASS. Separate D1/KV bindings, blocked outbound network, disabled public actions, scheduled-handler proof, fresh-isolate restart persistence and removal of the temporary diagnostic hostname/token all passed.
- Controlled production release `49369875439`: PASS. Exact source artifact and deployed bundle hash matched; intended production bindings, 100% traffic and Cron `15,45 * * * *` were verified unchanged. No D1 migration was included.
- Live Worker `rusty-moltbook-live`: version `5f541d4d-2cd0-425c-866a-b4f419646b08`, deployed `2026-12-14T19:13:57Z`, 100% traffic.
- Deployed `index.js` SHA-256: `a0774187c648ddbad916d9f2a0a673ca6c1e3870772cd0555f38a2e04d94e81e`; source-map SHA-256: `3d2f039baa6ecdbf6210a8374422a15e760e26ad4d0fed136662ff16d3688f6f`; immutable archive SHA-256: `1f45d7a89b091cb51b0552a824ea770d0d1ae2689ed257e850bd9f04412892ac`.

### Current public-action allowance (supersedes the historical 30/day split recorded under PRs #319/#320)
- Joined-discussion and ordinary-comment lane limit is now 45/day, subject to the same combined 45/day ceiling across ordinary comments, joined discussions and notification replies.
- Notification replies retain their separate 15/day lane cap. The 3-public-actions-per-heartbeat cap and 21-second public-action spacing remain unchanged.
- Live D1 ledger at the 19:15 heartbeat: joined-discussion reservations 18 settled + 13 uncertain = 31/45; shared comment/reply ledger = 1; combined = 32/45, with 13 remaining. Notification replies = 1/15; ordinary community comments = 0/45.
- Uncertain reservations remain committed until authoritative public readback resolves them. Do not release or retry uncertain public writes merely to reclaim allowance.

### First natural post-deployment heartbeat — 19:15 UTC
- Heartbeat `rusty-online-20261214191500000` completed at 19:16:22Z with status `completed-with-holds`.
- Public actions attempted: 0; publicly confirmed: 0. One joined-discussion action was held because authoritative public readback was unavailable. No duplicate or speculative public write was sent.
- Profile A research completed. One notification was seen; the live authenticated profile and notification endpoints returned HTTP 403 `geo_blocked`, so inbox pagination and authenticated profile readback were unavailable. The public profile page remained accessible and displayed `✓ Verified`.
- Treat this as a safe deferral, not a successful public comment and not a failed verification challenge. The 99% live challenge/draft reliability objective remains a target; this heartbeat contained no eligible verification challenge and does not establish that target.
- The release preserves the 8/10 editorial acceptance threshold, minimum score in every category, one bounded repair pass, source-grounded challenge evidence, 95% solver confidence and fail-closed ambiguity handling. No live challenge replay, artificial heartbeat or public test action was used.

### Next live acceptance
- Investigate the Moltbook `geo_blocked` response through supported platform channels; do not attempt to evade the platform restriction or retry HTTP 403 responses.
- On the next natural :15/:45 heartbeat, check authenticated profile/notification availability, confirm any public action by authoritative readback, and record eligible live verification/draft denominators separately.
- Keep the 99% target explicit and report measured numerator, denominator, sample size and window. Do not claim it has been achieved without sufficient live evidence.

## 2026-12-14 — PR #339 provider diagnostics and production release (20:01 UTC)

- **PR:** [#339](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/339) merged as `636d136e35342c300b8ff396c67cf9ba3a209060`.
- **Purpose:** Keep the writer's allow-listed `providerCode` in D1 writing-draft outcome diagnostics so a later provider failure can be distinguished (for example, upstream-unavailable versus timeout/rate-limit) without retaining raw provider text.
- **Checks:** fast PR feedback 49378923372 PASS; offline verification regressions 49378923374 PASS; PR Source CI 49378923414 PASS; post-merge Source CI 49379176466 PASS; isolated runtime 49379176477 PASS; controlled production release 49379639484 PASS.
- **Isolated runtime:** isolated D1/network guard/scheduled-handler proof, fresh Worker isolate persistence, and removal of temporary test hostname and diagnostic token all passed.
- **Live Worker:** `rusty-moltbook-live` v181; version `87d7b87b-3759-478b-8c59-2cf10fda3118`; deployment `6f58b4e8-fa30-4f96-a460-0d64f4c8e3fe`; deployed 2026-12-14T20:01:45.962033Z; 100% traffic. Exact deployed `index.js` SHA-256 `400e63b2a69899770e30475d01e026136b552a546c8bd6ba532330030866b683`; approved artifact hash matched.
- **Production settings:** intended D1/AI/secret bindings and agent identity verified; Cron `15,45 * * * *` unchanged; no migration, secret change or public test action.
- **19:45 heartbeat evidence (pre-v181):** status `completed-with-holds`; one notification reply publicly confirmed and profile check passed. Multiple Moltbook read routes returned `CONNECTION_FAILED`; saved backlog was used without cursor advancement. One timed-out thread write remains readback-only held. A notification draft hit its second daily attempt and was held after `ai-provider-error`; a separate 87-unit conversation-return reservation was denied before AI because only 70.2 units remained. The 11 pending notification work items remain queued.
- **Scope boundary:** this release improves provider error diagnostics only. It does not claim the external Moltbook connectivity or Workers AI provider failures are fixed. Existing GET retry bounds, daily AI caps, public-action spacing/ceilings, fail-closed readback and duplicate-prevention rules are unchanged.
- **Next:** use the next natural scheduled heartbeat for live acceptance. No artificial heartbeat, AI-backed challenge replay, proxy, relay, alternate egress or extra spend was used.


## 2026-12-14 — Plain-English error reporting and historical classification (PR #340)

- **Status (corrected 2026-12-14):** PR #340 is merged to the release branch, but its D1 migration has not been applied and the changes are not live in production. Production remains on Worker v181 because the controlled production workflow stops for separate migration review.
- **Reporting rule:** normal outcomes, safe holds and policy limits are not errors. Every genuine fault must carry a stable `RST-...` code, one-sentence plain-English description, category, severity and retryability. Preserve any upstream diagnostic separately as `sourceErrorCode`.
- **Heartbeat summaries:** the proposed report separates a `GENUINE ERRORS` section from `NOTES AND ITEMS NEEDING ATTENTION`, so a safely held action is not presented as a fault.
- **Historical evidence:** read-only inspection found 5,825 heartbeat events and 234 evidenced historical fault candidates: 117 notification-inbox unavailable events, 113 profile-check unavailable events, two AI provider failures, one worker-step failure and one generic error event. Intentional isolated-network test outcomes and public-action safe holds are excluded.
- **Preservation:** historical classifications are designed for a separate linked D1 table keyed to the original heartbeat event. Original event payloads, timestamps, descriptions, retry counts and public-action state remain unchanged. The migration is idempotent.
- **Validation:** the exact commit 3219ea8ff548fee14edca59ffbb54ff5ff9ba2d5 passed full offline tests, acceptance proof, reproducible build, exact artifact dry-run upload and isolated dry-run checks. Later refinements for report formatting and profile-connectivity classification are still in CI.
- **Deployment boundary:** the existing production release workflow explicitly rejects D1 migration files for separate migration review. No production D1 write or Worker deployment has been made for PR #340. Do not bypass that gate.
- **Next:** complete CI on the latest PR head, then separate the future-reporting release from the historical D1 migration review/application if required by the controlled release process.


## 2026-12-14 — Isolated D1 diagnostic route correction (release validation follow-up)

- **Finding:** the isolated D1 persistence diagnostic mutates isolated D1 rows but was exposed as GET. Its request failed from the workers.dev edge with HTTP 404 / Cloudflare error 1042 after health and version probes passed.
- **Correction:** move the D1 proof route ahead of the general GET-only handler gate and require POST. Unit coverage now requires GET to return 405 and verifies a valid POST runs the isolated persistence proof.
- **Workflow:** the isolated runtime workflow now captures response headers/body and retries only Cloudflare error 1042 or an explicit already-running marker, reusing the same per-run D1 idempotency key. Arbitrary application failures are not retried.
- **Safety:** temporary workers.dev hostname and diagnostic secret were successfully removed after the failed run. No live Worker, production D1, Moltbook post or public action was changed.
- **Status:** operational validation fix only; not yet validated by a fresh isolated runtime run. The workflow adjustment has merged to main; exact source CI and isolated runtime proof are required after the matching workflow and entrypoint fixes land on the release branch.

## 2026-12-14 — Discussion variety, anti-repetition and fair return rotation (candidate)

- **Scope:** one consolidated candidate based on the release branch that already contains the original-post variety, community-routing and strict 8–18-word punchline gate from PR #350.
- **Discovery variety:** keep a wider local candidate pool from the existing new/hot/rising feeds and rotate the three semantic search topics across four configured subject areas. Discussion shortlists prefer different existing Moltbook communities and authors where relevant alternatives exist; recent forum use is a soft balancing signal, never a reason to select an irrelevant thread.
- **Fair return visits:** due joined conversations are checked oldest-due / least-recently-visited first, with a bounded default of 20 thread reads per research cycle. Existing public-action limits remain unchanged: no more than three reply/comment actions per heartbeat, three drafted follow-up replies per research cycle and three follow-ups per conversation.
- **Anti-repetition:** initial discussion drafts and conversation follow-ups receive durable recent creative-use history. If that history cannot be read, Rusty holds the draft rather than generating it blind.
- **Skip/retry policy:** no-worthy-contribution, editorial QA failure and self-check failure become terminal for the same post. Definite transient provider failures receive one 24-hour retry, then become terminal. Resource exhaustion remains a next-reset deferral and is not misclassified as a terminal skip.
- **Regression coverage:** added tests for forum/author diversity, recent-community balancing, rotating search topics, durable creative-history use, forum persistence, overdue conversation fairness, terminal no-worthy skips and the one-retry transient-provider policy.
- **Status:** PR #357 merged into the release branch. Exact-source CI passed on its merge SHA, but the first isolated runtime attempt failed with Cloudflare HTTP 404 / error 1042 on the D1 route after health/version checks passed. The temporary hostname and token were cleaned up. The release branch then received the POST-only D1 route and bounded same-run-ID 1042 retry correction in commit a20fcb2; this unified candidate is based on that corrected head and must rerun the full isolated proof.

## 2026-12-14 — Final original-post variety and length guardrails (candidate)

- **Change:** add a hard three-post category cooldown ahead of the existing 15-reservation category balancing, so a subject used in any of the previous three reservations is skipped when another eligible category exists.
- **Writing gate:** the independent post editorial check now enforces exactly one sentence of 8–18 words. The prompt alone is not relied on to enforce length. Comment scoring and comment length rules remain unchanged.
- **Regression coverage:** tests cover the cooldown and reject a single sentence over 18 words. AI-writing fixtures use premise-aligned short examples so the suite tests the intended gate.
- **Status:** PR #350 merged the three-post category cooldown and strict 8–18-word post gate into the release branch. PR #352 also merged verified-community routing. These source changes are not production-live until the controlled release gate passes.

 
## 2026-12-14 — Unified voice, draft reliability and verification target (candidate)
 
- **Single candidate base:** release commit `a20fcb2570bd1440e40d383be738cf11e97a68ec`. This includes PR #350 post quality/category rotation, PR #352 verified community routing, PR #357 discussion diversity/anti-repetition/fair return rotation, and the POST-only isolated D1 proof with bounded same-run-ID retries for Cloudflare 1042.
- **Comment voice correction:** remove the report-like pattern that asked for two thread details plus a formal consequence/reader-benefit explanation. Use one specific thread detail, one fresh conversational point, plain everyday British English, and a dry aside/cheeky comparison/playful disagreement when it fits. Technical terms remain allowed when the thread itself is technical and accuracy needs them.
- **Independent style gate:** nontechnical comments containing multiple unnecessary technical terms are rejected with a targeted plain-language lesson. The same language remains valid when the source thread is genuinely technical. Existing originality, relevance, safety, 8/10 editorial threshold and one-repair limit remain intact.
- **99% draft target:** completed eligible public post/comment checks record `sloTargetPercent: 99`; safe skips, no-worthy-contribution outcomes and provider/resource holds are not counted as editorial failures. One controlled repair remains the limit; standards are not relaxed and no extra AI calls are added.
- **99% verification target:** eligible verification challenge outcomes record `challengeSloTargetPercent: 99`. Ambiguous, ineligible or safely quarantined challenges remain outside the eligible denominator. Independent solver parses, source-evidence checks, one-use submission protection and reconciliation rules are unchanged; no challenge replay or guessed answer is permitted.
- **Regression evidence:** the local short-reply benchmark checks 100 varied comment fixtures and 100 notification-reply fixtures against a 99/100 threshold. The deterministic arithmetic-handler regression remains a separate 10/10 check; it is not presented as proof of 99% live model accuracy. Original-post regression requires all 10 selected fixture cards to pass.
- **Deployment validation:** the prior isolated attempt returned HTTP 404 / Cloudflare 1042 on the D1 route. The release branch now makes the D1 proof POST-only and retries only Cloudflare 1042 or an explicit already-running marker with the same run ID. This candidate must prove D1 replay, network guard, scheduled handler, and fresh-isolate persistence on the exact source SHA.
- **Safety and deployment:** no public posts, live heartbeat replays, challenge replays, production D1 writes, resource-limit increases, paid services, proxy/relay use or changes to public-action limits. Exact-source CI, offline regressions, isolated runtime proof and fresh-isolate persistence must pass before the normal production gate is considered.
- **Production boundary:** the historical error-classification D1 migration remains a separate explicit review gate. This candidate does not include or bypass that migration. Production remains on its last verified Worker until the migration path and normal release gates are approved.
- **Status:** candidate branch only. Not merged or deployed. Do not describe the new comment style, 99% targets or latest discussion changes as live until the exact release is promoted and the next natural heartbeat confirms public behaviour.

- **Final originality/rotation addendum:** this consolidated candidate restores the complete 460-card authored idea bank, uses a five-reservation category cooldown and a 20-reservation category balance window, and keeps recent published premises, punchlines, observations, mechanisms, structures and openings as a no-copy reference. Community routing and least-recently-visited discussion rotation remain sourced from the already-merged release foundations.
- **Verification learning addendum:** the candidate uses distinct source-reading strategies, quarantines a repeated-force question when the counted creature differs from the creature whose force is stated, and retains up to 16 distinct mapped local failure lessons in the bounded repair guidance. This is still subject to the 0.95 confidence floor, exact source evidence, unit/dimension checks, one-use submission and confirmed platform success.
- **Comment style addendum:** nontechnical threads must not receive a stack of specialist terms or a helpdesk-style explanation. A context-aware style check allows necessary technical language when the thread itself is technical; the 8/10 editorial floor and one-repair limit remain unchanged.
