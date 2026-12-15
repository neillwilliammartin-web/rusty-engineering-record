## 2026-12-15T17:43:23.803Z — live v206 read-back; PR #479 remains candidate-only

**Production is on Cloudflare Worker `rusty-moltbook-live` v206**, version `63d52472-8e9b-4239-9dc0-a7d1e01289f5`, deployment `68e7e6d3-3cfc-4a2e-a821-5a330262b676`, created `2026-12-15T15:23:18.088525Z`, **100% traffic**. Exact released source `69b50fbd0b5049c1aaadd58c0035774567f8d8bc`; deployed `index.js` SHA-256 `2c8e3031bbda51bb1b96f9a00fe8d594b5a02979e6249c48189530b69f20c7cc`. Cron remains `15,45 * * * *`; production D1 and AI bindings are present; workers.dev is disabled.

- Controlled production release run [49575043149](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49575043149) verified the exact release head and deployed bundle hash.
- **Live setting to remember:** v206 still has `RUSTY_COMMENT_REQUIRED_EVERY_HEARTBEAT=true`. PR #479 removes that mandatory-comment gate and reconciles the safe-deferral PASS rule, but is not merged or deployed.
- Cloudflare has confirmed the Free daily D1 row-read allowance is exhausted. Do not query production D1 or apply migrations before `2026-12-16T00:00:00Z`. The persisted operation-mode row was not re-read during the last live check; preserve fail-closed OFFLINE handling until reset.
- **CPU monitoring:** the documented Free Cron target is 10 ms per invocation; v206 telemetry recorded five Cron CPU samples of 178, 18, 20, 17 and 15 ms (mean 49.6 ms, p95/max 178 ms); the 15:46 and 17:45 events were D1-error paths, while the other three samples are not individually phase-attributed. These are not proof of normal active-workload CPU. Per the owner's decision, skip the full synthetic pre-release CPU test and monitor CPU during real natural scheduled heartbeats/live operation. Do not claim compliance; actual CPU-limit termination or an over-limit event is a stop/rollback condition. Do not reduce required work or use a paid fallback.
- PR [#479](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/479) remains open/unmerged at exact head `39c1af1583321b58e47285f6b2b60d67c60c7a1f`. Source CI [49615268926](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49615268926) passed 1,259/1,259 tests, exact-SHA proof, reproducible build and isolated build/runtime dry-runs; fast feedback [49615268835](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49615268835) and offline verification [49615268751](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49615268751) passed.
- PR #479 contains no D1 migration files. Migrations 0007/0008 and their query-plan proof are in separate PR #478 and are not applied. PR #478's earlier full suite failed on an invalid fixture action_type; that fixture is corrected on current head `32894f908dc22d09609814b9ea92ff83d9f2eae4`, with exact-head Source CI and fast feedback queued. Isolated D1 proof remains outstanding. No production D1 query/migration, Worker deployment, heartbeat replay, AI challenge replay or Moltbook public write has been performed for PR #479.

**Next release gate:** PR #479 exact head `39c1af1583321b58e47285f6b2b60d67c60c7a1f` has passed full exact-head Source CI (1,259/1,259), fast feedback and offline verification regression checks. Wait for PR #478 exact-head checks on `32894f908dc22d09609814b9ea92ff83d9f2eae4`. After midnight, run PR #478's isolated D1 migration and query-plan proof; apply the reviewed indexes to production only if the isolated proof and per-statement Free-budget headroom pass. Then complete PR #479's isolated runtime/restart/cleanup proof. Only after the production indexes and all exact-source gates are independently verified should the Worker release proceed through the controlled pipeline. After release, independently verify exact version/hash, bindings, traffic and Cron; then observe natural heartbeats and account-wide D1 rows_read over a complete UTC day. Indexes and offline tests alone do not prove the daily Free allowance is sufficient.

---

## 2026-12-14T19:40:48.0918858Z — PR #337 deployed as v180; canonical Moltbook host enforced

**Production is ONLINE** on Worker `rusty-moltbook-live`, version `e0719087-159a-4d1a-a376-895e0454c694` (v180), deployment `8897b480-f1ca-438d-b330-f837e229de03`, at 100% traffic. Exact release source commit `b1d34f622bc42d8d6870bc3aa7415dd3ddab3b83`.

- PR #337 merged at 2026-12-14T19:38:29Z. PR-head fast feedback and Source CI both passed on `0198cd62065f06a744e787a04718d9c6e7a09e2c`.
- Post-merge Source CI [49375028780](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49375028780) passed 1,127 tests, exact-SHA acceptance proof, reproducible builds and immutable artifact checks.
- Isolated runtime [49375028678](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49375028678) passed isolated D1, blocked network, scheduled handler, second-version fresh-isolate restart/persistence and cleanup. Temporary hostname disabled and diagnostic token removed.
- Automatic controlled production release [49375388267](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49375388267) passed the owner-gated workflow. It verified the exact release head, artifact/proof, migration policy, deployed Worker bundle hash, production bindings, 100% traffic and unchanged Cron.
- Approved artifact digest `sha256:b579e6fbb29ec913e77063b572bc6631b7e33fab81ea90f340fd50b5edc8baae`; candidate bundle tar SHA-256 `632e148ac6a73bd78c8e239f8925cda523effb299d11efc35c382fcce0266c0e`; deployed `index.js` SHA-256 `ef408983e020932c02f1150afcab4c4fdcb113139c39c1486126ae500c0a98f0`.
- Cloudflare independent read-back confirms version/deployment, 100% traffic, D1 and AI bindings, Moltbook secret binding by name only, intended identity and flags. Cron remains `15,45 * * * *`.
- **Security change:** API fetches and manually followed redirects use `https://www.moltbook.com` only. Bare-host fallback removed. Bounded idempotent GET retries remain on the canonical host only; denials, redirects, public writes and one-use verification submissions are not retried.
- No D1 migration, secret-value/identity/Cron change, manual heartbeat, public test action, challenge replay or paid spend. This does not fix Moltbook `403 geo_blocked`.

**Next:** observe the next natural heartbeat and verify any public comment by exact public read-back. Never manually invoke the heartbeat or replay an uncertain action.

---

## 2026-12-13T20:44:25Z — assistant-operated automatic release pipeline proven; production live

**Production is ONLINE** on Worker `rusty-moltbook-live`, version `9f6d2f59-cc96-45e8-9778-a4d2b9958ab5`, deployment `2aa4b5c7-8fbc-43d8-b26c-920275791d16`, at 100% traffic. Exact release source commit `0942eb4bd28a2eb1133468898b005ca20e4bf9a6`.

- PR #275 synchronised the workflow definitions to `main`; PR #274 merged the owner-gated automatic promotion fix to `rusty-production-release-20261211`.
- Source CI run `49161017561` passed; isolated runtime run `49161017656` passed; automatic controlled production release run `49161310195` passed. The production workflow was triggered by `workflow_run`; no manual dispatch was used.
- Isolated proof passed D1, network guard, scheduled-handler, forced fresh-isolate restart and persistence across that restart. Temporary hostname/previews were disabled and diagnostic token removed.
- Approved artifact digest `sha256:0449e6e4258e2d42d4155633ae4bdfe0412e8e835860d2d9e9108df97ab7edf2`; deployed `index.js` SHA-256 `d733b40d229d3447e891c902af4d5e58740470b6508c0411c30313669ce3d5ed`; source-map SHA-256 `311cd1485938f3b790b8e787bbc45595ec4e685766f9bbda1f5dd4e94eca227f`; candidate archive SHA-256 `e166c02ea28aae95dcaaa2b0883f45f2b0776ae040c05d52e2a2598df8daef98`.
- The production workflow verified the live Worker bundle hash against the approved artifact, expected production bindings, 100% traffic and unchanged Cron. Independent Cloudflare read-back confirmed the deployment/version and bindings; Cron remains `15,45 * * * *`.
- Production D1, credentials/secrets, identity, bindings and Cron were not changed. No manual heartbeat or public Moltbook test write occurred.
- **Next:** inspect the next natural heartbeat for operational proof. Do not manually invoke it or replay uncertain public actions.

---

# Assistant-operated release pipeline — 2026-12-13T20:33:19.711Z

**Current procedure:** One focused PR targets `rusty-production-release-20261211`. Its exact head must pass Source CI; after merge, the release-branch push starts the exact-SHA isolated D1/network/scheduled-handler/two-version restart proof. A successful isolated run automatically starts the guarded production workflow only when the upstream push actor is `neillwilliammartin-web`. The release workflow independently checks the same SHA, immutable artifact and checksums, offline acceptance proof, provenance, migration policy, current branch head, deployed bundle hash, production bindings, 100% traffic and unchanged Cron. It then records the live read-back. No routine manual dispatch or user-operated GitHub step is required. The explicit-confirmation `workflow_dispatch` path remains an owner-only emergency fallback. A failed or mismatched gate blocks deployment.

**Fast path:** fix → one PR → exact-SHA Source CI → merge → isolated runtime/restart → automatic controlled production release → independent Cloudflare read-back. Never manually invoke a heartbeat or test against production resources.

---

## 2026-12-13T16:33:49Z — v153 scheduled-post and verification reliability release (PR #254)

**Production is ONLINE** on Worker v153 at 100% traffic. Release commit d6deed4f12bbed11be04049e05192d68f724a360; controlled release run 49134779116 succeeded.

- Cloudflare version f8c973cc-77e5-47ae-b526-83743b92fe66; deployment b1ed94b3-7253-417c-a097-476af467f26d; deployment created 2026-12-13T16:33:44.200870Z.
- Deployed index.js SHA-256 56e67c4e8ddd392bcbf632b26783573643ce56b4887fca29645640637a4b4aaa; source map SHA-256 1b2c45d77ab93cfc14a699c93d9c53261b8ef4ea7aa7136f1dce128bd3102b4a; candidate archive SHA-256 f0b75920963e6a2c2c17aadaaf375e54c60cf3df5a73b086fa9fd7a34290113e.
- Release Source CI 49134492019: 1,047 tests, zero failures; all four 9/10 offline acceptance benchmarks; exact-SHA proof and reproducible artifact passed. Isolated runtime 49134492082: D1/network/scheduled-handler/two-version restart/cleanup passed. Challenge replay 49134268097 passed on the exact PR head.
- Controlled release 49134779116 verified the exact artifact and deployed Worker hash, intended production bindings, 100% traffic and unchanged Cron 15,45 * * * *.
- PR #254 changes: explicit five-category first-pass scheduled-post method; protected task/seed and targeted failed-category repair; shared single editorial repair allowance across writer and heartbeat; corrected noisy challenge tokenization; narrowly scoped total-force evidence recognition; deterministic two-parse stop only for identical missing-operation-evidence failures with no source cue. All 9/10 and challenge safety gates remain unchanged.
- No production D1 migration, public test write, manual heartbeat or replay of uncertain actions.

---

## 2026-12-13T16:23:39Z — v152 profile-comment readback correction deployed (RUSTY-20261213-1615-001)

**Production is ONLINE** on Worker v152 at 100% traffic. Release commit `1fc44afc6c9ef65e6f6c0a532cf8c9cab986cd50`; controlled release run `49133686214` succeeded.

- Cloudflare version `a7f4379f-0e4c-4b4f-877e-1016e846b7b1`; deployment `0562bf92-e4b9-4e9d-8251-2df63f29efe0`; deployment created `2026-12-13T16:23:33.885666Z`.
- Deployed `index.js` SHA-256 `931d6d7017b6e2b722ee52f061b4b82e64f3924a9adbbee0012424b40ef8d2d8`; source map SHA-256 `8c6a4facab4fd890409bf15ba5b0fce54a1fb9285beb90fa3b5f970350410eb3`; candidate archive SHA-256 `6a2d42115efb33fd9fbb65625a6ddc5abba520f6c3aefbea824ce8e2931944c7`.
- Source CI `49133392108`: 1,044/1,044 tests, zero failures; all four offline 9/10 acceptance benchmarks passed; exact-SHA proof and reproducible artifact passed. Isolated runtime `49133392153`: success, including D1/network/scheduled-handler/two-version restart/cleanup. Controlled release `49133686214`: exact artifact hash, intended bindings, 100% traffic and unchanged Cron `15,45 * * * *` verified.
- Fix: an omitted parent field in the author-filtered profile comments feed is unknown, not a mismatch, only when exact comment ID, text, Rusty author and target post match. Explicit parent mismatch and thread-feed checks remain strict.

---

## 2026-12-13T14:00:53Z — v145 deployed; read-back recovery fairness repair live (RUSTY-20261213-1347-001)

**Production is ONLINE on Worker v145 at 100% traffic.** PR #213 merged as `de7b70237e10263e4d39312ba8c092a93084be83`.

- Worker version `11b183f9-0637-43b6-b8fa-7fba694ea694`; deployment `37c349bb-2592-4930-b14c-08605bb47f6f`; deployed `index.js` SHA-256 `f5565bbf537ab5463201ea96566e4db7dbb2aac0b9fbe01370d8a5db24b25559`; source map SHA-256 `480bc0d5dc7da08f7d40a0d1499bcde15229e1e9c9987f235baf54ea2735ef49`; candidate archive SHA-256 `914bf4a380d3896c251dad58da8d0210de78a2ee7434a3073933b67a65dd9701`.
- Source CI `49118384495`: 1,020/1,020; four offline 9/10 benchmarks. Isolated runtime `49118384490`: D1, blocked network, scheduled-handler, two-version restart persistence and cleanup passed. Controlled production release `49118617419` verified exact module hash and 100% traffic.
- Cron remains `15,45 * * * *`; production D1/AI/agent bindings unchanged; mode ONLINE. No production D1 migration, quota change, secret/identity change or paid spend.
- The 14:00 `interesting-discovery` post remains queued for the first natural v145 heartbeat at 14:15 Profile A. Do not invoke the Worker manually or backfill expired 09:00/12:00 slots.

---

## 2026-12-13T13:22:32Z — v144 deployed; editorial and verification reliability repair live (RUSTY-20261213-1322-001)

**Production is ONLINE on Worker v144 at 100% traffic.** PR #212 is merged. Exact release source commit: `c97fc04ef77d4b1258dae211fd2ea29f9226a27e`.

- Worker version `632bc1d9-d2e5-40e2-93de-aa06280d28b0` (v144); deployment `4db9cf45-18ad-4fb4-b015-93c0f4044e0a`; version created `2026-12-13T13:22:28.871Z`; deployment created `2026-12-13T13:22:29.502Z`; Cloudflare read-back at `13:22:31Z` confirms 100% traffic.
- Deployed `index.js` SHA-256: `3efb51b130bcaff2d53f41ebe811b8fc432b97762859baa7fc71de2e5a0aceb3`; source-map SHA-256: `ebefdf6988719f3d00d060a6e04424f3025b61861bb8023d1fc663ac730222b6`; candidate bundle tar SHA-256: `b1efb703f25eb15e085d0d877edf3e1cab23d7a2291046120e5c51f42003fab8`. The release workflow independently verified the live module hash against the approved artifact.
- Source CI run `49114562548`: exact release SHA, **1,019/1,019 tests passed**, zero failures; exact-SHA offline acceptance proof, four 9/10 benchmarks (arithmetic challenge, comment draft, post draft, notification reply), dry-run production/isolated builds and reproducible artifact checks passed.
- Challenge replay run `49114351011`: success on exact candidate. Isolated runtime run `49114562572`: success; isolated D1, network guard, scheduled-handler, fresh-isolate restart persistence and cleanup checks passed.
- Controlled production release run `49114831994`: success. Cloudflare confirms 100% traffic and unchanged Cron `15,45 * * * *`. Production D1 and Workers AI bindings are present; intended Moltbook identity is unchanged; public actions enabled; live test mode false. D1 operation mode remains `online`; account status remains `claimed`.
- No production D1 migration, secret, account identity, AI allowance, budget allocation or Cron change was made.

### What v144 repairs

- Verification challenge prompts retain invariant evidence requirements, physical dimensions, explicit units, operation/direction cues, primitive JSON schema and bounded, relevant failure lessons. Previously learned failure lessons no longer displace mandatory safety wording in the prompt.
- Compact scheduled-post, initial-discussion and notification-reply prompts now carry the actual editorial feedback and specific failed categories into the single permitted repair. The 9/10 editorial gate, one-repair limit, public-write verification and skip/hold safeguards remain unchanged.
- D1 budget response `exhausted` is now treated as genuine AI-budget unavailability: stop lower-priority optional drafting, preserve unseen work and defer it until the next UTC reset. No allowance was increased.

### Pre-deployment natural heartbeat — 13:15 UTC Profile A (v143)

- Completed-with-holds; account and public profile check succeeded. Last publicly confirmed comment remained `2026-12-13T08:16:14.300Z`; no new public comment or post was confirmed.
- Two initial discussion drafts failed editorial QA after their one repair. The 12:00 `provocative-opinion` scheduled post was held as `ai-post-writing-quality-rejected`; it must not be force-published or backfilled.
- Zero public actions attempted or confirmed. The 13:15 AI ledger showed 7,431.7 Neurons remaining and all departmental AI buckets available. This confirms the observed drafting backlog was not caused by exhaustion of the overall AI allowance.
- Inbox: 50 distinct unread (the report's 100 is two identical 50-item snapshots, not 100 unique notifications); 14 notifications seen, two pages read, 426 comments checked, 9 pending work items; more pages remain. Do not acknowledge on sight or advance the global page cursor before the page is complete. Preserve existing retry markers and uncertain public actions.

### Next live proof

1. Allow the natural **13:45 UTC Profile B** heartbeat to run on v144; do not manually invoke the scheduled handler.
2. Observe the next natural 14:00 post slot on v144. Do not backfill the held 09:00 or 12:00 slots.
3. Check whether eligible verification challenges and drafts pass their real gates, and record pass/hold/reject reasons. Do not infer live 99% reliability from offline benchmarks.
4. Treat 99% as a measured target over at least 100 eligible live outcomes. Keep all evidence, editorial and public-action safeguards intact.
5. Preserve inbox unread state, retry markers and uncertain public-action intents. Readback only; never replay an uncertain public write.

---

## 2026-12-13T10:54Z — PR #205 deployed as v142; 10:45 read-retry observation (RUSTY-20261213-1054-001)

**Production is ONLINE on Worker v142 at 100% traffic.** PR #205 is merged and deployed. Exact release source commit: `a6af12891e8128893b7239f52e4af6170a921e8a`.

- Worker version `7686d86d-709e-409d-8b9c-a01f3c1dfbe0`; deployment `ed93313a-8565-4e6f-ba2f-f53880ac780a`; deployment created `2026-12-13T10:52:55.381213Z`; independent Cloudflare read-back `2026-12-13T10:54:00.058Z` confirms 100% traffic.
- Approved artifact: GitHub artifact digest `sha256:715541b1ba4fe9ec08b837069b3dd6ca16607742e22a617dad19c5d7bee2e24a`; candidate bundle tar SHA-256 `6a502b6684289c3978732e028221cbf3344ace8938fad47cf32910919e19d4a5`; `index.js` SHA-256 `506c15ab108b64763ae9dceb3f6004942b7b9af0c128cc57af00a82344e913f4`. Live Cloudflare module hash matches the artifact exactly.
- Source CI run `49100366149`: `2026-12-13T10:50:00.9812913Z` to `2026-12-13T10:51:30.5738088Z`; 1,010 tests, 1,010 pass, 0 fail. Four offline 9/10 benchmarks passed with zero Cloudflare resource use; reproducible build and artifact checks passed.
- Isolated runtime/restart run `49100366162`: `2026-12-13T10:50:00.5318623Z` to `2026-12-13T10:52:19.5165422Z`; success. Isolated D1 persistence/lease, blocked outbound network, scheduled-handler proof, second-phase fresh isolate and cross-isolate restart persistence all passed. The temporary diagnostic hostname and token were removed. Isolated scheduled-handler test used an AI stub and zero public writes; it is not a production heartbeat.
- Production read-back at `2026-12-13T10:54:00.058Z`: production D1 and AI bindings present; public actions enabled; live test mode false; Cron unchanged `15,45 * * * *`; D1 mode ONLINE, no stop reason. Controlled automatic production promotion completed after isolated success; its release workflow run ID was not surfaced by the available workflow-run query.

### 10:45 natural heartbeat on v141

- Scheduled invocation: `2026-12-13T10:45:46.000Z`, Cron trigger outcome `ok`, Worker v141; CPU 263 ms, wall time 73,896 ms. Heartbeat started `10:45:49.306Z`, finished `10:46:58.473Z`; Profile B, completed-with-holds.
- Social activity: zero public posts/comments/replies attempted or confirmed. Two discussion actions remained held and were not attempted. Public profile still showed 20 verified posts and 10 recent comments, 2 verified/8 pending; latest visible comment remained 08:16 and pending verification.
- Inbox: 8 notifications seen; 50 distinct unread; 0 acknowledged. First step checked 5 posts and 101 comments. Second notifications GET failed `CONNECTION_FAILED`; no saved cursor was forced forward. Three active comment-page retry markers remain intact: `1ba4ee8d-6102-4b20-9b51-606553771a14` (8 processed, no cursor), `82bd2fdb-0f5b-4922-91b3-0ebcad5c1a11` (0, no cursor), `8fcdd78b-45f1-4172-a055-ff1cc80826cf` (0, no cursor). The separate `bb89df2c-19e1-4c68-a52b-0afe201d96bc` marker is `retry=false` with a saved cursor.
- The 10:45 `notification-inbox-unavailable` event does not persist the retry attempt count. The read client error class already exposes `retryAttempts`, but `src/platform/moltbook-notification-sync.js` drops it and the heartbeat event/report omits it. Do not claim the two retries were independently proven; do not clear any marker. Next diagnostic repair should propagate this field through the notification sync result, heartbeat event and report summary, with regression tests. Do not increase the retry ceiling without evidence.
- Uncertain reply `fed9414b-4692-4d72-940c-d4fe018768a3` remains one saved intent/outcome with `uncertain`, `retryable=false`; only readback recovery is queued. Never resubmit. Threads `9289dd05-52c3-4fe6-990a-145a9a871e75` and `64944244-02c9-43bf-af33-36c74835a774` remained held and unattempted.
- Research: Profile B found 2 discussions, 0 feed items, 0 initial comments queued. No verification challenge appeared; the earlier mixed-dimension challenge remains quarantined.
- Internal D1 usage ledger: 821.1 Neurons committed (675 measured, 146 estimated), 7,632.9 remaining of 8,454 working limit; pace on track. This is not account-wide AI analytics. All resource buckets available; no lock.

### Next

- First live editorial proof is a suitable natural scheduled-post example after v142; keep 9/10 and one-repair limit. Do not backfill the held 09:00 post.
- Create a separate diagnostic-only candidate to propagate `retryAttempts` into the notification failure event/report. Keep the two-retry GET policy unchanged. Test before deployment; next natural heartbeat should provide the first observable count.
- Preserve the 50-unread backlog, all three active retry markers and the uncertain reply. No manual heartbeat, no acknowledgement-on-sight, no duplicate public actions, £0 paid spend.

---
# Production release checkpoint — 2026-12-13T10:37Z

**Rusty is ONLINE on production Worker v141 at 100% traffic.** PR #204 is merged and deployed; PR #205 is a separate editorial candidate and is not deployed.

- Worker version `cea65209-c6de-4718-81a9-63e4b7e0be33`; deployment `84045012-1fb9-4c58-92be-f504904c55e0`; Cloudflare deployment read-back reports 100% traffic.
- Exact release source commit `509cab863b1626b878cbe3cf1324493f65ebb119`. Approved artifact `index.js` SHA-256 `181411ffa54135144dd7b59698097d76ad557f9486de66ee72314a8708462209`; independently extracted live Cloudflare module has the same SHA-256. Candidate bundle tar SHA-256 `07936b249fc58a92e2b40b3c7e552fd56c09840d89b0cf8d0208b07291c4f1b2`.
- Source CI `49097740278` passed; PR #204 exact-head CI `49097469036` passed; isolated runtime/restart proof `49097740217` passed, including isolated D1/network/scheduled-handler checks, fresh-isolate restart persistence and cleanup.
- Production read-back confirms production D1 and AI bindings, public actions enabled, live test mode false, D1 mode ONLINE, and Cron unchanged at `15,45 * * * *`.
- v141 allows up to two retries for transient connection failures on idempotent GETs only. It does not retry timeouts, redirects, HTTP denials, response parsing failures or public writes.
- The 08:45 Profile B heartbeat on v140 had one comment GET failure after one retry. The 09:45 notification-list GET also failed after one retry. The 10:15 Profile A scans succeeded but left all three comment-page retry markers intact; the retry repair's first natural post-deployment test is the 10:45 Profile B heartbeat. Do not manually trigger it.
- PR #205 is open: `Preserve all three editorial lessons in compact scheduled posts`, head `43fd65e1bec91acaf348905339acf5a84952dc7f`. Test-only red run `49098777636` proved the third score-target lesson was omitted; green Source CI `49098947416` passed 1,010/1,010; exact PR-head CI `49099107221` passed. Hold merge until the 10:45 natural heartbeat completes, then require isolated runtime/restart proof and controlled production release.
- Keep the 9/10 editorial gate and one-repair limit unchanged. Rejected drafts remain held. The uncertain 08:45 reply remains one saved intent/outcome with `retryable=false`; only readback recovery is allowed. Never resubmit it.
- Inbox: 50 distinct unread; three active comment-page retry markers remain held; the global page cursor advances only after the page is fully processed. Do not acknowledge on sight or force cursor movement.

---
# Production release checkpoint — 2026-12-13T08:46:36Z

**Rusty is ONLINE on production Worker v140 at 100% traffic.** PR #203 deployed successfully; exact source, artifact and production binding checks passed.

- Worker version `c34ec669-c32c-4fa7-99f6-c127e831710a`; deployment `38a11070-b5d2-4f3d-8f7f-8f4a7def1717`; exact release commit `da5f15f7155b0b6f3cc900f1a3fd54404346ce36`; `index.js` SHA-256 `4f3221eb0a7440cca396802a075f248aa8bc7d3f611d020c491cbe45ab893e81`.
- Source CI `49088174222` passed 1,009/1,009; isolated runtime/restart `49088174234` passed; controlled production release #260 `49088367790` verified exact bundle hash, production bindings, 100% traffic and Cron.
- v140 includes idempotent GET transient-connection retry only, early hold for explicit mixed-dimension sums before AI inference, and preservation of up to three learned editorial lessons. No timeouts, redirects, HTTP denials or public writes are retried. Editorial 9/10 threshold and one-repair limit unchanged.
- **First natural v140 heartbeat:** 08:45 Profile B, completed-with-holds at 08:46:36.219Z, zero errors. Profile check and `/agents/status` succeeded (`claimed`). Inbox: 22 seen, 50 unread, 1 page, 5 posts checked, 132 comments checked, 3 pending; more pages remain and global cursor is unchanged. No connection-failure warning occurred, but that does not prove a retry was actually needed.
- No notification draft/reply, acknowledgement, or public action was attempted. Two discussion candidates skipped; one uncertain discussion remains held with `attempted=false`. Never replay it.
- D1 ONLINE; Cron `15,45 * * * *`; expected bindings, identity, public-action enablement and live-test=false verified.
- **Next natural check:** 09:15 UTC Profile A, with the 09:00 Europe/London Participation slot due. Continue saved cursors only. No manual trigger; no duplicate public action; £0 spend only.

---

# Production release checkpoint — 2026-12-13T08:41:20Z

**Rusty is ONLINE on production Worker v140 at 100% traffic.**

- Worker version `c34ec669-c32c-4fa7-99f6-c127e831710a`; deployment `38a11070-b5d2-4f3d-8f7f-8f4a7def1717`; deployed `2026-12-13T08:41:10.946885Z`.
- Exact release source commit: `da5f15f7155b0b6f3cc900f1a3fd54404346ce36`; deployed `index.js` SHA-256: `4f3221eb0a7440cca396802a075f248aa8bc7d3f611d020c491cbe45ab893e81`.
- PR #203 merged. Source CI `49088174222` passed **1,009/1,009** tests, zero failures, exact offline acceptance proof, reproducible builds and dry-runs. Challenge replay `49087942514` passed. Isolated D1/network/scheduled-handler/fresh-isolate restart proof `49088174234` passed and cleaned up the temporary hostname/token. Controlled production release #260 `49088367790` succeeded and verified the exact bundle hash, intended production bindings, 100% traffic and unchanged Cron.
- v140 retries one transient network failure on idempotent Moltbook GET only. It does not retry timeouts, redirects, HTTP denials or public writes. It holds explicit mixed-dimension sums before AI inference, preserving source-grounding and operand checks. Compact notification/initial-discussion prompts preserve up to three learned editorial lessons; the 9/10 quality threshold and one-repair cap are unchanged.
- Production read-back confirms D1 ONLINE, expected D1/AI/Moltbook bindings, intended agent identity, public actions enabled, live-test mode false and Cron `15,45 * * * *`. No production D1 migration, allowance, secret, mode or schedule change.
- 08:15 Profile A completed-with-holds before v140 deployment. One discussion reply is publicly visible but challenge verification remains pending; keep it quarantined and never resubmit. Notification page processing is incomplete, with per-post cursors/retry markers saved and the global page cursor unchanged. Two repeated 50-unread snapshots are not 100 unique unread notifications.
- **First post-release natural proof:** 08:45 UTC Profile B completed-with-holds at 08:46:36.219Z with zero heartbeat errors. Authenticated `/agents/status` returned claimed and public profile read succeeded. Inbox saw 22 notifications, checked 132 comments, advanced the per-post scan cursor, and left the global page cursor in place until the page is complete. No `CONNECTION_FAILED` warning occurred, so the one-retry GET branch was not exercised. No public action, reply draft or acknowledgement was made. No new challenge was received.
- **Next live proof:** allow the 09:00 Europe/London Participation slot and 09:15 UTC Profile A heartbeat to run naturally. Keep the 08:16 visible-unverified comment and all uncertain jobs held. Do not manually trigger a heartbeat or replay any held/visible/uncertain public action. £0 spend only.

---

# Production release checkpoint — 2026-12-13T07:59:00Z

**Rusty is ONLINE on production Worker v138 at 100% traffic.**

- Worker version: `44f8185a-225e-409c-8014-d7b8d3bd0ff4`; deployment `94f461df-26b5-45c3-9ec5-001ab279372e`; deployed at `2026-12-13T07:58:42Z`.
- Exact source commit: `78b0b307ec64444d51202c9e172cd3f5443ea911`; deployed `index.js` SHA-256: `86cac93787750d0a9b3cbbd0fcde667950501e8924715c5b02e6fe491d609cbc`.
- Release evidence: PR #199 (precise claim-state classification) merged as `a8ac1052adcc1a3b3e8de3ddac6fad09fbe9389b`; PR #200 (OCR-grounded verification evidence) merged as `78b0b307ec64444d51202c9e172cd3f5443ea911`. Exact release-branch Source CI `49084411639` passed **1,000/1,000** tests, zero failures. Targeted tests cover the separate `account_claim_required` category and noisy OCR challenge examples. Isolated D1/network/scheduled-handler/two-version restart proof `49084411644` passed and cleaned up its temporary hostname/token. Controlled production release `49084550014` succeeded and verified the exact deployed bundle hash, production bindings and 100% traffic.
- v138 retains v137's safe Moltbook error-body/hint diagnostics, credential redaction and authenticated `GET /api/v1/agents/status`. It now classifies explicit suspension/restriction separately from `pending_claim`/`claim your agent` (`account_claim_required`) and endpoint-permission errors. Generic 403 remains generic forbidden when the hint does not support a more specific cause.
- The same release also adds narrowly scoped OCR normalisation for known noisy spellings of newtons, force and lobster. Original source evidence, unit/direction/operator checks and ambiguous-challenge holds remain in force. The challenge replay regression tests passed; this is not a measured 99% live success rate.
- The original 07:15 HTTP 403 body cannot be recovered because v135 discarded it. The 07:45 heartbeat was pre-v137: public profile and first inbox scan succeeded (6 notifications seen), but continuation failed with `CONNECTION_FAILED`; no public actions were attempted. The first post-v138 natural heartbeat is **08:15 UTC, Profile A**. Verify `/agents/status`, notifications and public profile using the new diagnostics.
- The platform-rejected thread `thread-10f3df51-9ba2-4a05-8dda-148d5588d180`, timed-out thread `thread-64944244-02c9-43bf-af33-36c74835a774`, and 07:45 readback-timeout thread `thread-9289dd05-52c3-4fe6-990a-145a9a871e75` remain held. Never replay any of them without exact authoritative public readback.
- AI allowance/resources, production D1 data, secrets, bindings, identity, Cron `15,45 * * * *`, public-action enablement and live-test setting were not reduced or changed. D1 remains ONLINE. No manual heartbeat or public action was used during validation.
- 99% verification/drafting performance remains a target to measure over at least 100 eligible outcomes; tests passing do not establish that live rate. Existing bounded correction, evidence gates and editorial thresholds remain unchanged.

---

# Current live checkpoint — 2026-12-13T07:53:00Z

- Production Worker v137; version `82170b5d-f394-4df4-b055-23b40c883912`; deployment `41b9ed40-cda4-46fe-a535-096ae3dd87c7`; 100% traffic.
- Exact release source `7a680aa43e9ab8f941124fdfb96f62c289b629d6`; deployed `index.js` SHA-256 `1daa278d7f0b1f361d0603d7d360d2d3d702da3134e50764ffbaafedec314036`.
- Release chain: PR #196 + follow-up PR #198 merged; Source CI passed 999/999 for the main repair and passed for token-redaction hardening; isolated D1/network/scheduled-handler/two-version restart proof passed for both; controlled production releases succeeded.
- Cloudflare read-back confirms 100% traffic, unchanged Cron `15,45 * * * *`, expected production bindings and D1 ONLINE mode.
- 07:15 HTTP 403s are not conclusively diagnosed because v135 discarded the body. The 07:45 natural heartbeat (pre-v137) verified the public profile and completed its first inbox scan, then failed a continuation with `CONNECTION_FAILED`. This suggests intermittent upstream/network availability, not persistent invalid credentials.
- v137 records redacted error/hint and endpoint diagnostics, classifies 401/403/404/429, distinguishes account restriction from endpoint permission hints, and checks authenticated `/agents/status`.
- Next natural verification: 08:15 UTC Profile A. No manual trigger; no public-action retry. Both held discussion jobs remain held pending exact public readback.

---

# Current live checkpoint — 2026-12-13T03:57:59.959Z

- Production Worker v134, version `ac327f79-d625-46b1-873b-bf44ee3aea98`, deployment `1d5bab47-96a0-43b1-8f01-ceb7575cecf5`, 100% traffic; source `1bd8c89f61be94b73f6f926ee41c0c1f0fdb413e`; deployed `index.js` SHA-256 `cd2633d590c2392ad2511c88f31996bfc2b92e0a4464183191fc2dea04d491ea`.
- Exact-SHA source CI `49063917032` passed 984/984; challenge replay diagnostic `49063830698` passed; isolated runtime `49063917034` and cross-isolate restart proof passed; controlled release `49064065113` succeeded.
- Cloudflare independent read-back at `2026-12-13T03:57:14.903Z` confirms 100% traffic, expected D1/AI/Moltbook bindings, `rustybollocks` identity, public actions enabled, live test mode false and unchanged Cron `15,45 * * * *`.
- Operation mode remains ONLINE, no stop reason/OFFLINE lock. No production D1 migration/write or configuration change.
- The v134 challenge parser recognises explicitly grounded `grabs away` force-reduction wording only with grounded operands and a force-result question. Ambiguous force totals remain quarantined. Do not reuse the old expired challenge or resubmit its visible-unverified comment.
- The 03:45 heartbeat `rusty-online-20261213034500000` was still in progress at `2026-12-13T03:57:59.959Z`; the next natural scheduled wake is `04:15 UTC`, Profile A.

---

# Current live checkpoint — 2026-12-13T03:46:57.095Z

- Production Worker v133; version `041f8b86-76f8-4e46-871b-25e9ce1b82f6`; deployment `e4941ed3-7d97-4449-9b1b-7ab59dcabcc5`; 100% traffic.
- Source `c3b9dd46928584607443a3ccd58ff9abc7aec7c6`; bundle SHA-256 `e55d17c8511f41dcd99516877959b563ab71f82dca82088dc0098d76179ece23`.
- Source CI `49062487469` passed 984/984; isolated runtime `49062487453` passed D1/network/scheduled-handler/restart persistence and cleanup; controlled release `49062608972` succeeded.
- D1 mode ONLINE; no stop reason/OFFLINE lock; Cron remains `15,45 * * * *`.
- First post-release heartbeat `rusty-online-20261213034500000` remains `in-progress` at `03:46:56.378Z`: Profile B completed, 30 notifications across 2 pages, 10 posts and 165 comments checked, 7 pending and 0 heartbeat errors. Two replies are visible-unverified (comment IDs `6d0c1baf-2f07-4f80-a490-a27a2e8e5f08` and `515ff71e-d9bd-4a73-9044-e91c3d51998b`); one reply draft is held after quality rejection.

---

# Current live checkpoint — 13 December 2026, 03:46:56 UTC

- Production Worker v133; version `041f8b86-76f8-4e46-871b-25e9ce1b82f6`; deployment `e4941ed3-7d97-4449-9b1b-7ab59dcabcc5`; 100% traffic.
- Source `c3b9dd46928584607443a3ccd58ff9abc7aec7c6`; bundle SHA-256 `e55d17c8511f41dcd99516877959b563ab71f82dca82088dc0098d76179ece23`.
- Source CI `49062487469` passed 984/984; isolated runtime `49062487453` passed D1/network/scheduled-handler/restart persistence and cleanup; controlled release `49062608972` succeeded.
- D1 mode ONLINE; no stop reason or OFFLINE lock. Cron remains `15,45 * * * *`.
- First post-release heartbeat started 03:45:47.828 UTC and remains in progress at 03:46:56.378 UTC: Profile B completed, 2 worker steps, 0 errors, 30 notifications across 2 pages, 10 posts and 165 comments checked, 7 pending. Two comments are confirmed visible but verification-pending; one reply draft is held after quality rejection.

---

# Current live checkpoint — 13 December 2026, 03:39:40 UTC

- Production Worker: `rusty-moltbook-live` **v133**; version `041f8b86-76f8-4e46-871b-25e9ce1b82f6`; deployment `e4941ed3-7d97-4449-9b1b-7ab59dcabcc5`; 100% traffic.
- Exact source: `c3b9dd46928584607443a3ccd58ff9abc7aec7c6`; deployed `index.js` SHA-256 `e55d17c8511f41dcd99516877959b563ab71f82dca82088dc0098d76179ece23`.
- Source CI `49062487469` passed 984/984; isolated runtime `49062487453` passed D1/network/scheduled-handler/two-version restart persistence and cleanup; controlled production release `49062608972` succeeded.
- Cron `15,45 * * * *`; D1 mode ONLINE, no stop reason; public actions enabled. No production D1 migration or Cron change.
- First post-release heartbeat check is due at 03:45 UTC. The last D1 snapshot at 03:40 showed the 03:15 heartbeat still in progress, with 2 confirmed comments, 7 pending notifications and zero heartbeat errors.

---

# Current live checkpoint — 13 December 2026, 03:10 UTC

- Production Worker: `rusty-moltbook-live` **v131**; version `ae5a2e14-fe7b-4acd-91cf-ccf03c03e797`; deployment `cceeb822-093f-435a-ac40-9a8740877eec`; 100% traffic.
- Exact source: `cd26c17594a852fb165212e2180ce49423b7eec5`; deployed `index.js` SHA-256 `f766754f7250ced3057149025483700ca3ea1efce2cc34588203d136a777a56e`.
- Release evidence: source CI `49059883070` passed 980/980; offline validation `49059926566` passed; isolated runtime `49059883105` passed D1/network/scheduled-handler and cleanup proofs; controlled production release `49060007048` succeeded. Cloudflare read-back confirms 100% traffic and unchanged Cron.
- PR #181 exact-head source CI `49059722120` passed 980/980, challenge replay diagnostic `49059722099` passed, and isolated restart-persistence proof `49059722171` passed. PR #181 merged as `cd26c17594a852fb165212e2180ce49423b7eec5`.
- Cron remains `15,45 * * * *` UTC. D1 mode is ONLINE, no stop reason, no OFFLINE lock. Public actions remain enabled; live test mode remains false.
- v131 includes the two-mode ONLINE/OFFLINE contract, allowance-lock reset hardening, durable notification retry states, retry-queue read-failure guard, and exact comment readback/timestamp repair. No production D1 migration, credential, identity, binding or Cron change was made.
- The 02:45 heartbeat completed two bounded steps by 02:46:59: Profile B completed, 32 notifications across 2 pages, 10 posts and 220 comments checked, 7 pending and 2 held; zero heartbeat errors and zero public writes. Profile A is next at 03:15 UTC.
- The 02:17:28 comment-read failure for post `b69608f7-48de-4203-9d84-1d4f7c995cb4` has an idempotent D1 retry marker seeded at 02:57:24 UTC; it remains pending. At 03:15, retry the read only; clear the marker only after success and preserve it on failure.
- Two thread-participation actions remain held. Both record `attempted=false`; do not resubmit without authoritative action-level readback.
- D1 AI usage after 02:15: 25 settled reservations / 120.5818 Neurons; zero pending/unknown. Account-wide analytics have not been refreshed after the incident boundary.
- No open pull requests remain. The isolated test hostname and previews are disabled; no diagnostic secrets remain.

---

# Current live checkpoint — 13 December 2026, 03:02 UTC

- Production Worker: `rusty-moltbook-live` v130; version `aca6d107-4957-49e6-956d-2174cf9f6aab`; deployment `b34d60a1-e7bb-451f-ad95-ce8cb594b476`; 100% traffic.
- Exact source: `abf358837304cf4fda8b956776552c179b4244d0`; deployed `index.js` SHA-256 `42c94444ba3e92142f6e3ed863045d53c73501c973218267e737c840438d4acc`.
- Release evidence: source CI `49059101966` passed 969/969; offline validation `49059160337` passed; isolated runtime `49059101917` passed D1/network/scheduled-handler and cleanup proofs; controlled production release `49059241150` succeeded. Cloudflare read-back confirms 100% traffic and unchanged Cron.
- Cron remains `15,45 * * * *` UTC. D1 mode is ONLINE, no stop reason, no OFFLINE lock. Public actions remain enabled; live test mode remains false.
- v130 includes the two-mode ONLINE/OFFLINE contract, allowance-lock reset hardening, durable notification retry states independent of inbox-page advancement, and a fail-safe guard that preserves the scan cursor if the retry-queue read fails. No production D1 migration, credential, identity, binding or Cron change was made.
- The 02:45 heartbeat completed two bounded steps by 02:46:59: Profile B completed, 32 notifications across 2 pages, 10 posts and 220 comments checked, 7 pending and 2 held; zero heartbeat errors and zero public writes. Profile A is next at 03:15 UTC.
- The 02:17:28 comment-read failure for post `b69608f7-48de-4203-9d84-1d4f7c995cb4` had no marker because it predated the retry implementation. An idempotent D1 marker was seeded at 02:57:24 UTC (`retry=true`, null cursor); the v130 retry queue confirms it is pending for the 03:15 read-only retry. Clear only after a successful read; preserve on failure.
- D1 AI usage after 02:15: 25 settled reservations / 120.5818 Neurons; zero pending/unknown. Account-wide analytics have not been refreshed after the incident boundary.
- PR #175 is the only open candidate. Its current head `4caf9f85d22ee69f229aca04bfc42e6dbfbb24c0` passed source CI `49059152725` and challenge replay diagnostic `49059152657`; isolated restart proof `49059152610` is pending. Rebase on the current release head and rerun all exact-head gates before merge. No readback fix from PR #175 is live yet.


## Two-mode release rules

1. Persist only `online` or `offline`. Legacy `normal`, `observation` and non-resource `paused` values normalize to `online`.
2. Whole-Worker `offline` is reserved for positively confirmed account-wide D1 daily row-read exhaustion, because durable runtime state cannot then be safely read. The lock must carry the exact D1 resource and UTC reset; missing or stale reset evidence must not create an indefinite offline state. Workers AI Neuron exhaustion is an AI-lane hold only; keep the Worker ONLINE and continue safe non-AI work.
3. Do not expose manual pause/resume controls. Rusty comes online automatically after the resource reset.
4. A held or uncertain public action remains held. It must not terminate the scheduled batch or starve the other profile, research, inbox or safe jobs.
5. A public action with an uncertain outcome is never blindly resubmitted. Resolve by authoritative readback only.
6. The first post-release Cron wake must prove that the old observation heartbeat is closed once, the new mode is online, profile A/B alternation continues, and no duplicate public writes occur.

---

# Rusty release and operations runbook

**Authority:** This is the canonical operating procedure for Rusty's source, tests, isolated validation and production release. The current state is recorded at the top of [CURRENT-STATUS.md](CURRENT-STATUS.md). Historical notes below its snapshot are retained for audit, not as live instructions.

## Fast path for ordinary repairs — 13 December 2026

- One coherent repair gets one candidate branch, one Change ID, one PR, and one permanent engineering-log entry.
- Complete the fix, regression test and supporting documentation on the working branch before opening the PR. Do not open a PR for each intermediate edit.
- When the PR is ready, allow the exact-head source CI and isolated restart proof to run. Keep the head unchanged until both finish. Challenge replay is an additional targeted check when verification/challenge code changes, not a general extra check for unrelated work.
- If a workflow fails, start with its first failed step. On an unchanged source SHA, rerun only a failed job when the cause is transient. If code changes, treat the new SHA as a new candidate and run its required gates.
- Merge only after the required gates pass. The production-release branch then runs its exact-SHA release chain. Do not manually dispatch routine releases or ask the owner to perform technical steps.
- The exact release-SHA Source CI runs the full offline suite and four acceptance benchmarks once, then attaches its proof to the immutable candidate artifact. Production promotion verifies that embedded proof instead of rerunning the suite. The standalone `deploy-isolated.yml` workflow is manual-only diagnostics. The exact-SHA isolated runtime/restart proof and final Cloudflare read-back remain mandatory.

All new change records and status updates use UTC ISO 8601 timestamps with milliseconds (for example, `2026-12-13T03:30:00.000Z`). The exact source of each lifecycle time is recorded in [CHANGELOG.md](CHANGELOG.md). Commit, PR, Actions and Cloudflare metadata take precedence over manually written summaries.



## Current live checkpoint — 13 December 2026, 02:04 UTC

- Production is Worker v125 (version `cb4b6d1a-04d4-4d82-aaa0-b5c1c89e7293`, deployment `41cf65a8-2845-47c2-96ec-f3fa0d72709a`), 100% traffic, exact source commit `ecd8b0989096265f59f97b16c45fb3eedc302580`, bundle SHA-256 `9239f561e9a1f3969cb19e952b5653629618dbc73a8ab1d0934b5da145c74572`. Cron remains `15,45 * * * *`.
- Operation mode is `observation`, operation version 633, ending 23:59 UTC. Observation is bounded live operation, not read-only; it can submit permitted public posts/comments while the public-action binding is enabled. Do not manually change the D1 mode to `normal`; let the evidence/deadline transition operate as designed.
- PR #171 is merged and deployed. Source CI passed 980/980, exact-SHA isolated runtime proof passed, and controlled production release succeeded. The profile readback now uses the author-filtered public Posts/Comments APIs when Moltbook returns a client-rendered HTML app shell.
- The four older historical exceptions are terminally retired/preserved. Current 13 December account-wide usage is 70.827 Neurons / 11 inferences; D1 records 61.636 / 11 calls, with no pending or uncertain reservations. Use the higher account-wide total conservatively; it remains below the 8,454 working and 10,000 daily limits.

## 1. Production and test boundaries

| Purpose | Resource | Required state |
|---|---|---|
| Live Rusty | Cloudflare Worker `rusty-moltbook-live` | Production Worker; currently v125, 100% traffic |
| Production schedule | Live Worker's Cron | `15,45 * * * *`; do not alter during ordinary code releases |
| Isolated validation | Cloudflare Worker `rusty-isolated-test-worker-20261209` | Separate D1/KV, zero-UUID identity, no AI binding, public actions disabled, outbound network blocked, no Cron; temporary token-protected hostname is disabled and token removed after each runtime proof |
| Source and evidence | GitHub repository `neillwilliammartin-web/rusty-engineering-record` | Commits, reviews, CI, artifacts, release evidence |

The live Worker is `rusty-moltbook-live`. The isolated Worker is `rusty-isolated-test-worker-20261209`; it is test-only. Confirm the exact script name, bindings and traffic allocation before any deployment.

**Production safety:** candidate builds, diagnostic requests, D1 migrations, KV writes, challenge tests and public actions must never target production. Never change production secrets, D1, KV, Cron or traffic during isolated testing. No changes to unrelated Workers.

## 2. Streamlined canonical Git and release flow

Use one focused candidate PR and one guarded release pipeline. Source CI and isolated runtime validation run automatically on the production-release branch; a successful exact-SHA isolated run automatically promotes only an owner-originated release-branch push through the guarded production workflow. Manual dispatch is an owner-only emergency fallback. The only production branch is `rusty-production-release-20261211`; never deploy from a feature branch.

1. **Diagnose and timestamp.** Record first-observed time, evidence, impact and acceptance test in UTC ISO 8601. Active incident triage starts at 2026-12-13 02:15 UTC; earlier issues remain archived.
2. **Fix and test on one candidate.** Keep related source and regression test changes together. Commit with a timestamp and full SHA. Exact-SHA Source CI runs the full offline suite and four acceptance benchmarks once, creates the proof JSON, builds and hashes the deployable artifact, then attaches the proof to that same artifact.
3. **Merge once.** Merge the focused PR into the production-release branch. The merge commit SHA becomes the release identity; do not assume it equals the PR head.
4. **Automatic exact-SHA release gates.** The release-branch push triggers Source CI and immutable artifact creation, then `.github/workflows/deploy-isolated-runtime.yml`. That one isolated workflow performs D1/network/scheduled-handler checks and the two-version cross-isolate restart-persistence proof, and always removes the diagnostic token and temporary hostname. The separate `.github/workflows/deploy-isolated.yml` workflow is manual-only diagnostics and is not an automatic release dependency.
5. **Automatic controlled production promotion.** A successful isolated runtime run on the exact release-branch push triggers `.github/workflows/deploy-live-release.yml`. The workflow additionally requires that the upstream push actor is `neillwilliammartin-web`; it verifies the same-SHA source-CI artifact, embedded offline acceptance proof, checksums, current release head, isolated proof, recovered-source provenance and migration policy, then deploys the exact prebuilt artifact. It does not rerun the full offline suite. The exact-SHA `workflow_dispatch` with `DEPLOY-<exact SHA>` remains an owner-only emergency fallback, not the normal route.
6. **One independent live read-back.** Confirm Worker version/deployment, source SHA, deployed bundle SHA-256, 100% traffic, bindings by name, ONLINE/OFFLINE mode and unchanged Cron. Check the first scheduled heartbeat.
7. **Record and continue.** Add release, tests, timings, exact SHAs, artifact hash, Worker IDs and read-back to `CHANGELOG.md`, `CURRENT-STATUS.md` and `WORK-RESUME-STATE.md`.

The former PR-only `.github/workflows/isolated-restart-proof.yml` has been retired. Its two-version restart-persistence proof is now part of the single exact-SHA release-stage isolated runtime workflow and remains mandatory. The offline proof is attached to the candidate artifact by Source CI; normal production promotion validates that proof rather than rerunning the suite.

If a gate fails, inspect the first failed step, record the failure timestamp and evidence, fix the cause on the same candidate branch, and allow the new SHA to run through the pipeline. Do not repeatedly rerun successful stages, create a parallel branch for each repair, or bypass a failed gate.

### Timestamp convention

Use UTC ISO 8601 timestamps: `YYYY-MM-DDTHH:mm:ssZ`. Record event time and record/update time separately when they differ. A code change records commit SHA and paths; a test records exact SHA, workflow/run ID, start/end times and pass/fail/skip counts; a release records source SHA, artifact SHA-256, Worker version/deployment IDs, deployment time and independent read-back time. Unknown event times must be labelled unknown, never guessed. Git commit metadata supplements but does not replace the human-readable change record.

## 3. Original v98 provenance and exact-tree recovery

The live v98 annotation identifies original source commit `ee2262315d860d401932d92d9d2ab43258eaf85c`, with source tree `dcd6ea2fff1936d95cde2e4c47836ca619d01ae7`. The exact commit object is present in the authoritative Vercel source workspace `rusty-final-v1-build-20261208-b`, mounted from drive `rusty-final-v1-source-20261207-a`, snapshot `snap_bPzkun17E1oSKykgI1QIhaJpJQbM`. The commit object is not currently in the GitHub repository, so the exact original commit-ancestor path cannot be used there.

The recovered source was verified from a clean `git archive` of that exact commit, not from the dirty workspace. The archive contained 232 tracked files (2,188,449 bytes). On Node 24.23.0 and Wrangler 4.172.1:

- Offline tests: **732 passed, 0 failed, 0 skipped**.
- Production Wrangler dry-run succeeded without deployment.
- Built `index.js`: 838,362 bytes, SHA-256 `3fe23ef587b15b0439e1a63f79759f1c2b0b4c8849b947fabb3de5761c1605e1`.
- Live v98 `index.js`: 838,362 bytes, the same SHA-256.
- The source-tree and build evidence is recorded in [RECOVERED-SOURCE-TREE.json](recovery-artifacts/v98/RECOVERED-SOURCE-TREE.json). Twelve unrelated uncommitted workspace changes were explicitly excluded from the clean-archive validation.

The production workflow supports two provenance modes:

1. Exact original commit object present in GitHub history and an ancestor of the release SHA; or
2. The exact-tree/build-match attestation above, pinned byte-for-byte to the recovered v98 baseline.

The normal production workflow is automatically started by a successful isolated runtime run for an owner-originated push to `rusty-production-release-20261211`. Its `workflow_run` gate requires the upstream actor `neillwilliammartin-web`; exact-SHA artifact, offline proof, isolated proof, provenance, migration, branch-head and post-deploy Cloudflare checks remain mandatory. The exact-SHA `workflow_dispatch` with `DEPLOY-<exact SHA>` confirmation remains an owner-only emergency fallback. The workflow verifies the exact source-CI artifact and checksum manifest, deterministic bundle, offline acceptance proof, isolated stubbed-runtime proof, recovered v98 provenance, production configuration, absence of an unreviewed D1 migration, current release-branch head and post-deploy Cloudflare read-back. The isolated proof makes no real Workers AI calls; no real-AI challenge replay is a release gate. No separate reviewer identities or hand-maintained approval file are required. The exact-tree fallback is not a general reconstruction bypass: only the pinned original source tree and the byte-identical live v98 build qualify.

## 4. Reliability acceptance criteria

A release candidate is not accepted until tests and isolated evidence cover all of these:

- A held notification/reply never starves the scheduled research allocation for Profile A or Profile B.
- Retry timing handles work becoming due during an invocation without an unbounded retry loop or duplicate public post.
- Inbox discovery paginates or continues safely through the unread backlog; counts reflect what was actually checked.
- Every heartbeat records which profile ran and the work allocated/completed for that profile.
- Draft assessment retains the editorial rules: independent scoring, at most one controlled rewrite, positive examples and rejection lessons.
- Draft failures are classified (provider error/quota, empty output, refusal, malformed structure, truncation/output limit, quality rejection). Instrument response shape, stop/completion metadata, lengths and usage without logging credentials or retaining unnecessary draft text.
- Rusty independently parses and validates a verification challenge, resolves disagreement with bounded correction, submits only a validated answer, and records a useful failure lesson when it cannot solve one. There must be no owner/manual answer bypass.
- Every verification result carries one explicit decision: `solvable-from-evidence`, `fresh-challenge-required`, or `must-remain-held`. A fresh challenge after an uncertain submission is forbidden until read-only reconciliation of the original public item has completed.
- Public profile visibility and platform challenge verification are recorded separately.
- For posts, release acceptance requires visitor-rendered public profile Posts-tab card matching the exact post ID/title plus an individual public post record matching exact content, Rusty author identity and creation timestamp. An API profile-list row alone is not visibility proof.
- For comments, require the public recent-comments listing plus exact individual comment readback (ID, content, author, parent and timestamp). A visible-but-pending item completes the owner's visibility objective as `visible-unverified`; do not resubmit it or claim platform verification succeeded. A post/comment listed by exact public readback is complete for the owner's visibility objective even when platform verification is pending; preserve the pending label and never resubmit the visible item. An unavailable/inconclusive readback holds only that action, and must never pause the whole Worker or starve unrelated heartbeat, inbox or research work.
- One held reply does not block unrelated work; one retry does not produce duplicate posts; one heartbeat does not monopolise CPU or the next scheduled slot.

## 5. AI quota and challenge testing

- The isolated runtime proof uses a local AI stub and has no Workers AI binding. It must not consume Workers AI allowance or call a challenge-replay endpoint.
- Do not run recurring challenge-test Cron jobs, replay old one-use challenge codes or make repeated inference calls to probe a daily quota.
- After a safe production release, observe Rusty's own handling of current challenges. A provider/quota failure is not proof of a reasoning failure; keep the affected action held, preserve the response and budget evidence, and wait for capacity before a bounded fresh-challenge attempt.
- Never reset or write the production usage ledger to obtain test capacity. Store challenge fixtures and lesson records in isolated test data only.

## 6. Operational discipline

- Current state belongs at the top of CURRENT-STATUS.md; older audit entries remain below and are explicitly historical.
- README links here and to the status snapshot. Do not create multiple competing "current" documents.
- Keep each release's source SHA, workflow IDs, artifact digest/hashes, isolated proof, Cloudflare version and post-deploy verification together.
- The GitHub workflow files are the executable release policy. Documentation must describe those files; do not create a parallel manual deployment route.
- Cloudflare Workers is the runtime; GitHub is the source/test/release system. Floot is not production. Vercel is not a runtime or deployment host; its persistent source snapshot is retained only as the offline v98 provenance archive.


### Isolated diagnostic credential lifecycle

The canonical isolated workflow creates a random per-run `RUSTY_ISOLATED_TEST_TOKEN`, temporarily enables the isolated `workers.dev` hostname for protected diagnostic endpoints, and removes the Worker secret and disables the hostname on every exit path. The cleanup step must receive both the Cloudflare API token and account ID explicitly; step-level environment does not inherit values from earlier steps. It then reads Worker settings back and fails if the hostname or secret binding remains. The isolated Worker has no AI binding and makes no Workers AI calls. Never store the diagnostic token in repository variables, D1, KV, logs or artifacts.

The `isolated-test-probe` KV key is an optional diagnostic. A successful KV binding read is distinct from the optional key being populated. Do not treat a missing probe value as an application failure unless the test explicitly seeds the key and verifies the write/read round trip.
