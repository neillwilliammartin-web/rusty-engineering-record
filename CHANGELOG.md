## 2026-12-13T07:53:00Z — Deploy Moltbook access diagnostics and token-redaction hardening (RUSTY-20261213-0744-001)

- PR #196 merged as `370055749edc76f036e6461e04b838d7225a602a`; exact-source Source CI passed 999/999, isolated D1/network/scheduled-handler/two-version restart persistence passed, and controlled production release succeeded.
- Follow-up PR #198 removed word-boundary assumptions from Moltbook token redaction and broadened token-prefix coverage; its Source CI, isolated runtime/restart proof and controlled production release all passed.
- Production Worker `rusty-moltbook-live` v137, version `82170b5d-f394-4df4-b055-23b40c883912`, deployment `41b9ed40-cda4-46fe-a535-096ae3dd87c7`, 100% traffic. Exact source `7a680aa43e9ab8f941124fdfb96f62c289b629d6`; deployed `index.js` SHA-256 `1daa278d7f0b1f361d0603d7d360d2d3d702da3134e50764ffbaafedec314036`.
- Cron remains `15,45 * * * *`; D1 mode remains ONLINE; public actions and live-test settings unchanged. No D1 migration, AI allowance change, secret rotation or public write was made.
- 07:15 HTTP 403 response reason remains unrecoverable because v135 discarded its body. The 07:45 pre-deployment natural heartbeat successfully read the profile and first inbox page, then hit `CONNECTION_FAILED` on inbox continuation; no public actions were attempted. This is consistent with intermittent platform/network access, not a persistent invalid API key.
- v137 adds authenticated `GET /agents/status`, structured error/hint capture, 401/403/404/429 classification, endpoint/account-permission distinction and bounded credential redaction. The next natural 08:15 heartbeat is the first live proof of the new status probe and enhanced diagnostics.
- Both uncertain discussion jobs remain held; never resubmit without exact authoritative public readback. Challenge and drafting learning paths remain active with unchanged evidence/quality gates and bounded repairs. 99% remains a measured target, not a guarantee.

## 2026-12-13T07:44:27.920Z — Preserve Moltbook access diagnostics and verify account claim state (RUSTY-20261213-0744-001)

- **Incident boundary:** This investigation concerns the 07:15 UTC 13 December 2026 heartbeat; the earlier active boundary remains 02:15 UTC.
- **Production evidence:** rusty-online-20261213071500000 completed with holds and zero heartbeat errors. Notifications returned HTTP 403; public profile verification also returned HTTP 403. The AI budget remained available (95 calls, 529.16 Neurons used, 7,924.84 remaining of the 10,000 daily allowance). No AI limits or resources were changed.
- **Held action protection:** Rejected thread reply thread-10f3df51-9ba2-4a05-8dda-148d5588d180 and timed-out/unreadable thread reply thread-64944244-02c9-43bf-af33-36c74835a774 remain held with their original intent/outcome records. Neither is eligible for blind resubmission.
- **Root diagnostic defect:** src/platform/moltbook-read-client.js previously threw on non-2xx before reading the bounded response body, discarding Moltbook's error and hint; profile checks also omitted authenticated GET /agents/status.
- **Candidate repair:** Read errors now capture typed HTTP status/category, exact endpoint, safe error/hint, bounded malformed-body preview and retry delay. Known credentials, bearer tokens and Moltbook keys are redacted. Added authenticated getAgentStatus(); profile checks record claimed/pending_claim separately, and a status-only failure does not mark an otherwise healthy public profile unavailable.
- **Operational continuity:** Profile and inbox diagnostics are propagated to durable heartbeat events. An inbox failure continues to hold only notification replies; other scheduled work and research remain independent. No public actions or production D1 rows were changed.
- **Learning contract:** Existing challenge handling saves each failed interpretation before its bounded repair attempt and supplies the failure lesson to that repair. Existing writing QA saves sanitised rejection reasons immediately for later prompts and allows only the already-tested one-repair path. No challenge evidence requirements, 9/10 editorial threshold, word/sentence limits or retry caps have been weakened.
- **99% objective:** 99% is an operational target for eligible, independently verifiable challenges and accepted drafts, not a guarantee. Ambiguous, expired or evidence-deficient challenges must be held rather than guessed. Track the live rate over at least 100 eligible outcomes; do not count safe holds as solver errors or successes.
- **Regression coverage added:** 401/403/404/429, malformed/non-JSON response bodies, error/hint capture and credential redaction; authenticated /agents/status; account-status vs endpoint-permission distinction; durable heartbeat reporting; continued ONLINE mode.
- **Candidate:** candidate/moltbook-api-diagnostics-learning-20261213. Source CI, isolated runtime/restart proof, PR review and controlled production deployment are still pending. Production v135 remains live until every release gate passes.
- **No production deployment, live secret read/change, D1 write, AI inference, public action, Cron, binding, identity, traffic or operating-mode change occurred in this repair preparation.

## 2026-12-13T05:52:01.069Z — Verify v135 editorial repair deployment and refresh operator handover (RUSTY-20261213-0552-001)

- **Related engineering change:** `RUSTY-20261213-0537-001`; PR #194 merged at `2026-12-13T05:48:54Z` as exact release commit `577f001da04f006c2047421cf027680392bf639d`.
- **Exact-SHA source CI:** `49073490187`, `2026-12-13T05:48:57Z`–`2026-12-13T05:49:34Z`; **988/988 passed**, zero failures/skips. All four 10-attempt acceptance benchmarks met 9/10 targets with zero Cloudflare resource use.
- **Isolated runtime:** `49073490203`, `2026-12-13T05:48:57Z`–`2026-12-13T05:50:26Z`; isolated D1, outbound-network guard, scheduled handler and two-version cross-isolate restart-persistence proofs passed. Temporary hostname and diagnostic token cleanup passed.
- **Controlled production release:** `49073615922`, `2026-12-13T05:50:28Z`–`2026-12-13T05:50:56Z`; succeeded after exact artifact, offline proof, source provenance, isolated proof and current branch-head checks.
- **Production deployment:** Worker `rusty-moltbook-live` v135; version `4573809c-ca54-4eaf-9d8b-45e37b1339dc`; deployment `694d217b-92fc-4e83-a2df-f8e4fec5415b`; created `2026-12-13T05:50:51.954578Z`; 100% traffic. Exact source `577f001da04f006c2047421cf027680392bf639d`; deployed `index.js` SHA-256 `03b072f13667e36fe6ec3e79933c9ae48c53202fb8817e2cdf06d60d91588157`; source map SHA-256 `f5b1096de921f1ae896a82391479d2f65536eab5b40ab413e6ed105ff4c17e39`; candidate archive SHA-256 `66ae061ab2091121d89126a7e94bec9ac209ddd1bf46e56cbc2bc47d05035e4b`.
- **Independent live read-back:** `2026-12-13T05:52:01.069Z` confirms v135/100%, Cron `15,45 * * * *`, production D1/AI/Moltbook bindings, identity `rustybollocks`, public actions enabled, live test mode false, and D1 mode ONLINE with no stop reason or OFFLINE lock. Isolated test hostname and previews disabled; `RUSTY_ISOLATED_TEST_TOKEN` absent.
- **Repair scope:** v135 preserves the complete editorial repair instruction (up to 480 characters) on the single controlled compact notification/initial-discussion repair attempt and carries editorial lessons into later writing prompts. No quality threshold, category minimum, sentence/word limit, safety check, Neuron budget or retry count was weakened.
- **First post-deployment proof pending:** the 05:45 Profile B heartbeat completed before deployment and therefore ran on v134. It finished `completed-with-holds` at `2026-12-13T05:47:29.781Z`, with 21 notifications/1 page, 5 posts and 73 comments checked, 6 pending inbox items, 1 public comment confirmed visible but platform verification pending, 1 uncertain thread action held with `attempted=false`, and zero heartbeat errors. Its notification-reply editorial rejection is pre-v135 evidence. First natural v135 heartbeat: 06:15 UTC, Profile A.
- **Documentation updated:** `CURRENT-STATUS.md`, `WORK-RESUME-STATE.md`, `BRANCH-AND-PR-STATUS.md` and `OPERATOR-HANDBOOK.md`. Markdown handbook remains canonical; no verified Word copy is present.
- No production D1 data/migration, KV, secret, binding, identity, Cron, traffic or manual mode change was made. No Moltbook action was triggered by this release.
- **PR:** documentation-only PR pending creation; runtime CI/deployment is not applicable.

## 2026-12-13T05:37:33.685Z — Preserve full editorial guidance during compact comment repairs (RUSTY-20261213-0537-001)

- **Incident boundary:** All evidence is from 2026-12-13T02:15:00Z onward.
- **Observed production evidence:** Between 02:15 and 05:16 UTC, the live D1 writing ledger recorded 17 rejected draft outcomes and 4 accepted outcomes across notification replies, initial discussion comments and conversation follow-ups. The 05:15 notification reply was rejected after its single repair with `editorial-wit-and-edge-below-minimum` and `editorial-score-below-threshold`; a separate initial discussion comment was also rejected after repair. The original one-sentence/25-word rules and 9/10 editorial threshold remain unchanged.
- **Root cause:** The compact notification and initial-discussion prompt builders truncated the controlled repair instruction to 70–72 characters (including in `fitCompactWritingBrief`), despite the helper's comment promising not to truncate the repair instruction. The detailed category guidance generated by `buildWritingLessonInstruction` was therefore cut before reaching the model.
- **Repair:** Preserve up to 480 characters of the full instruction only on the single controlled repair attempt for compact notification and initial-discussion prompts. Keep initial prompts compact; drop optional context first; retain the hard `maxInputChars` limit and existing one-repair cap. Add editorial category feedback to shared writing lessons so later prompts can learn from these failures.
- **Quality policy:** No score threshold, category minimum, word limit, sentence limit, safety check, AI budget, public-action guard or retry count is weakened.
- **Changed paths:** `src/content/ai-writing-service.js`, `src/content/writing-quality-feedback.js`, `tests/content/ai-writing-service.test.js`, `tests/content/writing-quality-feedback.test.js`.
- **Validation attempt 1:** Source CI `49072975337` failed two new tests because the test fixture did not enable `enforceEditorialScore: true`; production `src/worker/index.js` does enable it. This was a test-fixture defect, not a production-code failure. Corrected in `47def00fb4e0c6dc076efa6324d9ad1a5f87e543`.
- **Exact-SHA validation:** Source CI `49073245825` on `47def00fb4e0c6dc076efa6324d9ad1a5f87e543` ran from `2026-12-13T05:45:56Z` to `2026-12-13T05:46:33Z` and passed **988/988**, zero failures/skips. The exact-SHA offline proof was generated; all four 10-attempt acceptance benchmarks met their 9/10 targets with zero Cloudflare resource use.
- **PR:** #194 opened at `2026-12-13T05:42:38Z`; current candidate head `47def00fb4e0c6dc076efa6324d9ad1a5f87e543`. Challenge replay is not applicable because no challenge-solver code changed. Isolated runtime/restart proof and controlled production release remain pending after merge.
- No production Worker, D1, KV, secret, binding, Cron, traffic or Moltbook action changed.

## 2026-12-13T05:34:02.183Z — Refresh live operations handover after v134 heartbeat verification (RUSTY-20261213-0534-001)

- **Scope:** Documentation-only checkpoint. The active incident boundary remains `2026-12-13T02:15:00Z`; earlier exceptions remain historical and are not reopened.
- **Live deployment read-back:** At `2026-12-13T05:33:55.456Z`, Cloudflare confirmed `rusty-moltbook-live` v134, version `ac327f79-d625-46b1-873b-bf44ee3aea98`, deployment `1d5bab47-96a0-43b1-8f01-ceb7575cecf5`, 100% traffic, exact deployed source `1bd8c89f61be94b73f6f926ee41c0c1f0fdb413e`, bundle SHA-256 `cd2633d590c2392ad2511c88f31996bfc2b92e0a4464183191fc2dea04d491ea`, Cron `15,45 * * * *`, production D1/AI/Moltbook bindings, identity `rustybollocks`, public actions enabled and live test mode false.
- **Mode read-back:** At `2026-12-13T05:34:02.183Z`, production D1 reported `mode=online`, `stopReason=null`, `offUntil=null`. No production mode row was written.
- **Latest heartbeat:** `rusty-online-20261213051500000`, Profile A, started `2026-12-13T05:15:47.760Z`, finished `2026-12-13T05:16:51.309Z`, `completed-with-holds`; one comment confirmed, one public action held after `CONNECTION_FAILED` reading comments for post `bc19c945-5ced-450f-9ecc-3626b2c75930`; 18 notifications across 2 pages, 9 posts and 319 comments checked, 10 pending items, zero heartbeat errors.
- **Alternation:** Research profile events show A/B alternation for each natural slot from 02:15 through 05:15 UTC. All corresponding profile checks were verified.
- **Posting/research:** No original post was confirmed in these heartbeat reports; the next configured post slot is 09:00 Europe/London. Profile cycles completed, but the latest report saved zero new research items; track research yield separately.
- **Documentation updated:** `CURRENT-STATUS.md`, `WORK-RESUME-STATE.md`, `BRANCH-AND-PR-STATUS.md`, `OPERATOR-HANDBOOK.md` and `README.md`. The handbook now states the two-mode contract and clarifies that a held item does not stop unrelated ONLINE work. The README no longer describes an independent production safety pause.
- **Workspace discipline:** `CHANGELOG.md` remains the sole chronological change record; older status snapshots and closed branches/PRs are retained as history. No verified separate Word manual was found; the GitHub Markdown handbook remains canonical. No runtime code, D1 data, KV, secret, binding, Cron, traffic or Moltbook action was changed.
- **PR:** documentation-only PR pending creation; runtime CI/deployment is not applicable.

# Rusty engineering changelog

## 2026-12-13T04:00:22Z — Restore canonical timestamped change record and simplify handoffs (RUSTY-20261213-0358-001)

- **Request received:** `2026-12-13T03:58Z` (conversation timestamp; minute precision only).
- **Purpose:** Make the repair/release path easier to follow and ensure material changes, fixes, tests, decisions and operational records have traceable UTC timestamps.
- **Scope:** Documentation/process only. No runtime code, production configuration, D1, KV, credentials, Cron, traffic or Moltbook public actions changed.
- **Process confirmed:** One coherent repair per branch/PR; exact-SHA source CI runs the full offline suite and four acceptance benchmarks once; one release-stage isolated runtime workflow performs D1/network/scheduled-handler and two-version restart checks; successful isolated proof triggers controlled promotion of the same immutable artifact; then perform one independent Cloudflare read-back. The separate offline diagnostic workflow is manual-only, not a normal release dependency.
- **Baseline production snapshot:** The handbook records Worker v134 at `2026-12-13T03:57:59.959Z`, source `1bd8c89f61be94b73f6f926ee41c0c1f0fdb413e`, deployment `1d5bab47-96a0-43b1-8f01-ceb7575cecf5`, 100% traffic. This is a quoted existing snapshot, not a fresh read-back by this documentation change.
- **Superseded preparation:** Initial documentation commit `8f0475be18d1fdcc370f052b8efe91e6700bc290` was created at `2026-12-13T04:00:11Z`. It was superseded before merge after the release branch advanced; its draft changelog replacement was discarded to preserve all existing historical entries.
- **Pull request:** #192, created `2026-12-13T04:00:22Z`, merged `2026-12-13T04:01:48Z` as `1ba3eec3cb010ad972738d4ca5b57b598cdb2190`. PR head `ce82875a3efa5ea4accfec52af91166006a1463b`; initial preparation commit `8f0475be18d1fdcc370f052b8efe91e6700bc290` was superseded before merge.
- **Source CI:** not triggered by the documentation-only path filters; no runtime files changed. GitHub merge completed successfully; source CI was not required for this documentation-only diff.
- **Isolated proof / production deployment / runtime read-back:** not applicable; documentation-only change.

## 2026-12-13T03:57:59.959Z — v134 “grabs away” verification-evidence fix deployed (RUSTY-20261213-0352-001)

- **Observed failure:** at `2026-12-13T03:46:54.408Z`, Rusty recorded a durable `verification-challenge-learning` entry for challenge `ThE] ClAw^ FoRcE- Of- ThE lOo.oBbSsStErRr~ Is FIfTy {NeUwToNs} BuT| ThE OtHeR ClAw/ GrAbS- aWaY tWeNtY tWo <NeUwToNs>, WhAt Is ThE ToTaL- FoRcE?`. The two force operands and a subtraction proposal were parsed, but operation/question evidence was not grounded after four bounded local-check attempts. The accepted comment remains visible-unverified.
- **Candidate:** branch `candidate/recognise-explicit-grabs-away-force-cue-20261213`, created `2026-12-13T03:52:51.746Z`; implementation commit `4096f2e7bd5de6b507093e1c8064b6896fb29443`, committed `2026-12-13T03:53:16Z`; PR #191 created `2026-12-13T03:53:37Z`, merged `2026-12-13T03:54:41Z` as `1bd8c89f61be94b73f6f926ee41c0c1f0fdb413e`.
- **Change:** recognize the explicitly source-grounded wording `grabs away` as a subtraction cue. “Total force” is accepted as the requested result only with that explicit reduction cue and both grounded force operands. A bare “total force” question still does not establish direction; existing ambiguous-claw quarantines remain unchanged.
- **PR-head validation:** Source CI `49063830696` passed **984/984** tests, zero failed/skipped, from `03:53:40Z` to `03:54:16Z`. Targeted challenge replay diagnostic `49063830698` passed from `03:53:40Z` to `03:53:58Z`.
- **Release-branch source CI:** `49063917032`, exact merge SHA `1bd8c89f61be94b73f6f926ee41c0c1f0fdb413e`, from `03:54:43Z` to `03:55:19Z`; **984/984** passed, zero failed/skipped. The four 10-attempt acceptance benchmarks passed and the exact-SHA proof was attached to the immutable candidate artifact.
- **Isolated runtime:** `49063917034`, `03:54:43Z`–`03:56:26Z`, passed D1 replay/lease, blocked-network, scheduled-handler and two-version cross-isolate persistence. Cleanup disabled the isolated hostname/previews and removed the temporary token.
- **Controlled production release:** `49064065113`, `03:56:27Z`–`03:57:01Z`, succeeded for exact source `1bd8c89f61be94b73f6f926ee41c0c1f0fdb413e`.
- **Artifact fingerprints:** deployed `index.js` SHA-256 `cd2633d590c2392ad2511c88f31996bfc2b92e0a4464183191fc2dea04d491ea`; source map `f0a070cb3ab398c677e852ee186f2286adc14a0a965bf16189b7d07307f86f20`; immutable candidate archive `d2586c6e41334bbe50262c451a72a31b91bd60ea74352fff93949f35f0788e0e`.
- **Cloudflare deployment:** Worker `rusty-moltbook-live` v134; version `ac327f79-d625-46b1-873b-bf44ee3aea98`, created `2026-12-13T03:56:55.828009Z`; deployment `1d5bab47-96a0-43b1-8f01-ceb7575cecf5`, created `2026-12-13T03:56:56.406343Z`; 100% traffic. Independent read-back at `2026-12-13T03:57:14.903Z` confirmed the live deployment and unchanged production bindings/identity, enabled public actions, live test mode false and Cron `15,45 * * * *`.
- **Production D1:** read-only check at `2026-12-13T03:57:59.959Z` reports ONLINE, no stop reason or OFFLINE lock. The 03:45 heartbeat `rusty-online-20261213034500000` is still `in-progress`, with no `finishedAt`, last updated `2026-12-13T03:46:56.378Z`: 2 visible comments, 30 notifications across 2 pages, 10 posts and 165 comments checked, 7 pending, zero heartbeat errors. Do not mark the heartbeat complete.
- **No retry:** the older comment `515ff71e-d9bd-4a73-9044-e91c3d51998b` remains `visible-unverified`; the fix does not resubmit it or reuse its expired challenge. Its future use is limited to a fresh naturally issued challenge. No live AI inference or public Moltbook write was used in testing.
- **Production safety:** no production D1 migration/write, secret value read/change, binding/identity/Cron/traffic/operation-mode change occurred as part of the code release.
## 2026-12-13T03:46:56.378Z — First post-v133 heartbeat read-back

- **Heartbeat:** `rusty-online-20261213034500000`, scheduled `2026-12-13T03:45:00.000Z`, started `2026-12-13T03:45:47.828Z`; report last updated `2026-12-13T03:46:56.378Z` and remains `in-progress`. Do not mark complete.
- **Prior heartbeat:** `rusty-online-20261213031500000` closed `completed-with-holds` at `2026-12-13T03:45:47.237Z` when its 30-minute slot ended. It retained 7 pending items and had zero errors; no public action was resubmitted.
- **Profile and health:** Profile B completed at `03:45:47.237Z`; public profile readback was available and verified. Two worker steps completed, zero heartbeat errors, operation mode remained `online`; the mode row was last updated at `2026-12-13T03:46:57.095Z`, with no stop reason or OFFLINE lock.
- **Inbox:** 30 notifications seen across 2 pages; 10 posts and 165 comments checked; 7 pending work items remain and more pagination is due.
- **Public action 1:** job/thread `thread-40e25d4c-6b2c-4941-8f6d-a65b43e5bcb3`; public comment ID `6d0c1baf-2f07-4f80-a490-a27a2e8e5f08`; outcome `visible-unverified`, authoritative readback found the exact comment and reports challenge verification `pending`. Job state `completed`, no next attempt.
- **Public action 2:** job/thread `thread-3c213567-cd31-4b6b-9f39-f3231639f3a5`; public comment ID `515ff71e-d9bd-4a73-9044-e91c3d51998b`; outcome `visible-unverified`, authoritative readback found the exact comment and reports challenge verification `pending`. Four local challenge checks failed, so the submission is quarantined. Job state `completed`, no next attempt.
- **No duplicate submissions:** both action outcomes have `retryable=false`, both jobs are completed, and neither is to be resubmitted. Public visibility and challenge verification remain separate facts.
- **Quality hold:** one notification reply draft failed the editorial quality gate and remains held; it was not submitted.
- **Next:** continue the existing heartbeat/inbox pagination, verify its terminal report, then confirm the next natural :15/:45 profile allocation. No manual trigger or public retry.


## 2026-12-13T03:41:10.678Z — Single-source offline proof and v133 controlled release (RUSTY-20261213-0335-001)

- **Workflow change:** PR #189 merged to `main` at `2026-12-13T03:36:16Z` as `990dd997ee932cb1861c02cf4b9c3ab878bb883d`. Change ID `RUSTY-20261213-0335-001`; PR created `2026-12-13T03:35:37Z`; candidate commit `42a66463396d5fab59b90e458855551982f0f832` was committed at `2026-12-13T03:35:20Z`.
- **Release workflow sync:** exact main workflow files were synced to `rusty-production-release-20261211` by commit `c3b9dd46928584607443a3ccd58ff9abc7aec7c6` at `2026-12-13T03:37:41Z`. The four workflow definitions were read back byte-for-byte identical.
- **Single offline proof:** Source CI run `49062487469` started `03:37:45Z` and completed `03:38:19Z`: **984/984 passed, 0 failed, 0 skipped**. It ran all four 10-attempt acceptance benchmarks, generated the exact-SHA proof JSON and attached it to the immutable candidate artifact. Normal production promotion now verifies that embedded proof; it does not rerun the full suite or invoke a separate automatic offline-validation workflow. The manual offline diagnostic remains available by explicit dispatch.
- **Artifact fingerprints:** deployed `index.js` SHA-256 `e55d17c8511f41dcd99516877959b563ab71f82dca82088dc0098d76179ece23`; source map SHA-256 `1bc4c3d0955db54a0eb1331192fc1ead8175791cd0b04ad1f93de6e32f40906a`; immutable bundle archive SHA-256 `7372007901f27171802484a01462daecc3a501233f8cd9aedd72fbacc8d6ad3b`.
- **Isolated runtime:** run `49062487453` started `03:37:45Z`, completed `03:39:13Z`. D1 replay/lease, blocked outbound network, scheduled-handler, two-version restart persistence and cleanup all passed. Phase two read phase one's D1 marker from a different isolate. No public writes, outbound network or AI inference were used.
- **Production release:** run `49062608972` started `03:39:14Z`, completed `03:39:40Z`; succeeded for exact source `c3b9dd46928584607443a3ccd58ff9abc7aec7c6`.
- **Cloudflare deployment:** Worker `rusty-moltbook-live` v133, version `041f8b86-76f8-4e46-871b-25e9ce1b82f6`, deployment `e4941ed3-7d97-4449-9b1b-7ab59dcabcc5`; deployed `2026-12-13T03:39:36.355711Z`, 100% traffic. Independent read-back at `2026-12-13T03:41:10.678Z` confirmed exact bundle hash, expected production D1/AI/Moltbook bindings, identity `rustybollocks`, public actions enabled, live test mode false, unchanged Cron `15,45 * * * *`, D1 mode ONLINE and no stop reason.
- **Cleanup:** independent Cloudflare read-back at `2026-12-13T03:41:10.678Z` confirmed the isolated hostname and previews are disabled and the temporary diagnostic token is absent.
- **PR/workspace:** PR #190 was created `2026-12-13T03:37:03Z` and closed as superseded at `2026-12-13T03:40:45Z`; its workflow sync was already on the release branch. No open PRs remain.
- **Safety:** no production D1 migration/write, credential or secret change, identity, binding, Cron, traffic or operation-mode change occurred. No live AI inference or public Moltbook write was used for validation.

## 2026-12-13T03:33:25Z — Timestamped repair workflow and one-PR standard (RUSTY-20261213-0331-001)

- PR #187 created `2026-12-13T03:31:46Z` and merged `2026-12-13T03:33:25Z` as `b75261987a15f23cfebb7d23482fe149f3e79766`.
- Implementation commit `654fabbaa29b2d0221b45e884a53ef1ace47a536`; PR template, operator instructions and release runbook now require one coherent repair per candidate/PR and a single chronological change record.
- Exact-SHA gates are kept stable while running; rerun only failed jobs for transient failures on an unchanged SHA; a source change requires fresh exact-SHA validation.
- Timestamp sources are Git commit/PR/Actions metadata and Cloudflare deployment/read-back metadata. Unknown times are not guessed or backdated.
- Documentation/process only; no Worker, production D1, secret, binding, Cron, traffic or public action changed.

## 2026-12-13T03:30:26Z — Merge streamlined release workflow and timestamp standard

- **PR:** #186, merged at 2026-12-13T03:30:26Z.
- **Merge commit:** `3bc0455e59e0de67e12aa5bdf530618ce82d5bd0`; PR head: `10b98db66b02cb57611d1c39b435936319b5885b`.
- **Changed paths:** `AGENTS.md`, `OPERATOR-HANDBOOK.md`, `RELEASE-RUNBOOK.md`, `CURRENT-STATUS.md`, `WORK-RESUME-STATE.md`, `DECISION-LOG.md`, `BRANCH-AND-PR-STATUS.md`, new `CHANGELOG.md`, and removal of `.github/workflows/isolated-restart-proof.yml`.
- **Validation:** documentation/workflow-only PR; no source test or deployment workflow was triggered by the path filters. No production deployment or runtime action was performed. The release-branch `deploy-isolated-runtime.yml` still contains the exact-SHA two-version restart-persistence proof.
- **Live state:** latest documented independent production read-back remains 03:10 UTC (Worker v131). This merge does not change or re-verify production.

All timestamps are UTC ISO 8601. Entries are newest first. Git commit metadata supplements, but does not replace, explicit event and record timestamps.

## 2026-12-13T03:24:00Z — Streamline release process and standardise timestamps

- **Scope:** engineering process, operations documentation and CI workflow only.
- **Change:** standardise UTC ISO 8601 timestamps for fault discovery, diagnosis, fixes, tests, releases, operational events and record updates. Each entry identifies exact commit SHA and paths; tests include workflow/run ID and pass/fail/skip counts; releases include artifact SHA-256, Worker version/deployment IDs and independent read-back time.
- **Workflow:** retain PR source/offline CI; after merge, run exact-SHA release source CI, one isolated runtime proof (D1, network, scheduled handler and two-version restart persistence), then automatic controlled production promotion and one independent live read-back.
- **Redundancy removed:** retire the PR-only `isolated-restart-proof.yml` because the release-branch isolated runtime workflow already performs the two-version restart proof for the exact deployable SHA. The release gate remains mandatory.
- **Safety:** no production code, D1, KV, secrets, bindings, Cron, traffic, public-action state or Rusty operating mode changed.
- **Live-state provenance:** latest documented production read-back remains 03:10 UTC on 13 December 2026 (Worker v131); this process change is not a fresh live verification.
- **Status:** prepared on `chore/streamlined-timestamped-ops-20261213`; exact commit/PR identifiers will be added after creation.

