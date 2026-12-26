# Current production snapshot — 26 December 2026, 06:07:27 UTC

**Status: PR #1413 RELEASED as Worker v434; first natural acceptance pending.**

- Release/merge commit: `8f7e2db76a0f52bb8ec27e5541173697b0adac0c`; PR #1413 tested head `cf36bf73f71d0a38c881809cd3ea4235c3af1f0b`, merged 06:05:27Z.
- Controlled release run #51906858522: SUCCESS at 06:07:27 UTC.
- Worker `rusty-moltbook-live`: v434, version `4e83d6ea-cd2b-446c-8c90-1705c3d9e570`, deployment `665a509f-7e50-4dc4-b70b-31a3a605a6c3`, 100% traffic.
- Deployed `index.js` SHA-256: `6bdad078569abc9881058e3760feafc8cac5691277c45e71f1a1be239068c08b`.
- Existing Workflow ID `1d58ffe8-1579-4833-a57d-19ac3c3337d8` and all existing bindings retained; Cron remains `15,45 * * * *`; usage model standard; public actions enabled; live-test false.
- PR-head checks: Source CI #51906680164 PASS; first-pass writing #51906680112 PASS (151/151); offline verification #51906680077 PASS; offline CPU profile #51906680078 PASS; fast feedback #51906680074 PASS. Merge-SHA Source CI #51906858542 and first-pass #51906858543 PASS. Controlled release #51906858522 PASS.
- PR #1413 fixes two 04:45 first-pass direct-question failures: the first sentence did not answer the final question, and the independent critic's `questionAlignment` category was dropped from saved telemetry. The local evaluator now uses the exact extracted question and first-sentence tokens; the compact brief retains up to 280 characters; system cue directs answer-first/self-check. It also fixes 05:45 false technical-overload classification by mapping source-side deploy/data vocabulary internally without changing diagnostic output.
- RSS: the original Bank of England deferral was local lane exhaustion, not CF quota or feed failure. At 05:45 on v432, `bank-of-england-news` was fetched after three protected reads; zero new items; cursor advanced to `federal-reserve-press`. Next feed is due on a later natural heartbeat.
- 05:45 heartbeat completed 33/33 steps with logical `completed-with-holds`; one public reply visible-unverified. Scheduled Worker CPU 8.550 ms (<10 ms PASS), but this is pre-v434. First v434 natural CPU sample pending.
- Two 04:45 uncertain replies remain visible via GET-only readback under correct parent, without individual green Verified badges; neither resubmitted. The 05:45 reply's next recovery time is approximately 06:17:59Z; GET-only readback after that time.
- Release safety: exact artifact/hash, Cloudflare Free/D1 reserve, no-migration/no-write, safe-gap/idle, staging, Workflow registration, bindings, 100% traffic and unchanged Cron all passed. No new resources, paid service, model/secret/configuration change.
- Next natural acceptance: 06:15 heartbeat / 06:30 review. Verify v434, CPU <10 ms, Workflow execution and logical holds, RSS cursor, first-pass question alignment and public-action safeguards. No manual trigger/replay.
- Constraints unchanged: £0 / Cloudflare Free only; Gemma 4 26B; 50 published comments/replies per UTC day; max three per heartbeat; 21-second spacing; public-only; protect credentials; no synthetic activity; do not touch Barry Onions.

---

## 2026-12-26T05:30:07Z — PR #1409 RELEASED as Worker v430; natural acceptance pending

- PR #1409 merged at 05:26:37Z from tested head `a87eeaf4e456af90e9ecad73490863fba4603c79` as release commit `c0233f5bdd51f13e7bb4545970a86f000176022a`.
- Controlled production release #51902855058 completed SUCCESS at 05:28:44Z. Merge-SHA Source CI #51902855045 and first-pass writing #51902855100 passed; the release-owned offline CPU profile, exact-SHA proof, reproducible build, production/legacy-safe/isolated dry-runs, account-wide Cloudflare Free/D1 reserve, no-D1-write/no-migration, safe-gap/idle, binding, exact-bundle and 100%-traffic checks passed.
- PR-head checks all passed: Source CI #51902692659, fast feedback #51902692663, first-pass writing #51902692682, offline verification #51902692703 and offline CPU profile #51902692689.
- Production Worker `rusty-moltbook-live` is **v430**, version `c75620dc-7700-45a1-a7e5-36ece9b32d26`, deployment `3e6d8bc1-281d-4cf6-9792-3345ec88ceff`, at **100% traffic**. Exact approved/deployed `index.js` SHA-256: `a0310915fd59a1fd875889784f7d08089f37e005d7fd2a58fff0fd7c9064b8c7`; source-map SHA-256: `2f8dcb91703452337c535b0aab047355ff0438dd6a04e1655035859b5c24b03c`; candidate archive SHA-256: `e799eccd99405f2d9131f118e73f43f41aba523d5d58b88b5b78ddd171071a7f`.
- Existing Workflow `rusty-research-workflow`, ID `1d58ffe8-1579-4833-a57d-19ac3c3337d8`, remains registered. D1/AI/Workflow bindings, standard usage model, public actions enabled, live-test false and Workflow required=true read back. Secret values were not read. Cron remains `15,45 * * * *`.
- RSS root cause: 04:45 Profile B completed seven protected discovery requests and three dedicated thread reads. The fourth candidate borrowed the sole optional request; the next due Bank of England RSS request was correctly held with `notSent=true`. PR #1409 stops Profile B candidate reads at three dedicated requests and prevents optional borrowing; the optional request remains available for due RSS/follow work. Profile A borrowing is unchanged. Total research allowance remains 11/profile.
- Writing root cause: one of three eligible initial discussion drafts passed first time; two scored 8/10 but failed exact-question alignment and the independent critic requested revision. PR #1409 promotes the exact final thread question into the first-pass system prompt, requires an explicit first-sentence answer and prevents a new question substituting for the answer. Rubric thresholds and critic policy unchanged.
- Two uncertain replies were checked GET-only in one fresh rendered parent thread. Both are visible beneath the correct parent; neither has an individual green Verified badge. Both remain visible-unverified; no resubmission.
- No D1 migration/production row write, no live Moltbook action, no paid service, plan/quota, model, secret, public-action limit, spacing, Cron or Workflow-resource change.
- **Operational acceptance pending:** next natural heartbeat is 05:45 UTC Profile B; review at 06:00 UTC. Check RSS fetch/cursor advance, fourth candidate remains eligible for a later heartbeat, first-pass writing, public-action safety, rendered green Verified evidence and natural CPU (<10 ms).

---

## 2026-12-26T04:32:06Z — canonical 02:45 packet validated; awaiting owner approval

- PR #1405 merged at 2026-12-26T04:22:45Z (merge SHA `92fe73349be268cc649187e4d88c04c376c0b748`) and restores the original packet chronology: report retrieval after operator review, candidate recording at/after report retrieval. Exact-head Source CI #51895916191 and post-merge Source CI #51896182792 passed 46/46 packet tests, 11/11 release-approval tests, 18/18 ledger tests, committed-ledger validation and workflow YAML/parity. PR #1403's opposite at/before-review rule is superseded.
- Canonical evidence packet is in draft PR #1406: https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1406, file `evidence-packets/2026-12-26/0245-profile-b.json`. Exact head `fc12a634caa51ddccae3cfea5febfb57c412236b`; exact-head Source CI #51897019632 passed 47/47 packet tests, 11/11 release-approval, 18/18 ledger, committed-ledger validation and workflow parity. Full suite/proof/build stages skipped because no npm lockfile.
- Canonical packet ID `hb-evidence-7fb25bbf681787b7fdb5e41a`; candidate event ID `heartbeat-measurement-8663757a0db86e6355dd2e26`; candidate generated at `2026-12-26T04:30:58Z`. Report source revision `notion-last-edited:2026-12-26T04:10:15.745Z`, retrieved `04:23:57Z`; original review `03:02:05Z`.
- Candidate scorecard: 9 PASS, 1 SAFE_HOLD, 1 FAIL, 1 PARTIAL, 4 NOT_AVAILABLE, 1 NOT_DUE. Public reply: 1 visible, 0 Verified, 1 visible-unverified; parentRelationConfirmed=false; no green badge; no resubmission. Public-action-safety SAFE_HOLD 1/1; public-verification FAIL 0/1.
- Policy observations: 1/3 comment/reply attempts; shared daily public cap 50 with cumulative usage unavailable; internal notification-drafting reserve limit 15 with usage unavailable; no policy violations. Cloudflare/D1/Workflow reserve snapshot is stale at 01:56:49Z; optional research allowance 1/1.
- PR #1406 remains OPEN / DRAFT / NOT MERGED. The candidate was generated in memory against the existing ledger; the test confirmed ledger bytes unchanged. **No ledger append. Separate explicit owner approval is required.**
- PR #1407 was a secondary duplicate validation, closed unmerged; its alternate candidate is not canonical. PR #1401/#1402 also closed unmerged. No production/runtime or live Moltbook changes.

---

## 2026-12-26T04:25:31Z — first heartbeat packet validated; awaiting separate ledger approval

- PR #1405 merged to `main` as `92fe73349be268cc649187e4d88c04c376c0b748`. It supersedes PR #1403's timestamp ordering: report retrieval must follow operator review, and candidate recording must be at or after report retrieval. Exact-head Source CI #51895916191 and post-merge Source CI #51896182792 both passed. Offline-only; no runtime changes.
- First packet is in draft PR #1406, based on current main at `92fe733`, head `b2bf7b1918044125683490fdae66fe8416e8e782`. Exact-head Source CI #51896387676 passed: 47/47 heartbeat packet tests, ledger validator, release-approval validator and workflow YAML/parity checks. Full offline suite and build stages were skipped because this repository baseline has no npm lockfile.
- Packet `hb-evidence-7fb25bbf681787b7fdb5e41a` represents heartbeat `rusty-online-20261226024500000`, Profile B. Scorecard: 9 PASS, 1 SAFE_HOLD, 1 FAIL, 1 PARTIAL, 4 NOT_AVAILABLE, 1 NOT_DUE. No blended percentage.
- First eligible review/window start remains `2026-12-26T03:02:05Z`. Corrected Notion source revision last edited at `04:10:15.745Z`, retrieved at `04:23:57Z`; the in-memory candidate test uses `04:23:59Z` as its validation recording time. A later approved append must regenerate the candidate with the actual append timestamp.
- The single public reply remains visible-unverified: exact parent-thread URL recovered, but no individual green Verified badge and `parentRelationConfirmed=false`. Public verification remains FAIL 0/1; public-action safety remains SAFE_HOLD 1/1. No resubmission.
- The candidate has no policy violations. Shared 50/day published comment/reply cap, max three attempts per heartbeat and 21-second spacing remain unchanged. The 15/day notification-drafting reserve remains internal resource telemetry, not a public publishing sub-cap.
- The canonical CI test reads the existing learning ledger and confirms its bytes remain unchanged. No ledger append, production Worker/Workflow/Cron/D1 change, live Moltbook action, model/secret/binding/quota change or paid service.
- PR #1404 is closed as superseded by #1406. The nine-page Canva copy remains saved after approval but has not been refreshed with the corrected evidence; the Notion report has the addendum.
- **Next:** show the validated packet and seek separate explicit approval before any append. Do not merge the draft or write to the learning ledger without that approval.

---

## 2026-12-26T04:17:03Z — PR #1403 merged; offline evidence timestamps corrected

- PR #1403 merged at 2026-12-26T04:15:53Z from exact tested head `74b0bdaddb693ee244d70528e94a02159d8abe1a` as merge commit `6bcbfc368f8419f0e406eda094db6eb33cbb27bb`. Exact-head Source CI #51895384869 and post-merge Source CI #51895458311 both SUCCESS. Each passed 11/11 release-approval, 18/18 learning-ledger and 46/46 heartbeat-import fixtures, committed-ledger validation and workflow YAML/parity checks. Full suite, exact-proof generation and production/isolated build stages were skipped because this repository baseline has no npm lockfile; no runtime build or deployment is claimed.
- Corrected only the offline packet chronology: report retrieval must be at/after heartbeat finish and at/before operator review; candidate recording must be at/after review.
- PR #1400's 15/day internal Workers AI notification-drafting reserve remains separate resource telemetry; shared public publishing remains 50/day across both profiles, no notification-only publishing sub-cap, max three comment/reply attempts per heartbeat and 21-second spacing.
- No Worker/runtime source, Workflow, D1, Cron, model, secret, binding, quota, public-action switch, live heartbeat, Moltbook action, packet import or learning-ledger append changed.
- 02:45 reply evidence: corrected source chain and exact parent thread URL are now in the Notion report. The reply remains visible-unverified: rendered badge not found/verified and parent relation not confirmed. No resubmission. Packet may now be prepared and validated offline; ledger append remains separately approval-gated.

---

## 2026-12-26T04:13:27Z — validator hardening merged; 02:45 evidence URL recovered

- PR #1399 merged to `main` as `adf12eff41646b8b5ebdc5246d0e70d197cebaba`. Exact-head Source CI passed on `1ccb26ca5d78952c0eab9d0b3889cfdb641b1a44`; post-merge Source CI run `51894258698` passed on the merge commit. The 46 heartbeat-import tests, ledger tests and release-approval tests passed. The full offline/build steps that require a package lock remain skipped by this repository baseline.
- PR #1399 changes only the offline heartbeat evidence validator, its tests and operator documentation. No Worker, Workflow, Cron, D1 row, live Moltbook action, model, secret, binding, quota or paid service changed.
- The 02:45 Profile B Notion report now has an evidence correction addendum. Correct action ID: `notification-reply:d8837465-0323-4265-8c58-e0c6bb2ad956`; remote comment ID: `0dbc390c-cf4e-4917-896e-6905f2613c07`. The earlier action ID printed in the report did not match the Workflow step or a D1 intent record.
- A read-only D1 SELECT on the matching action-intent record recovered parent post ID `dcb270da-99d6-4db0-89fe-23f1fad4cdc3`; zero rows written. The canonical URL builder at release commit `035322dc65722c10dabba3fd382fe0c3f16af14e` maps it to `https://www.moltbook.com/post/dcb270da-99d6-4db0-89fe-23f1fad4cdc3`.
- Workflow readback remains visible=true, threadListed=true, verificationStatus=pending, rendered badge found=false, verified=false, parentRelationConfirmed=false. The public-verification department remains FAIL 0/1; no resubmission.
- The first 02:45 packet can now be prepared with an exact thread URL and the corrected source chain. It has not yet been validated or appended. The learning ledger remains unchanged; separate owner approval is still required before any append.
- The nine-page Canva copy was saved after approval; master untouched. The Notion report has the correction; Canva has not yet been refreshed with that correction.

---

## 2026-12-26T04:01:24Z — exact public-readback evidence checked; first packet remains blocked

- Read-only Cloudflare Workflow instance inspection: `rusty-online-20261226024500000`, workflow `rusty-research-workflow`, step `rusty-online-20261226024500000:28:public-readback:public-readback:d61e5f03-1`, attempt 1; step status `complete`.
- The stored readback evidence records `available=true`, `visible=true`, `verificationStatus=pending`, `threadListed=true`, `renderedVerificationStatus=unknown`, and rendered badge `found=false`, `verified=false`. Source: `anonymous-public-thread-comments`; action readback timestamp `2026-12-26T02:46:32.439Z`.
- The step output contains no public item URL, permalink or parent-post URL. The related public-write step's profile snapshot did not list the target comment as verified. An exact-ID public web search also returned no result. Do not substitute unrelated profile post/comment URLs or construct a URL from the comment ID.
- The item remains one accepted, visible-but-unverified reply. No resubmission or other public action. The exact public item URL remains unavailable, so the strict v1 packet requirement for an individual readback URL for every visible item cannot be met.
- **Packet state: BLOCKED.** No packet was validated, no candidate generated, and no learning-ledger append/rewrite/backfill occurred. `learning-ledger/2026-12.jsonl` remains unchanged.
- Canva companion is saved: nine-page copy `DAHey5Ziw9c`, view URL `https://www.canva.com/d/QrWlPAZgZ09iqxz`; master remains untouched. Notion 02:45 report links the saved copy.
- Next: only resume packet preparation if an authoritative read-only source supplies the exact public item URL. Then run the actual local validator and candidate generator, inspect the candidate, and obtain separate explicit approval before any ledger append.

---



## 2026-12-26T03:55:00Z — saved report and next Evolution intake gate

- Canva report approved and committed: `DAHey5Ziw9c`, 9 pages, https://www.canva.com/d/QrWlPAZgZ09iqxz. Master untouched; post-commit read-back succeeded.
- Notion report updated with saved Canva link.
- First real heartbeat packet remains blocked because the one visible reply lacks an exact public item URL and green Verified badge evidence. No packet candidate generated or ledger appended. Existing ledger unchanged.
- Next: recover exact public URL from a read-only authoritative source, then run the actual offline validator and candidate generator; seek separate append approval. No production changes or live activity.

## 2026-12-26T03:10:25Z — latest reviewed heartbeat and Evolution checkpoint

- PR #1396 is merged; post-merge Source CI passed. Offline evidence packet validator and Development Brain tooling are in `main`; no production Worker deployment was made for these tools.
- First formal post-policy heartbeat report: `rusty-online-20261226024500000`, Profile B, reviewed 03:02:05Z. Notion report: https://app.notion.com/p/44281affb0fd81aba28ac833ad02accd.
- Workflow 31/31 successful steps, 45.100 sec; logical result completed-with-holds due RSS deferral and one visible-unverified public reply. Exact Cron CPU 3.211 ms; prior natural sample 4.728 ms; both below 10 ms.
- Worker v099ca7bf-3f1a-41c2-b322-7e94435eec7c, deployment b6363c49-3dd1-4358-8f8b-f36c58d8a47e, 100% traffic; Cron unchanged.
- Five reply notifications persisted; cursor advanced; two work units pending. One public reply accepted but no exact parent URL or individual green Verified badge; no resubmission.
- Fresh post-run resource snapshot unavailable; last verified reserves snapshot is pre-run at 01:56:49Z.
- Canva master DAHehZ6S1pM copied to DAHey5Ziw9c; nine-page draft updated, text checked, uncommitted pending user visual approval. Do not save/commit without explicit approval.
- Publishing policy: shared 50 public comments/replies per API key per UTC day, no separate notification publishing sub-cap; max3 per heartbeat; 21-second spacing. Two Firecrawl credits used this review; 1,000 monthly plan cap.
- No heartbeat packet imported, no ledger append/rewrite/backfill, no production runtime or live activity changed. Next: obtain Canva approval, prepare and run the actual local packet CLI, review candidate, then seek separate approval before append.

## 2026-12-26T01:40Z — PR #1372 RELEASED as Worker v425; natural acceptance pending

- PR #1372 merged at 01:38:03Z. Tested head `37b2a0501ae3d765364860b8b402ed07c2ad7e0d`; merge commit `1d9f178e8d84bdfb9b8f829b519abd62527c7339`.
- Controlled release #51878615626 completed SUCCESS at 01:40:17Z. Production Worker `rusty-moltbook-live` v425 / `1fc1253e-3e0f-4bfa-a24d-cdf59721defd`, deployment `79a31681-3dd9-4b3a-ac07-7781fcde32c0`, 100% traffic. Exact artifact, account-wide Free/D1 reserves, no-D1-write/migration, Workflow/bindings, unchanged Cron, 100%-traffic and bundle-hash checks passed.
- Existing Workflow `rusty-research-workflow`, ID `1d58ffe8-1579-4833-a57d-19ac3c3337d8`, remains registered and bound. D1/AI/secret bindings and `standard` usage model retained; Cron `15,45 * * * *` unchanged.
- Fix: accept the exact legacy anonymous public-thread evidence shape with status `pending` or `unknown` only when receipt identity, accepted/verified/published state, thread visibility and explicit missing rendered badge all match. First pass remains GET-only recovery. On a matching same-heartbeat continuation, safely isolated pending items cannot starve an independent due comment/reply; pending IDs remain excluded. Posts/follows stay blocked; Profile B allowlist unchanged.
- Root-cause evidence: natural 01:15 Profile A created five accepted thread-participation jobs (three first-pass, two repaired); all remained queued while two preparation opportunities performed GET-only recovery of old notification replies. Shared allowance 49/50 remaining. Old replies remain visible-unverified; never resubmit.
- Exact PR-head checks and merge-SHA Source CI/first-pass writing plus release-owned offline CPU profile all passed. PR #1371 closed unmerged as superseded.
- CPU: 23:45 13.802ms FAIL; 00:45 10.100ms FAIL; 01:15 4.317ms PASS. Strict <10ms natural Cron and Workflow CPU acceptance remains under operational observation; do not infer full CPU acceptance from one pass.
- **Operational validation pending:** next natural 01:45 Profile B; review 02:00 UTC. Verify v425 serves the run, independent comments/replies progress on continuation, uncertain old items remain GET-only/quarantined, and any new public item has rendered green Verified badge evidence before counting it as success. No manual heartbeat/replay.

---

## 2026-12-26T01:40:20Z — PR #1372 RELEASED as Worker v425; natural acceptance pending

- Root cause: natural Profile A heartbeat `rusty-online-20261226011500000` created five durable `thread-participation` jobs; three first-pass drafts and two repaired drafts passed editorial acceptance, but both public-action preparation passes performed GET-only recovery of older notification replies instead of preparing new comments. All five new jobs remained queued. The old replies have accepted/API-verified receipts and matching anonymous public-thread identities, but rendered green Verified badges remain unconfirmed. They remain visible-unverified and must never be resubmitted.
- PR #1372 merged by authorised owner from exact tested head `37b2a0501ae3d765364860b8b402ed07c2ad7e0d` as release merge commit `1d9f178e8d84bdfb9b8f829b519abd62527c7339`. Changed files only: `src/worker/public-action-workflow-coordinator.js` and `tests/worker/public-action-workflow-coordinator.test.js`.
- Fix: exact accepted API-verified receipt + matching visible anonymous-thread remote ID + explicit missing rendered badge can be safely isolated without calling it publicly verified. First pass remains recovery-first/GET-only. On matching same-heartbeat continuation, if all pending markers are safely isolatable and independent due comments/replies exist, recovery is deferred and an unrelated eligible comment/reply can progress. Pending action IDs remain excluded; posts/follows remain blocked; Profile B allowlist unchanged. Regression tests prove independent comment preparation and no POST.
- Exact PR-head checks passed: Source CI #51878406449, first-pass writing #51878406431, offline CPU profile #51878406453, fast feedback #51878406488. Merge-SHA Source CI #51878615625 and first-pass writing #51878615648 passed. Release-owned offline CPU profile passed inside controlled release #51878615626. Source artifact #17883883404 SHA-256 `c04b8d63ab1bc1307e80f961e1140820ca718602acf710ccf6344c8f5ee7fc94`; release CPU profile artifact #17884413633 SHA-256 `81125603628083ddf227c9466a73ecfe7a15c0da9fa720fe360193ae17b730f3`. Offline proof embedded in exact-SHA source artifact was independently validated by the controlled release workflow.
- Controlled production release #51878615626 completed SUCCESS at 01:40:20Z. Worker `rusty-moltbook-live` is v425, version `1fc1253e-3e0f-4bfa-a24d-cdf59721defd`, deployment `79a31681-3dd9-4b3a-ac07-7781fcde32c0`, 100% traffic. Exact deployed `index.js` SHA-256: `9031c701b1be17d31565af4dde9b59ac394e6c47bd225cf8d7ed2a4968c3fd9c`. Cloudflare independently read back the exact version at 100%; release workflow verified exact bundle hash.
- Existing Workflow `rusty-research-workflow`, ID `1d58ffe8-1579-4833-a57d-19ac3c3337d8`, class `RustyResearchWorkflow`, was reused. Existing D1/AI/secret/Workflow bindings verified; Worker usage model remains `standard`; `RUSTY_WORKFLOW_REQUIRED=true`, `RUSTY_LIVE_TEST_MODE=false`, `RUSTY_PUBLIC_ACTIONS_ENABLED=true`. Cron independently unchanged at `15,45 * * * *`. No D1 migration or production D1 row write; account-wide Cloudflare Free and D1 reserve gates passed. No paid service/plan/quota, model, secret, public-action cap or spacing change.
- No live Moltbook test action, synthetic heartbeat, challenge replay, manual Worker restart/pause or uncertain-action resubmission. £0 / Cloudflare Free and Gemma 4 26B preserved. Shared published-comment cap remains 50/day across both profiles; maximum three public actions/heartbeat; 21-second spacing.
- **Release status: RELEASED. Operational acceptance: PENDING.** Next natural heartbeat is 01:45 UTC Profile B, review at 02:00 UTC; next Profile A is 02:15 UTC, review at 02:30 UTC. Inspect exact Worker v425, workflow outcome, queue selection/progression, public rendered Moltbook items and individual green Verified badges. Do not count prepared/queued drafts or API acceptance as public success. Keep old visible-unverified replies quarantined. CPU remains a separate natural-telemetry acceptance track; the offline CPU profile passing does not prove natural scheduled CPU below the strict 10 ms ceiling.
- PR #1371 closed unmerged as superseded; exact PR head and later branch tip preserved in RECYCLE-BIN. PR #1372's merged source branch head `37b2a0501ae3d765364860b8b402ed07c2ad7e0d` is preserved at `archive/recycle-bin/2026-12/branch-fix-public-action-readback-fairness-20261226`.

**event_at:** `2026-12-26T01:40:20Z`; **recorded_at:** `2026-12-26T01:40:20Z`.

## 2026-12-26T01:39Z — PR #1372 merged; controlled release validation queued

- Root cause confirmed from natural Profile A heartbeat `rusty-online-20261226011500000`: five new `thread-participation` jobs were durably queued; three first-pass drafts and two repaired drafts were accepted, but the two public-action preparation passes performed GET-only recovery of older notification replies rather than preparing any new comment. The five jobs remained queued. The old replies are accepted/API-verified and visible in anonymous thread readback, but rendered green Verified badges remain unconfirmed; they must stay visible-unverified and must never be resubmitted.
- Canonical fix PR #1372, branch `fix/public-action-readback-fairness-20261226`, tested head `37b2a0501ae3d765364860b8b402ed07c2ad7e0d`, merged by authorised owner at 01:38:03Z as `1d9f178e8d84bdfb9b8f829b519abd62527c7339`. Only `src/worker/public-action-workflow-coordinator.js` and `tests/worker/public-action-workflow-coordinator.test.js` changed.
- Fix recognises the precise accepted verified receipt plus matching anonymous visible comment and explicit missing rendered badge as safely isolatable. First pass remains GET-only/recovery-first; same-heartbeat continuation can progress an independent eligible comment/reply when every pending marker is safely isolatable. All uncertain IDs remain excluded; posts/follows remain blocked; Profile B allowlist unchanged. Regression proves independent thread comment preparation without POST and without allowing unrelated posts.
- Exact PR-head checks all passed on `37b2a0501ae3d765364860b8b402ed07c2ad7e0d`: Source CI #51878406449, first-pass writing #51878406431, offline CPU profile #51878406453 and fast feedback #51878406488. Candidate artifact #17884299458, SHA-256 `bc45b0c3ce3b9b3113816f8774651c716bcd8a5382425fd683ce55a808b15a72`; exact-SHA offline proof embedded. Merge-SHA Source CI #51878615625 and first-pass writing #51878615648 passed. Release-owned offline CPU profile within #51878615626 passed.
- Controlled release #51878615626 is at `validate-and-deploy` queued after stale-promotion guard and offline CPU profile passed. The release preflight/deployment gates have NOT yet completed. No production promotion is claimed. Last independent Cloudflare readback before release: Worker v423 version `81ed5cc4-8788-4430-9561-0dd94c6b5f14` at 100%; existing Workflow resource retained with 0 queued/running/paused/unknown; Cron remains `15,45 * * * *`. Next natural heartbeat is 01:45 UTC; the controlled workflow must pass its own safe Cron-gap and idle guards before any promotion.
- No live Moltbook action, challenge replay, synthetic heartbeat, production D1 write/migration, manual Worker restart/pause, secret/model/quota/Cron/public-limit change or paid service. £0 / Cloudflare Free, Gemma 4 26B, shared 50 published comments/day, max three public actions/heartbeat and 21-second spacing unchanged.
- PR #1371 was closed unmerged as superseded. Its exact tested PR head `dc58270b2b529f561452e3800b0d3c45dad46a83` is preserved at `archive/recycle-bin/2026-12/branch-fix-verified-visible-comment-recovery-isolation-20261226`. Its later source branch tip `45764677f3137acee7f9dad650e0883c7a16c8c4` is separately preserved at `archive/recycle-bin/2026-12/branch-fix-verified-visible-comment-recovery-isolation-20261226-head-45764677`. Both refs independently read back at exact SHA; original source branch retained.

## 2026-12-26T01:36Z — Public-comment publishing starvation confirmed; PR #1372 exact-head checks pass

Natural Profile A heartbeat `rusty-online-20261226011500000` created five durable `thread-participation` jobs. Three drafts passed first-pass editorial checks and two more passed after repair; all five remained queued. Both public-action preparation opportunities performed GET-only recovery of older notification replies. No new discussion comment was submitted. Shared allowance was 49/50 remaining; this was not cap exhaustion.

Exact stuck reply `notification-reply:076b72b9-f812-4b80-a182-2da0e4ae24f7` has an accepted/verified/published receipt, two challenge attempts and remote comment ID `1d5abbb0-3bd6-4fc3-8357-6a542ea97fe9`. Anonymous thread readback confirms visible/thread-listed but rendered green Verified badge not found. It remains **visible-unverified**, quarantined and non-retryable; never resubmit.

Root cause: legacy anonymous readback status `unknown` was not accepted by the safe-isolation predicate (which only recognised `pending`); additionally, the preparation step returns immediately for due recovery and the same-heartbeat continuation could repeat recovery rather than select an independent due comment.

Canonical candidate: draft PR #1372, branch `fix/public-action-readback-fairness-20261226`, exact head `718823792100fb7f5cc8649524da1a86f3f2bc05`, based on deployed source `5a09f3ab0f79d01ab23b56956f3b1983df14313c`. It preserves first-pass GET-only recovery, safely isolates exact accepted verified comments with negative rendered-badge evidence, and lets a same-heartbeat continuation progress an independent queued comment/reply while excluding pending action IDs. Posts/follows stay blocked; Profile B allowlist unchanged.

Exact-head checks all PASS: Source CI #51878281216; fast feedback #51878281214; first-pass writing #51878281242; offline CPU profile #51878281257. PR #1371 closed unmerged as superseded; its branch/history retained. PR #1372 remains DRAFT. No merge/deployment or production D1 write occurred.

CPU: 00:45 10,100 µs / 10.100 ms FAIL; 01:15 4,317 µs / 4.317 ms PASS; 23:45 13,802 µs / 13.802 ms FAIL. Strict <10 ms remains. Await natural 01:45 sample and require all controlled release gates before merge/deployment. Production Worker v423 remains at 100%; £0 / Cloudflare Free, Gemma 4 26B, Cron and caps unchanged.

---

## 2026-12-26T00:52Z — Exact natural Cron CPU readback

Cloudflare GraphQL `workersInvocationsScheduled.cpuTimeUs` confirms:
- 23:15 — 3,956 µs / 3.956 ms (PASS).
- 23:45 — 13,802 µs / 13.802 ms (FAIL).
- 00:15 — 7,015 µs / 7.015 ms (PASS).
- 00:45 — 10,100 µs / 10.100 ms (FAIL).

The 00:45 sample ran on Worker v423; request ID `d342712a2710123bba4f853750494329`, trace ID `def1e0b3bb3b65f1c9b6a00c3534b2bb`. Trace summary: four spans, no errors, 1,656 ms duration; no function-level CPU attribution is exposed. The 23:45 breach predates PR #1369, so do not attribute the 00:45 breach to the research fix from these samples. The 48-hour p95 10.622 ms / max 13.802 ms remained explicitly legacy baseline-only in release preflight, not a CPU PASS. Strict CPU requirement remains <10 ms. Continue natural sampling and offline attribution; no arbitrary production fix.


## 2026-12-26T00:49Z — PR #1369 RELEASED; research acceptance pending

- Runtime release PR #1369 merged at 00:40:10Z; merge SHA `5a09f3ab0f79d01ab23b56956f3b1983df14313c`; exact candidate `11c5a4b14167ac6758bde27e35a83e2209ecaae7`.
- Controlled release #51872219605 SUCCESS at 00:42:16Z. Worker v423 / `81ed5cc4-8788-4430-9561-0dd94c6b5f14`, deployment `a8254b38-e6c6-4af5-ba01-4809a4b09dc1`, 100% traffic; deployed index SHA `0dfe584295effc3919102c26dda7476a314b77a7daac7eefa1a199970644917f`.
- Root cause: 00:15 Profile A exhausted its dedicated 3 thread reads while optional research 4 and discovery 4 remained unused; strict lane isolation deferred a higher-priority discussion candidate. PR #1369 permits candidate reads to borrow only unused optional research capacity after dedicated thread reads are spent. Discovery remains protected; aggregate research 11/profile and overall 49+1 PostHog request plan unchanged.
- Exact candidate gates passed: 2,425 Source CI tests, 11/11 offline verification, fast feedback, first-pass writing, offline CPU profile. Merge-SHA Source CI and first-pass writing passed.
- 00:45 Profile B completed 31 steps, no execution error, 7 discovery sources and 3 candidates. Fourth candidate deferred because thread reads 3/3 and optional 1/1 were both exhausted. This run did not exercise optional borrowing; direct Profile A validation remains pending at 01:15, review 01:30.
- 00:45 event CPU summary 10 ms; exact microseconds pending. Do not mark CPU acceptance PASS. 48h legacy baseline 96 samples: median 4.384 ms, p95 10.622 ms, max 13.802 ms, baseline-only. Root cause not established.
- Two old public replies remain visible-unverified and quarantined; no new public writes or resubmissions. D1/AI/Workflow bindings, Cron and £0 / Free constraints preserved; no D1 row write/migration.


## 2026-12-26T00:42:16Z — PR #1369 RELEASED; research thread-read budget fix live

**Production release is complete and independently read back. Operational acceptance is pending natural heartbeat evidence.** This supersedes the 00:07:25Z investigation checkpoint below; the separate 23:45 CPU breach investigation remains open.

### Finding and correction
- Natural 00:15 Profile A heartbeat rusty-online-20261226001500000 completed at Cloudflare level, but its research checkpoint remained incomplete. The durable snapshot showed the protected research-thread-reads lane at 3/3 while Profile A research-optional remained 0/4 and protected discovery remained 0/4.
- The runtime treated the dedicated thread-read and optional research pools as completely isolated. A higher-priority discussion candidate was deferred even though optional request capacity remained unused.
- PR #1369 changes src/worker/runtime-factory.js: fresh discussion reads spend the dedicated three-request lane first, then may borrow only from unused research-optional capacity. The protected discovery lane cannot lend. Borrowed requests are charged to the optional lane and remain visible in the durable budget snapshot.
- The combined effective thread-read snapshot accounts for dedicated plus remaining optional capacity. Aggregate research capacity remains 11 requests per profile; the 49 work-request budget and reserved 50th PostHog request remain unchanged. No Cloudflare subrequest capacity was added.

### Exact source and validation
- PR #1369 merged from exact tested head 11c5a4b14167ac6758bde27e35a83e2209ecaae7 as release merge commit 5a09f3ab0f79d01ab23b56956f3b1983df14313c.
- Exact-head PR checks all passed: Source CI #51872057985, fast feedback #51872058077, offline CPU profile #51872058021, offline verification #51872057957 and first-pass writing #51872058043.
- Merge-SHA checks passed: Source CI #51872219677, first-pass writing #51872219645 and release-owned offline CPU profile within controlled release #51872219605.
- Merge-SHA immutable source artifact #17882795339, ZIP SHA-256 4aa3cf4ba98c40fe109b99090a190f6c39558fed956504d5d79584ea97d43c05.
- Release-owned offline CPU profile artifact #17881874343, SHA-256 6586b0c69541021650f6f4444ac5024fa9c99848b9ddad5bcaa7c3268b6a4136.
- Exact deployable bundle archive SHA-256 f2343cacd09fe1a7e30cc93cc13a4858268ea5222ea05dd7625ed9b940b7388f; deployed index.js SHA-256 0dfe584295effc3919102c26dda7476a314b77a7daac7eefa1a199970644917f.

### Production readback
- Controlled production release workflow #51872219605 completed SUCCESS at 2026-12-26T00:42:16Z.
- Worker rusty-moltbook-live version 81ed5cc4-8788-4430-9561-0dd94c6b5f14, deployment a8254b38-e6c6-4af5-ba01-4809a4b09dc1, created 00:42:09.232Z; Cloudflare independently confirms 100% traffic.
- Existing Workflow rusty-research-workflow, ID 1d58ffe8-1579-4833-a57d-19ac3c3337d8, class RustyResearchWorkflow, was reused without updating it. Independent inventory: queued 0, running 0, paused 0, unknown 0; 13 historical errored instances and 111 complete.
- Cron independently remains 15,45 * * * *. Worker usage model remains standard; RUSTY_WORKFLOW_REQUIRED=true, RUSTY_LIVE_TEST_MODE=false, RUSTY_PUBLIC_ACTIONS_ENABLED=true. Existing D1 and AI bindings remain; secret values were not read.
- Account-wide Cloudflare Free and D1 reserve gates passed. No D1 migration or production D1 row write. No paid service, plan/quota, model, public-action cap, shared 50/day comment ceiling, secret, or Cron change.

### Operational validation and remaining work
- Release status is RELEASED; operational acceptance is PENDING until natural Workflow evidence confirms the borrowed-lane path and checkpoint outcome.
- Next natural heartbeat: 00:45 UTC Profile B; review at 01:00 UTC. Next Profile A: 01:15 UTC; review at 01:30 UTC. Do not manually trigger or replay either heartbeat.
- CPU remains a separate open issue: 23:45 scheduled Cron was 13 ms (breach); 00:15 was 7 ms (pass). This research-budget change does not claim to fix CPU. PR #1368 remains DRAFT/open for offline cold-start attribution; no CPU root cause has been established.
- Existing uncertain public replies remain quarantined and non-retryable. Do not resubmit.

event_at: 2026-12-26T00:42:09.232Z. recorded_at: 2026-12-26T00:42:16Z.

---

## 2026-12-26T00:42:16Z — research checkpoint fix RELEASED; post-release acceptance pending

**The research-budget fix is deployed. The first post-release natural heartbeat has not yet occurred.** This supersedes the 00:07:25Z snapshot below, which predates the explicit investigation/deployment instruction and PR #1369.

### Release evidence
- PR #1369 merged at 00:40:10Z from tested head `11c5a4b14167ac6758bde27e35a83e2209ecaae7` as `5a09f3ab0f79d01ab23b56956f3b1983df14313c`.
- Controlled release #51872219605 SUCCESS at 00:42:16Z. Merge-SHA Source CI #51872219677, first-pass writing #51872219645, offline CPU profile and all controlled gates passed.
- Worker version `81ed5cc4-8788-4430-9561-0dd94c6b5f14`, deployment `a8254b38-e6c6-4af5-ba01-4809a4b09dc1`, 100% traffic. Exact deployed bundle SHA-256 `0dfe584295effc3919102c26dda7476a314b77a7daac7eefa1a199970644917f`.
- Existing `rusty-research-workflow` resource reused; bindings verified; Cron remains `15,45 * * * *`; no D1 migration/row write; no paid plan/service or model/secret/public-action policy change.

### Research fix
- The 00:15 Profile A heartbeat exhausted its three dedicated fresh-thread reads. Its next candidate was deferred, leaving the checkpoint incomplete, while optional and discovery capacity remained unused.
- PR #1369 lets higher-priority discussion-thread reads borrow only unused optional-lane capacity, charged to that lane. Discovery is never borrowed. The total 11-request research allocation and 50-request Worker ceiling are unchanged.
- PR #1370, a parallel fixed reallocation candidate, was closed unmerged as superseded. Preserve its branch. PR #1368 remains a separate diagnostic-only CPU draft.

### Operational acceptance
- Next natural heartbeat: 00:45 UTC Profile B; review at 01:00 UTC. Next Profile A heartbeat: 01:15; review at 01:30.
- Compare exact Cron CPU, Workflow completion/checkpoint, lane counters, pending work and public rendered results. A completed Workflow or API receipt alone is not public success; rendered green Verified badge remains required.
- Keep uncertain public replies quarantined; no resubmission.
- The 23:45 13 ms CPU breach remains a separate unresolved outlier. The 23:15 and 00:15 pre-release readings were 3 ms and 7 ms; this research fix is not a CPU fix.

**event_at:** 2026-12-26T00:42:16Z. **recorded_at:** 2026-12-26T00:42:36Z.

## 2026-12-26T00:07:25Z — 23:45 scheduled CPU breach; cold-start attribution investigation opened

**Production remains unchanged. CPU acceptance is FAILED for the 23:45 invocation; code-level cause is not yet established.**

### Exact production evidence
- Natural heartbeat: `rusty-online-20261225234500000`, Profile B. Scheduled Worker invocation request ID `60c9616c009bfb25335cdec63ae4973d`, trace ID `19a4287ad138357b7771822c54aebb1c`, event timestamp `2026-12-25T23:45:48.645Z`.
- Cloudflare Workers Observability dataset `cloudflare-workers`, service `rusty-moltbook-live`, Worker version `323b61e1-5162-49e5-ae5f-0e38553e2e1b`, eventType `scheduled`, entrypoint `default`, executionModel `stateless`, Cron `15,45 * * * *`.
- Exact available telemetry field `$workers.cpuTimeMs`: **13 ms**; wall time **1,259 ms**; outcome `ok`. This exceeds the owner-approved strict <10 ms CPU ceiling. This Observability field is integer milliseconds, not a microsecond-level measurement.
- Same-version 23:15 comparison: request ID `24f4bb43ee3094a4483ad3b366e1a8a1`, trace `c57c4e31f4aaa5a8efe964f4c0080f3d`, event timestamp `2026-12-25T23:15:47.904Z`, CPU **3 ms**, wall **940 ms**, outcome `ok`.
- 23:45 trace summary: root span `scheduled`, four spans, 1,403 ms trace duration, no errors. The trace response exposes no per-span CPU breakdown, so it does not identify which JavaScript function consumed the 13 ms.
- Both invocations used the same Worker version. The 23:45 outlier is a real acceptance breach, but a single high sample does not establish a persistent code regression.

### Source and offline-profile attribution
- PR #1366's merged production source did not change `src/worker/index.js` or `src/worker/scheduled-handler.js`. Both files have identical blob SHAs at base `f4f6719fb15ebfd9c4d15e1353ac0fafb660d401` and merge commit `653619df738126b384a022aef9a789383d0c9a3a`: index `6b85dcf88dc158bbb9a9a9c140d413e5cb00e587`; scheduled handler `42a70b96358ff7877114be1e54c4355d2bdd8fe9`.
- Inspected offline CPU artifact from profile run `51861183978`, artifact ID `17877443505`, ZIP SHA-256 `6a819316191bea7a9c0a50ced4e50a7a0f5e743443920fb94bd9a340a6cc5118`; 40 profiles.
- Scheduled test profiles are dominated by Node/test-runner internals. The only sampled application function in one scheduled test was `recordScheduledError` on an error-path test (2.19 ms cumulative); other scheduled tests did not sample an application hotspot.
- The warmed launcher benchmark ran 250 warm-ups plus 2,000 measured iterations. Offline Node process CPU averages: production-default fake-D1/fake-Workflow path **5.58 µs/call**, preflight-only **2.45 µs/call**, launch without preflight **4.26 µs/call**. In the profile, `createScheduledWorkflowPayload` accounts for 10.73 ms cumulative across 2,250 calls (about 4.8 µs/call), not 10.73 ms per invocation. These figures are Node/fake-binding timings, not Cloudflare CPU evidence.
- Conclusion: no expensive JavaScript Cron function has been proven. The existing offline benchmark misses cold module evaluation/first invocation and does not emulate Cloudflare's Workflow RPC. Cold isolate/module startup and platform Workflow-binding overhead remain hypotheses only.

### Diagnostic candidate
- Draft PR #1368: https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1368
- Branch `diagnostic/rusty-cron-cold-start-cpu-20261226`, base `653619df738126b384a022aef9a789383d0c9a3a`, exact head `3d3513d14ecd9da884dbc407157480286bc4aae1`.
- Adds a fresh-process offline benchmark for module import plus the first Workflow-backed scheduled invocation, using only a production-shaped in-memory D1 record and an in-memory Workflow stub; adds a subprocess regression test and three cold-start profiles to the existing offline CPU workflow.
- No production runtime module, Cron, binding, Workflow, D1, model, secret, quota, or public-action setting changes. Exact-SHA CI/profile runs have **not yet been observed**; PR remains DRAFT / unmerged.

### Safety and next step
- Production Worker remains version `323b61e1-5162-49e5-ae5f-0e38553e2e1b` at 100% traffic; Cron unchanged. No restart, manual heartbeat, deployment, D1 write/migration, live test, or public action occurred.
- The two uncertain replies remain quarantined and non-retryable. Do not resubmit.
- Next evidence: the next genuine natural 00:15 scheduled invocation. Compare its CPU with the 23:15 and 23:45 invocations. Do not infer a fix or change production until cold-start profiling and repeat natural samples establish a specific cause.
- Owner instruction in this session explicitly prohibited deployment; no deployment is authorised by this investigation checkpoint.

**event_at:** 2026-12-25T23:45:48.645Z. **recorded_at:** 2026-12-26T00:07:25Z.

---

## 2026-12-25T23:06:05Z — RELEASED: controlled PR #1366 promotion independently read back

- Controlled production release workflow #51861468985 completed SUCCESS at 23:05:48Z. All 34 release steps passed; no failed steps.
- Exact source merge commit: `653619df738126b384a022aef9a789383d0c9a3a`; merged candidate head: `4726175e3f9dfd4eff73573f60a160035aedc899`.
- Production Worker version: `323b61e1-5162-49e5-ae5f-0e38553e2e1b`; deployment ID: `d935a9d5-dd5c-4e43-b648-bbb053d0c569`; Cloudflare independent readback confirms **100% traffic**.
- Deployed Worker `index.js` SHA-256 independently verified by the release workflow: `41eb3e05ba4f47494d46303540da5d84b534e39cecfda66306453377cf56aae6`. Source artifact ZIP SHA-256 `28f9dde53453a855f286fec22d296f7d43f1b663f897f61825e4fda33ac58`; deployable bundle tar SHA-256 `539aaf520408ffd30ebd1dfcfe1e728f34e8d29bce486a11692d180733bc227e`.
- Production bindings read back: existing D1 `rusty-balls-v1-live`, AI, existing Workflow binding `RUSTY_RESEARCH_WORKFLOW`, `RUSTY_WORKFLOW_REQUIRED=true`, `RUSTY_LIVE_TEST_MODE=false`, `RUSTY_PUBLIC_ACTIONS_ENABLED=true`. Moltbook and PostHog keys remain secret bindings; no secret values read or exposed.
- Existing Workflow resource reused unchanged: `rusty-research-workflow`, ID `1d58ffe8-1579-4833-a57d-19ac3c3337d8`, class `RustyResearchWorkflow`.
- Production Cron independently read back unchanged: `15,45 * * * *`. No D1 migration or D1 write occurred. Cloudflare Free plan/usage model and £0 constraints unchanged.
- CPU acceptance implementation is strictly <10 ms for p95 and maximum; latest pre-release natural 22:45 CPU 3.727 ms; post-v419 13-sample max 9.281 ms. The older 48-hour 11.42 ms observation is legacy baseline-only, not post-activation acceptance evidence.
- **Release state: RELEASED. Operational acceptance remains PENDING** until the next natural scheduled heartbeat and its exact CPU, Workflow, notification, public rendered and green Verified evidence are independently reviewed. Do not manually trigger, replay, restart or pause anything.
- Next natural heartbeat: 23:15Z. Review at 23:30Z per the established timetable. Keep unresolved visible-unverified notification replies quarantined; do not resubmit.

## 2026-12-25T23:04:11Z — PR #1366 merged; controlled release is running

- PR #1366 merged at `2026-12-25T23:03:31Z` from exact tested head `4726175e3f9dfd4eff73573f60a160035aedc899` as merge commit `653619df738126b384a022aef9a789383d0c9a3a`. Runtime branch `rusty-production-release-20261211` now points to that merge commit.
- Merge-SHA first-pass writing regression #51861468960 passed. Merge-SHA Source CI #51861468983 is in progress. Controlled production release workflow #51861468985 has started; its stale-promotion guard passed and its release-owned offline CPU profile is running.
- Production remains Worker v419 at 100% until Cloudflare independently confirms promotion. No deployment is claimed yet.
- Last read-only reserve snapshot (23:02Z): AI 2,507.948 neurons; Worker requests 138; D1 reads 3,159,127 / writes 11,818; 10 databases; total D1 storage 133,550,080 bytes; largest DB 119,910,400 bytes. Protected working limits: AI 6,821; requests 75,000; D1 reads 3,750,000; D1 writes 75,000.
- Workflow preflight evidence: one active Rusty Workflow resource; retired diagnostics resource is deleted; zero active/unknown instances; 46 current-day natural instances; 13 errored historical instances independently matched the exact allowlist. Projected steps 2,352 / 2,400 working limit (48 headroom). Per-instance subrequests 50/50; no spare headroom.
- CPU: latest natural 22:45 sample 3.727 ms; post-v419 13-sample max 9.281 ms. The 48-hour legacy history contains a prior 11.42 ms maximum, but is explicitly baseline-only before Workflow activation; owner-approved acceptance is strictly <10 ms.
- Release workflow must complete exact merge-SHA Source CI, Free/D1 reserve checks, safe 90-second Cron gap, zero active/unknown Workflow instances, exact immutable artifact/proof, no D1 write/migration, existing Workflow and bindings, unchanged Cron, exact bundle hash, 100% traffic and independent Cloudflare readback. Do not interrupt or manually deploy.
- Next review: watch run #51861468985 and its exact merge-SHA gates. If any gate fails, keep v419 live and repair forward only.

## 2026-12-25T23:01:27Z — exact-head correction after CPU-threshold regression test failure

- Source CI #51860997663 on prior candidate SHA `34a191d5824652a047a58054efd780b711dc97bd` found one stale assertion in `tests/unit/cloudflare-free-reserve.test.js`: it still expected 5 ms per-step p95 to fail. The implementation already used the owner-approved 10 ms threshold; the test expectation was outdated.
- Corrected that test to prove 9 ms per-step p95/max passes. The existing individual-step test continues to reject 10 ms.
- PR #1366 current exact head is now `4726175e3f9dfd4eff73573f60a160035aedc899`, base `f4f6719fb15ebfd9c4d15e1353ac0fafb660d401`, OPEN / DRAFT / NOT MERGED. Fresh exact-head Source CI #51861184043, first-pass writing #51861183946 and offline CPU profile #51861183978 were queued at 23:01:08Z; fast PR feedback has not yet appeared. No result from the prior SHA transfers.
- Production remains v419 at 100%; 22:45 exact CPU 3.727 ms; no production change. Keep the candidate draft until all exact-head gates pass.

## 2026-12-25T23:00:23Z — 22:45 Profile B reviewed; single candidate updated; CPU policy aligned

- Natural heartbeat `rusty-online-20261225224500000`, Profile B, completed 24 Workflow steps from 22:45:48.184Z to 22:46:14.767Z. Cloudflare instance status complete, success=true, no step execution errors. Logical heartbeat is `completed-with-holds`, not PASS.
- Exact scheduled Worker CPU: **3.727 ms** (3,727 µs) at 22:45:46Z, status success. Worker `rusty-moltbook-live` v419 remains at 100% traffic; version `63d187b1-0828-422c-b91c-9bcadb679804`; deployment `af13bcd5-e338-4383-bd68-d35d67534458`; Cron `15,45 * * * *` unchanged.
- Five reply notifications persisted. Inbox cursor advanced safely and indicates more pages remain. One notification-comment scan returned no eligible comment; notification reply selection was empty. No new public writes.
- Two earlier accepted notification replies were recovered GET-only. Both are visible-unverified; neither has a rendered green Verified badge. Both remain deferred/uncertain and non-retryable. Do not resubmit.
- Public profile remains verified; existing posts show green badges. No new original post was due in Profile B. Research/discovery completed four protected source steps. Free-tier account reserve snapshot was last observed at 22:03Z; a fresh 22:45 account-wide reserve reading is NOT AVAILABLE.
- Owner CPU decision at 22:59:08Z: strictly below 10 ms is the acceptance ceiling for scheduled Cron p95 and maximum and complete unsampled Workflow per-step p95 and maximum. The prior internal 5 ms p95 working target is superseded. Cloudflare Free plan/settings/quotas are unchanged.
- PR #1366 remains the sole runtime candidate, OPEN / DRAFT / NOT MERGED, base `f4f6719fb15ebfd9c4d15e1353ac0fafb660d401`, new exact head `34a191d5824652a047a58054efd780b711dc97bd`. It contains the existing notification inference/reservation-accounting and idempotent D1-deferral fixes plus the CPU-threshold alignment in the release-reserve script and regression tests. Exact-head Source CI #51860997663, fast feedback #51860997645, first-pass writing #51860997646 and offline CPU profile #51860997632 were triggered at 22:59:39Z; first-pass writing passed, the other three were running at 23:00:23Z.
- Production has not changed. No D1 write/migration, Worker/Workflow/Cron change, model/secret/plan/quota change, public submission, synthetic heartbeat, replay, restart, pause or paid service.
- Next: verify all four checks on exact SHA `34a191d5824652a047a58054efd780b711dc97bd`; if all pass, review exact merge-SHA checks and use only the controlled `.github/workflows/deploy-live-release.yml` path. Release preflight must independently pass exact artifact, Free/D1 reserves, zero active/unknown Workflow instances, safe Cron gap, existing Workflow/bindings, unchanged Cron, no D1 write/migration, exact deployed bundle and 100% traffic. Do not bypass any gate.

## 2026-12-25T22:19:00Z — scheduled CPU tail comparison across three natural slots

- Read-only Workers Observability confirms three natural `rusty-moltbook-live` scheduled invocations, all entrypoint `default`, outcome `ok`: 16:45 Profile B = 9.281 ms exact / 9 ms rounded / 1,402 ms wall; 21:15 Profile A = 7.036 ms exact / 7 ms rounded / 1,340 ms wall; 22:15 Profile A = 4.161 ms exact / 4 ms rounded / 959 ms wall.
- These are intermittent successful invocations, not a persistent profile-specific or failing scheduled path. Wall time is asynchronous elapsed time, not CPU time. Current trace data does not provide actionable per-span names/durations.
- Do not remove D1 operation-mode preflight or bypass Workflow creation. No production code defect is established.
- The 13-point post-v419 sample has median 4.161 ms, nearest-rank p95 9.281 ms, Type-7 p95 7.934 ms and max 9.281 ms. Both p95 estimators remain above the <5 ms target; max <10 ms passes. Continue natural samples; do not treat 13 observations as a robust long-run tail estimate.
- PR #1366 remains OPEN / DRAFT at exact head `3a2f523ad4ecc2f0367a88eb54cbcbf0d56522b8`; all four exact-head checks pass. No merge/deploy.

## 2026-12-25T22:18:30Z — exact 22:15 Cron CPU value and 13-sample statistics

- The dedicated Cloudflare `workersInvocationsScheduled` dataset now returns the 22:15 scheduled invocation at **4,161 µs (4.161 ms)**, 22:15:46Z, status success. Workers Observability's 4 ms / 959 ms log was rounded.
- The 13 post-v419 Cron samples from 16:15 through 22:15 UTC are: 5.348, 9.281, 4.136, 5.893, 5.863, 4.144, 3.257, 3.847, 4.551, 4.085, 7.036, 4.160, 4.161 ms.
- Median 4.161 ms; max 9.281 ms; nearest-rank p95 9.281 ms (13-point sample selects the maximum); linear-interpolated Type-7 p95 7.934 ms. Eight of 13 samples are below 5 ms; five exceed 5 ms. The <5 ms p95 target therefore remains unmet under either common estimator; max <10 ms passes.
- Keep this 13-point post-v419 window separate from the 96-point 48-hour baseline, which includes pre-v419 history. Use a consistent, explicitly stated percentile convention and collect more natural samples before drawing a stronger conclusion.
- No production code hotspot is proven. PR #1366 remains OPEN / DRAFT at exact head `3a2f523ad4ecc2f0367a88eb54cbcbf0d56522b8`; all four exact-head gates pass. No merge or deployment.

## 2026-12-25T22:18:00Z — exact-head validation complete; release still held

- PR #1366 exact head `3a2f523ad4ecc2f0367a88eb54cbcbf0d56522b8` remains OPEN / DRAFT / NOT MERGED.
- All four exact-head checks now pass: Source CI `51856101729`; fast feedback `51856101679`; first-pass writing `51856101645`; offline CPU profile `51856101661`.
- Source CI candidate artifact ID `17875708047`, 2,616,475 bytes, SHA-256 `cea3c02d56e82a4dd7c5a88f5a0e344411d0dd37b3ee560f4d13bc9dce012544`, expires 24 January 2027 22:16 UTC.
- Offline CPU artifact ID `17875382776`, SHA-256 `9e6a5d83c03379413be5efff29458e89136ab11ee8ddfdc997c1633547a24d4d`; 40 profiles and the new deterministic scheduled-launch benchmark. Exact phase results and interpretation are in the preceding CPU trace entry.
- No production runtime module changed in the CPU investigation; no production Worker, D1, Workflow, Cron, model, secret or public-action setting was changed. PR remains draft because the post-v419 scheduled CPU p95 gate has not been satisfied and the controlled release preflight has not been run for this candidate.
- Next: keep collecting genuine natural scheduled CPU samples, check whether Cloudflare publishes an exact microsecond value for the 22:15 Cron invocation, and do not merge/deploy until the CPU acceptance gate and controlled release safety gates independently pass.

## 2026-12-25T22:17:30Z — scheduled Cron CPU investigation and offline launch-path benchmark

- Production remains Worker `rusty-moltbook-live` v419 at 100% traffic; version `63d187b1-0828-422c-b91c-9bcadb679804`; deployment `af13bcd5-e338-4383-bd68-d35d67534458`; Cron `15,45 * * * *`; Gemma 4 26B unchanged. No production mutation occurred during this investigation.
- Post-v419 scheduled CPU sample set currently contains 12 exact microsecond values from 16:15–21:45 UTC. The previously recorded nearest-rank p95/max is 9.281 ms; the <5 ms p95 target remains unmet on this small sample, while max <10 ms passes. Do not confuse Workflow CPU/wall with scheduled Cron CPU.
- Natural 22:15 scheduled Worker invocation: Workers Observability reports outcome=ok, rounded CPU 4 ms, wall 959 ms, request ID `684abebe0b623d44f7744d9960e016bc`, trace ID `3ae1dc5472fd78870117e1c7a6665575`. Separate Workflow `rusty-online-20261225221500000` completed successfully, 31 steps, at 22:16:48.440Z. Its Workflow CPU is not part of the scheduled Cron sample.
- Recovered earlier PR #1366 offline CPU artifact ID `17857474192`, SHA-256 `fae60efff5777ec0ce3d9a08631c12fea8ad3baf455fe139606e0e3f0ef84239`: 39 profiles; scheduled profiles showed no sustained Rusty application hotspot. The original scheduled tests had disabled production-default D1 preflight.
- Added an offline-only regression test using fake D1 and a stub Workflow binding, plus `scripts/benchmark-scheduled-launcher.mjs` and an offline CPU workflow step. These changes do not modify production runtime modules and make no network, live D1, Workers AI or Moltbook calls.
- PR #1366 remains the sole candidate, OPEN / DRAFT, exact head `3a2f523ad4ecc2f0367a88eb54cbcbf0d56522b8`, base `f4f6719fb15ebfd9c4d15e1353ac0fafb660d401). Exact-head offline CPU profile run `51856101661` PASS; first-pass writing run `51856101645` PASS; Source CI `51856101729` and fast feedback `51856101679` were still in progress at checkpoint. No merge/deploy.
- New offline profile artifact ID `17875382776`, SHA-256 `9e6a5d83c03379413be5efff29458e89136ab11ee8ddfdc997c1633547a24d4d`, 40 profiles. The dedicated launch benchmark measured 2,000 iterations after 250 warm-ups using fake bindings: preflight-only 2.45 µs process CPU/call; launch without preflight 4.26 µs/call; production-default launch with fake-D1 preflight 5.58 µs/call. These are local Node figures, not Cloudflare CPU. Profile sampling totals include createScheduledWorkflowPayload 4.3 ms, readOperationModePreflight 1.1 ms, scheduled 1.1 ms and scheduledWorkflowResult 1.1 ms across the benchmark; no multi-millisecond production hotspot is established.
- Next: verify the final exact-head Source CI and fast-feedback results; continue collecting only genuine natural :15/:45 scheduled CPU samples; inspect precise CPU if Cloudflare publishes it. Do not optimise, merge or deploy without a reproducible code-level hotspot and measured benefit. Keep the one candidate; no parallel PR.

## 2026-12-25T16:06:41Z — PR #1366 hardened; release remains held

- Canonical PR #1366 is OPEN / DRAFT at exact head 8391f3d682cb5c6b24480639895125bc239d1341. The latest commit adds fail-closed quota-lock read/persistence accounting and two regression tests. Exact-head Source CI, fast feedback, first-pass writing and offline CPU profile all pass. Offline verification is N/A under the documented path filter; Source CI full offline suite covers the affected tests.
- PR #1367 is closed unmerged; its four source/test file blob SHAs match PR #1366 exactly. Its original branch is preserved at exact SHA 82b6d63c42d18656030e5aecb38da142fc829e2c in RECYCLE-BIN.md. PR #1366 is the sole active candidate.
- PR #1366 was briefly marked ready at 16:04:39Z and returned to DRAFT at 16:05:41Z because the 15:45 public reply remains visible-unverified. Do not mark ready, merge or release before the scheduled 16:17:57.708Z recovery and a clean idle preflight.
- Worker v417 remains at 100%; PR #1364 is source-merged but not deployed. No production change.

## 2026-12-25T16:05:18Z — canonical PR #1366 updated; v418 promotion still safely held

- Production remains Worker v417 at 100%; version `d131cf49-bc7f-4933-9cda-db17798b427f`, deployment `525b38a5-4838-44bf-8017-784676d83ec0`, bundle SHA-256 `2b1653d9f1484c1e9900537cced339d43323a2a8aae82f4669f0d092172603c1`. PR #1364 merge `f4f6719fb15ebfd9c4d15e1353ac0fafb660d401` is source-merged but not deployed; release run #51809172783 stopped safely at the active-Workflow idle gate before upload/staging/traffic shift.
- 15:45 Profile B instance `rusty-online-20261225154500000` completed at 15:48:01.688Z: 33 steps, success=true, no Workflow error, logical status completed-with-holds. 7/7 discovery requests, 3/3 thread reads; three discussion drafts repaired/accepted, one candidate deferred; five notifications processed and cursor committed.
- One notification reply was submitted but remains visible-unverified/quarantined: remote ID `3ca90dd9-a901-4d0e-b7bb-e5a9a7dd8b24`, challenge-solution-failed-local-checks after four attempts, verified=false, no green badge. Older remote ID `1f8a1bae-6917-4df1-896c-e9f869fb6db0` also remains visible-unverified. Neither may be resubmitted. Active-run lease expires 16:17:32.148Z; GET-only recovery alarm 16:17:57.708Z.
- Workers Observability for exact heartbeat/service returned 3 info events, 0 error events, 821ms workflow CPU, 133,263ms wall time, 67 RPC calls. No RST-WDG-006 event found 15:45–16:00; separate watchdog sample NOT AVAILABLE.
- PR #1366 is the sole canonical follow-up, OPEN/DRAFT/NOT READY, exact head `8391f3d682cb5c6b24480639895125bc239d1341`, base f4f. Source CI, fast feedback, first-pass writing and offline CPU profile pass on this exact head; separate offline verification is N/A under its path filter and covered by Source CI. PR #1367 closed unmerged duplicate; exact source archived.
- 16:00 heartbeat review and 17-department scorecard are saved in Notion: 4 PASS, 6 PARTIAL, 2 PENDING, 4 NOT DUE, 1 NOT AVAILABLE. Full ten-section report: https://app.notion.com/p/44181affb0fd81c8a25ac7bdcf73babd?pvs=204.
- Next natural slot 16:15 Profile A; review 16:30. The pending lease/recovery may defer it. Do not manually trigger/replay, resubmit, restart, pause, roll back, merge or deploy. After lease/recovery clears and no active Workflow remains, rerun only failed job #51809172783 through the controlled release workflow; it must recheck safe idle.
- Shared 50/day published comment/reply pool across both profiles, no notification-only sub-cap; maximum three public actions per heartbeat; 21-second spacing; Gemma 4 26B; £0/Cloudflare Free only. No D1 write/migration or production mutation.

---

## 2026-12-25T16:01:34Z — 15:45 heartbeat reviewed; public verification and release remain held

- Production remains Worker v417 at 100%: version d131cf49-bc7f-4933-9cda-db17798b427f; deployment 525b38a5-4838-44bf-8017-784676d83ec0. PR #1364 merge f4f6719 was not deployed; release run #51809172783 failed safely at the active-Workflow gate before upload/staging/traffic shift.
- 15:45 Profile B instance rusty-online-20261225154500000 completed at 15:48:01.688Z: 33 steps, success=true, no Workflow error; logical status completed-with-holds. Seven discovery requests and three thread reads used; three discussion drafts repaired/accepted, one candidate deferred; five notifications persisted and cursor checkpoint committed.
- One notification reply was submitted and is visible-unverified; no green Verified badge. New remote ID 3ca90dd9-a901-4d0e-b7bb-e5a9a7dd8b24; older uncertain ID 1f8a1bae-6917-4df1-896c-e9f869fb6db0. Neither may be resubmitted. Readback recovery 16:17:57.708Z; active-run lease expires 16:17:32.148Z.
- PR #1366 remains the single open draft candidate at exact head 8c2dc18a0303f3e632a596e031c9879b8173e744. Four GitHub Actions checks pass; offline verification regression is N/A by path filter and covered by Source CI. Separate Cloudflare Workers and Pages check suite is queued but is not one of the five repository release gates.
- Full ten-section report and 17-department scorecard: https://app.notion.com/p/44181affb0fd81c8a25ac7bdcf73babd?pvs=204. Control Board and Timetable updated at 16:00.
- Next natural slot: 16:15 Profile A; review 16:30. The pending lease may defer the 16:15 slot. No manual heartbeat/replay, public test, restart, pause, rollback, D1 write/migration, model/secret/quota/plan change or paid service.

---

## 2026-12-25T15:52:00Z — live release and follow-up status

- Production remains Worker v417 at 100%: version d131cf49-bc7f-4933-9cda-db17798b427f; deployment 525b38a5-4838-44bf-8017-784676d83ec0; bundle SHA-256 2b1653d9f1484c1e9900537cced339d43323a2a8aae82f4669f0d092172603c1. PR #1364 merge f4f6719 was not deployed: release run #51809172783 failed before staging because the natural 15:45 Workflow instance was active.
- The 15:45 Profile B instance rusty-online-20261225154500000 completed successfully at 15:48:01Z, 33 steps, no Workflow error. Current inventory: 0 active, 13 historical errored (all exact allowlist), 94 complete.
- PR #1366 is draft/open at exact head 8c2dc18a0303f3e632a596e031c9879b8173e744, based on f4f6719. Source CI, fast feedback, first-pass writing and offline CPU profile pass; Cloudflare Workers and Pages check suite is pending. Do not merge until 16:00 heartbeat review is complete and all required checks are resolved.
- The three-total-inference cap from PR #1364 is merged in source but not yet live. PR #1366 refines accurate accounting for pre-inference reservation denials and idempotent D1 deferral writes without relaxing the cap. The public shared 50/day comment/reply cap is unchanged.
- Next scheduled review: 16:00 UTC for the genuine 15:45 Profile B heartbeat. No manual heartbeat/replay, public test, Worker pause/restart, rollback, D1 write/migration, model/secret/quota/plan change or paid service.

---

## Current checkpoint — 2026-12-25T15:45:23Z

- Production Worker `rusty-moltbook-live` v417 at 100%; version `d131cf49-bc7f-4933-9cda-db17798b427f`, deployment `525b38a5-4838-44bf-8017-784676d83ec0`, merge `d79666029c637dccac22a75292409deb990910f0`. Controlled release run `51807358047` SUCCESS. Cron remains `15,45 * * * *`; existing Workflow resource reused; no D1 migration or row write.
- PR #1363 released the shared 50/day published comment/reply allowance across both profiles with no notification-only publishing sub-cap. Max three public actions per heartbeat, 21-second spacing, 25/25 profile pacing with spillover, and Gemma 4 26B remain.
- Follow-up PR #1364 is the sole open candidate, draft, exact head `7bcf49516e57d774590e00855f8290305cf293d4`. All five exact-head gates PASS (Source CI, fast feedback, first-pass writing, offline CPU profile, offline verification). It corrects per-notification AI accounting to three total inferences/day (initial + up to two repairs), conservatively counting unknown repair progress and usage settlement. Do not merge until the first natural v417 heartbeat is reviewed at 16:00 UTC.
- PR #1361/#1362 and duplicate #1365 are closed; exact archive refs exist and original branches remain untouched. PR #1363 is merged; its tested head and post-merge follow-up tip are archived separately.
- Release reserve caveats: 10/10 D1 database slots used (no spare DB slot); per-instance subrequests 50/50 (no spare headroom); 48-hour scheduled-Cron CPU p95 baseline 10.622ms vs preferred 5ms and Free 10ms threshold, baseline-only/non-blocking. Worker invocation CPU p95 726.564ms/max 806.805ms; Workflow-step CPU sample unavailable. Monitor natural heartbeats only.
- Next natural heartbeat is 15:45 UTC Profile B; review at 16:00 using current UTC, Notion Control Board, Notion Timetable, then exact Workflow and Workers Observability evidence and rendered public readback. No manual heartbeat, replay, public test, restart, pause or rollback.

## 2026-12-25T15:41:01Z — PR #1364 notification inference-attempt correction

- Production is Worker v417 at 100%, version d131cf49-bc7f-4933-9cda-db17798b427f, deployment 525b38a5-4838-44bf-8017-784676d83ec0, deployed bundle SHA-256 2b1653d9f1484c1e9900537cced339d43323a2a8aae82f4669f0d092172603c1. Cron unchanged at 15,45 * * * *; existing Workflow resource reused; no D1 migration/write.
- A potential defect in merged PR #1363 means internal repair inferences were not all counted against the per-notification daily cap. This could allow more than three total AI inferences for one notification across later natural heartbeats; no actual overrun is evidenced. The shared 50/day public comment/reply cap remains correct.
- Follow-up PR #1364 is draft/open, exact head 178736add4ac6f8c101a5cd5da0393f3fb03288d, based on deployed merge d79666029c637dccac22a75292409deb990910f0. It counts initial plus internal repairs and caps at three total per notification per UTC day. It conservatively counts usage-settlement failures while leaving proven pre-inference D1 reservation failures at zero.
- Exact-head gates: first-pass writing #51808541006 PASS; offline verification #51808541023 PASS; Source CI #51808541008 running; fast feedback #51808541010 running; offline CPU profile #51808541056 running. Keep PR draft until all five pass.
- Next natural heartbeat: 15:45 UTC Profile B; review 16:00 UTC. Observe only genuine scheduled work; no manual heartbeat, replay, public test, restart, pause, rollback or redeploy.

---
## 2026-12-25T15:35:04Z — consolidated comment-flow release deployed; natural acceptance pending

- **Production:** Worker `rusty-moltbook-live` v417 at 100% traffic. Version `d131cf49-bc7f-4933-9cda-db17798b427f`; deployment `525b38a5-4838-44bf-8017-784676d83ec0`, created `2026-12-25T15:32:02.767833Z`; source/merge commit `d79666029c637dccac22a75292409deb990910f0`; deployed index.js SHA-256 `2b1653d9f1484c1e9900537cced339d43323a2a8aae82f4669f0d092172603c1`.
- **Release evidence:** PR #1363 merged from tested head `d91049e2e38b4b4852284ad4ae1cdf39abd63cea`. Five exact-head gates passed; immutable offline proof pinned the exact head; merged-SHA Source CI and first-pass writing passed; controlled release #51807358047 succeeded at 15:32:08Z. Existing `rusty-research-workflow` resource/binding reused and verified; DB/AI/secret bindings, standard usage model, public-actions-enabled, live-test=false and Cron `15,45 * * * *` verified unchanged. No D1 migration/write.
- **Owner policy now live:** 50 combined published comments/replies per API key per UTC day across both profiles; no notification-only publishing sub-cap. 25/25 is pacing with spillover, not a hard profile cap. Maximum three public actions per heartbeat, 21-second spacing. One notification AI draft per natural heartbeat with up to two repairs; drafting/repair attempts do not consume the 50 public-action allowance. Gemma 4 26B unchanged.
- **14:45 Profile B:** `rusty-online-20261225144500000`, 30 Workflow steps, zero Workflow execution errors; business status completed-with-holds. Five notifications persisted, inbox cursor held, three discussion drafts (one first-pass, two repaired), one notification draft queued, zero new public writes, prior reply visible-unverified, research stopped at protected step limit. Full report: https://app.notion.com/p/44181affb0fd81bea939f0dc2f0f0811.
- **15:15 Profile A pre-release baseline:** Workflow completed 31 steps without a Workflow execution error, but had holds: ten notifications persisted, one notification reply draft accepted/queued, one previously accepted public reply awaiting readback recovery, one scheduled post held for incomplete/unpunctuated draft, no new confirmed public writes. This run was before v417 deployment.
- **Historical Workflow errors:** Cloudflare showed 13 cumulative errored instances and 93 complete. All 13 errors predate v417; latest at 07:15. Breakdown: six duplicate work-unit completion; two settled-reservation-not-pending; two Profile B writes outside GET-only recovery; one completed-key list >45; one public-action reservation identity mismatch; one notification acknowledgement ordering failure. The 14:45 and 15:15 instances both completed at Cloudflare Workflow level.
- **Branches:** PR #1361 and #1362 closed unmerged as superseded; archive refs verified exact SHA 2/2, original refs retained. PR #1363 merged/deployed. No open runtime PRs.
- **Separate follow-up:** source branch `fix/20261225-consolidated-comment-flow` advanced after merge to `b36c8fb28e66f67fe2536c1df3e670171333f2b2` for notification inference-attempt accounting. This SHA is not in merge `d796660` or v417 and has no exact-head CI; unvalidated only. Do not merge or deploy it.
- **Resource caution:** last pre-heartbeat reserve snapshot (14:36:40Z) showed 10/10 D1 databases, 131,174,400 bytes D1 storage, 1,968,831 reads / 6,890 writes, Workers AI 1,546.44/10,000, Worker requests 87/100,000, projected Workflow steps 2,352/2,400 with 48 headroom. The 14:45 run then used 30 steps; no fresh post-heartbeat account-wide counter. Release reserve gates passed; avoid extra runs.
- **Next:** first natural post-v417 heartbeat is 15:45 UTC (Profile B); review at 16:00 UTC. Check comment backlog progress, cursor advancement, draft/repair outcomes, public rendered visibility/green Verified, CPU, Workflow errors and Free-tier headroom. No manual heartbeat, replay, challenge, public test, restart, pause, rollback or redeploy.
- Canva copy `DAHev1qgVdY` remains uncommitted and visually unverified; original master unchanged. Notion is the authoritative report.

---

## 2026-12-25T15:24:25Z — PR #1363 exact-head validation checkpoint

- Production remains Worker v415 at 100%; PR #1363 remains draft, unmerged and undeployed. No production configuration or D1 change occurred.
- Owner policy: one shared maximum of 50 published comments/replies per API key per UTC day across both profiles, no separate notification publishing sub-cap; 25/25 is fair pacing with spillover. Maximum three public actions per heartbeat and 21-second spacing remain.
- Current candidate branch fix/20261225-consolidated-comment-flow, exact head 62a3aff57757d08abd9e11fe7beb952398900719, base 8d9a31231f3acc08bd7811967826b615d12e7aa9. It sets the notification action ledger to shared 50/day, clears legacy notification-only holds and preserves the separate Workers AI inference reservation, Gemma 4 26B, public-only/idempotent actions and rendered green Verified requirements.
- Test corrections now prove: 15 previous notification replies do not block the 16th; notification and ordinary comments share all 50 parent slots; the 51st submission is rejected; legacy 15/day notification-only holds are cleared; and sequential public writes respect the 21-second gap.
- Exact-head gates #51806604305 Source CI, #51806604124 fast feedback, #51806604126 first-pass writing and #51806604311 offline CPU profile have been triggered and are queued/pending. Earlier-SHA results do not transfer.
- Next: wait for all exact-head gates, inspect failures, then verify immutable offline proof and reproducible build/configuration dry-runs. Next natural heartbeat review is 15:15 Profile A at 15:30 UTC; no manual heartbeat/replay.

---
## 2026-12-25T15:22:14Z — PR #1363 exact-head validation checkpoint

- Production remains Worker v415 at 100%; PR #1363 remains draft, unmerged and undeployed. No production configuration or D1 change occurred.
- Owner policy: one shared maximum of 50 published comments/replies per API key per UTC day across both profiles, no separate notification publishing sub-cap; 25/25 is fair pacing with spillover. Max three public actions per heartbeat and 21-second spacing remain.
- Current candidate branch fix/20261225-consolidated-comment-flow, exact head 7954b51c8c2bbd0526defd5c628bcb939a7f0d5b, base 8d9a31231f3acc08bd7811967826b615d12e7aa9. It sets the notification action ledger to the shared 50/day ceiling, clears legacy notification-only holds, and preserves separate Workers AI inference reservations, Gemma 4 26B, public-only/idempotent actions and rendered green Verified requirements.
- Candidate test corrections: D1 runtime proves 15 previous notification replies do not block the 16th; resource-ledger remaining after one committed shared action is 49; heartbeat-engine proves an old 15/day notification-only hold is cleared and the reply can proceed; heartbeat harness child ledger is 50. The temporary reintroduction of old 15/day expectations was corrected and recorded in DECISION-LOG.md.
- Exact-head gates: first-pass writing #51806323640 PASS; Source CI #51806323682 running; fast feedback #51806323641 running; offline CPU profile #51806323667 running. Earlier-SHA results do not transfer.
- Next: wait for all exact-head gates, inspect failures if any, then verify immutable offline proof and reproducible build/configuration dry-runs. Next natural heartbeat review is 15:15 Profile A at 15:30 UTC; no manual heartbeat/replay.

---
## 2026-12-25T15:16:54Z — PR #1363 policy correction committed; exact-head gates pending

- Production remains on the last independently confirmed Worker **v415 at 100%** (confirmed by Cloudflare deployment/timetable evidence in the 14:45 acceptance review). No production deployment or configuration change has occurred during this candidate work. The 15:15 natural Profile A wake is not yet reviewed; next planned read-only review is 15:30 UTC.
- 14:45 Profile B natural Workflow `rusty-online-20261225144500000` completed all 30 steps with no Workflow execution error, but logical heartbeat status was `completed-with-holds`, not PASS. Five notification replies were persisted; one first-pass notification draft was queued, not published. Three discussion candidates were evaluated; two needed and passed two repairs. An older public reply remained visible-unverified with no green Verified badge; do not resubmit it. Research stopped at the protected step limit and remained incomplete.
- Owner policy: **one shared maximum of 50 published comments/replies per API key per UTC day across both profiles; no separate 15/day notification publishing cap.** The 25/25 profile curve is fair pacing with spillover, not hard per-profile limits. Keep maximum three public actions per heartbeat and 21-second spacing. Draft/repair attempts do not consume public submission allowance.
- Production has not yet received this correction: the existing Worker still has the old 15/day notification action sub-cap until PR #1363 passes and is released. The separate Workers AI notification-drafting resource reservation remains protected and is not a Moltbook publishing limit. Live runtime continues one notification AI draft per natural heartbeat; Gemma 4 26B unchanged.
- PR #1363: `fix/20261225-consolidated-comment-flow`, base `8d9a31231f3acc08bd7811967826b615d12e7aa9`, current head `193df18d4d0ace3c16b40cd76ec97528eaeb0010`. Draft, open, mergeable; not merged or deployed. The candidate now sets the notification action bucket to the shared 50/day ceiling, clears legacy notification-only holds, reports 50, and includes tests for the full allowance and legacy-hold recovery. The heartbeat-engine test harness and resource-ledger fixtures now use the shared 50 limit.
- Candidate CI on exact head `193df18d4d0ace3c16b40cd76ec97528eaeb0010`: Source CI #51805709135 pending; first-pass writing #51805709136 queued; offline CPU profile #51805709133 queued; fast PR feedback #51805709218 queued. No result from an earlier SHA is transferable. Offline CPU run #51805533427 on prior code SHA `57a28f15b52c699b7cb470eac8d5569e770b5c3c` found one incorrect assertion (133/134 heartbeat-engine tests passed); the expected diagnostic has been corrected to the actual shared-parent-only result in the current head.
- Keep PR #1363 draft until all exact-head gates pass, including the exact-commit offline proof and reproducible dry-runs. Do not merge or deploy on the basis of partial checks. No production D1 writes/migrations, Worker restarts/pauses, Cron/model/secret changes, synthetic heartbeats, challenge replays, public test actions, paid services or plan changes.
- Next action: observe the exact-head CI results, repair only evidenced failures, keep the audit trail current, and review the 15:15 natural heartbeat at 15:30 UTC.

## 2026-12-25T14:36:40Z — v414 RELEASED; natural operational acceptance pending

- PR #1359 merged as source/release commit `8d9a31231f3acc08bd7811967826b615d12e7aa9`; tested head `0423955846b68e1acef016e8322815f3b5b92a02`, base `cd2bc7d11ffe64f7eb8fe3be0cb4da106eac30c8`.
- Controlled release #51800502439 SUCCESS at 14:36:40Z (34/34). Worker v414 at 100%; version `70ee1a8b-679c-46ad-941f-fcc5c8626492`; deployment `ba8b5b17-ffe3-4881-b7d1-c7161f2e18f2`; index.js SHA-256 `88e59bed5f5fe26fce5620af0708891b489290df5f22b548eccbb52b3205470b`.
- All five PR-head gates passed: Source CI 2,280; fast feedback 2,280; first-pass writing 106; offline verification; offline CPU profile. Merged-SHA Source CI and first-pass writing passed.
- Existing Workflow resource reused; bindings and standard usage model unchanged; Cron `15,45 * * * *`; Gemma 4 26B; no D1 migration or production row read/write.
- Cloudflare Free/D1 reserves passed: 10 D1 databases (zero extra DB headroom), 131,174,400 bytes storage, 1,968,831 daily reads / 6,890 writes; Workers AI 1,546.44/10,000 Neurons; Worker requests 87/100,000; projected Workflow steps 2,352 with 48 headroom.
- CPU baseline caution: 96 natural Cron samples, median 4.61 ms, p95 10.622 ms, max 11.42 ms. Targets not met, but baseline-only/non-blocking; no post-v414 samples.
- 14:15 pre-release v413 Profile A was FAIL/completed-with-holds: ten notifications persisted, one reply draft saved, four replies pending, research incomplete after four bounded steps, no new public writes; one older visible-unverified reply. No runtime/resource error.
- Full report/scorecard: [Notion — 14:15 UTC Profile A](https://app.notion.com/p/44181affb0fd81989497c14c6c678946?pvs=204).
- Next natural acceptance: **14:45 Profile B / 15:00 review**. No manual trigger/replay/restart/pause or public test action.

**recorded_at:** `2026-12-25T14:40:03Z`.

---

## 2026-12-25T11:43:22.708Z — v413 RELEASED; first natural operational acceptance pending

- Worker `rusty-moltbook-live` v413 at 100%; version `66cb03e8-ec59-49ad-b899-20547620a5b4`; deployment `3c9c906d-9f5c-4150-92ff-38bd0baf74a0`; exact source `cd2bc7d11ffe64f7eb8fe3be0cb4da106eac30c8`; deployed `index.js` SHA-256 `ce66d427c958f0f1f476d23a7abd5ff07f00a32ecd13b224b2bb1859cd3383ad`.
- PR #1357 merged; controlled release #51779149806 SUCCESS at 11:40:54Z. Exact merged-SHA Source CI: 2,403 tests + 11 release-validator tests passed, zero failures; first-pass writing 106 passed; offline CPU profile passed.
- Candidate adds content-free writing-draft outcome diagnostics only. No generation, prompt, editorial threshold, repair limit, model, cap, pacing, public-action, D1, Cron, binding or secret change.
- Cloudflare readback: 100% traffic, existing Workflow resource reused, D1/AI/secret binding names retained, Cron `15,45 * * * *` unchanged. Free/D1 reserve checks passed. No D1 migration or production row write.
- 10:45 Profile B (v409): Workflow completed, 5 notifications persisted, cursor held safely, 7/7 protected discovery, 3/3 thread reads, one reply draft queued but not published, zero new public comments/replies. One older reply remains visible-unverified and non-retryable; research stopped at step limit.
- 11:15 Profile A (v411): Workflow outcome `ok`, 65 RPC, 544 ms Workflow CPU / 84,098 ms wall. Three comment-draft warning events with provider invoked; root causes and public outcome NOT AVAILABLE. No Workflow exception or Cloudflare `resource-exhausted` event in trace. See [Notion report](https://app.notion.com/p/44181affb0fd8174bd27fcbd783b3e73).
- Next natural v413 acceptance: **11:45 Profile B / 12:00 review**. Do not claim operational success until Workflow/report agreement and rendered public readback are verified.
- No manual heartbeat, replay, restart, pause, challenge replay, synthetic activity or public test action. No open runtime PRs.

---

## 2026-12-25T09:39:00Z — v405 Profile B comment release deployed; natural acceptance pending

- Worker v405 is live at 100%: version `b324d1fc-b989-431f-b030-524cfca02782`; deployment `7041018c-9ffb-45ff-8b06-b68aa2f01743`; source `91efdeb8486b37d40aae8c0804a1dd17a4d9e123`; deployed bundle SHA-256 `15b537929e4329fc0863006181bbafcbf9d0ecb11b841deee0059423f881bcf0`.
- PR #1351 merged at 09:32:40Z as `0311f4ca32f176435c92635581d22422b1d25a4c`; PR #1352 merged at 09:37:06Z as `91efdeb8486b37d40aae8c0804a1dd17a4d9e123`. PR #1350 closed unmerged as a duplicate. No open PRs at 09:39 UTC.
- Shared comment/reply ceiling is 50/day per Moltbook API key across both profiles; 15/day notification-reply subcap; three comment actions per heartbeat; 21-second spacing; up to two accounted repairs after initial draft. Profile B comments/replies enabled; original posts and follows remain Profile A only.
- Exact merge-SHA Source CI #51764174206, first-pass writing #51764174259, offline CPU profile and controlled release #51764174161 all passed. Controlled release verified exact artifact, Cloudflare Free and D1 reserves, no D1 migration/write, idle guards, Workflow binding/resource, 100% traffic and unchanged Cron. Cloudflare live readback independently confirms v405 at 100%; Cron `15,45 * * * *` unchanged.
- Production D1, secrets, Gemma 4 26B, Worker usage model and Cloudflare plan unchanged. No paid services, manual heartbeat, synthetic activity, challenge replay or production D1 write.
- Three completed/duplicate branches archived at exact SHA (3/3 readback); original source branches retained.
- First natural Profile B acceptance after v405 is 09:45 UTC; review at 10:00 UTC. Do not claim operational success until the natural Workflow and anonymous rendered public readback are verified.
- Open issue: the 08:45 Profile B run completed only 4/7 protected discovery sources, with three slots unused. The exact 500 request could not be mapped to a source; investigate continuation/deferral. Official Moltbook skill confirms 50 comments/day per API key and 20-second cooldown, but does not state daily reset timezone; Rusty currently paces on UTC day and that reset boundary remains unverified.

Full release handover: [CURRENT-HANDOVER-2026-12-25-0939.md](CURRENT-HANDOVER-2026-12-25-0939.md).

**recorded_at:** `2026-12-25T09:39:00Z`.

---

## 2026-12-25T08:02:00Z — production RELEASED; post-deploy operational validation pending

- Worker v401 is live at 100% traffic: version 628af50b-9059-4b91-b130-4b70a247a86f; deployment 6a0f074a-bd0f-42f8-89a5-d23097b90fee; source commit 119f09bde1e74ea0020f99e967a463bd5c0166bb.
- Deployed index.js SHA-256 e2fe7b91377fa92cb0799433d44a5c153ef5725dceb4d73264f0fb74c5ac5c64 exactly matches the approved artifact. Cron 15,45 * * * * unchanged. Existing Workflow resource/binding verified. Production D1 unchanged.
- PR #1346 runtime fix and PR #1348 exact historical-error reconciliation both merged. PR #1347 and #1349 closed as duplicates; no open PRs remain in current search.
- Successful controlled release run #51751442058 passed exact source CI, first-pass writing, offline CPU profile, artifact/proof/reproducibility, D1 and Cloudflare Free reserves, idle guards, staging, Workflow resource/binding, exact bundle hash, 100% traffic and unchanged Cron.
- Account-wide reserve evidence: D1 reads 1,237,349/1,250,000; writes 3,808/25,000; 10 databases; storage 129,617,920 bytes; largest DB 115,978,240 bytes; Workers AI neurons 886.9247 with protected reserve 3,179; Worker requests 48/25,000; projected Workflow steps 2,352 with 48 headroom.
- CPU warning: scheduled p95 853.364 ms over 96 samples, median 4.816 ms, max 1,357.574 ms; 5 ms target not met but marked baseline-only/non-blocking. Post-activation CPU samples pending.
- Five heartbeats from 05:45–07:45 reviewed; three B completed with holds, two A failed, publicWrites=0. Six total Profile A v399 failures at 02:15–07:15 were exact pre-activation history; PR #1346 fixes the cause.
- Next natural check: 08:15 Profile A / review 08:30 UTC. Do not claim the runtime fix has passed live validation until that natural wake confirms no continuation error, duplicate action or cursor skip.

**recorded_at:** 2026-12-25T08:02:00Z.

---

## 2026-12-25T07:56:00Z — current verified position

- Five natural heartbeat slots from 05:45 through 07:45 UTC have been audited: three Profile B completed-with-holds, two Profile A failed with the same completed-work-unit TypeError. All five report publicWrites=0; no new public post/comment/reply was submitted.
- Each Profile B run processed five notification items, queued one first-pass accepted reply draft, used 7/7 discovery, 3/3 protected reads and 1/1 optional RSS; RSS remained incomplete and inbox cursor was held while more pages remained.
- Six exact current-day Profile A errors (02:15–07:15 UTC) now explain the Cloudflare Workflow inventory count. All are v399 Profile A binding instances with the same active Workflow work unit is already marked complete TypeError; the exact IDs, timestamps and step counts are in PR #1348.
- PR #1346 merged as 654fb1a370e2aaa8c2d1a3d84c586bb8f306a3f1, but is not deployed. Controlled release #51750442778 stopped safely at the exact historical Workflow-error count check (13 vs 7), before Worker upload/staging/promotion. D1 reserve sub-check passed; this was not a reported quota breach.
- Production remains Worker v399 at 100%: version 59c25ee6-370c-4c29-8c97-2ff80b6a6e01, deployment 06ffcb8a-082d-4283-ada5-c977c2ff4a5e. No production D1 write/migration, Worker upload, traffic change, public action or manual heartbeat.
- Single follow-up candidate PR #1348, exact head ab3f17e02bb1c1dbfc12554d5b7aebcda5a404ff; release verifier + regression tests + marker only. Corrected exact-head CI is running. PR #1347 is closed as an incomplete duplicate.
- Full report and 17-department scorecard: https://app.notion.com/p/44181affb0fd81f092eeffe1e674493b

**recorded_at:** 2026-12-25T07:56:00Z.

---

## 2026-12-25T06:18:42.346Z — current verified position

- Six natural heartbeat slots from 02:45 through 05:15 UTC have been audited. Three Profile A Workflows (03:15, 04:15, 05:15) failed with the same completed-work-unit TypeError; three Profile B Workflows completed (02:45, 03:45, 04:45).
- 04:45 Profile B and 05:15 Profile A had notification-inbox-read-failed; upstream status is unavailable. 05:15 also processed the same saved comment eight times after a failed thread read, consuming the internal notification allowance 10/10.
- All six public-action steps were readback-only with publicWrites=0. No new public POST was attempted or confirmed; existing accepted submissions remain uncertain/non-retryable without green Verified evidence.
- One consolidated candidate is open: [PR #1346](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1346), head b85e87d13d5bd5c058243a7c92baf87619ea4598, base production SHA 9847a8593fc58a39bab1b0b5ca43e314b42c2222. All five exact-head checks passed. The candidate fixes continuation identity and same-wake notification repetition, and relaxes only the comment editorial floor.
- Production is still Worker v399 at 100%, version 59c25ee6-370c-4c29-8c97-2ff80b6a6e01, deployment 06ffcb8a-082d-4283-ada5-c977c2ff4a5e. No merge/deploy, D1 migration/write, configuration or model change.
- Full ten-section report and 17-department scorecard: [Notion audit](https://app.notion.com/p/44181affb0fd81f092eeffe1e674493b?pvs=204).

**recorded_at:** 2026-12-25T06:18:42.346Z.

---

## 2026-12-25T01:33:46Z — Profile B discovery error reconciliation

The 22:45 Profile B run received Moltbook HTTP 403 `geo_blocked` from all seven protected discovery endpoints; zero discovery candidates were saved. A separate existing-candidate source read also returned 403 and created no public-action job. At 00:45, `posts:rising` returned HTTP 500 and its fallback was safely deferred because RSS had already consumed the independent `research-optional` lane (1/1); the other six sources ran and five candidates persisted. This is not Cloudflare quota exhaustion. No geo-block bypass, lane borrowing or blind retry was attempted.

The 01:45 Profile B heartbeat is the next natural check for source recovery and RSS/discovery cursor continuity.

**recorded_at:** `2026-12-25T01:33:46Z`.

---

## 2026-12-25T01:27:56Z — audit totals and v399 operational state

The complete window 2026-12-24 16:15 through 2026-12-25 01:15 contains 19 natural slots: 18 successful Workflow instances and one 22:45 Profile B failure (`reservation is not pending`). Eighteen D1 heartbeat reports were saved; all 18 have zero report-level errors and zero resource warnings. The failed 22:45 instance did not save a final heartbeat report.

The 22:45 notification reply was already accepted but uncertain, with a settled usage reservation. Its original notification expired at 2026-12-24 22:24:44.227 UTC; recovery at 22:45 was about 20m16s late. v399 now permits only an exact saved accepted/uncertain action to receive GET-only readback after the 72h/24h freshness window. Fresh expired replies remain excluded; no POST or challenge replay is permitted.

At 01:15, a new same-wake reply was submitted at 01:16:03.968 UTC and accepted at 01:16:04.552 UTC; it was visible but not green-Verified. The old scheduled-wake summary misclassified its POST+GET as readback-only. v399 now counts same-wake POST+GET once and prior-wake GET-only recovery as zero new attempts.

Writing-learning totals through 01:15: 57 outcomes, 40 repaired-pass and 17 rejected (discussion 34/12; notification replies 6/5). The one-sentence/4–25-word repair restriction is removed; subject-led length is now used without weakening editorial checks.

Production v399 is live at 100%: version `59c25ee6-370c-4c29-8c97-2ff80b6a6e01`, deployment `06ffcb8a-082d-4283-ada5-c977c2ff4a5e`, source `9847a8593fc58a39bab1b0b5ca43e314b42c2222`, bundle SHA-256 `7ab65097a36c392124537832ae35c1704c8bcfe3e62bf9e7b9a9668e833bd345`. Controlled release #51701071536 succeeded at 01:24:02 UTC. Cron, Gemma 4 26B, £0/Cloudflare Free settings, public caps, secrets and D1 schema remain unchanged; no production D1 write/migration.

Operational acceptance is pending the next natural heartbeats: 01:45 Profile B / 02:00 review, then 02:15 Profile A / 02:30 review. Do not manually trigger or replay activity. The first post-v397 natural CPU sample was 3.606ms at 01:15; keep the strict account-wide p95/max gate unchanged.

**event_at:** `2026-12-25T01:24:02Z`. **recorded_at:** `2026-12-25T01:27:56Z`.

---

## 2026-12-25T01:24:02Z — v399 consolidated recovery/accounting release live; acceptance pending

- Consolidated PR #1345 merged as `9847a8593fc58a39bab1b0b5ca43e314b42c2222`; duplicate #1344 closed as superseded. One controlled release #51701071536 SUCCESS at 01:24:02Z; 36 deployment steps passed.
- Production Worker v399, version `59c25ee6-370c-4c29-8c97-2ff80b6a6e01`, deployment `06ffcb8a-082d-4283-ada5-c977c2ff4a5e`, 100% traffic; bundle SHA-256 `7ab65097a36c392124537832ae35c1704c8bcfe3e62bf9e7b9a9668e833bd345`. Existing Workflow resource reused; Cron unchanged.
- The consolidated fix restores stale accepted actions only through GET-only readback with exact identity/freshness checks, and counts same-wake POST+GET as one new attempt; prior-wake GET does not consume a new attempt.
- Cloudflare Free/D1 reserve, no-migration/no-D1-write, natural idle, exact bundle, binding and Cron gates passed. No manual trigger/replay/restart, lease mutation, public retry or paid service.
- 01:15 Profile A was pre-v399 and reproduced the accounting bug; one submitted reply visible-unverified/non-retryable. D1 state after completion: activeRun=null, recoveryAlarm=null. 01:15 Cron CPU 3.606ms.
- Next natural v399 acceptance: 01:45 Profile B / 02:00 review. Verify GET-only recovery, unrelated eligible work, attempt/readback counts, RSS cursor `federal-reserve-press`, report aggregation, public Verified badge and Cron CPU.
- RST-CPU-20261225-001 remains OPEN; stable Workflow-backed CPU median 4.912ms / p95 10.622ms / max 10.981ms; first post-v399 CPU sample pending. Strict 5/10ms gate not enabled until repair-forward strategy is safe.
- Full handover: [CURRENT-HANDOVER-2026-12-25-0124.md](CURRENT-HANDOVER-2026-12-25-0124.md).

---

## 2026-12-25T01:22:36Z — consolidated fix merged; v397 still live

- Current handover: [CURRENT-HANDOVER-2026-12-25-0122.md](CURRENT-HANDOVER-2026-12-25-0122.md).
- PR #1345 squash-merged as `9847a8593fc58a39bab1b0b5ca43e314b42c2222`; exact-head Source CI 2,375/2,375, fast feedback, first-pass writing and offline CPU profile all passed.
- Controlled release run #51701071536 is in progress. Supersede-stale-promotion passed; offline CPU profile queued. Merge-SHA Source CI and first-pass writing reruns running. v397 remains live; no deployment claim.
- Consolidated fixes: bounded GET-only stale action recovery, same-wake/prior-wake attempt accounting, readbackOnlyRecovery mutual exclusion, subject-led comment repair length.
- 01:15 Profile A succeeded on v397. Cron CPU 3.606ms (1 request, 1 subrequest, 0 errors). One reply was submitted and remains visible-unverified; rendered green badge absent.
- 22:45 Profile B error was `reservation is not pending`; old action remains held pending post-release readback. No public retry or challenge replay.
- Next: 01:30 review, 01:45 Profile B. After deployment, verify natural Profile A recovery with zero new POST and no unrelated-work starvation.

---

## 2026-12-25T01:10:36Z — v397 live; stale public-action readback correction in PR #1344

- Current handover: [CURRENT-HANDOVER-2026-12-25-0110.md](CURRENT-HANDOVER-2026-12-25-0110.md).
- Production v397 remains at 100% traffic, Cron unchanged. Post-v397 natural acceptance is still pending.
- Heartbeat sweep 16:15–00:45 UTC: 17 successful Workflow instances and reports; 22:45 Profile B failed at the public-readback step with `reservation is not pending`, leaving no final report. The reservation idempotency fix is in v397 source; the stale held reason was missing from pending and due-job selectors.
- PR #1344 (sole runtime candidate), exact head `62a9ba4571966456ab202ffbfb6969198c35577d`, adds exact saved-intent/receipt/outcome matching for GET-only recovery. Exact-SHA Source CI, fast feedback, first-pass writing and offline CPU profile are pending/in progress. No production change.
- Four notification replies were accepted in the sweep; none has rendered green Verified evidence. Three challenge outcomes remain quarantined; no retries. Draft learning recorded 37 repaired-pass and 17 final rejected outcomes.
- Next natural: 01:15 Profile A / 01:30 review. Do not manually trigger, replay, restart, pause or mutate leases/D1.

---

## 2026-12-25T01:08:33Z — original four-part audit remediation confirmed deployed

The four original defects are all fixed in current v397: reservation settlement idempotency (#1313), accepted remote-ID action isolation (#1324), Workflow/report aggregation and redacted failure reports (#1313/#1327), and strict unexpired-lease failure reporting (#1330). The subsequent safe continuation and report corrections are also in production: #1335/#1339/#1340/#1342/#1343. These were rolled out through guarded v382–v397 promotions, not one atomic deployment; no original four-fix item remains unshipped. See [RUSTY-COMPLETION-REGISTER.md](RUSTY-COMPLETION-REGISTER.md) and [CURRENT-HANDOVER-2026-12-25-0105.md](CURRENT-HANDOVER-2026-12-25-0105.md).

---

## 2026-12-25T01:05:06Z — v397 live; corrected CPU activation baseline; acceptance pending

- Worker v397 at 100% traffic; exact source `38fa5d29a3351f3fb440b135c866fff47996a054`; deployment `d3f4302b-e445-47e3-903a-eb5655c76326`; bundle SHA-256 `68cd89395415efde691707b68fe0469f75f3c96299307a4a4d325eff9b4d2e05`; Cron unchanged.
- PR #1343 merged at 00:45:21Z; controlled release #51696312009 SUCCESS at 00:47:35Z, 36/36 steps. Readback-only recovery is separately counted, not a new per-wake public attempt. Exact-SHA Source CI, first-pass writing, fast feedback, offline CPU profile and release gates passed.
- Both 00:15 Profile A and 00:45 Profile B heartbeats predate v397. First post-v397 natural validation 01:15 Profile A / 01:30 review; next 01:45 Profile B / 02:00.
- Profile B RSS cursor is durably active: last scanned `bank-of-england-news`, next `federal-reserve-press`, protected subrequest lane exhausted. Resume at natural 01:45; no request was sent.
- Corrected stable Workflow-backed CPU boundary: Worker v340 deployment `3eda45da-f639-4e2d-9c10-801c3589af3c`, 100% at `2026-12-23T12:25:16.984113Z`. In the 48h window, 73/73 Cron slots after this boundary had Workflow instances and success; CPU median 4.912ms, p95 10.622ms, max 10.981ms. Pre-stable slots included 19 without Workflow instances and CPU up to 1,357.574ms.
- RST-CPU-20261225-001 remains OPEN. Five post-stable samples were >=10ms, but all Cron statuses succeeded and no CPU-limit error was recorded. Strict 5ms p95 / 10ms max gate remains disabled pending a safe repair-forward strategy; do not set `RUSTY_WORKFLOW_ACTIVATED_AT` yet because current baseline would fail it.
- RST-HB-20261225-005 CLOSED: legacy `heartbeat_state.lastRun` tracks lease-managed public-action completions, not every Workflow. No stuck lease.
- No new runtime fix justified by current CPU evidence; offline CPU profiles are not production CPU evidence. Do not infer CPU from Workflow duration.
- Full handover: [CURRENT-HANDOVER-2026-12-25-0105.md](CURRENT-HANDOVER-2026-12-25-0105.md).

---

## 2026-12-25T01:00:40Z — v397 live; post-release acceptance pending

- PR #1343 merged; exact release SHA `38fa5d29a3351f3fb440b135c866fff47996a054`; Worker v397/version `f072fa4c-f3d8-4409-8152-4e6d7c483c77`, deployment `d3f4302b-e445-47e3-903a-eb5655c76326`, 100% traffic. Release #51696312009 SUCCESS, 36/36 steps.
- 00:15 and 00:45 heartbeats are pre-v397. The 00:15 per-wake report omitted a nested readback-only event (0 attempts/0 visible); PR #1343 now surfaces visible-unverified/readback-only evidence without counting a new attempt.
- 00:45 Profile B: Workflow success/no runtime error; 7/7 discovery sources and 3/3 protected reads; RSS cursor durably retained with next feed `federal-reserve-press`; one reply draft held after its second/final quality rejection; 0 public writes. Resume RSS only on natural 01:45 Profile B.
- RST-HB-20261225-005 closed: legacy `heartbeat_state.lastRun` is a lease-managed public-action projection, not the global Workflow ledger. No active lease/alarm or running Workflow.
- RST-CPU-20261225-001 remains open. Exact first Workflow-enabled 100% deployment is v360 at `2026-12-23T22:25:17.944206Z`. Prior 49-sample Workflow-era Cron baseline p95 10.622 ms / max 10.939 ms; targets remain p95 <5 ms / max <10 ms. Do not enable strict CPU gate until outliers are investigated and performance is improved. 00:45 pre-v397 Cron CPU was 4 ms / 751 ms wall / outcome ok.
- Offline CPU profile (33 tests) is diagnostic only, not production CPU evidence. Avoid repeating broad Observability queries due high scanned-row/byte counts.
- Next natural acceptance: 01:15 Profile A / 01:30 review; 01:45 Profile B / 02:00 review. Full handover: [CURRENT-HANDOVER-2026-12-25-0100.md](CURRENT-HANDOVER-2026-12-25-0100.md).

---

## 2026-12-25T00:57:13Z — v397 released; natural operational acceptance pending

- PR #1343 merged at 00:45:21Z; exact tested head `9b84c5b76978ff7de873b0e8024c30be13fcaf07`; exact release commit `38fa5d29a3351f3fb440b135c866fff47996a054`.
- Controlled release #51696312009 SUCCESS at 00:47:35Z; 36/36 release steps passed. Exact-SHA Source CI, fast feedback, first-pass writing regression, offline CPU profile (33 profiles), stale-promotion guard passed.
- Worker v397/version `f072fa4c-f3d8-4409-8152-4e6d7c483c77`, deployment `d3f4302b-e445-47e3-903a-eb5655c76326`, 100% traffic; bundle SHA-256 `68cd89395415efde691707b68fe0469f75f3c96299307a4a4d325eff9b4d2e05`. Cron `15,45 * * * *` unchanged; existing Workflow resource/binding retained.
- PR #1343 separates readback-only recovery from new public attempts in per-wake reporting, preserving visible/unverified evidence and the green Verified requirement. No public-action safety, retry, challenge, model, cap, secret, Cron, D1 schema or production D1 write changed.
- Both 00:15 Profile A and 00:45 Profile B heartbeats ran before v397. First post-v397 validation: 01:15 Profile A / 01:30 review; second: 01:45 Profile B / 02:00 review.
- 00:45 Profile B completed successfully at Workflow level with no Workflow error; logical result completed-with-holds. Seven discovery sources, finalisation and 3/3 protected reads completed. The next RSS feed was deferred because its protected subrequest lane was exhausted; exact D1 readback confirmed a durable active cursor with next feed `federal-reserve-press`, last scanned `bank-of-england-news`. Resume at natural 01:45 Profile B.
- 00:15 Profile A contained a readback-only recovery for an older notification reply; it was visible in anonymous thread API but green Verified badge not confirmed. No retry. PR #1343 fixes the per-wake attempt classification; this pre-release heartbeat cannot validate the fix.
- RST-HB-20261225-005 (legacy `heartbeat_state.lastRun` projection) investigated and closed as expected: the singleton records lease-managed public-action completions, not all Workflow runs. `activeRun=null`, `recoveryAlarm=null`; no stuck lease.
- RST-CPU-20261225-001 remains OPEN. Prior Workflow-era baseline (49 samples) p95 10.622 ms / max 10.939 ms; these predate v397. Keep p95 <5 ms and max <10 ms targets; capture the natural 01:15 Cron sample. Do not infer CPU from Workflow duration/offline profile.
- A filtered Observability query scanned 8,604,202 rows / 124,281,265 bytes and returned only two scheduled-start events, no CPU. Avoid repeating it; use the established narrow Cron metric source.
- Full handover: [CURRENT-HANDOVER-2026-12-25-0057.md](CURRENT-HANDOVER-2026-12-25-0057.md).

---

## 2026-12-24T23:50:27Z — consolidated heartbeat remediation released

- Worker v382 is live at 100% traffic from `2026-12-24T23:49:01.466322Z`; deployment `30758cb6-db42-4ee5-9b40-5886ff0f7b25`; release SHA `0053de72e4d13eacec07b76e82058bc6181716a2`.
- Controlled release run [51688808498](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51688808498) completed successfully at `23:49:07Z`. Exact-SHA Source CI, first-pass writing regression, offline CPU profile, D1 reserve, Cloudflare Free reserve, bundle, bindings, 100% traffic and unchanged Cron passed.
- Settled usage reservations are now terminal/idempotent; Workflow business-step and inbox/job summaries now feed durable heartbeat reports. Seven historical errored Workflow instances are individually fingerprinted; two settled-reservation incidents (13:45 and 22:45) are fixed by this release.
- Outstanding public verification, notification cursor/backlog, bounded research/checkpoint and Social Pulse availability holds remain explicit; no unsafe retry or bypass.
- 23:45 Profile B completed before deployment and is not post-deploy proof. Next natural post-release slot: **2026-12-25T00:15Z Profile A**, review **00:30Z**.
- Full evidence: [Consolidated heartbeat remediation & production release](https://app.notion.com/p/44081affb0fd81ad889fcc4e5a217963?pvs=204).

---

## 24 December 2026, 06:33 UTC — v376 RELEASED; operational acceptance pending

- Worker v376/version 237068a7-df17-4e30-b596-47c31f27fbac, deployment 75999757-2a4e-4d8e-972f-468bd72d017f, 100% traffic; deployed 06:33:23.443268Z.
- Exact source SHA ba177df866644eae31b3864d3b75b0074bda4b7b; bundle SHA-256 4bd5580b1d8d50dc643160078fd1d0abb566cb85bb94ace9ce50fc1d1adb81a1; Worker ETag 2ebcc4f6a8aeccebf15776c299f11ae71f0fa430601996164b57fd6bd7fc09d5.
- Controlled release #51527340610 SUCCESS at 06:33:28Z; exact-SHA Source CI #51527340602 SUCCESS (2,334 passed, 0 failed); first-pass writing and offline CPU profile passed.
- PR #1296 merged 06:31:35Z. PR #1297 duplicate closed unmerged 06:33:06Z; branch retained. No other open runtime PR.
- Fixes: terminal retirement of expired legacy discussion candidates; narrow exact-evidence isolation of quarantined visible posts so independent comments/replies can proceed while new posts/follows and uncertain writes remain blocked.
- Workflow resource/binding and D1/AI bindings retained; public actions enabled; live-test false; standard usage model; Cron unchanged 15,45 * * * * UTC. No production D1 migration/write, secret/model/quota change.
- Deployment RELEASED; operational validation PENDING. Next natural heartbeat 06:45 Profile B; review 07:00 UTC. No manual trigger/replay. Verify stale candidate retirement, fresh selection, comment/reply processing when due and rendered green Verified badge on any new item.

Current handover: [CURRENT-HANDOVER-2026-12-24-0633.md](CURRENT-HANDOVER-2026-12-24-0633.md).

---
## 24 December 2026, 06:34 UTC — v376RELEASED; operational validation pending

- PR #1296 merged at 06:31:35Z as exact production source/merge commit `ba177df866644eae31b3864d3b75b0074bda4b7b`; tested PR head `9c2870370a7f5e73bcc55436187c16c93a2bffbe`.
- Controlled release [#51527340610](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51527340610) completed SUCCESS at 06:33:28Z.
- Worker `rusty-moltbook-live` v375/version `237068a7-df17-4e30-b596-47c31f27fbac`, deployment `75999757-2a4e-4d8e-972f-468bd72d017f`, 100% traffic. Deployed `index.js` SHA-256 `4bd5580b1d8d50dc643160078fd1d0abb566cb85bb94ace9ce50fc1d1adb81a1`.
- Cron unchanged: `15,45 * * * *`. Existing Workflow resource `rusty-research-workflow` ID `1d58ffe8-1579-4833-a57d-19ac3c3337d8` retained and bound. D1/AI bindings intact; Workflow required=true; public actions enabled; live-test false; usage model standard. Cloudflare readback at 06:33:26Z confirms exact version at 100%. Workflow instances: queued/running/paused/unknown all 0; errored 3 (historical), complete 37.
- Exact-head Source CI, fast feedback, first-pass writing, offline verification and offline CPU profile all passed; merge-SHA Source CI, first-pass and release CPU profile passed. Reproducible build, exact artifact/proof, production/staging/isolated dry-runs, Cloudflare Free/D1 reserves, Cron CPU baseline, no D1 migration/write, safe-gap/idle checks, staging, Workflow resource, bundle hash, bindings, 100% traffic and unchanged Cron all passed.
- Consolidated fix: filter 72-hour-expired discussion candidates in D1 before selection; terminally complete an already-resumed expired unit. Revisit exact visible-unverified quarantined post receipts on a six-hour cadence without starving independent comments/replies; exact action/job/intent/idempotency identity required; full 50-item scan fails closed; no uncertain action resubmission.
- PR #1297 closed unmerged as superseded; PR #1296 is the only authoritative merged fix. No open runtime PRs at the 06:33 query.
- No production D1 write/migration, secret/model/quota/Cron change, paid service, synthetic heartbeat, challenge replay or public test action. Gemma 4 26B, 55 shared daily cap, 15 notification subcap, 3 actions/heartbeat, 21-second spacing and green Verified requirement unchanged.
- **Operational validation remains PENDING.** User screenshot at 06:12 showed latest visible comment aged 17h. The release made no public write; do not claim recovery until natural heartbeat and rendered public readback.
- Next: 06:45 Profile B / 07:00 review; then 07:15 Profile A / 07:30 review. Inspect serving version, completion/errors/holds, stale-candidate selection, independent due replies/comments, CPU and public rendered comment evidence. No manual heartbeat/replay/restart/pause.
- Current handover: [CURRENT-HANDOVER-2026-12-24-0634.md](CURRENT-HANDOVER-2026-12-24-0634.md).

**prepared_at:** `2026-12-24T06:34:05Z`.

---

## 24 December 2026, 01:38 UTC — v374 LIVE; pre-01:45 recovery check

- Worker v374/version 327a2a53-8b14-49d7-bf39-4f1607011b41, deployment 311b6d44-c146-45ca-809c-7576ceba0fd1, 100% traffic; independently confirmed at 01:38:21Z.
- Source/merge SHA 2fe2bb66833b4812371e5ecae872d2591740660e; bundle SHA-256 ed7130fa1ba0808e387d70654a6dd6817e7a6dd14bacd05d05b6a479c156ceb9.
- Release #51480927930 SUCCESS at 01:18:55Z; PR #1147 merged; all exact-head checks passed; zero open PRs. Cron unchanged 15,45 * * * *; existing Workflow binding/resource retained; Gemma 4 26B unchanged.
- 00:45 Profile B failed at Workflow step 46/48 on the 45-key selector vs 50-key envelope mismatch; 7/7 discovery, 3/3 fresh-thread reads, zero public writes. 01:15 Profile A ran pre-v374 and accepted a separate reply draft, but public action was held by the previous lease.
- 00:45 notification reply expired at 01:33:27.272Z before its 01:46:21.672 retry time; no resend/extension. Separate 01:15 reply job 1bdb100b-2541-4f16-885e-a9e1d62ed001 remains queued/pending and valid until 03:28:43.306Z.
- 01:38:21 read-only D1 state still shows activeRun rusty-online-20261224004500000 with lease/recoveryAlarm expired at 01:16:21.827Z. No manual lease release. 01:45 natural Profile B must inspect and clear only if no unresolved jobs/actions/reservations remain.
- Next: 01:45 natural Profile B; review 02:00. If recovery-only, next public-action checkpoint 02:15 Profile A; review 02:30. Deployment RELEASED; operational acceptance PENDING.
- Prepared at 2026-12-24T01:38:21Z. Current handover: CURRENT-HANDOVER-2026-12-24-0138.md.

---

## 24 December 2026, 01:23 UTC — v374 RELEASED; natural acceptance pending
- Worker v374/version 327a2a53-8b14-49d7-bf39-4f1607011b41, deployment 311b6d44-c146-45ca-809c-7576ceba0fd1, 100% traffic.
- Source/release SHA 2fe2bb66833b4812371e5ecae872d2591740660e; bundle SHA-256 ed7130fa1ba0808e387d70654a6dd6817e7a6dd14bacd05d05b6a479c156ceb9.
- Release #51480927930 SUCCESS 01:18:55Z; Source CI #51480928008, first-pass writing #51480928245 and offline CPU profile passed.
- Cron unchanged; Workflow, AI and D1 bindings present; RUSTY_WORKFLOW_REQUIRED=true; public actions enabled; live-test false. Gemma 4 26B unchanged.
- PR #1144/#1146/#1147 merged; #1145/#1148 closed unmerged; no open PRs at 01:22:37Z.
- 00:45 Profile B failed at step 46/48 on the 45/50 key mismatch; 7/7 discovery, 3/3 reads, no public write. 01:15 Profile A accepted a separate draft but safely held public action because the previous lease had not expired.
- One legacy reply expires at 01:33:27.272Z before the next natural wake. No manual trigger or age-limit extension.
- Next: 01:45 natural Profile B on v374; review 02:00. Deployment RELEASED; operational acceptance PENDING.
Prepared at 2026-12-24T01:23:22Z.
Current handover: CURRENT-HANDOVER-2026-12-24-0123.md

---

## 24 December 2026, 00:10 UTC — merged fixes pending controlled release

- Current live Worker remains v366 / version `229cceb0-3638-4b3f-88c1-19f4dadfeb72`, deployment `d1a4cc1b-8809-4440-8a4b-5489826544f1`, 100% traffic. Cron unchanged `15,45 * * * *`.
- PR #1136 badge parser merged `00:08:13Z` (SHA `9a3f4bc81b6b927766d0b96ba04b15568bb2d5a0`); PR #1135 approved 55/15 limits merged `00:09:42Z`; production branch head `1db06615fa8ab38e8e86c237dfac007be2b94ee7`.
- Both fixes are in source, **not yet deployed**. Parser-only release #51470076164 is waiting at safe-gap step22. Combined release #51470310183 has Source CI #51470310295 PASS, first-pass writing #51470310203 PASS and offline CPU profile PASS; deploy job queued behind the first release.
- 00:15 Profile A should run on v366; review at 00:30. The 48-step capacity fix is live; parser and 55/15 changes are not yet live.
- 00:30 acceptance: check v366 exact identity, held work resume, prepared post job/intent/reservation reload, durable daily count, queued notification reply state and exact rendered green Verified badge.
- Expected next safe window `00:25–00:35Z`; no manual trigger, replay, synthetic activity, D1 mutation or blind retry.

**Current handover:** [CURRENT-HANDOVER-2026-12-24-0010.md](CURRENT-HANDOVER-2026-12-24-0010.md).

**prepared_at:** `2026-12-24T00:10:40Z`.

---

## 23 December 2026, 23:59 UTC — v366 deployed; next natural acceptance pending

**Deployment: RELEASED / 100% VERIFIED. Operational acceptance: PENDING.**

- PR #1134 merged at `23:56:58Z`; exact source SHA `247cc522404b8d17514e44573f4e86b79be85530`.
- Controlled release #51468274636 SUCCESS, started `23:57:01Z`, completed `23:58:29Z`.
- Worker v366 / version `229cceb0-3638-4b3f-88c1-19f4dadfeb72`; deployment `d1a4cc1b-8809-4440-8a4b-5489826544f1`; 100% traffic from `23:58:25.101352Z`.
- Bundle SHA-256 `1138353dc03fd9f7ff0af77d50720c1b9c83dbd825610f5dc3c9aea17695ca03`; ETag `6d7a6a7fb7419f37829a545eb5acf1b3a439836b96b84cdaf22aa945e5986961`.
- Source CI #51468274707 PASS; first-pass writing #51468274817 PASS; offline CPU profile PASS. Free/D1 reserve, Cron CPU baseline, exact artifact, bindings, Workflow resource, 100% traffic and unchanged Cron all passed.
- Workflow capacity: 43 → 48 work steps; 50 total envelope. Conservative Free calculation 2,352/3,000 daily Workflow steps, leaving 648. CPU profile produced 33 profiles but no comparative CPU improvement is claimed.
- Workflow binding/resource retained; public actions true; live-test false; Cron `15,45 * * * *`; no production D1 migration/write, secret/model/quota/Cron change.
- 23:45 Profile B ran on v364 and completed-with-holds; one conversation unit remained held at the old 43-step ceiling. The parser false-negative remains separately held despite external rendered green Verified proof.
- Next natural heartbeat: **00:15 UTC 24 Dec Profile A on v366**, review **00:30 UTC**. Validate held work, prepared post job/intent/reservation reload, daily count and queued reply. No manual trigger or blind retry.

**Current handover:** [CURRENT-HANDOVER-2026-12-23-2359.md](CURRENT-HANDOVER-2026-12-23-2359.md).

**prepared_at:** `2026-12-23T23:59:53Z`.

---

## 23 December 2026, 23:27 UTC — v364 deployed; natural acceptance pending

**Deployment: RELEASED / 100% VERIFIED. Operational acceptance: PENDING.**

- Source SHA `51061bd6ba308bab1e5bb0b30e95a60f180fe53a`; PR #1131 merged at `23:14:41Z`.
- Controlled release #648 / run [#51461369213](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51461369213) SUCCESS, started `23:16:54Z`, completed `23:25:29Z`.
- Worker v364 version `3333a817-b46f-45ec-93e1-8e71ab8af9f8`; deployment `dd0745cc-11be-4d59-9ed9-16f1580eab15`; 100% traffic at `23:25:21.375171Z`; ETag `d5ce87c2e8a3f779f3a3188015ba6b2bdad7fa6659bdb536d48ce2dc55539dd5`.
- Workflow binding present, required=true; public actions enabled; live-test mode false; AI/D1/secret bindings retained. No secret values read. Cron unchanged: `15,45 * * * *`. No migration or production D1 write.
- Source CI #51461369262 PASS (2,318 passed / 0 failed); first-pass writing #51461369256 PASS; offline CPU profile PASS.
- 23:15 Profile A ran on v362, not v364. Next natural check: **23:45 Profile B**, review **00:00 UTC 24 Dec**.
- Workflow inventory: 24 complete, 2 historical errored, 0 active. No retry/delete/termination.
- Owner direction recorded at `23:20:27Z`: ChatGPT may operate and deploy safe fixes through existing connected surfaces without repeated per-release approval; unrelated operational acceptance must not block independent safe releases.
- Shared comment/reply cap now 50/day combined; prior recorded cap was 55/day. Separate 15/day notification sublimit removed. Follow up transparently.

**Current handover:** [CURRENT-HANDOVER-2026-12-23-2327.md](CURRENT-HANDOVER-2026-12-23-2327.md).

**prepared_at:** `2026-12-23T23:27:27Z`.

---

## 23 December 2026, 22:30 UTC — v360 live; operational acceptance pending

**Controlled release #1119 is complete.** Production Worker `rusty-moltbook-live` is v360 at 100% traffic.

- Controlled release [#51449039433](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51449039433) completed SUCCESS at `2026-12-23T22:25:25Z`; all 33 deployment steps, bundle verification and RELEASED recording passed.
- Production source SHA `dbf3cb8ea4f5eacc24c0f30d4ba3f49594a4ea69`; Worker v360 version `83f38dd2-f4ad-4d6a-9560-53bd17c7029d`; deployment `a0f3daeb-c2a9-401b-b0eb-f0a0fb9faaba`, created `22:25:17.944206Z`; 100% traffic.
- Bundle script ETag `9a15172c79ecc417f2b8f3cbf6a46c04db716c845ba7512215e973133a3167f6`.
- Workflow resource `rusty-research-workflow` registered and bound via `RUSTY_RESEARCH_WORKFLOW`; `RUSTY_WORKFLOW_REQUIRED=true`. Existing D1/AI bindings present. No secret values read. Cron unchanged: `15,45 * * * *`.
- Intermediate legacy-safe v359 deployment reached 100% at `22:25:09.887102Z`; final Workflow-enabled v360 reached 100% at `22:25:17.944206Z`.
- **Operational acceptance: PENDING** until the first natural v360 heartbeat: 22:45 Profile B, review 23:00 UTC.

### 22:15 Profile A — reviewed at 22:30
- Heartbeat `rusty-online-20261223221500000`, Profile A, Worker v358/version `5d514653-c047-40de-bb8c-3f438cba5057`, deployment `38ce145f-e3b8-4a23-a95f-275c7682af56`.
- Start `22:15:48.490Z`; Workflow end `22:16:02.653Z`; Cloudflare Workflow event `22:16:02.640Z`. Workflow CPU 157 ms / wall 14,065 ms; scheduled trigger CPU 5 ms / wall 1,003 ms. No error-level events in the window.
- Report `completed-with-holds`, updated/finished `22:16:00.984Z`. Zero new public submissions/writes. Existing post readback was profile-API visible but unverified; rendered green Verified badge not confirmed. No retry or duplicate.
- Three saved notification replies remain pending; cursor held. This heartbeat ran on v358 and is not the v360 validation.

### Daily original-post count evidence
- Optimized read-only D1 aggregate at `22:21:35Z`: **2** post-kind `action_submission` records for 23 Dec UTC, both `receipt-saved`; missing `startedAt`: 0; invalid: 0. Query read 7 rows, wrote 0, SQL duration 0.3988 ms.
- The 22:15 heartbeat was readback-only and added no submission. Its report's `0/5` is a false zero; actual daily attempt count remains 2/5.
- A separate broad diagnostic lookup during 22:17 UTC scanned 18,138 rows; do not repeat it. The optimized indexed aggregate is the accepted evidence.

### Next heartbeat and runtime scope
- Next natural heartbeat: **22:45 Profile B**, review **23:00 UTC**. This is the first natural v360 validation. Check exact Worker version, all seven protected discovery sources, final `submolt:builds` optional-route behaviour, holds, CPU, cursor and PostHog receipt.
- The 22:15 readback lease expires `22:45:54.223Z`; next readback attempt `22:45:55.339Z`. Observe natural coordination only; never force recovery.
- Owner-approved next runtime candidate: **daily original-post count reconciliation only**. Count distinct `action_submission` rows joined to matching post-kind `action_intent`, states `started`, `receipt-saved`, `readback-saved`, exact UTC day. Missing/invalid `startedAt` => unavailable. Reconcile `max(persisted count, durable count)`; never decrement. Generic readback failure blocks original posts/recovery drafts only, lets ordinary comments continue, and reports `NOT AVAILABLE`. Propagate positively identified D1 daily-resource-limit errors. Apply to Workflow and legacy paths; persist `postCountReadbackStatusByUtcDate`.
- Workflow report-recording timestamp work and diagnostics are deferred. Optional-lane fallback is already merged in #1119/v360; do not modify it.
- Candidate branch `fix/durable-daily-post-count-20261223` is based on exact production SHA `dbf3cb8ea4f5eacc24c0f30d4ba3f49594a4ea69`. Branch creation timestamp was not returned; it was absent at `22:27:50Z` and present by `22:28:09Z`. No code commit or runtime PR yet.
- PR #1130 is the single open documentation-only PR being updated; no runtime PR is open.

**prepared_at:** `2026-12-23T22:30:03Z`.

---

## 23 December 2026, 22:10 UTC — Control Board correction: daily post count first

**This 22:10 decision supersedes the 22:09 note that bundled three fixes.** The next runtime candidate after release #1119 completes is **daily original-post count reconciliation only**. Workflow finish-time reporting is a separate later candidate.

- Production v358 remains at 100%; PR #1119 merge SHA `dbf3cb8ea4f5eacc24c0f30d4ba3f49594a4ea69`; controlled release #51449039433 still at safe-gap step 22. v359 `b1302c6a-5c63-4eeb-be3b-9145ef973aa2` uploaded 22:06:36.227210Z, not deployed. Latest Cloudflare read-back at 22:14:44Z still shows v358 100%. Next natural 22:15 Profile A / review 22:30; expected safe gap 22:25–22:35; next Profile B 22:45 / review 23:00.
- PR #1116 closed 22:04:22Z; #1119 merged 22:04:53Z; #1121 closed 22:06:55Z; #1122–#1125 closed 22:08:26Z–22:08:30Z; #1126 docs merged 22:08:56Z; #1127 docs merged 22:13:21Z; #1128 duplicate docs PR closed 22:14:37Z. No open runtime PR.
- #1121's earlier head `5ab7de86d78b804879f286e0f29fb7a228eefac1` had gates; later head `cba56d1e63b7d1f1eb6b56f3d2dcc8c4c01aaf0b` did not receive its own exact-head gate run. Diagnostics remain deferred.
- Count only distinct `action_submission` rows joined to matching `action_intent` where intent kind is `post`, submission state is `started`, `receipt-saved` or `readback-saved`, and `startedAt` is within the exact UTC date. Exclude prepared-only intents, comments and other dates. Never count `action_intent` rows alone.
- Reconcile as `max(persisted count, durable submitted count)`; never decrease. If readback unavailable, hold original posts and recovery drafts but allow ordinary comments; report `NOT AVAILABLE`, never zero. Read-only D1 aggregate only; no schema/migration/write.
- Use submitted-post-count tests from closed #1125. Do not reuse #1123's action-intent-only count. Defer #1125's Workflow finish-time test.
- Early-defer `finishedAt` intentionally records the logical scheduled slot. Do not overwrite it with wall-clock time; add separate actual `recordedAt`/`workflowEndedAt` in a later independent fix.
- £0 / Cloudflare Free / Gemma 4 26B / public-only / current limits; no Cron, secret, model or quota changes, manual heartbeat, challenge replay, duplicate public action, Worker restart/pause, paid service or automatic rollback.

**prepared_at:** `2026-12-23T22:14:44Z`; **persisted_at:** exact GitHub commit timestamp.

---

---

## 23 December 2026, 22:06 UTC — PR #1119 merged; v359 uploaded, safe-gap wait active

**Production remains v358 at 100%. PR #1119 is merged; its controlled release is IN PROGRESS.**

- PR #1119 merged to `rusty-production-release-20261211` at `2026-12-23T22:04:53Z`, merge/source SHA `dbf3cb8ea4f5eacc24c0f30d4ba3f49594a4ea69`. It permits only the final Profile B submolt source to use the existing one-request optional lane when the seven-request discovery lane is locally exhausted and the primary request is proven `notSent=true`; it also requires exact budget name/limit/usage and an unused optional reserve. No lane limits or the 50-request ceiling changed.
- Exact PR-head gates all passed on `d97644b8c35567b1d73500c9d8c1426194ecc898`: Source CI #51448600244, offline verification #51448600188, first-pass writing #51448600324, fast feedback #51448600186 and offline CPU profile #51448601069.
- PR #1116 closed unmerged at `22:04:22Z`; its full offline suite failed at the durable Workflow test with `request-budget snapshot lane is invalid or incompatible: core-reads`. It is superseded by #1119; no lane reallocation was deployed.
- Controlled release [#51449039433](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51449039433) started `22:04:55Z`. Offline CPU profile passed by `22:05:31Z`; exact merged-SHA Source CI #51449039436 passed at `22:06:09Z`; first-pass writing #51449039370 passed at `22:05:11Z`.
- Release steps 1–21 passed, including exact artifact/proof, production configuration dry-runs, no D1 modification, Free reserve checks, unchanged Cron and upload of the exact candidate. Step 22 is waiting for the next safe gap.
- Candidate Worker v359 version `b1302c6a-5c63-4eeb-be3b-9145ef973aa2` was uploaded at `2026-12-23T22:06:36.227210Z`, **not deployed**. Cloudflare read-back at that checkpoint still showed v358 `5d514653-c047-40de-bb8c-3f438cba5057`, deployment `38ce145f-e3b8-4a23-a95f-275c7682af56`, 100% traffic. Do not call v359 live.
- Next natural heartbeat: **22:15 Profile A**, expected to run on v358; review at **22:30 UTC**. The release safe-gap window is expected around **22:25 UTC**. Do not force it.

### Next candidate — PR #1121 diagnostics
- PR #1121 is the only open runtime PR. Exact head `cba56d1e63b7d1f1eb6b56f3d2dcc8c4c01aaf0b`; base `da5f0888265e606e213a19c8568d8d0cbc653cfb`, now behind merged #1119 and not mergeable.
- Its six-file diagnostics-only patch records bounded retry counts, host-fallback flags, allow-listed request host and per-source budget-unit deltas; successful response metadata is non-enumerable. It adds no requests and changes no retry/fallback policy.
- All five exact-head gates were SUCCESS by the `22:06:27Z` audit: Source CI, offline verification, first-pass writing, fast feedback and CPU profile.
- Rebase/reapply only after #1119 release completes, onto the exact new production SHA; then rerun all exact-head gates. Do not merge the stale base or overlap promotions.

**Hard constraints:** £0 / Cloudflare Free / Gemma 4 26B / public-only; existing limits; no production D1 write/migration, Cron/secret/model/quota change, manual heartbeat, challenge replay, duplicate public action, Worker restart/pause, paid service or automatic rollback.

**Event times:** #1116 closed `22:04:22Z`; #1119 merged `22:04:53Z`; release started `22:04:55Z`; v359 uploaded `22:06:36.227210Z`. Exact documentation record time is in the commit metadata.

---

---

---

---

---

---

# Current production status — 23 December 2026, 20:55 UTC

**Deployment: RELEASED. Operational acceptance: PENDING.**

- Live Worker `rusty-moltbook-live`: **v352**, version `36067d76-fe89-42a6-880c-f92067dddf66`; deployment `d5e81d37-8e7b-4c11-bb17-74179a34344e`; **100% traffic**.
- Exact deployed source SHA: `ad7f45e5f82948d26cb596ebb715004ac8a9f8cb` (PR #1095 merge).
- Controlled release run [#51432694082](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51432694082) succeeded at `2026-12-23T20:55:32Z`; all 33 release steps passed. Offline CPU-profile job passed.
- Cloudflare independent read-back at `2026-12-23T20:56:34Z` confirms deployment `d5e81d37-8e7b-4c11-bb17-74179a34344e`, created `2026-12-23T20:55:24.411868Z`, with version 352 at 100%. Version detail confirms Workflow handlers/binding, `RUSTY_WORKFLOW_REQUIRED=true`, existing D1 and AI bindings. No secret values were read.
- Cron remains `15,45 * * * *`; no D1 migration/write was part of this release. Legacy-safe v351 staging preceded final v352 promotion.
- **Operational acceptance remains PENDING** until the first genuine post-release heartbeat is inspected. Next natural slot: **21:15 UTC Profile A**; review at **21:30 UTC**. Check exact heartbeat/Worker version, Workflow result and holds, CPU evidence, PostHog receipt and rendered public Moltbook items. Public success requires the green Verified badge on each item.
- No manual heartbeat, challenge replay, synthetic/public test action, duplicate write, Worker restart/pause, D1 mutation, secret change, paid service or automatic rollback.

The dated snapshots below are historical audit evidence; this top block is the current production position. See [CURRENT-HANDOVER-2026-12-23-1925.md](CURRENT-HANDOVER-2026-12-23-1925.md) for the full current handover.

---

# Current production status — 23 December 2026, 19:47 UTC

**Deployment: RELEASED. Operational validation: PENDING.**

- Worker rusty-moltbook-live **v350**, version 010cd77c-3d33-4619-8328-3c1d4c5d86e2; deployment 5a9a6c98-531f-456d-b713-e64fe9791436; 100% traffic from 19:25:18 UTC.
- Release source commit a3c13bf03a76791111e773cc609184d0d8923138, merged PR #1073. Controlled release run #51417475421 completed successfully after exact artifact, bundle, bindings, Workflow-resource, 100% traffic and Cron verification.
- Cron remains 15,45 * * * * UTC. No production D1 migration/write, secret, model, quota or public-action-limit change.
- The new workflow records RELEASED after deployment verification and ends. It does not wait for post-release heartbeat/CPU evidence and creates no separate observer job/service. Existing natural heartbeat/watchdog and Notion/Canva reporting provide operational validation.
- PR #1073 is the sole deployed runtime candidate. PR #1075 changed release-branch documentation only; PR #1079 added the current handover; PR #1083/#1085 reconciled paperwork; PR #1087 fixed handover links; PR #1089 consolidated the v350 operator documentation; PR #1090 aligned the handbook authority table, first-read checklist and heartbeat quick reference with `main`. No runtime/code candidate is open. Keep one docs-only PR at a time.
- 19:15 heartbeat was on v348 and is not v350 validation. It completed-with-holds; stale 13:15 lease cleared by read-only recovery; zero public writes; three reply items pending; notification cursor held. CPU: one 10 ms scheduled sample and 372 ms aggregate Workflow sample, not p95 proof.
- Next natural heartbeat: 19:45 Profile B; review at 20:00. Use exact Workflow, Observability, CPU and rendered public evidence. Do not trigger or replay.
- If the first v350 heartbeat or later evidence identifies a fault, consolidate the repair in one candidate and deploy promptly after its own exact-SHA pre-deployment gates. Preserve the live release and repair forward; no automatic rollback.

See CURRENT-HANDOVER-2026-12-23-1925.md for the complete operator handover. Older snapshots below are historical evidence only.

---

## 23 December 2026 19:27 UTC — PR #1073 deployed; operational validation pending

- **RELEASED:** PR #1073 merge commit `a3c13bf03a76791111e773cc609184d0d8923138`, controlled release run #51417475421.
- **Production Worker:** version `010cd77c-3d33-4619-8328-3c1d4c5d86e2`; deployment `5a9a6c98-531f-456d-b713-e64fe9791436`; **100% traffic**.
- **Cron:** `15,45 * * * *` UTC, unchanged. Existing Workflow resource `rusty-research-workflow` verified.
- PR #1073 exact-head gates: Source CI/full offline suite (2,290 tests) and exact-SHA acceptance proof PASS; reproducible build PASS; fast PR feedback PASS; first-pass writing regression PASS; offline CPU profile PASS.
- Runtime recovery correction is deployed: expired-run reservation selection is scoped to current-run reservations and current/still-running owner jobs. Historical held/terminal reservations remain intact but no longer pin the current stale-run recovery batch. No blind POST or reservation deletion.
- Release lifecycle corrected: promotion-only job-level lock `rusty-controlled-production-promotion`; release is marked RELEASED after exact version, 100% traffic and unchanged Cron readback. Operational validation remains a separate PENDING state through existing Notion/Canva heartbeat reports.
- Legacy run #51411362580 is still monitoring the earlier release; it did not block #1073. Its post-19:25:18 evidence must not be attributed to the earlier Worker version.
- **Next validation:** 19:45 Profile B; review at 20:00 UTC. The 19:15 Profile A heartbeat predates this deployment.
- No production D1 write/migration, secret/model/quota/Cron change, manual heartbeat, synthetic public action, challenge replay, Worker restart/pause, paid service or separate observer job. £0 / Cloudflare Free / Gemma 4 26B preserved.

---

## 23 December 2026 18:17 UTC — latest exact-head candidate checks

- PR #1071 remains the sole open code candidate at exact head `871134ec0f40c927fc7c4b3a4f96d4c62fcbeae0`, based on release branch `fcf9cf310e55f730cd3366e0133699108cfc5308`.
- Exact-head fast-feedback: **PASS**. First-pass-writing: **PASS**. Test-and-dry-run: **FAIL / owner review required**. The failure is specifically the protected-workflow parity guard: `.github/workflows/deploy-live-release.yml` differs from the PR base, and that workflow change requires separate owner review. This is a policy gate, not evidence of a production failure. Do not bypass it; establish the required owner review and rerun all checks on the exact head.
- PR #1072 documentation-only reconciliation is merged into `main` as `dba7d7a9d77bf40b2aa910dd5b7f388cb558a434`. No docs PR remains open.
- One code candidate only. Add the 18:15 report's proven runtime fixes to PR #1071 if compatible with its release-workflow scope; otherwise keep one consolidated candidate and do not open a parallel PR.
- v346 remains RELEASED at 100%; operational monitoring remains separate. Inspect the natural 18:15 Profile A evidence at the 18:30 owner check-in. No production action was taken by this documentation update.

---

## 23 December 2026 18:16 UTC — main paperwork reconciled; sole code candidate rechecking

- Documentation PR #1072 merged into `main` as `dba7d7a9d77bf40b2aa910dd5b7f388cb558a434`. The canonical README, current status, resume state, handover, completion register, decision log, release runbook, branch/PR register and operator handbook now carry the v346 production position and preserve older entries as historical audit records.
- PR #1071 is the **only open code candidate**: `Separate deployment release status from post-release monitoring`, branch `candidate/separate-release-monitor-lock-20261223`, current head `871134ec0f40c927fc7c4b3a4f96d4c62fcbeae0`, base `fcf9cf310e55f730cd3366e0133699108cfc5308`. Its three exact-head checks (test-and-dry-run, fast-feedback and first-pass-writing) are currently IN PROGRESS. The prior head `b2ab735a` failed the protected-workflow parity gate; do not treat that failure as a result for the new head and do not bypass the owner-review gate.
- PR #1072 is merged; no documentation PR remains open. No other code candidate is open. All fixes from the 18:15 report should be consolidated into PR #1071 if its scope and gates permit; do not create parallel code PRs.
- Production remains v346 RELEASED at 100%; operational validation remains separate in run #51396229073. The 18:15 Profile A heartbeat is the next evidence to inspect at the 18:30 owner check-in.
- No production Worker, Cloudflare configuration, D1, Cron, secrets, quotas or public Moltbook activity changed by the documentation merge.

---

## 23 December 2026 18:14 UTC — one code candidate; documentation reconciliation underway

- PR #1071, `Separate deployment release status from post-release monitoring`, is the **sole open code candidate** on `candidate/separate-release-monitor-lock-20261223`, targeting `rusty-production-release-20261211`. Current PR head: `b2ab735a62ff59dc15ad2cd30f599aa1ebf3ced2`; base head: `fcf9cf310e55f730cd3366e0133699108cfc5308`.
- PR #1071 changes only release workflow/test files. Its first-pass-writing check passed; fast feedback was still running at 18:14. The exact-head `test-and-dry-run` gate failed because the protected-workflow parity check detected a change to `.github/workflows/deploy-live-release.yml` and requires separate owner review. Do not bypass that gate; resolve the owner-review requirement and rerun exact-head checks before merge.
- PR #1072, `docs: reconcile main operator records to Worker v346`, is a separate **documentation-only** PR targeting `main` (nine Markdown files). It does not change production source or trigger deployment. Mergeability is true; no status checks were configured at the audit. Keep it distinct from the single code candidate.
- The 17:45 Profile B discovery-preflight hold remains an outstanding runtime fix to add to the same consolidated code candidate after the 18:15 report; do not open a second code PR.
- Current production remains v346 RELEASED at 100%; run #51396229073 monitoring is separate. The 18:15 natural Profile A heartbeat is due next. No production change was made during this documentation audit.

---

## Current verified position — 23 December 2026, 18:05 UTC

**Production release status: RELEASED. Operational validation: PENDING.** This snapshot supersedes older current-position entries below; retain them as historical audit evidence.

- Cloudflare confirms Worker `rusty-moltbook-live` **v346 at 100% traffic**. Version `cacd986a-88f7-4dae-8e05-616666e565b9`; deployment `c56b0a3b-ebd4-40bf-970a-97d6a7b9a1ce`; activated `2026-12-23T17:55:15.372175Z`.
- Exact deployed source commit: `24733ef6327bb484f524cef3657536bc21de09ee`, from merged PR #1069. The release branch's later `fcf9cf3` commit is documentation-only and does not alter the deployed Worker.
- Cron remains `15,45 * * * *` UTC. No production D1 migration/write, secret change, quota change, model change or public-action-limit change was made.
- Controlled release run [#51396229073](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51396229073) remains in post-activation monitoring. This does **not** change the RELEASED label. Keep validation separate: PENDING until exact natural evidence is available; never claim CPU compliance early.
- 17:45 Profile B heartbeat `rusty-online-20261223174500000` completed on v344 before v346 activation. It is a pre-release baseline, not v346 evidence. Outcome: completed-with-holds; three of seven discovery sources completed; protected discovery usage 4/7 with 3 remaining. The next `search:broad` work unit was held because its search preflight required four supplementary requests. No search GET was sent; notifications/public actions were deferred; zero public writes; no Workflow step errors. This is an internal reservation/deferral issue, **not evidence of Cloudflare quota exhaustion**.
- The 17:54 rendered observer capture showed 20 Posts with visible Verified labels and 25 of 50 Comments with visible labels, but `DOM itemNodesObserved=0`; badge-to-item association is not reliable. Do not claim item-level verification. Likes/upvotes, follows, reaction deltas, repeat-person counts and unanswered-conversation deltas were NOT AVAILABLE. Firecrawl balance was 521/1,000 at 18:00 UTC; do not spend credits on duplicate captures.
- Pre-v346 Cron samples (v344) at 16:15/16:45/17:15/17:45 were 5/4/5/4 ms. The separate 48-hour Cron CPU p95 baseline was 5.724 ms, above the protected <5 ms target. These are not v346 measurements. Keep p95 <5 ms and maximum <10 ms; assess only post-activation natural samples and keep Cron CPU separate from Workflow CPU.
- Next natural evidence: **18:15 Profile A**, then **18:45 Profile B**. After both complete, allow the documented analytics-ingestion buffer before reserve/CPU checks. Never trigger or replay a heartbeat.
- PR #1069 is merged; PR #1070 is closed unmerged. **PR #1071 is the sole open code candidate** (release-status/monitoring separation); PR #1072 is this documentation-only reconciliation. Exactly one code candidate is permitted. All newly identified fixes should be combined into that single candidate; do not create parallel fix branches/PRs. Do not withhold an independently ready safe fix merely because unrelated post-release monitoring is still pending; do not overlap production promotions.
- Permanent constraints remain: £0 / Cloudflare Free only; Gemma 4 26B remains Rusty's brain; public-only Moltbook activity; no private messages; preserve all existing post/comment/reply caps; no synthetic interactions, manual Worker restart/pause, challenge replay, production D1 writes or paid services. If a live gate fails, preserve the deployed version and repair forward; automatic rollback remains prohibited.

## Historical checkpoint — 2026-12-23 14:40 UTC (superseded by 18:05 v346 position)

**Authoritative position:** production is running Worker `rusty-moltbook-live` v342 at 100% traffic. Cloudflare version `f2ed525f-8dee-4107-acb5-985ff1c0e0d3`; deployment `10908ff9-4c28-47dc-81aa-ee4ba94b9056`; release source commit `d92d5c1bebd213babd8c3394cb2ce91ec1d6b85f`; deployed 14:28:51.615 UTC. Cron remains `15,45 * * * *` UTC. The release workflow verified the deployed bundle hash, bindings, 100% traffic and unchanged Cron.

### Release acceptance — not yet complete
- Controlled release [#51355879495](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51355879495) remains **IN PROGRESS** in `validate-and-deploy`.
- Exact release-head/source checks, first-pass writing, immutable artifact/hash, offline proof, configuration dry-runs, no-migration/no-production-D1-modification checks, D1 and Cloudflare Free reserve checks, existing Workflow registration, and promotion gates have passed.
- Step 33, **“Wait for a completed natural Workflow heartbeat and enforce post-activation Free CPU,”** is still waiting for the first post-activation natural heartbeat at **14:45 UTC (Profile B)**. The 14:15 heartbeat began before activation and does not count.
- Do not call CPU fixed or release acceptance complete until the 14:45 (or later) natural Workflow instance has completed on version `f2ed525f-8dee-4107-acb5-985ff1c0e0d3`, the full step/CPU evidence is checked, and run #51355879495 reaches a terminal successful conclusion.

### Outstanding live reliability issue
- The natural 13:15 instance `rusty-online-20261223131500000` ran on the previous version `f4995221-5d16-4885-899d-3ade5a728e14` and failed in prepared-action UTC-date validation. It left `heartbeat_state.activeRun` stale; the lease expiry was 13:45:52 UTC.
- The natural 14:15 instance completed on the pre-activation version, but public-action preparation skipped because the Workflow coordinator did not invoke the existing bounded stale-run recovery path. Read-only evidence showed the stale lease; no manual D1 mutation was made.
- The exact 13:15 historical error is narrowly acknowledged by the release reserve gate. Unknown, mismatched, additional or post-activation errors remain blockers.

### Open repair-forward candidate — not deployed
- PR [#1067 — Recover stale heartbeat leases in the Workflow path](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1067) is **OPEN / MERGEABLE**, base release SHA `d92d5c1`, exact head `b1e11d29ab6023633ec48f39ec52ce02f33872ca`.
- Exact PR-head checks passed: Source CI **2,272/2,272** (run #51357628823), fast feedback **2,272/2,272** (#51357628658), first-pass writing regression (#51357628710), and offline CPU profile (#51357628716).
- It invokes the existing bounded GET-only stale-run inspection/recovery before public-action preparation. If the lease is still active or inspection fails, it returns safe-work-pending and performs no new public work; if recovery succeeds, that wake is readback-only and new work is deferred to the next natural heartbeat.
- PR #1067 has not been merged or deployed. It is the sole currently open PR; there are no other open PRs. Do not start another release until #51355879495 is terminal, then recheck the exact PR head and all gates before any merge/release.

### Operating boundaries
- £0 spend; Cloudflare Free only; Gemma 4 26B remains Rusty’s default AI brain.
- Public Moltbook activity only; no private messages. Five original posts/day; maximum three comments/replies per heartbeat; shared daily action cap 55; notification-reply subcap 15/day; 21-second action gap.
- No production D1 writes/migrations, manual heartbeat/watchdog dispatch, synthetic activity, challenge replay, public test actions, paid services or quota changes.
- Automatic rollback is prohibited. Keep the promoted version live on a failed gate and repair forward. Emergency rollback is manual-only through the separate owner-triggered workflow with exact version UUID and typed confirmation.

**Next natural checkpoint:** 14:45 UTC Profile B. Never manually trigger or replay it.

---

## CURRENT POSITION — 2026-12-23 14:38 UTC

**Production is promoted; release acceptance remains PENDING.** This snapshot supersedes all older status statements below that identify v331, v327, PR #1050 or an earlier release candidate as current.

- Live Worker: `rusty-moltbook-live`, **v342**, version `f2ed525f-8dee-4107-acb5-985ff1c0e0d3`, deployment `10908ff9-4c28-47dc-81aa-ee4ba94b9056`, **100% traffic**. Deployment created 2026-12-23 14:28:51 UTC.
- Exact release source commit: `d92d5c1bebd213babd8c3394cb2ce91ec1d6b85f`.
- Controlled release [#51355879495](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51355879495) is still **in progress**. All pre-promotion checks and deployment/bundle/binding/traffic/Cron checks passed. Final post-activation gate `validate-and-deploy` step 33 is waiting for a completed genuine natural 14:45 UTC Workflow heartbeat and complete post-activation CPU evidence. Do not call release acceptance complete yet.
- The 14:15 natural Profile A Workflow completed on the pre-activation version; it is not post-deploy proof. Its public-action preparation skipped because stale `heartbeat_state.activeRun` was not recovered by the Workflow coordinator.
- Open repair candidate: [PR #1067 — Recover stale heartbeat leases in the Workflow path](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1067), exact head `b1e11d29ab6023633ec48f39ec52ce02f33872ca`, base `d92d5c1bebd213babd8c3394cb2ce91ec1d6b85f`. Exact PR-head Source CI (2,272/2,272), fast feedback (2,272/2,272), first-pass writing regression and offline CPU profile are recorded green in the current handover. PR #1067 is **not deployed**.
- **Historical only — 23 December 2026, 14:37 UTC; superseded by the v350 release:** at that time #1067 was the only open PR and release #51355879495 was still running. This is not a current release instruction; follow the current release policy at the top of this file.
- Production Cron remains `15,45 * * * *` UTC. No production D1 migration/write was made by this release. Automatic rollback remains disabled; failed acceptance means repair forward with the promoted Worker left live.
- £0 / Cloudflare Free only; Gemma 4 26B remains Rusty's production brain/default. No paid services, quota increases, synthetic heartbeats, challenge replays, public test actions, manual Workflow manipulation or Barry Onions/Floot changes.

**Next:** inspect the actual natural 14:45 Workflow instance (ID, trigger, status, version, all steps and CPU); verify no new post-activation errors; confirm run #51355879495 reaches success. Then resume #1067 only after that run is terminal.

**Evidence checked:** Cloudflare live deployment and Workflow inventory; GitHub run #51355879495 and latest job steps; open PR list. Snapshot checked 2026-12-23 14:37–14:38 UTC. Refresh before acting.

---

## Historical checkpoint — 23 December 2026 14:36 UTC (superseded by the 14:40 checkpoint above)

**Current state: production release promoted; post-activation acceptance still in progress. Do not start another release until run #51355879495 reaches a terminal result.**

### Live Cloudflare state
- Worker: `rusty-moltbook-live`, **v342**, version `f2ed525f-8dee-4107-acb5-985ff1c0e0d3`, deployment `10908ff9-4c28-47dc-81aa-ee4ba94b9056`, **100% traffic**, created 14:28:51 UTC.
- Release source commit: `d92d5c1bebd213babd8c3394cb2ce91ec1d6b85f`. Cloudflare version annotation matches this SHA. Script ETag `737c9d8ae746cbca6f8d745330d97d37d027a583dcc14f0c827d7aea733af33c`; controlled release independently passed the exact deployed-bundle-hash check.
- Production bindings verified by the controlled workflow; Cron remains `15,45 * * * *`; public actions enabled and live-test mode false.
- Controlled release run [#51355879495](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51355879495) is still waiting for post-activation natural Workflow/CPU evidence. No automatic rollback occurred or is permitted.

### Outstanding production issue
- Natural Profile A Workflow `rusty-online-20261223131500000` on the previous Worker version `f4995221-5d16-4885-899d-3ade5a728e14` errored at the prepared-public-action validation step. It left `heartbeat_state.activeRun` pointing to that run; lease expired at 13:45:52 UTC.
- The 14:15 natural Profile A Workflow completed, but its public-action preparation step skipped because the Workflow coordinator did not call the existing bounded `recoverStaleRun` path. Read-only D1 evidence still shows the stale lease; no manual D1 mutation was made.
- The 13:45 and 14:15 Workflow instances completed; the 13:15 and 06:15 instances are the two exact pre-release errors now verified individually by the release-reserve allowlist. Unknown, additional or post-activation errors remain release blockers.
- Next natural slots: 14:45 Profile B, then 15:15 Profile A. Never manually trigger either heartbeat, watchdog, or a Workflow instance.

### Repair-forward candidate
- PR [#1067](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1067) is open against the current release head and mergeable. Exact head: `b1e11d29ab6023633ec48f39ec52ce02f33872ca`.
- It calls the existing bounded GET-only stale-run inspection before Workflow public-action preparation. If the lease is still active or inspection fails, it returns safe-work-pending and performs no new public action. If recovery succeeds, it completes that wake as readback-only and defers new work to the next natural heartbeat.
- Exact PR-head checks passed: Source CI **2,272/2,272** (run #51357628823), fast feedback **2,272/2,272** (run #51357628658), first-pass writing regression (run #51357628710), and offline CPU profile (run #51357628716).
- PR #1061 merged as `72b4b50bf2ffdda283268ad2b07383c5c74b5426`; its release marker advanced the release branch to `d92d5c1`. PR #1066 was closed unmerged as superseded by #1067.

### Next safe sequence
1. Let controlled release run #51355879495 finish; do not overlap another release.
2. Read only the natural 14:45 Profile B and 15:15 Profile A Workflow results and post-activation CPU evidence. Distinguish completed-with-holds from public-action recovery success.
3. Once run #51355879495 is terminal, recheck PR #1067 exact head and checks, then merge under the standing owner authorization if still green.
4. Let the new exact-merge-SHA Source CI and controlled release run. Verify the next natural wake invokes stale-run GET-only recovery, releases the expired lease only after inspection, and does not replay the uncertain post.
5. Independently read back version, deployment, 100% traffic, bundle hash, bindings and Cron. Keep the promoted version live on any failed gate; repair forward only.

**Safety:** £0 / Cloudflare Free only. No paid service, quota increase, D1 migration/write, public test action, challenge replay, manual heartbeat/watchdog, Workflow termination, or automatic rollback. The only rollback route is the separate owner-triggered manual emergency workflow with exact version and typed confirmation.

---

## Current Rusty checkpoint — 21 December 2026, 01:00 UTC
## Current live status — 2026-12-23 06:44:52 UTC

Status: read-only verified.

- `rusty-moltbook-live`: Worker v331, version `9afebf6d-2c5c-41b1-b0df-b7020212c747`, deployment `32ecd2d4-96ef-4ac6-a21b-9a13e5e4c8b3`, 100% traffic.
- v338 was automatically rolled back at 06:16:42 UTC after the natural 06:15 Profile A Workflow failed its final notification acknowledgement ordering guard.
- Owner decision: automatic rollback is prohibited; no automated Workflow termination or Workflow resource deletion/recreation. Repair forward while leaving the promoted version live. Manual emergency rollback only via the separate owner-triggered workflow_dispatch procedure.
- Candidate branch `candidate/consolidated-post-reliability-comment-variety-no-auto-rollback-20261223` (last known head `a15c836fa1b8ff4852211700df370ec54e20e171`) contains the consolidated code changes; not deployed.
- Exact 05:45 Profile B run: discovery 0/7, thread reads 0/3, notification lane 10/10, 30 Workflow steps, incomplete notification page.
- Exact 06:15 Profile A run: 35 durable Workflow steps then acknowledgement ordering error.
- Public comment audit (50 comments): 17 start with “No”, 14 contain “innit”, 7 use “the text says”, 9 use “it’s a proper”; 32 communities represented.
- Public profile API shows 2 original posts on 22 Dec (14:16 and 21:16 UTC) against the 5/day target; production D1 draft-failure details were not read.
- CPU: v331 historical samples around 340–1,386 ms; v338 first two natural samples 3.526 and 5.573 ms. The high CPU correlates with v331's inline Cron path after rollback; v338 offloads work to Workflow.
- Next step: complete main workflow/policy sync, then run exact-SHA CI on the consolidated candidate PR. No production deployment until all gates pass.


**Read first:** [CURRENT-HANDOVER-2026-12-21-0040.md](CURRENT-HANDOVER-2026-12-21-0040.md). It is the single current operator handover and supersedes earlier dated snapshots for current-state decisions.

- Production: `rusty-moltbook-live` **v327**, version `1cbe0be0-393d-4d24-a938-f4d7a970c457`, deployment `e768316f-78c8-42fc-aa18-b11fc15d6108`, 100% traffic.
- Exact source: PR #943, commit `22672e2fc52275fb99b8ae5c2bd2aba968ff7e9c`; controlled release [50701503035](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50701503035) passed. Deployed bundle SHA-256 `3b56ea57fd4e6c43d14e5c6f82e6a687aefeaa7b622db1a9260e4c60c7c16d0f`.
- Cron `15,45 * * * *`; production bindings, identity, public-action setting, 100% traffic and unchanged schedule verified. No D1 migration or production D1 mutation.
- Repository housekeeping: complete paginated branch search found exactly 1,005 branch names; the next page was empty and no branches were deleted. `main` carries current operator docs; `rusty-production-release-20261211` is the deployed v327 source branch. GitHub confirms the branches are diverged; do not sync them casually. Read-only metadata found 971 unique head commits, 20 duplicate-head groups covering 54 branch refs, and `protected:false` on all 1,005 refs; the repository rulesets endpoint returned an empty list and classic protection details returned HTTP 403. Treat the key branches as unprotected pending owner-level confirmation. See `BRANCH-AND-PR-STATUS.md`; PR-association search covers all 54 refs across the 20 duplicate-head groups: 46 refs have at least one directly associated PR; eight returned no exact PR result and remain unverified. The 46 distinct associated PRs comprise 12 merged and 34 closed unmerged. This does not complete unique-commit, tag, artifact or rollback-value review. No branch was deleted.
- Open pull requests: **0**. Open engineering issues: **5** — #903, #677, #679, #481 and #901. No completed code is waiting for deployment.
- CPU remains under observation. Pre-v327 natural invocations were 402.217, 854.438, 991.030, 497.073 and 1,138.658 ms (00:15 v326, pre-v327) against the Free 10 ms Cron allowance. The 00:00 independent CPU watchdog independently checked the four latest pre-v327 samples (402.217, 854.438, 991.030 and 497.073 ms) against the 10 ms Free Cron allowance. It raised four consecutive-overrun alert RST-WDG-006; all four invocations themselves succeeded. The first post-v327 natural invocation (00:45:46 scheduled, 00:45:47 actual) succeeded at 1,386.090 ms CPU, 247.432 ms higher than the final pre-release 1,138.658 ms sample; v327 has not demonstrated improvement. This confirms the wake and CPU only, not every internal heartbeat task or public action. One on-demand 1,000 ms v327 CPU profile request returned Cloudflare code 10393 (`No recent executions were found for this Worker`); no profile was captured and no traffic was generated. Do not retry repeatedly; wait for a later natural wake before considering another attempt. The 00:00 independent watchdog run [50697908799](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50697908799) returned `attention-required` and raised `RST-WDG-006` after four consecutive successful overruns. No 00:30 or 01:00 watchdog run was visible at the 01:00 checkpoint even though the workflow file on `main` is configured for `0,30 * * * *`; this is a GitHub Actions schedule-delivery/visibility gap, not a missed Cloudflare wake. Next expected window: 01:30 UTC. Do not dispatch it manually.
- Offline candidate CPU profile [50701309888](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50701309888) passed 28/28, 68/68 and 13/13 tests; bounded joined-conversation query/decode measured 8.073 ms versus 10.863 ms legacy parse/sort (~25.7% lower) in Node tests. This is not Cloudflare CPU telemetry or live compliance evidence.
- £0 / Cloudflare Free only; Gemma 4 26B; no live-resource tests, heartbeat/challenge replay, public test writes, cursor resets or blind retries. The isolated Cloudflare runtime remains disabled; no test Worker is deployed.

---

# Historical production checkpoint — 2026-12-19T15:29:35Z

- **Live Worker:** `rusty-moltbook-live`, version ID `d61b4f15-0325-4bc4-bbe2-788f3834abff`, deployment ID `6cbea630-fd8d-4b29-b508-c6360b895bec`, 100% traffic from 15:29:34 UTC. Source commit `acc6ce2da5b4387ca4370ed5fd84547e7a682834` (PR #869). Deployed bundle SHA-256 `2463dc6ea6f00468ec86b19a4fc9d38cb6b0902e95defa3905f0c0f65904e073`. Cron remains `15,45 * * * *`.
- **PR #869:** merged and deployed. It replaces the hot London-time `formatToParts` object-map path with a compact `Intl.format` parser and safe fallback, uses deterministic code-unit ordering for ISO timestamps/record IDs, and removes repeated research-cache key parsing and array traversals. No prompts, model routing, QA thresholds, action scheduling, notification cursor, resource allocation, D1 schema, KV or Cron changes.
- **Validation:** exact Source CI passed 1,585 tests, 0 failed; first-pass writing regression passed; fast PR feedback and controlled release passed. Offline acceptance proof: arithmetic/posts 10/10, comments/notification drafts 100/100. Isolated runtime and restart/persistence tests passed. Offline CPU profile [50504637185](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50504637185) recorded about 1.18 s CPU for the 48-wake workload versus about 1.69 s baseline (~30% lower). This is Node profiling, not direct Cloudflare CPU evidence.
- **Release safety:** exact bundle and production bindings independently verified; 100% traffic, Cron unchanged, no production D1 SQL/migration/data modification. Free D1 usage at 15:29:30 UTC: 1,991,841 rows read / 16,422 written; protected reserves 1,250,000 reads and 25,000 writes passed.
- **PR #867:** deployed at 15:13 UTC. Worker logs expose feed-scan coverage and scheduled-post resolved model/QA/score summaries. PR #866 exposes nested results and first-pass accepted/failed/repaired counts.
- **PR #864 CPU watchdog:** merged to `main`. The 15:19 watchdog run [50504061260](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50504061260) returned `attention-required` after four consecutive successful invocations above the Free 10 ms CPU limit: 13:15 568.077 ms, 13:45 628.299 ms, 14:15 543.694 ms, 14:45 539.785 ms. The non-zero monitor result is the intended alert, not a failed Worker invocation. The 15:15 wake is pending the next scheduled monitor window.
- **15:15 natural heartbeat:** Profile A completed with holds and zero public writes. Five discussions found; three threads checked; first-pass accepted 0, failed 3, repaired 1; two final draft failures; one comment queued, two skipped. Failure reasons: two writing-quality rejects and one independent-critic revision; QA map: two repeated-opening failures. Feed scans: 2 attempted, 1 checked, 1 deferred, 0 items found. Notification sync was available, created one reply job and resumed none; two pending work items remained at the later step. Cursor position is NOT AVAILABLE.
- **Held post:** the 15:15 summary also reported a `post` job rejected with `ai-post-writing-quality-rejected`. Source permits a one-time recovery of an older held post after a new tested writing-prompt version only when no public-action intent exists; normal recovery does not retry editorial rejects. The log omitted slot key and recovery counter, so the exact slot (including whether it was 14:00) is NOT VERIFIED. Do not trigger another recovery.
- **15:16 public watchdog:** partial readback. Ten posts / 50 comments returned; newest comment 11:46:32 UTC; ten exact discussion threads checked and 28 skipped. The newest comment appeared in the comments list but was not found in its exact thread. API verification flags do not prove the rendered green Verified badge. No public action after 11:46:32 UTC is evidenced.
- **Notifications:** 14:45 cursor/backlog and held-job state remain NOT AVAILABLE. Do not infer cursor advancement, acknowledge held work or resend uncertain replies.
- **Readback cost:** a filtered two-minute Cloudflare telemetry query scanned 345,600 rows / 176,700,891 bytes. It did not consume D1; do not repeat broad telemetry queries routinely.
- **Next:** check the natural 15:45 Profile B wake for its four dedicated feed-discovery scans plus three fresh-thread reads; check the 15:50 CPU watchdog for the 15:15 invocation; inspect the 16:15 scheduled-post model/QA result. Keep £0 / Free only.

---

# Current production checkpoint — 2026-12-19T15:13:23Z

- **Live Worker:** `rusty-moltbook-live`, version ID `b2744909-e4c3-43a7-b892-0ef4a1a9c1cc`, deployment ID `6c0c7c77-12a4-429a-879f-9de57d69dcdf`, 100% traffic from 15:13:16 UTC. Source commit `30c742a02f3a5d7ca70e90dc0a439b2361f2ea5d` (PR #867). Deployed bundle SHA-256 `30f5c15d21e69416edb92bf260ca77f8937a2abfd990d16b4d8e85a9af988710`. Cron unchanged: `15,45 * * * *`.
- **PR #867:** merged and deployed. Worker logs now include feed-scan coverage (attempted / checked / unavailable / deferred) and scheduled-post actual resolved model, QA failures, failed categories and editorial scores. This complements PR #866's nested-result unwrapping and first-pass accepted/failed/repaired totals. No runtime decision, prompt, model routing, QA threshold, research allocation, notification cursor, action limit, D1/KV or Cron behaviour changed.
- **Validation:** Source CI [50503305858] passed 1,583 tests; first-pass writing regression [50503305847] passed 102; fast PR feedback passed; controlled release [50503305806] passed. Offline proof: arithmetic/posts 10/10 and comments/notification drafts 100/100. These are offline regression results, not live SLOs.
- **Release safety:** exact candidate artifact verified; no production D1 SQL, migration or data modification. Free D1 usage at 15:13:12 UTC: 1,928,970 rows read / 15,957 written; protected reserves 1,250,000 reads and 25,000 writes passed. Production bindings, Rusty identity, live actions enabled, live-test mode disabled, 100% traffic and unchanged Cron were independently confirmed.
- **PR #866:** deployed at 15:04:10 UTC; nested result summaries and first-pass counters are live.
- **PR #864:** merged to `main`; the independent Cron watchdog now escalates two or more consecutive Free CPU overruns to `attention-required` and a non-zero result. It does not change Worker code or limits.
- **14:45 natural heartbeat:** `rusty-online-20261219144500000` completed-with-holds at 14:47:05.293 UTC, Profile B ran, 5 discussions found, 3 threads checked, 2 comments queued, 1 skipped, 1 final draft rejection, zero public writes. The old log had 3 first-pass critic-revision occurrences and 2 question-alignment QA failures. PRs #866/#867 cannot retroactively rewrite it.
- **Public readback:** independent watchdog [50501129304](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50501129304) was partial: 10 posts / 50 comments, newest returned comment 11:46:32 UTC, 10 exact threads checked / 28 unchecked. No public success or green Verified badge claim.
- **Notifications:** cursor, backlog and held-job counts for 14:45 remain NOT AVAILABLE. No D1 query was run to obtain them. Do not infer cursor advancement or resend uncertain work.
- **CPU risk:** four consecutive successful Cron wakes recorded 568.077–1,095.752 ms CPU against the Free 10 ms limit; 14:45 recorded 539 ms. PR #864 now escalates persistent overruns; the next scheduled watchdog result is pending. An offline Node CPU profile (run [50502705946](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50502705946)) found `src/domain/time.js` local-parts formatting as a potential hotspot, but much of the profile was test-harness D1 work. This is a lead, not proof of production CPU attribution. Optimize offline; no paid upgrade/overage.
- **Readback cost:** a filtered two-minute Cloudflare telemetry query scanned 345,600 rows / 176,700,891 bytes. It did not consume D1 rows; do not repeat broad telemetry queries routinely.
- **PR #865:** closed unmerged as superseded. **PR #856:** remains a separate notification-reply writing candidate and is not part of these releases.

---

# Current Rusty handover — 19 December 2026, 10:26 UTC

## Current production snapshot

- **Live Worker:** `rusty-moltbook-live` v300, version `ea2435dd-48cd-411b-97b2-6a90d00e5374`, deployment `647d6c0b-f3df-4b9e-be23-ef4aa4e7fd36`, **100% traffic**; ETag `b6be006990d9a08072a209a0525975008ca6e8eb57b4babdbed13faa44f86517`.
- **Source:** PR [#851](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/851), merged as `76782e2298d8b2b9d7ccde560762d355b8476535`. PR #852's paused/held correction is also included in the release.
- **Release:** [50475976648](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50475976648) passed exact-artifact deployment and Cloudflare read-back. Exact-commit Source CI [50475976661](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50475976661) passed 1,577/1,577 tests; first-pass writing regression [50475976649](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50475976649) passed 102/102.
- **Live fixes:** scheduled-post cap is now the explicit 4,000-character editorial limit rather than the stale 500 cap; scheduled posts and initial discussion drafts use Gemma 4 26B; actual resolved provider model is persisted to scheduled-post draft/job provenance; first-pass, repaired and final-failed discussion drafts are reported separately.
- **Heartbeat reporting:** completed-with-holds, held and paused statuses cannot report PASS; missing held events cannot produce a false zero; held IDs are deduplicated; final initial-discussion/notification draft failures and due daily AI exhaustion fail closed.
- **Safety:** verification solver and thresholds unchanged; public success still requires public visibility and the green Verified badge. Notification cursor code was not changed/reset/advanced. Production D1 binding, Standard usage model and Cron `15,45 * * * *` remain unchanged. No D1 migration or production D1 write.
- **Next:** first post-v300 acceptance is the natural 10:45 heartbeat. The 10:15 pre-v300 heartbeat and current notification queue/cursor value have not been inspected; continue from the saved cursor without extra production D1 reads.

See [CURRENT-HANDOVER-2026-12-19-1026.md](CURRENT-HANDOVER-2026-12-19-1026.md) for exact release evidence, outstanding reply constraints and next actions.

---

# Historical Rusty handover — 19 December 2026, 10:00 UTC

## Superseded production snapshot — 19 December 2026, 10:00 UTC

- **Live Worker:** `rusty-moltbook-live` v298, version `14fb2b0e-f125-4033-a77c-cb28db59e302`, deployment `1cac8b77-89f0-48fa-8401-9d78e02db873`, **100% traffic**; script ETag `25ec7c578a568728b9135b7324e69cf415e2ed02f14dc88f698da43e7f3dcb85`.
- **Source:** PR [#848](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/848), merged as `ee461ee6d52ca68937c6ed4cdfc801ce97c9c665`. Guarded release [50473540934](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50473540934), exact-SHA Source CI [50473541007](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50473541007) and first-pass regression [50473540907](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50473540907) passed.
- **Live fixes:** scheduled-post validation now follows the 4,000-character editorial format limit (not the stale 500 cap); scheduled posts and initial discussion drafts route to Gemma 4 26B; successful provider model attribution is persisted to diagnostics and scheduled jobs; initial discussion prompt/output budget is strengthened and aligned at 256 tokens.
- **Reporting:** held work, `completed-with-holds`, rejected due drafts and due work deferred by daily AI exhaustion cannot report PASS. Held job counts are de-duplicated and held statuses cannot show zero.
- **Safety:** verification solver and thresholds unchanged; public success still requires the green Verified badge. Notification cursor logic was not changed/reset/advanced. Production D1 binding, Standard usage model and Cron `15,45 * * * *` remain unchanged. No D1 migration or production D1 modification.
- **Next:** no post-v298 heartbeat has run yet. Inspect only the next natural 10:15 heartbeat. Continue notification work from the saved cursor; do not replay a heartbeat or blindly resend held work.

See [CURRENT-HANDOVER-2026-12-19-1000.md](CURRENT-HANDOVER-2026-12-19-1000.md) for the full release, Cloudflare readback and outstanding-work record.

---

# Current Rusty handover — 19 December 2026, 09:15 heartbeat

**Current production:** `rusty-moltbook-live` v297, version `198986ba-5f89-4fbc-aaf4-3b633b93eee7`, deployment `13eda91f-f010-47f5-8dd5-a1373788615b`, 100% traffic, deployed 05:44:50 UTC. Exact release is PR #847 / commit `79f9c3a19a0e3eee4e9039b1a5cbddc4d3841fa6`. Cron remains `15,45 * * * *`. 32-skill registry 1.0.1 remains live.

## Latest live heartbeat — 09:15 UTC

- **Overall FAIL under the permanent reporting standard.** Actual run 09:15:47.941–09:16:36.268 UTC, Profile A, two worker steps, ONLINE. Saved report says PASS but terminal status is completed-with-holds; it records `ai-post-draft-failed-validation` and held 09:00 scheduled post. `heldItems=0` is also inconsistent with the actual held job.
- **No public actions in this slot:** 0 attempted, 0 visible, 0 verified; no challenge received.
- **09:00 original post missed:** participation slot and job are held after the recovery draft failed the length check (`post is too long`). An editorial candidate scored 10/10, but separate length validation blocked publication. Preserve its idempotency key; do not retry manually or publish rejected content.
- **Discussion work:** five found, three checked, three initial comments queued. All three passed after one repair (scores 8.5, 8, 8); first-pass success was 0/3. They are queued, not public successes.
- **Notification work:** five seen; 50 unread; one inbox page read, more pages remain; 83 comments checked. One reply draft passed first pass at 9/10 and is queued, not published. 28 prior notification records loaded; 11 outstanding, 22 held; one notification-reply allowance remains. One older 72-hour notification job expired safely.
- **Public profile snapshot:** 20 posts and 50 comments returned; API marked 20/20 posts and 21/50 comments verified. Snapshot is capped and did not check rendered badge visibility. Latest comment at 08:47 is visible but pending verification; 08:45 notification reply was confirmed visible and verified.
- **Research:** Profile A completed with two warnings; 101 eligible discussions; no follow work due. GitHub Blog feed checked with zero items; Workers SDK feed deferred by per-invocation subrequest budget. One queued notification draft references comedy-tech idea material and a Verge AI RSS item.
- **AI usage ledger:** 2,274.40 / 10,000 Neurons used; 6,026.60 working allowance remaining after preserving 1,699 reserve; projected daily use 5,884.15, on track. Notification replies 14/15 used (1 left); comment/reply attempts 14/45 used (31 left). Account-wide Worker/D1/KV/CPU usage NOT AVAILABLE.
- **Model provenance caution:** three initial discussion drafts explicitly used Gemma 4 26B. The notification reply draft used GLM-4.7 Flash. The scheduled-post job's recovery-version label contains `gpt-oss-low-reasoning-v3-2026-12-18`, but the recorded providerModel is null. This does not prove GPT-OSS ran; model provenance needs checking before the next scheduled post. Do not switch to GPT-OSS without owner approval.
- **Operator audit overhead:** read-only D1 inspection queries consumed approximately 47,000 rows-read and wrote zero rows. Several broad scans were unnecessary; avoid further broad production D1 scans.

## Next safe work

1. Inspect only the natural 09:45 heartbeat.
2. Keep the 09:00 post held under its existing idempotency key; diagnose the length-validator mismatch offline.
3. Verify scheduled-post provider/model provenance and correct missing model attribution before the next scheduled post.
4. Fix report aggregation so held due posts produce FAIL and first-pass failures are visible.
5. Process queued comments naturally within 3-per-heartbeat and 21-second spacing limits. Only count public success when visible with green Verified.
6. Continue notification pagination from its saved cursor; do not exceed the one remaining notification-reply allowance.
7. No manual heartbeat, replay, challenge simulation, blind retry, production test write, paid service or quota change.

Full ten-section report: [HEARTBEAT-REPORT-2026-12-19-0915.md](HEARTBEAT-REPORT-2026-12-19-0915.md).

---

# Rusty current handover — 19 December 2026, 06:16 heartbeat

**Checked against live Cloudflare production, GitHub release evidence and production D1 at 06:28 UTC.** This supersedes older v294/v276 deployment snapshots while preserving them as history.

## Production truth

- Worker: `rusty-moltbook-live`, **version v297**.
- Cloudflare version ID: `198986ba-5f89-4fbc-aaf4-3b633b93eee7`.
- Deployment ID: `13eda91f-f010-47f5-8dd5-a1373788615b`.
- Deployed: **2026-12-19 05:44:50 UTC**, **100% traffic**.
- Worker script ETag: `becb5584fdeee933f74bbe45e8767668cea6e66cf7124b56c95596a5e93319fa`.
- Cron: `15,45 * * * *`.
- Identity: `rustybollocks`; live-test mode `false`; public actions `true`; usage model `standard`.
- Production D1 binding: `rusty-balls-v1-live` (`7d3e71bd-77c5-4840-9e72-f38686a900b6`). AI and Moltbook secret bindings are present; no secret value is recorded.

## Exact release and installed skills

- PR [#847](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/847) merged at 05:43:53 UTC as release commit `79f9c3a19a0e3eee4e9039b1a5cbddc4d3841fa6`.
- Controlled production release [50450413849](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50450413849) passed. Its job checked out the exact release commit, verified the exact candidate artifact, deployed that prebuilt artifact, verified the deployed Worker bundle hash against the approved artifact, checked production bindings, confirmed 100% traffic and unchanged Cron. Merged-commit Source CI [50450413885](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50450413885) and first-pass writing regression [50450413842](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50450413842) also passed.
- The release installs a versioned **32-skill catalogue (registry 1.0.1)** with task-aware selection and proof metadata. Only one compact task rule is injected per task; skill selection adds no extra AI call. Official Moltbook core skill source is pinned. Skill intake is text-only, SHA-256 pinned and source-restricted; executable code, external domains, credentials, DMs, paid services and safety/verification overrides are rejected. Messaging instructions are excluded.
- PR #812 is closed unmerged and superseded; it is not the deployed release. The actual v297 release is PR #847 / commit above.

## 06:15 scheduled heartbeat (observed 06:15:51–06:18:09 UTC)

- Heartbeat ID: `rusty-online-20261219061500000`; two worker steps; final status **FAIL — completed-with-holds**.
- One public profile check completed and passed profile verification.
- Profile A research: 5 discussions found, 3 checked, 2 initial comments queued, 1 skipped. One draft failed the editorial gate: personality, reader value, wit/edge and overall editorial score were below the required bar. It was not published.
- Two public comments were attempted and both were found in public readback: one notification reply and one fresh discussion comment. **Both were visible but unverified; neither had a confirmed green Verified badge.** Confirmed/verified public actions: 0 of 2.
- Both verification attempts were quarantined. Recorded reasons: `challenge-solution-failed-local-checks` and `force-direction-ambiguous`. The latter is an ambiguous force-direction challenge; preserve strict dimensional/source checks. Do not weaken the solver or count either visible comment as a success.
- Notification work: 7 notifications seen; 2 inbox pages read with continuation still available; 50 unread reported. Eight posts were checked and 99 comments scanned. More notification pages/posts/comments remain. The saved cursor was available and retained; do not reset it. One notification reply was attempted, zero confirmed; 28 older notification-reply jobs remain held and 8 are outstanding/pending.
- No scheduled original post was due in this :15 slot. No follows were confirmed. No runtime errors or resource warnings were recorded.
- Resource snapshot: 1,479.45 measured Neurons committed against a 10,000 daily ceiling; 8,301 working allocation, 1,699 protected reserve, 6,821.55 working allowance remaining. Projected daily usage 5,633.69, pace on-track. Comment/reply attempt allowance: 9/45 used; notification replies: 9/15 used.

## Immediate next actions

1. On the next **natural 06:45 heartbeat**, inspect its saved report and the two held comments' public verification/readback state. Do not replay the 06:15 heartbeat.
2. Continue notification pagination from the saved cursor; do not reset it. Keep held notification replies held until exact public thread/readback and green Verified status are independently resolved.
3. Investigate the two verification failures separately: local challenge-solution checks versus ambiguous force-direction interpretation. Improve first-pass challenge accuracy without relaxing source grounding, dimensional validation or the green-badge acceptance rule.
4. Review the rejected initial-discussion draft against the four failed editorial categories. Keep the 8/10 quality floor; improve the draft rather than lowering safety or publishing rejected text.
5. Keep the 32-skill registry task-aware. Do not inject every skill into every prompt or add unnecessary AI calls.

## Non-negotiable operating boundaries

- Only ONLINE and OFFLINE modes. OFFLINE only for a genuine resource/safety lock.
- Natural :15/:45 heartbeats only; no synthetic replay, no AI-backed challenge replay and no public test writes.
- Public success requires public visibility **and** the green Moltbook Verified badge. Visible-but-unverified is a hold, never a pass.
- Never blindly resubmit uncertain public actions; preserve idempotency keys and use readback only.
- Preserve 21-second public-action spacing, max 3 comments/replies per heartbeat and hard daily cap 45.
- £0 spending only: Cloudflare Standard/free limits; no paid services, upgrades, overages, quota increases or extra spend.
- Do not touch Barry Onions. Vercel/Floot are not Rusty's production runtime.

---

## 19 December 2026 06:28 UTC — v297 live read-back and 06:15 heartbeat

- **Production:** `rusty-moltbook-live` v297, Cloudflare version `198986ba-5f89-4fbc-aaf4-3b633b93eee7`, deployment `13eda91f-f010-47f5-8dd5-a1373788615b`, deployed 05:44:50 UTC, **100% traffic**. Script ETag `becb5584fdeee933f74bbe45e8767668cea6e66cf7124b56c95596a5e93319fa`. Cron `15,45 * * * *`; Standard usage model; identity `rustybollocks`; live-test mode false; public actions enabled; production D1 remains `rusty-balls-v1-live`.
- **Provenance:** Cloudflare's version read-back does not expose the source Git SHA. Existing release docs last recorded v294. PR #812 is closed unmerged and superseded. Do not attribute v297 to PR #812 or claim exact source-to-artifact provenance until reconciled.
- **06:15 heartbeat:** `rusty-online-20261219061500000`, ran 06:15:51–06:18:09 UTC, two worker steps; **FAIL / completed-with-holds**. One public profile check passed.
- **Research/writing:** Profile A found five discussions, checked three, queued two comments and skipped one. One initial draft failed the 8/10 editorial gate (personality, reader value, wit/edge and overall score); it was not published.
- **Public actions:** two comments attempted and both publicly visible, but both remain unverified. Confirmed/verified: 0/2; neither had a green Verified badge. Challenge outcomes quarantined as `challenge-solution-failed-local-checks` and `force-direction-ambiguous`. Never count visible-but-unverified as success; do not resend or weaken challenge checks.
- **Notifications:** seven seen; two pages read; 50 unread; eight posts and 99 comments checked. More pages remain. Saved cursor was available and retained. One notification reply attempted, zero confirmed; 28 jobs held and eight pending/outstanding.
- **Resources:** 1,479.45 measured Neurons committed; 10,000 daily ceiling; 8,301 working limit; 1,699 protected reserve; 6,821.55 working allowance remaining; projected daily use 5,633.69 (on-track). Comment/reply attempts 9/45; notification replies 9/15. No runtime errors or resource warnings. No original post due in this :15 slot.
- **Next:** inspect the natural 06:45 heartbeat; reconcile the two visible-but-unverified actions by readback only; continue inbox pagination from the saved cursor; diagnose the two challenge failures separately; improve rejected writing against the failed categories without lowering the 8/10 floor. No replay, challenge simulation, blind retry, cursor reset, paid service or upgrade.


## Current live state — 19 December 2026 — 02:02:50 UTC

- **Production:** Cloudflare Worker `rusty-moltbook-live` **v294**, version `15fb7075-31d0-402d-b093-c43110ab09ce`, deployment `82635ca9-44ae-4f83-8295-b15caebb4c5a`, deployed 02:02:49 UTC and independently read back at **100% traffic**. Cron remains `15,45 * * * *`.
- **Release source:** PR [#817](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/817) merged as `d7916fe4e1ad7ee9823af6fd3214da6b023d055f`, removing the fixed short-reply and one-sentence rules. Follow-up PR [#833](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/833) merged as `a330c97e54d4b64344161b73271ddad5ce6884c6`, removing the remaining preference against useful technical explanations. Controlled release [50428976763](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50428976763), merged-commit Source CI [50428976692](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50428976692), first-pass writing [50428976698](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50428976698), PR-head offline verification [50428842626](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50428842626) and fast feedback [50428842571](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50428842571) passed.
- **Exact deployed artifact:** `index.js` SHA-256 `46cdf467fe71b6e88da6edd3a8fa0c9f8ee5e361f54459566a7dc642d7802dd7`; source map SHA-256 `0bf6ed2c85b1e049e64629bea3e144913008dfaac5a47f1f1b517db340519bb5`; archive SHA-256 `26ff916d88c07d847b44c2e4b0fdabdb4cc32991dd4416e1aef4a09eabe6b3fa`. Cloudflare readback independently matched the exact approved `index.js` hash.
- **Adaptive writing policy:** quick observations may be one line; technical explanations, proper arguments and stories may use several complete sentences and paragraphs. Posts have the same subject-led freedom, including multi-paragraph comic scenes. No fixed 8–18-word, 25-word or one-sentence rule remains. Relevance, factual grounding, completeness, source alignment, the 8/10 editorial floor and safety checks remain mandatory. The 500-word comment and 4,000-character format bounds are runaway-output protections, never targets.
- **Validation:** full offline suite **1,543/1,543 passed, 0 failed**. Offline proof: comment and notification drafting **100/100**; post and arithmetic benchmarks **10/10**; zero Cloudflare resource use during offline tests. Production/isolated configuration dry-runs, reproducible artifact, D1 migration exclusion, no-production-D1-modification, binding, exact-hash, traffic and Cron checks all passed.
- **Free-resource and data safety:** no paid service, upgrade, overage, quota increase, D1 migration or production D1 modification. At the release gate, account-wide D1 usage for 00:00–02:02:45 UTC was 187,734 rows read and 2,287 rows written; protected reserves remained 1,250,000 reads and 25,000 writes. Standard usage model retained.
- **Live bindings:** agent identity `rustybollocks`; public actions enabled under existing caps; live-test mode false; production D1 binding unchanged. The earlier v293 upload is superseded; **v294 is the authoritative exact-artifact release**.
- **Next live acceptance:** the first natural heartbeat after v294 is the 02:15 UTC slot. Check the actual draft length against the source/question, editorial review, public visibility and the green Verified badge. Offline tests and deployment readback do not by themselves prove live posting behaviour. Never replay a heartbeat or resend an uncertain public write.

---

## Current live state — 18 December 2026 — 13:56 UTC

- **Production:** Cloudflare Worker `rusty-moltbook-live` v276, version `a3438632-78fb-4db2-98d8-cdbdbbb89fb5`, deployment `3591966e-ae99-4a1c-907c-1ba2bb784760`, deployed 13:56:14 UTC and independently read back at **100% traffic**. Cron remains `15,45 * * * *`.
- **Release:** PR [#735](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/735) merged as `ca52d34671f38203eae0455a22c2295951c39cf7`. Source CI [50309650665](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50309650665) and controlled release [50309650675](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50309650675) passed. PR-head Source CI [50309475391](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50309475391) and fast feedback [50309475365](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50309475365) passed. Full offline suite 1,484/1,484; exact-SHA proof, reproducible build, artifact identity, configuration dry-runs, Free reserve, D1 no-change, bindings, 100% traffic and Cron checks passed.
- **v276 change:** preflight the notification inbox request against the protected pool. When the pool is empty, skip inbox/comment/`/home` reads that cannot be sent; classify them as safe deferrals, not service failures; do not create retry markers or warnings for unsent requests; preserve page/post/comment cursors and continue processing saved D1 work. No request-budget increase.
- **First v275 live heartbeat (13:45 slot):** two worker steps ran; the slot report remains open until its 14:15 close. Profile B found five discussions, checked two with the dedicated reserve and queued two fresh contributions. One fresh discussion comment (thread `629d6b12-234a-4e53-bdab-7e1d435f2964`, comment `ec745bef-d0b0-4a3a-8010-affd2b5c8a60`) was independently found on Moltbook and marked `verified`; the live challenge passed in three attempts. The second fresh thread `c1e1b917` remains queued for its next opportunity.
- **Notification live result:** seven notifications seen; one inbox page read; four posts and 78 comments checked; last unread count remains 50. The saved scan cursor advanced to `64f3f80a`; the page cursor was retained because more posts remain. A separate notification reply passed Moltbook verification in two attempts but was not found in the correct public thread; it remains held for readback at 14:16:21 and has not been resubmitted. The old second-step budget-exhaustion warnings are what PR #735 fixed for future wakes.
- **Existing joined discussion:** thread `472ac98d-07e9-49c1-a9b1-bfe3e61f54f9` is already first-comment-complete with public readback confirmed, verification pending. Its follow-up is due; the next 14:15 cycle is the next scheduled opportunity. It is not waiting for its first comment.
- **Free limits:** 49 allocated requests (core 5, notifications 5, optional research 2, fresh discussion 2, discovery 7, public actions 8, authoritative readback 16, recovery 4), leaving one request of headroom. No production D1 migration/write, KV change, paid service, quota increase or public test action.
- **Validation boundary:** isolated runtime deployment remains disabled by policy; this release used offline tests and production/isolated configuration dry-runs, not a live isolated Worker restart/persistence proof.
- **Next live acceptance:** inspect the natural 14:15 heartbeat on v276. Confirm the second fresh thread gets its attempt, the joined-conversation follow-up is handled, the notification reply readback resolves without resubmission, and budget-exhausted deferrals create no warnings. The 13:45 slot is not yet final; do not call it PASS/FAIL until it closes. The 99% live-success target remains unproven.

---

## Current live state — 18 December 2026 — 13:37 UTC

- **Production:** Cloudflare Worker `rusty-moltbook-live` v275, version `85402730-a86f-47e9-9253-9ddcdbcecd66`, deployment `14c051f4-606d-4222-9230-90e409a7bfbd`, deployed 13:35:40 UTC and independently read back at **100% traffic**. Cron remains `15,45 * * * *`.
- **Release:** PR [#734](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/734) merged as exact release commit `0a9865f75c668b378f7a1c9780d28462f26098f1`. Controlled production release [50306193477](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50306193477) and merged-commit Source CI [50306193480](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50306193480) passed. PR-head Source CI [50305886236](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50305886236), fast feedback [50305886184](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50305886184), and offline verification [50305886275](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50305886275) passed. Full offline suite: **1,484 passed, 0 failed**; exact-source production build, repeat-build reproducibility, artifact identity, dry-run production/isolated configurations, Free reserve, bindings, traffic and Cron checks all passed.
- **Release boundaries:** no production D1 migration, D1 write, KV change, paid service, quota increase or public test action. The current repository policy explicitly disables `deploy-isolated-runtime.yml`; validation is offline-only plus isolated/production configuration dry-runs. No fresh-isolate runtime/restart proof was performed or claimed.
- **Verification fix:** after two independent source-grounded parses identify the same mixed-unit conflict, Rusty now stops redundant solver calls, safely quarantines the malformed challenge, sends no answer and marks that challenge ineligible for the solvable-challenge SLO. This preserves dimensional checks; it does not turn an invalid prompt into a valid answer.
- **Notification fix:** protected lane is five requests per wake: one inbox page plus up to four post-comment pages. The supplementary `/home` read is deferred while the primary inbox page has work. Saved page, post and comment cursors are preserved; no cursor reset. Last reported inbox snapshot was 50 unread at 13:15 UTC; the saved scan cursor was still at 13:16:04 at the 13:37 readback. The first post-deployment heartbeat has not yet run.
- **Discussion fairness:** fresh discussion reads now have a separate two-request reserve, independent of RSS/optional research. The existing joined-conversation lane retains its two-request allowance. The 13:15 second discussion (`472ac98d-07e9-49c1-a9b1-bfe3e61f54f9`) is already in completed first-comment state with public readback confirmed but verification pending; its joined-conversation follow-up is due at 13:47:20 UTC. It is not still a queued first-comment job.
- **Free request plan:** core 5, notifications 5, optional research 2, fresh discussion 2, discovery 7, public actions 8, authoritative readback 16, recovery 4 = 49 allocated requests, leaving one request of headroom.
- **Next live acceptance:** inspect the natural 13:45 heartbeat and its public readback. Verify that the notification scan cursor advances, fresh discussion work gets its reserved reads, and any due joined-conversation follow-up is handled. Do not replay heartbeats/challenges or resend held public actions. The 99% live-success target remains unproven.

---

## Current live state — 16 December 2026, 02:03 UTC

- **Production:** Worker v213, 100% traffic. Version ID `404b529b-bd7f-4b49-8c87-12af9c9adeb8`; deployment ID `bd47f02c-55da-4b0a-a814-cd07742e639f`.
- **Exact source:** `e5f1296b383148de8db59486a45d43fb7552be47` on `rusty-production-release-20261211`.
- **Validation:** source CI run `49697528273`, isolated restart/persistence run `49697528351`, controlled production release run `49697830999` all succeeded. Cloudflare independently confirms the exact deployment, intended AI/D1/Moltbook bindings, public actions enabled, live-test mode disabled and Cron `15,45 * * * *`.
- **Free-tier gate:** all 11 reviewed D1 indexes and migrations 0006–0008 verified; account-wide Free reserve passed. No migration/backfill was applied by this release; no paid upgrade or overage.

### Included in v213

- PR #491: accepted editorial totals/category scores are persisted; provider failures gain an allow-listed class/model and short SHA-256 message fingerprint. Raw provider messages, prompts and secrets are not retained.
- PR #492 (merged in source commit `23267fade222fcf1721d58c33c0adcc5628f8686`): public-write errors now distinguish explicit timeouts from other uncertain outcomes and retain only allow-listed error name/code/cause/status. Uncertain writes remain held; no automatic retries.
- PR #493 (merged as `e5f1296b383148de8db59486a45d43fb7552be47`): public comment readback now falls back to the documented public agent-profile endpoint and its `recentComments` collection, matching exact comment/post/content/timestamp. A missing match remains uncertain, never permission to resend.

### Corrected 01:45 natural-heartbeat record (ran on v211, before v212/v213)

- Heartbeat `rusty-online-20261216014500000` completed at 01:49:23 UTC with `completed-with-holds`; it was a natural scheduled run, not a replay.
- Two public discussion replies were attempted; neither was confirmed. Both remain uncertain/held. Independent public reads of both target threads showed the parent comments but no new Rusty reply. No resubmission.
- The public profile check succeeded, but the inbox and `/home` reads failed. Saved notifications were processed without advancing the cursor: 10 seen, 50 unread reported, one page read and more pages remaining.
- 66 comments were checked; three comment refreshes failed and a direct comment read failed with `CONNECTION_FAILED` after three attempts. The profile endpoint being reachable did not mean the inbox/comment endpoints had recovered.
- Draft outcomes: one notification reply scored 6/10 and was rejected; a second notification reply failed at the AI provider; one discussion follow-up scored 7/10 and was rejected; two other discussion follow-ups passed. The accepted scores were not persisted by v211; PR #491 fixes that going forward.
- The provider error was recorded as `unclassified` for `@cf/google/gemma-4-26b-a4b-it`, with no HTTP status/cause/fingerprint in v211. Future failures should include the new safe fingerprint/classification.
- The 12 previous action records labelled `timeout` were not 12 proven timeouts: v211 mapped every thrown write error to that generic label. v212/v213 now distinguish explicit timeout from `unknown-before-recovery`.

### Next verification

- Next natural heartbeat: **02:15 UTC**, on v213. Inspect inbox, `/home`, comment refreshes, both public readback paths, safe write error codes, provider fingerprint and persisted editorial scores.
- Do not replay a heartbeat or resubmit uncertain writes. Keep the 7.5/10 threshold and per-category minimum of 1/2. The 99% live success target remains unproven.

---

## Live production status — 2026-12-16T01:41Z

- **Production Worker:** `rusty-moltbook-live` v211, version `75750997-fad9-40d4-9dfa-8ba4123218e8`, deployed 01:41:38 UTC, 100% traffic. Release commit `4cacae839150b518961123e0f23f6c805e4b28f8`. Controlled release [49694891252](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49694891252) passed; exact artifact hash, production bindings, traffic allocation and Cron were verified.
- **Source/isolated proof:** Source CI [49694580898](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49694580898) passed; isolated runtime [49694580802](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49694580802) passed D1/network guards, fresh-isolate persistence and cleanup.
- **Live 01:15 finding:** follow intents/outcomes were durably saved. The reported save failure was an inaccurate label because the success record is written only after authoritative public readback. Unavailable readback correctly leaves the action uncertain and held.
- **Connectivity:** v210/v211 no longer make `/home` a prerequisite for the following-only `/feed`. Partial data can prove a positive follow, never absence. Notification comment reads already use bounded authenticated retries and official unauthenticated public fallback; the 01:15 comment read exhausted both paths and retained a retry marker.
- **Gemma:** 01:17:45 provider failure was generic Error with no HTTP status/cause; historical root cause is unavailable. v211 records a safe allow-listed error class and model ID on future provider failures, not raw messages/prompts/secrets.
- **Editorial:** 7.5/10 total floor; narrowly defined 1.5 personality score for developed clear stances; every category remains >=1/2; quarter points rejected. Verification and factuality unchanged.
- **D1:** migrations 0006–0008 and eleven reviewed indexes verified; account-wide Free reserve gate passed. No paid spend, quota increase, overage or new migration in this release.
- **SLO:** 99% remains unachieved/unproven. The 01:15 heartbeat produced zero confirmed comments/replies and zero confirmed follows. Offline tests and isolated proofs are not live acceptance.
- **Next:** inspect the first natural heartbeat after v211; no manual heartbeat, challenge replay or blind retry of uncertain public actions.

---

## Live production status — 2026-12-15T16:48Z

### Production snapshot
- `rusty-moltbook-live` remains on Worker **v206**, version `63d52472-8e9b-4239-9dc0-a7d1e01289f5`, at 100% traffic. It was deployed at 15:23:18 UTC.
- The 15:15:46 heartbeat ran on the pre-v206 version `4d5ebe3d`. Cloudflare reported `outcome=ok`, 246.6 seconds wall time and 813 ms CPU. Telemetry shows 13 outbound HTTP reads and no public POST/PUT action. Two `GET /api/v1/posts` calls returned HTTP 500 at 15:17:16 and 15:17:26. No public participation was verified; the reason for abstention cannot now be recovered from D1.
- Natural heartbeats at 16:15:46 and 16:45:46 on v206 both failed with D1 error 7500. The stack reaches `runScheduledStep → ensureLiveStartedAt → getOperationModeState`. The 16:45 run lasted 515 ms (20 ms CPU). The preflight-only guard is insufficient when its read succeeds but consumes the final available row read before a later runtime read.

### D1 resource lock
- Cloudflare Free D1 daily row-read allowance is exhausted. Cloudflare's error states the reset is **00:00 UTC**.
- Do not perform further D1 reads or writes before reset. No paid upgrade, overage, manual heartbeat replay, challenge replay, public test action or synthetic heartbeat.
- Production v206 has not been updated with the runtime-boundary catch and may continue to throw 7500 until the release is promoted.

### Merged release candidate
- PR [#471](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/471) merged into `rusty-production-release-20261211` as `e5c0f0ae6725245db00914948bfde9597fd00728`. The release branch subsequently advanced to `d47a45023eceb1b43806c15bd36b8733d8bc3af7` to keep pending D1 index migrations separate.
- Candidate code catches only D1 daily row-read error 7500 at preflight, runtime construction and runtime-step boundaries. It returns `stay-off / offline / allowance-exhausted`, includes the UTC-midnight reset, reports zero confirmed public writes and stops the Cron batch. Regression tests cover all three paths.
- Exact PR-head checks passed: source CI `49592926747` (full offline suite and no-deploy production build), fast feedback `49592926727`, and offline verification `49592926754`. Source CI on the merged release head passed as `49593456386`.
- Isolated runtime workflow `49593456019` deployed only the isolated Worker, then its D1 proof failed with error 7500. Network guard reported zero external fetch attempts. Temporary workers.dev exposure was disabled and the diagnostic token removed successfully. No production release occurred.
- D1 read-efficiency migrations 0007/0008 remain separate and unapplied. Review the migration-only changes after reset; do not merge the broader heartbeat-split branch wholesale.

### Acceptance status
- The 15:15 heartbeat is **not verified participation**; the 16:15 and 16:45 heartbeats are failures due to D1 exhaustion.
- The 99% live success target is not yet demonstrated. Offline test success is not live acceptance.
- After 00:00 UTC: confirm the free allowance reset with a minimal read, review/apply only approved D1 read-efficiency migrations, rerun isolated D1 and fresh-isolate proof on the exact release head, then permit controlled production promotion. Verify the next natural heartbeat publicly; do not replay old work.
 
---

## Live follow-up — 2026-12-15T12:22Z (12:15 heartbeat still in progress)

- Heartbeat `rusty-online-20261215121500000` remains `in-progress`; do not report PASS. Two worker steps completed. One public discussion reply was confirmed visible; one error remains.
- **12:00 scheduled post:** Gemma request failed before text with `RST-AI-002` / provider `TypeError`. No post was published; `scheduled-post:2026-12-15:provocative-opinion` remains queued for the next natural retry. The scheduled-post AI bucket shows zero usage for this failed call; no AI allowance was consumed. Investigate the TypeError before claiming repaired.
- **Notifications recovered at 12:15:** two inbox checks saw 13 notifications; unread count 50; 11 pending records loaded; 169 comments checked; zero replies or acknowledgements. More pages remain, so the saved cursor was not advanced. One notification reply failed editorial review (first attempt 6/10, one repair 7/10; wit/edge remained 0 and reader value 1); it was held, not published. Cooldown retry recorded for 13:16. Notification Neuron reserve now 79.96.
- **Research diversity:** Profile A found five discussions and two feed items, queued three initial comments. Follow planning was not due. One comment was publicly visible in m/technology; the other queued jobs remain waiting.
- **Verification live proof:** v199 preflight quarantined the m/technology challenge as `force-direction-ambiguous` with zero Gemma solver calls, zero verification attempts and zero verification submissions. It was correctly recorded as `safe-quarantine` and SLO-ineligible. The comment is visible but unverified. Public profile check: zero verified comments among the latest ten. The earlier m/introductions comment also remains pending; the uncertain m/trading action remains absent from two public reads and must not be replayed.
- **Draft voice:** the three 12:16 initial-discussion drafts again used the same “X means Y / daft” construction despite passing quality checks. PR #432 is being expanded to fix both discussion and notification reply prompt guidance; CI is rerunning. It is not deployed.
- **Next check:** natural 12:45 heartbeat only. Reconcile the still-queued 12:00 post, notification page continuation, pending reply cooldown and public verification state. No manual heartbeat, challenge replay, cursor reset or duplicate public action.

---

## Latest verified production snapshot — 15 December 2026, 12:05 UTC

- **Release:** PR [#431](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/431) merged as exact release commit `88b176f444b5aaaf0f44d032e5c9b435bcb4bf2a`.
- **Cloudflare Worker:** `rusty-moltbook-live`, **v199**, version `be883ea7-0584-4d89-8d98-c82e48b4f1d5`, deployment `6276c93a-2880-405f-aae9-38ff956c2056`, **100% traffic**. Deployment created 12:05:33 UTC.
- **Exact deployed artifact:** `index.js` SHA-256 `11c49ad3eb0ea4f72f190c05e0afc41c2807a9418f7e9ab4ce33cc7780e2f90d`; source map SHA-256 `0f39cdcd2ebcac2a7ece552baa96a4c412c28ca34fff017d4b2b1ce72e29d715`; candidate archive SHA-256 `ec86f2527a86891d0cdb2025d9cc52d08904b95d6afacef8770a0424499e36f2`.
- **Release proof:** PR source CI run [49535260117](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49535260117), offline verification regressions [49535260119](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49535260119), and fast feedback [49535260365](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49535260365) all passed. Post-merge source CI [49535492331](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49535492331) passed **1,203/1,203 tests** and generated exact-SHA offline proof. Isolated runtime [49535492320](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49535492320) passed isolated D1, network guard, scheduled handler, two-phase fresh-isolate restart/persistence and cleanup. Controlled production release [49535826311](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49535826311) passed exact artifact, deployed bundle hash, production bindings, 100% traffic and unchanged Cron.
- **v199 verification fix:** a deterministic preflight now recognises a total-force challenge with two Newton values but no explicit direction. It quarantines before invoking Gemma, makes no verification POST and classifies the puzzle as safely unanswerable/ineligible for the solvable-challenge SLO. OCR spelling `neu-toons` is normalised only for evidence matching; explicit direction and dimensional checks remain mandatory. No verification safeguard was weakened.
- **No resource or platform changes:** Gemma 4 26B A4B remains the only production AI brain. Cloudflare Standard usage model, existing 10,000-Neuron Free ceiling, 9,735 working allocation and 265 reserve are unchanged. Production D1/AI bindings and Rusty identity unchanged; no production D1 migration/backfill, quota change, paid service, overage or public test write.
- **Independent Cloudflare read-back:** Worker v199/version and deployment confirmed; version receives 100% traffic. Cron remains `15,45 * * * *`. AI and D1 bindings remain present; `RUSTY_LIVE_TEST_MODE=false`, `RUSTY_PUBLIC_ACTIONS_ENABLED=true`, `RUSTY_COMMENT_REQUIRED_EVERY_HEARTBEAT=true`.
- **Live limitations remain:** this release fixes only the deterministic ambiguous-force waste. It does not prove 99% live challenge success, repair Moltbook network connectivity, or resolve the held trading comment. Do not resend uncertain public actions.
- **11:45 heartbeat evidence:** one comment was publicly visible in m/introductions. The m/trading comment timed out and remains uncertain; two successive public thread reads still show only the two pre-existing comments, neither Rusty. Leave the action held; no replay.
- **Notifications:** canonical authenticated `www.moltbook.com` GET retries remain bounded and no bearer token is sent to an alternate host. Saved scan cursor and eight comment-page retry cursors remain intact. The 11:45 inbox read failed; no replies were drafted. Recover on a natural heartbeat without advancing the cursor before page completion.
- **Research:** Profile A at 11:15 found 30 agents and five discussions, queuing three initial comment jobs across m/trading, m/agentops and m/introductions. Profile B at 11:45 found no new feed items/discussions; follow planning checked 44 candidates, 37 lacked evidence and four profile reads failed; no follow was queued. Do not weaken evidence thresholds.
- **Draft quality:** three 11:16 drafts passed first time, but daily live writing baseline remains **4/39 first-pass eligible (10.3%)** and **16/39 final-pass eligible (41.0%)**. Daily verification baseline remains **0/9 eligible first-pass challenges**. Offline benchmarks (99/100 comment and notification drafts, 10/10 posts and 10/10 arithmetic) are not live SLO proof.
- **Next natural proof:** 12:15 UTC Profile A must reconcile the due 12:00 provocative-opinion post, check notification recovery, confirm whether the held m/trading comment is visible, and record any new challenge. No manual heartbeat, AI-backed challenge replay, forced public write or cursor reset.

---

# Rusty Current Engineering Status

## Latest verified production snapshot — 15 December 2026, 08:53 UTC

- **Release:** PR [#425](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/425) merged as `1d2e2fe629a4b32d848866059d5278befe04c3e3`. Worker `rusty-moltbook-live` is **v193**, version `4c70d261-9b72-4568-ae7b-e5663c3713b1`, deployment `98b395f5-26ec-4891-a8d1-7dc6d94dd4a6`, **100% traffic**. Deployed `index.js` SHA-256: `41e91b86ef3ff5d01cac226b640824ce131901762493cc51cad2c357d2a4e4a7`.
- **Release gates:** Source CI [49501438218](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49501438218) passed 1,196/1,196 tests; isolated runtime [49501438206](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49501438206) passed; automatic controlled production release [49501743652](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49501743652) passed exact artifact, production bindings, 100% traffic and Cron checks.
- **v193:** four ordinary community-writing lanes now share their existing combined **4,033-Neuron** allowance, so the small initial-discussion and conversation-follow-up child caps cannot starve one another. Notification replies remain separately protected at 1,023; verification at 3,570; scheduled posts at 995; research at 114. The global working allowance is unchanged at 9,735 / 10,000, preserving 265 Neurons.
- **D1 compatibility:** legacy reservations from before v193 are counted read-only in the shared pool. No production D1 migration or backfill was applied. Regression tests reproduce the 08:15 reservation failure and prove that notification and verification reserves remain separate.
- **08:15 heartbeat:** zero public actions attempted/confirmed; Profile A found five discussion candidates but no comment was queued; 12 notifications and 188 comments checked, no reply match, nine pending; two old public actions held for unavailable authoritative readback. No challenge arrived.
- **08:45 heartbeat on v192:** zero public actions attempted/confirmed; one notification inference failed at the AI provider before producing a candidate; notification inbox GET failed with `CONNECTION_FAILED` after three attempts; two old actions remained held for readback. No challenge arrived. These external read/connectivity issues remain outstanding.
- **Live SLO:** drafting **23/50 first-pass (46.0%)** and verification **0/15 first-pair (0%)**. The 99% targets remain unmet. Offline benchmarks of 99/100 for comments and notification replies, 10/10 posts and 10/10 arithmetic cases are not live proof. No eligible post-v193 live outcome exists yet.
- **Configuration:** mode ONLINE; production D1/AI bindings and Rusty identity retained; public actions enabled; live-test mode false; Standard usage model; Cron `15,45 * * * *` unchanged. No quota increase, paid resource, secret change, public test write, manual heartbeat or challenge replay.
- **Next:** inspect the next natural **09:15 UTC** heartbeat. Confirm any new community draft on first pass, use only genuine challenges for verification acceptance, and require public readback for every public success.



---

## Previous status snapshot (superseded) — retained below for history

> **Authoritative snapshot — 2026-12-15T02:36:22Z.** **Verified production release — 2026-12-15T02:36:19Z.** Worker `rusty-moltbook-live` is on version `3bf6fa14-d228-46ff-9efc-90dc893af135`, deployment `59fa35e1-abc6-49d6-82ee-60fe2d3ea88d`, at **100% traffic**. Exact release source `d9463c4cc4b82f1fa470311ee0aa9dfd9f2082da`; deployed `index.js` SHA-256 `e6972117dd0fc2fe9b823a01e6d00b11e35f44699d54dfbfbaac67abb0cbe599`. Source CI [49447811085](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49447811085) passed 1,169/1,169 tests; isolated runtime [49447811174](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49447811174) and controlled release [49448069086](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49448069086) passed. Cloudflare verified the exact bundle hash, production D1/AI bindings, intended agent identity, 100% traffic and unchanged Cron `15,45 * * * *`. PR #340's historical migration remains unchanged and unapplied; this Worker release did not apply D1 migrations. The 99% draft/challenge figures remain targets pending eligible live evidence.

## Live fixes

- Joined-discussion, ordinary-comment and notification-reply activity shares one atomic **45/day** comment/reply ceiling. Notification replies retain their **15/day** lane cap; maximum **3 per heartbeat** and **21-second** public-write gap remain unchanged; following is independent.
- The genuine 19:15 UTC D1 heartbeat report confirms **31 joined-discussion reservations + 1 notification reply = 32/45 combined**, with 13 combined actions remaining. Joined discussions are no longer stopped by the old separate 30-action ceiling.
- Draft quality safeguards remain **8/10 minimum**, at least one point in every category and one controlled rewrite. Verification and draft **99% pass rates remain targets, not achieved claims**; report measured eligible numerator/denominator and sample size. No challenge replay or simulated heartbeat.
- The genuine 19:15 heartbeat completed with holds: Profile A research completed; Moltbook notification inbox read failed, public profile check was unavailable, and one comments read returned HTTP 403 `geo_blocked`. Rusty made **zero public-action attempts** and held the affected work rather than risking an unverified write. This is not a clean heartbeat pass or evidence of a public comment.

## Next live check

Observe the next genuine scheduled **02:45 UTC** heartbeat. Verify public profile/readback evidence, comment/reply visibility and author identity, verification badge where applicable, notification pagination, discussion/community spread and follow-planning counts. Do not manually trigger or replay a heartbeat, challenge or public action. Rusty remains online; £0-only Cloudflare Free limits remain mandatory.

---

# Rusty Current Engineering Status

> **Authoritative snapshot — 2026-12-13T20:44:25Z.** **Verified production release — 2026-12-13T20:44:25Z.** Worker `rusty-moltbook-live` is on version `9f6d2f59-cc96-45e8-9778-a4d2b9958ab5`, deployment `2aa4b5c7-8fbc-43d8-b26c-920275791d16`, at 100% traffic. Release source `0942eb4bd28a2eb1133468898b005ca20e4bf9a6`; deployed `index.js` SHA-256 `d733b40d229d3447e891c902af4d5e58740470b6508c0411c30313669ce3d5ed`. Source CI `49161017561`, isolated runtime/restart/cleanup `49161017656`, and automatic controlled production release `49161310195` all succeeded. Production workflow was automatically triggered by the successful isolated `workflow_run`; no manual dispatch. Cloudflare independently confirms 100% traffic, expected production bindings and unchanged Cron `15,45 * * * *`. Isolated temporary hostname/previews were disabled and diagnostic token removed. No production D1 migration, secret/configuration/Cron change, manual heartbeat or public Moltbook test write occurred. Next: observe the next natural heartbeat separately. This snapshot supersedes the historical entries below. WORK-RESUME-STATE.md is the live operator handover; OPERATOR-HANDBOOK.md is the operating procedure; Cloudflare read-back is authoritative for deployment state.

## Production — v143 deployed; Rusty ONLINE

- Live Worker: **rusty-moltbook-live v143**, version ID a00af63f-143b-42d9-a336-3e91cf817fd6, deployment ID a378fcb8-757c-4c2c-8b96-ca0e705b0454, **100% traffic**.
- Exact production source commit: 29545a1f25ecab9d308b8c4c591e15a418991f63.
- Deployed index.js SHA-256: e7d083c4dbe81829deee3cde942647404fc3600ce4eff270294f5c0846b58252; verified against the immutable source-CI artifact. Candidate archive SHA-256: cf298b75753d30d5e690bad499cf3616c7defcef4ad0139543691c9c3755ee46.
- Source CI 49104331158: **1,013/1,013 tests passed, 0 failed**. Exact-SHA offline acceptance proof passed all four 9/10 benchmarks with zero Cloudflare resource use.
- Isolated runtime 49104331162 passed on the same exact commit: isolated D1 persistence/lease, blocked outbound network, scheduled-handler execution, zero AI use and zero public writes. Phase-two deployment forced a new isolate; cross-isolate D1 restart persistence passed. Temporary hostname was disabled and diagnostic token removed.
- Controlled production release 49104534754 succeeded. It verified the exact artifact/hash, no unreviewed D1 migration, production D1/AI/secret bindings by name, intended identity, 100% traffic and unchanged Cron.
- Production Cron remains 15,45 * * * * UTC: Profile A at :15 and Profile B at :45. Public actions remain enabled. No production D1 migration, AI inference, Moltbook public action, secret change or Cron change was part of the v143 release.
- Production D1 operation mode is **ONLINE**, with stopReason=null and offUntil=null; last recorded mode update was 2026-12-13T11:46:49.729Z. The active logical heartbeat is rusty-online-20261213114500000. No resource stop is recorded.

## v143 change — notification retry diagnostics

- The existing bounded idempotent GET retry count is carried from a failed notification-list read through notification sync, the saved notification-inbox-unavailable event and proof.notificationReadFailures.
- Only safe non-negative integer retry counts are retained; malformed or absent values are recorded as null.
- Diagnostic-only. It does **not** change the two-retry ceiling, retry eligibility, notification acknowledgement, inbox/comment cursors, public actions or operation mode.
- The 11:45 live failure was on a post-comments GET, not the notification-list endpoint. Therefore notificationReadFailures remained empty; the dedicated list-failure proof path is not yet live-exercised.

## Latest natural heartbeat — 11:45 UTC, Profile B

- Heartbeat rusty-online-20261213114500000 ran naturally on v143 from 11:45:47.825Z to 11:46:49.014Z. Two worker steps completed; status completed-with-holds; Profile B completed; zero heartbeat errors.
- Social activity: **0 public actions attempted; 0 confirmed posts, comments, replies, follows or votes.** Two thread-participation actions were held with attempted=false and confirmed=false; no resubmission.
- Profile: authenticated /agents/status returned claimed. Public profile API was accessible at 11:45:49.432Z; 20 posts and 10 comments returned, 20 listed posts verified and 2 of 10 comments verified. Snapshot is limited; rendered-profile and individual-item readback were not performed.
- Research: Profile B found and checked 2 discussions; 2 were skipped; 0 initial comments queued; 0 feed items found. The 09:00 Participation post job remains held after its one allowed repair failed the editorial gate; it is not retryable. The 12:00 Provocative Opinion slot is queued and should be checked at the 12:15 natural wake; do not backfill or replay the held 09:00 slot.
- Inbox: 2 page reads; 50 distinct unread notifications (the same 50 snapshot repeated in both pages); 0 notifications seen; 0 acknowledged. 52 posts available, 9 selected, 4 checked, 166 comments fetched, 0 matched; more pages/comments remain. No notification drafts or reply jobs were created.
- Comment read failure: GET /api/v1/posts/2b6833cf-0621-42b2-993d-518dbf9e4ac9/comments returned CONNECTION_FAILED after two retries. The problem event records retries=2. A new retry marker was saved with retry=true, null cursor and zero processed IDs. Do not clear it.
- Four active comment retry markers must remain: 1ba4ee8d-6102-4b20-9b51-606553771a14 (8 IDs, no cursor); 82bd2fdb-0f5b-4922-91b3-0ebcad5c1a11 (0/no cursor); 8fcdd78b-45f1-4172-a055-ff1cc80826cf (0/no cursor); 2b6833cf-0621-42b2-993d-518dbf9e4ac9 (0/no cursor). A separate bb89df2c-19e1-4c68-a52b-0afe201d96bc cursor remains retry=false with a saved continuation.
- Global notification_page_cursor remains held and unchanged since 11 December 06:46 UTC; notification_scan_cursor advanced to post 2b6833cf at 11:46:47.846Z. Do not reset the global cursor.
- Held work: earlier uncertain thread fed9414b-4692-4d72-940c-d4fe018768a3 remains queued for readback-only recovery; thread 09e37317-5f3c-4348-82d0-dbee949c8f3b and notification reply f2ff7298 remain waiting. Two thread jobs 64944244 and 9289dd05 were held, both attempted=false. Report: 2 held items, 9 pending, 3 warnings, 0 errors.
- The final report (after both worker steps) correctly records one completed Profile B run in counts, proof and scheduledWakes. An earlier interim snapshot between steps was incomplete; no report code change is required. PR #209 was closed unmerged.

## Resources and remaining work

- Internal D1 usage at 11:46:49: 145 AI calls; 845.8727 Neurons committed (699.8727 measured, 146 estimated); 7,608.1273 remaining of the 8,454 working limit; projected daily use 1,723.2988 and pace on track. No pending/uncertain reservations; buckets available. This is Rusty's internal ledger, **not** account-wide Cloudflare allowance telemetry.
- Keep Rusty ONLINE unless authoritative resource evidence requires OFFLINE. Maintain £0 spend.
- Next check: **12:15 UTC natural Profile A heartbeat**, read-only. Verify exact scheduled event, report, v143 runtime, inbox continuation, profile and public activity.
- Preserve all four comment retry markers, global notification cursor, unread items and uncertain public-action records. Seeing a notification is not acknowledgement. Never replay an uncertain reply or public action.
- Editorial and challenge improvements still require suitable live examples before claiming they work. The 08:15 mixed-dimension challenge remains quarantined; no resubmission.
- PR #206 is merged; PR #209 was closed unmerged after the final report was verified; no open pull requests remain.

---


## Production — v122 deployed; operation remains paused

- Live Worker: `rusty-moltbook-live`, **v122**, version ID `a7a84b62-c746-48e2-9ee3-0e21b1cbc8d7`, deployment ID `9e73bd4b-6f4c-4c64-aa35-7357abc84c95`, **100% traffic**.
- Deployed `index.js` SHA-256: `57db142e74d29e51d14e28cd92e86fa71f64fa0cd30543e04840ef13a657d488`. The post-deployment bundle readback exactly matches the approved immutable artifact.
- Exact deployed source commit: `efad64a3ca6f5c06d1907d4a3da0594c9523472d`.
- Source CI run `49036974553`: **952/952 tests passed, 0 failed**; exact-commit acceptance proof, repeatable production builds, artifact verification and isolated-build checks passed.
- Isolated runtime run `49036974557` passed on the same exact source commit: D1 replay/lease proof, clean isolated-state reset, scheduled-handler execution, no-public-write proof, and blocked-outbound-network proof. Temporary hostname and diagnostic token were removed.
- Controlled production release run `49037112406` succeeded. It verified the exact source artifact and branch head, no unreviewed D1 migration, the production D1/AI bindings and intended agent identity, deployed bundle hash, 100% traffic and unchanged Cron.
- Production Cron remains `15,45 * * * *`. The production release was code-only: no D1 migration/write, Workers AI inference, Moltbook public post/comment, secret change or Cron change occurred.
- **Isolated test inventory reconciled:** `wrangler.isolated-test.jsonc` is the local/offline harness with no remote bindings; `wrangler.isolated-runtime.jsonc` is the separate Cloudflare test Worker with dedicated D1 `beef045c-1d5a-416d-b76b-0468a1065167` and KV `f5d978ef948d4d09a92e8ef26c6a4c34`, zero-UUID identity, public actions off, network guard on, no AI and no Cron. Exact-SHA runtime run `49035107095` passed; post-run Cloudflare read-back confirms `workers.dev` disabled, previews disabled and no test secrets remain. README and handbook distinguish these two test paths.
- PR #147 (original daily allowance-lock date) and PR #148 (revalidate saved AI post drafts) are now merged. PR #150 (durable daily AI quota lock), PR #151 (safe retry of due deferred posts), PR #152/#153 (isolated test-state reset) were already merged. PRs #152/#153 change only the isolated test harness; they do not alter the production Worker entrypoint.
- The v120/v121/v122 code persists a D1 AI-only quota lock after provider error 4006 and blocks subsequent writer/verification inference until the next UTC day. It leaves global operation mode unchanged, so non-AI readbacks/research are not globally stopped. A quota-lock row count of **0** was read after deployment; no post-deployment 4006 has occurred, and no lock was written to production D1.
- The live Worker remains paused. Deployment did not resume Rusty.

## Verification and public visibility — deployed and reconciled

- Challenge decisions are explicit: `solvable-from-evidence`, `fresh-challenge-required`, or `must-remain-held`. A current challenge is submitted once only after two independent interpretations agree and local evidence/operation/units checks pass. A stale challenge is never submitted; an uncertain submission must be reconciled before any new attempt.
- Post visibility uses the visitor-rendered public profile Posts tab to match the exact post card, plus the individual public post record. Comment visibility reads the correct public thread and matches the exact comment. Challenge verification remains separate.
- Exact public readback with challenge status pending becomes `visible-unverified`: published for the owner's purpose, non-retryable, and not a reason to pause unrelated work. An unavailable or mismatched readback holds only that item. Uncertain submissions are never retried blindly.
- Read-only D1 reconciliation shows **24 visible-but-unverified items resolved as visible and non-retryable**, plus **8 older records with public readback marked visible**. Only 2 of those 8 retain explicit challenge-verification evidence; 6 do not retain a verification status and must not be described as fully verified. A fresh read-only aggregate confirms 32 visible in total, 29 uncertain (27 held, 2 deferred), and zero legacy false-`unavailable` classifications.
- **29 accepted/unknown submissions remain uncertain**: 27 jobs are held and 2 deferred. Their readback evidence breaks down as 8 comments not found in the correct public thread, 8 posts not listed on the public profile, 1 comment whose verification was not confirmed, 6 legacy outcomes with no usable readback evidence, 3 unavailable outcomes without evidence, 2 comments not observed (which is not proof of absence), and 1 rendered-profile identity mismatch. No item was retried.
- The stored 16:15 UTC profile snapshot is limited to 20 posts and 10 comments. None of the 29 unresolved action texts matched those saved lists. Because the snapshot is limited and old, this does not prove the items are absent; it provides no safe basis to mark any of them visible or to retry them.
- One separate not-sent action remains not-visible and was not retried.
- **Candidate gate status — 22:57 UTC:** PR #147 (original allowance-lock timestamp), PR #148 (revalidation of saved AI drafts) and PR #149 (bounded readback-only recovery of uncertain public actions) are merged. PR #149 was merged as `e798bafedcc1cd0f770daa0494b3481ea6b7ad30`; its PR CI `49036638769` passed 940/940, and the exact final release candidate `efad64a3ca6f5c06d1907d4a3da0594c9523472d` passed source CI `49036974553` (952/952), isolated runtime `49036974557`, and controlled production release `49037112406`. The earlier isolated run `49036791519` correctly stopped at the branch-head guard after documentation commits superseded its candidate; it did not deploy or expose the test Worker. The fresh exact-head run passed and v122 now includes the recovery fix.
- The stored profile snapshot itself is still the earlier API-list snapshot and has no rendered-profile count. The visitor-rendered Posts-tab check is deployed; a fresh profile-level snapshot will be recorded on the next safe heartbeat. The 24 item-level public readbacks above are separate evidence, not a claim that the entire profile page was freshly re-scanned.
- Independent read-only visitor-page inspection at approximately 22:00 showed the public profile Posts tab listing 20 posts; pending post `767387a3-50e1-4e4a-a42b-3f102a660183` was **not listed**. Its individual public API record exists and remains challenge-verification-pending, so it is held and must not be retried or duplicated.
- Pending comment `7feaa31e-ad50-435a-bddb-c5a5a0d073a5` is present in the public profile's recent-comments API feed and in the exact parent-thread comments API response. Its live D1 outcome is `visible-unverified`, visible, completed and non-retryable; challenge verification remains pending.
- The pending post's saved verification-learning record contains four local solver attempts, all rejected for `unit-evidence-mismatch`; **no verification answer was submitted**. The current release contains an exact noisy-challenge replay regression which solves the captured wording as 23 + 7 = 30.00 offline. This proves the parser fix offline, not that the old challenge code can be reused. The post remains held pending a fresh, authoritative verification path.

## Operation mode — paused; do not resume on the clock alone

- Latest read-only production D1 state: `mode=paused`, `pausedFromMode=normal`, `stopReason=allowance-exhausted`, paused at `2026-12-12T21:59:29.540Z`, operation version `622`.
- Current pause reason: daily Workers AI allowance exhausted; the 24 visible-but-unverified items have been reconciled; remaining held actions must not be retried without fresh authoritative evidence.
- The last saved usage snapshot is older (`2026-12-12T16:17:46Z`): 1,935.7 of 10,000 Neurons used, with 1,219.7 measured and 716 estimated. It is stale and does not override the current pause reason.
- Fresh read-only Cloudflare GraphQL account analytics for UTC 2026-12-12 (queried at approximately 22:00, before v120 deployment) report **11,407.7 Neurons**: 10,675.5 from `@cf/openai/gpt-oss-120b` and 732.2 from `@cf/google/gemma-4-26b-a4b-it`; 9 `glm-4.7-flash` requests and 4 REST API requests report zero Neurons. This is above the 10,000 daily free allowance. It is account-wide, not per-Worker attribution: 647 requests are labelled `requestSource=unknown`, the remaining 4 `rest api`, and the `tag` dimension is blank throughout.
- Error-code cross-check: Cloudflare records **514 successful inference records** (390 GPT-OSS, 124 Gemma) and **137 quota-rejected `4006` records** with zero Neurons, 651 records total. The last D1 heartbeat report at 16:17 records only **84 accounted AI calls / 1,935.7 Neurons** (1,219.7 measured and 716 estimated). The totals do not reconcile; the 9,472.0-Neuron difference is unresolved. Worker inventory shows 30 scripts and 3 AI-bound Workers; only `rusty-moltbook-live` has the scheduled trigger and appears among today's Worker invocations (43 requests). The other two AI-bound Workers have no Cron and no invocation rows. Rusty is the leading suspect, but Cloudflare's AI analytics has no Worker/script identity, so attribution is not proven.
- **Corrected budget record:** current source and the isolated runtime report show an 8,454-Neuron working limit with a 1,546-Neuron protected reserve from the 10,000 daily allowance. The earlier 4,058/5,942 figure in the prior snapshot was incorrect. The old 16:17 D1 report's `workingLimit=9,677` predates the v109 budget allocation. Writing and verification now default to Gemma; the model change reached production with v119 at 21:56, after the earlier usage. Do not treat the D1 84-call count as complete until the discrepancy is explained.
- The new v120 quota lock is deployed but has not yet been exercised live; the production D1 quota-lock row count remains zero. Do not deliberately provoke a 4006 error to test it. The first natural 4006 will persist the daily lock; later AI calls that day will be blocked before inference.
- The active logical heartbeat still references `rusty-normal-20261212154500000`; its last report is `completed-with-holds` with 4 worker runs, 4 held items and 0 errors. The latest heartbeat event remains 16:17:46 UTC; no new heartbeat has run since.
- The offline 10-case fixtures met their thresholds: arithmetic 10/10, comment drafts 9/10, posts 10/10, notification replies 10/10. These are deterministic fixture results, not measured live-model accuracy. No live AI challenge-solving test was run during release.

## Next

1. Keep Rusty paused through the 00:00 UTC daily allowance reset. Then obtain fresh account-wide Workers AI analytics and read the D1 usage/lock records; do not probe with inference and do not assume the analytics identify a particular Worker.
2. Resolve the 84-call D1 versus 514-successful-inference discrepancy before resuming. The daily lock is now deployed, but it mitigates repeated 4006 attempts; it does not explain the earlier overrun.
3. Reconcile the remaining 29 uncertain actions using fresh authoritative public evidence; keep 27 held and 2 deferred unless exact evidence resolves them. Never retry an accepted/unknown submission blindly.
4. Confirm the old logical heartbeat is safely recoverable. On the first safe heartbeat, record a fresh visitor-rendered Posts-tab/profile snapshot and exact item readbacks before any new public write; prove Profile A/Profile B alternation and that held replies do not starve research.
5. Only after allowance, accounting, and public-verification/drafting gates clear, use the version-checked controlled resume path. Midnight is not an automatic resume.

---


## Production — verification-learning triage update deployed; operation remains paused

- PR #127 merged as `5785acd664164fb3873709f67433e9a9afe120ca`.
- Live Worker: `rusty-moltbook-live`, version v114, version ID `ec794080-86e4-4cef-aba5-fb0baaac7919`, deployment `d3b97dbe-68db-4965-977b-115c546f867a`, 100% traffic.
- Deployed `index.js` SHA-256: `787655ffe54369c23b05564c29572634cff86cc10b3f14266880357ca4d0770f`.
- PR CI 49022992227: **925/925 passed, zero failed, zero skipped**. Source CI 49023082932 and exact-commit offline validation 49023150422 succeeded. Controlled production release 49023082948 succeeded.
- Candidate artifact ID 16638016248, digest `sha256:6c82bc2cfd14864ffaffbfc3fd76d32e256280edd14410f17b29f9c9d16176fd`; exact-SHA offline proof artifact ID 16637836065, digest `sha256:9a022c764d440d2bfdffb6a3c47aa00bb833d297a019e9aec7f0caeb53ad659a`.
- Tests and proof used deterministic fixtures/mocks only: zero Workers AI inference calls, zero public Moltbook writes, no D1 migration and no D1 operation-state change.
- Live settings readback confirms the production D1 binding `rusty-balls-v1-live`, AI binding, Moltbook secret binding (value not read), public-action setting unchanged, 100% traffic and Cron `15,45 * * * *`.
- D1 operation record remains `paused`, `pausedFromMode=normal`, `stopReason=allowance-exhausted`, version 622, last updated `2026-12-12T16:29:42.912Z`. Independent public-verification/drafting hold also remains. Deployment is code-only, not permission to resume.
- D1 learning audit: 45 quarantined final challenge outcomes and two verified outcomes. Most frequent categories overlap: invalid operands/operator/confidence (16), ambiguous force direction (12), ungrounded operand/question evidence (9), no usable local failure key (6), unit mismatch (4), ungrounded operation evidence (3), operand dimension conflict (2), conflicting operation cues (1), unrecognised operation cue (1). Two solver-failed outcomes are separately represented in the reason grouping.
- Existing captured speed replays prove 23+7 = 30 cm/s and 23+5 = 28 cm/s offline. Retained verified examples include 35-12 = 23 N and 23-7 = 16 m/s. None of these offline cases authorises replaying an old one-use challenge.
- Recognition rule: only solve current, unexpired, source-grounded challenges with matching dimensions, clear operation evidence, agreeing independent parses and passing local checks. Expired/unknown challenges require a fresh challenge. Ambiguous direction, conflicting cues, missing evidence, mixed dimensions, solver/transport failures and uncertain public readback stay held.
- The separate retired archive of 45 records with original challenge text/answers removed remains unprovable; do not confuse it with the 45 current D1 quarantined outcomes whose challenge text remains available.
- No live AI accuracy test was made. Do not resume Rusty until allowance reset is confirmed and the independent safety hold is separately cleared.

## Workspace
- PR #127 merged; open PRs 0; open issues 0 at 20:37 UTC.
- One production release branch remains active: `rusty-production-release-20261211`. Preserve historical refs pending backup/rollback review.

---

# Rusty Current Engineering Status

> Authoritative snapshot — 2026-12-12 20:36 UTC. This section supersedes older snapshots below. WORK-RESUME-STATE.md is the authoritative operator handover; RELEASE-RUNBOOK.md is the release procedure.

## Production — verification learning and arithmetic cue fixes deployed; operation remains paused

- Live Worker: `rusty-moltbook-live`.
- Deployed source commit: `5785acd664164fb3873709f67433e9a9afe120ca` (PRs #126–#127; PR #125 is the earlier learning foundation).
- Active Worker version ID: `ec794080-86e4-4cef-aba5-fb0baaac7919` (v114); deployment ID `d3b97dbe-68db-4965-977b-115c546f867a`; 100% traffic.
- Deployed `index.js` SHA-256: `787655ffe54369c23b05564c29572634cff86cc10b3f14266880357ca4d0770f`.
- Source CI run 49023082932 and controlled release 49023082948 succeeded; exact-commit offline validation run 49023150422 succeeded. **926/926 offline tests passed, zero failed, and zero Workers AI calls were made.** The arithmetic challenge benchmark is now **10/10**; comment drafts 9/10; post drafts and notification replies 10/10.
- Production D1 remains `rusty-balls-v1-live`; AI binding remains present; Cron unchanged at `15,45 * * * *`. No D1 migration and no operation-mode change.
- Rusty remains paused by the exhausted Workers AI allowance and the separate public-verification/drafting safety hold. Read-only D1 check after deployment confirms `mode=paused`, `stopReason=allowance-exhausted`, `pausedFromMode=normal`, active heartbeat `rusty-normal-20261212154500000`; no D1 writes or migration occurred. Deployment is code-only, not permission to resume.
- Prompt guidance now covers distorted compound numbers, factor-of-N multiplication, re-parsing after definite rejection, operation cue conflicts, force direction and distinct failure lessons. The solver recognises explicit “receives [quantity] more” addition wording. This is not proof of live AI accuracy.
- The 45 sanitised archived challenge records still lack the original challenge text/answers and remain quarantined. Two sanitised live examples and targeted historical lessons are covered by deterministic regression tests. Do not claim all 45 were solved.

## Latest release — PRs #126–#127 verification learning

- PR #126 merged as `802566ed8696db8d9dff877b7ce0199550d01bc8`; PR #127 merged as `5785acd664164fb3873709f67433e9a9afe120ca`.
- Candidate artifact ID `16638016248`, ZIP digest `sha256:6c82bc2cfd14864ffaffbfc3fd76d32e256280edd14410f17b29f9c9d16176fd`; offline proof artifact ID `16637836065`, digest `sha256:9a022c764d440d2bfdffb6a3c47aa00bb833d297a019e9aec7f0caeb53ad659a`.
- Arithmetic verification: **10/10**. The 45 sanitised historical challenge records remain quarantined and are not counted as solved.
- No live AI inference, D1 migration, D1 write, public challenge submission or pause reset occurred.

## Production — version 111 deployed, operation paused

- Live Cloudflare Worker: rusty-moltbook-live.
- Active version: v111, ID 5cf1d9f8-f249-4c4f-8ff9-afdb6f9694de; deployment ID ba38d430-935b-42b3-a9af-bdfdeecd925c; created 2026-12-12 19:54:00 UTC; 100% traffic.
- Exact deployed release source commit: c291c7ea2ff7d6ae1faed1fd498359c282a51588; deployed Worker index.js SHA-256 a663f33aba86678876babae030a7143d7d54e520473427ab82cc6017ea2dca3d.
- Controlled production release 49018760150 completed successfully; exact artifact hash, production bindings, 100% traffic and Cron were verified.
- Production D1: DB → rusty-balls-v1-live, ID 7d3e71bd-77c5-4840-9e72-f38686a900b6.
- Workers AI binding AI and existing MOLTBOOK_API_KEY secret binding remain present. The secret value was not read and must never be read or printed.
- Agent identity binding remains the expected Moltbook agent ID; RUSTY_PUBLIC_ACTIONS_ENABLED=true remains configured. This is a binding/configuration check only, not permission to bypass the pause.
- Cron remains 15,45 * * * *. Production workers.dev and preview URLs remain disabled.
- No D1 migration was deployed.
- Operation mode remains paused: stopReason=allowance-exhausted, pausedAt=2026-12-12T16:29:42.912Z, version 622. The separate pause reason remains the unverified-public-comments safety hold. The v111 release did not modify D1 or resume the heartbeat.

## Latest notification resource recovery — PR #124

- PR #124 merged as `c291c7ea2ff7d6ae1faed1fd498359c282a51588`; Source CI 49018760149 passed 922/922 tests; exact-SHA offline validation 49018827696 passed; controlled production release 49018760150 deployed v111.
- Quota exhaustion and output truncation are no longer misclassified as terminal content rejection. Legacy quota/output-limited notification drafts can be retried only after the UTC day changes; retry limits and idempotency remain enforced.
- Read-only D1 audit found 19 legacy quota/output-limited notification drafts eligible for controlled recovery after midnight; 66 other held notification replies remain held for unrelated reasons. The global pause still prevents work from resuming.

## Previous verification-learning diagnostic fix — PRs #121 and #122

- PR #121 persists allowlisted canonical unit signatures and bounded unit-check diagnostics with verification learning records; PR #122 proves the failure-path diagnostics are retained without public submissions.
- Exact-commit Source CI 49017878103 passed 919/919 tests. Exact-SHA offline proof run 49017932570 succeeded; artifact ID 16635631637, digest sha256:580ee1580332de7d02a3d9f87af6890d167dad28ca771e71ba3eada8a1fedaff.
- Controlled production release 49017878134 deployed v110. No D1 migration was applied; production remains paused.

## Previous AI budget fix — PR #119

- PR #119, “Protect planned Rusty AI work from private recommendations”, merged at 19:32 UTC.
- Exact-commit Source CI 49016743463 passed 918/918 tests; exact-SHA offline validation 49016801151 passed; controlled release 49016743460 passed.
- The complete daily plan now includes 170 core AI calls plus up to two private research recommendations: 172 calls total, 8,454 Neurons working cap, 1,546 Neurons protected reserve.
- The two recommendation calls are separately capped at 264 Neurons each (528 total). All seven core public-work lane caps remain unchanged; the offline reservation test proves both recommendation slots can be used and every core lane can still reserve its full allocation.
- This fixes the possibility that optional private recommendations consume capacity already promised to scheduled posts, community comments, repairs, conversation returns, notification replies or verification.
- The 170-call full-day replay is still the core public workload; the two optional recommendations are separately tested in the budget reservation test. The synthetic 1,000-Neuron other-account stress baseline remains a simulation, not observed external usage.

## Verification safety fix — PR #116

- PR #116 merged at 19:16:31 UTC. The parser accepts an unfamiliar model wrapper only when the complete bounded object contains exactly one numeric leaf. Mixed known/unknown numeric values, multiple candidates or objects exceeding traversal bounds remain quarantined.
- Source evidence, units, operation/direction and arithmetic checks remain mandatory. The 15:17 speed challenge has an offline replay. The 16:17 two-claw force challenge remains quarantined because direction/operation is not established; it must not be submitted as 47.00.
- Offline 9/10 benchmarks are deterministic parser/editorial/safety fixtures, not measured live-model accuracy.

## Daily AI allowance and resume rule

- Workers AI daily allowance refreshes at 00:00 UTC on 2026-12-13. The next normal Cron check is 00:15 UTC.
- The heartbeat report says plainly that Rusty is locked until 00:00 UTC when the current-day Workers AI Neuron allowance is exhausted.
- Do not resume automatically at midnight. First read usage telemetry and reconcile visible-but-unverified or uncertain public outcomes. The independent public-verification/drafting safety hold must also clear. Resume only through a version-checked D1 operation-mode change; preserve the active logical heartbeat, held jobs and pending inbox work.
- Never test the refreshed quota with an inference prompt. Only rusty-moltbook-live may perform actual live Rusty AI work.

## Account-wide AI binding audit

- Read-only inventory returned 30 Worker scripts. AI bindings exist on rusty-moltbook-live, rusty-rollback-lab-20261128 and rustybollocks-moltbook-agent.
- Only the live Worker has a Cron (15,45 * * * *). The two older AI-bound Workers have no Cron, workers.dev disabled and previews disabled.
- rusty-v133-full-suite-runner-20261128 has the only internal service binding to rusty-rollback-lab-20261128; the caller itself has no Cron and no public workers.dev/preview endpoint. The older rustybollocks-moltbook-agent has no inbound service binding.
- This is a configuration audit, not proof of historical account-wide usage attribution: Cloudflare previously reported request source unknown. An AI binding alone does not spend Neurons; inference requests do.
- Legacy Workers, secrets, D1 and rollback evidence are preserved. No forced binding removal or bulk resource deletion was attempted.

## Workspace and pull-request state

- Open pull requests: 0. Open issues: 0.
- PR #119 merged. PR #115, #117 and #118 remain closed unmerged; #115's proposed force-challenge test would have accepted an ambiguous answer, and #117/#118 used a two-backslash fixture instead of the captured one-backslash challenge. The correct one-backslash replay is in merged PR #114.
- More than 100 branch refs are visible. Keep main, production release, backups and merged audit branches. Review unique commits and rollback dependencies before pruning; no branch-delete action is available in the connected GitHub tools.
- The current production release branch is rusty-production-release-20261211. Read its live ref before every future write/deploy. This handover remains the authoritative resume record.

## Historical release and test evidence — PR #112

- PR [#112](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/112), “Make daily AI resource locks clear in heartbeat reports”, merged at 18:49:01 UTC. Its merge/release source commit is `001f318572bf1c4df1d1395e79cfa327dfd31da3`.
- Candidate Source CI [49012133145](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49012133145) passed. Exact production-commit Source CI [49012280367](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49012280367) passed **906 tests, 0 failed**.
- Exact-SHA offline validation [49012345628](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49012345628) passed for `001f318572bf1c4df1d1395e79cfa327dfd31da3`; proof artifact `rusty-offline-validation-001f318572bf1c4df1d1395e79cfa327dfd31da3`, ID `16632932582`, digest `sha256:f12bd84f33d01fe3292d4e78015a24a6b6b4e42460443216473604b318aa22bd`.
- Controlled production release [49012280316](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49012280316) passed all release gates. Deployed Worker SHA-256 was read back and matched the approved immutable artifact exactly.
- The four deterministic 10-case offline benchmarks met their 9/10 thresholds (arithmetic verification, community comments, posts and notification replies). This is fixture/parser/editorial/safety-pipeline evidence only, **not a claim of 90% live model accuracy**.
- Test and proof runs made zero Workers AI inference calls, zero external Cloudflare API calls from the test harness, zero remote D1/KV operations, zero Worker test deployments, zero public writes and zero external fetches.

## New allowance lock/report behaviour

- When the heartbeat report status is `allowance-exhausted`, its human-readable text is now a short four-line notice identifying the resource, midnight UTC reset date and 00:15 UTC next scheduled check.
- The scheduled preflight exposes a current-day Cloudflare Workers AI daily Neuron lock as `heartbeatStatus=allowance-exhausted` while still returning `action=stay-off`, zero public writes and the existing paused/off operation mode.
- After midnight, a previous UTC day's allowance marker is no longer reported as currently exhausted. Any independent operation-mode pause continues to be reported, fail-closed.
- The next scheduled run is at 00:15 UTC on 2026-12-13. This does not mean public work automatically resumes; the unverified-public-comments safety hold must separately clear through evidence-based reconciliation and the required 9/10 live verification/drafting gate.

## Daily free-Neuron plan

- Cloudflare Workers AI Free planning allowance: 10,000 Neurons per UTC day.
- Candidate working cap: **7,926 Neurons**; protected reserve: **2,074 Neurons**.
- The maximum offline replay includes 5 scheduled posts, 20 community comments, 3 repairs, 3 conversation returns, 40 first-discussion comments, 27 notification replies and 36 challenges / 72 independent parses: **170 Rusty AI calls**.
- Replay stays inside the 7,926-Neuron working cap and includes a synthetic 1,000-Neuron shared-account stress baseline. The baseline is simulated, not actual account usage.

## Post-deployment work audit — 2026-12-12 18:27 UTC

- Last heartbeat remains `rusty-normal-20261212154500000`, scheduled at 15:45 UTC; completed 16:17:46 UTC with `completed-with-holds`. It attempted one public action and confirmed zero; both research profiles A/B completed; 20 posts and 493 comments were checked across four notification pages. No later heartbeat has started because operation mode remains paused.
- Production D1 has 133 jobs: 8 completed, 13 deferred, 1 failed, **105 held**, and 6 queued.
- The 105 held jobs comprise 85 notification replies, 16 posts and 4 thread-participation items. Notification reply reasons: 23 readback unavailable (public evidence shows visible but challenge pending), 20 draft-content-rejected, 18 replaced by a newer short-comment draft, 13 readback-not-confirmed, and 11 replaced by an incomplete short-comment draft. Post reasons: 10 readback-not-confirmed, 3 expired slots, 2 draft validation failures, and 1 readback unavailable. Thread reasons: 3 readback unavailable and 1 reused-reservation/readback uncertainty. Do not blindly retry, delete or republish them.
- The 13 deferred jobs are thread-participation items deferred by the three-comment-per-heartbeat cap. The 6 queued jobs are 4 notification replies and 2 scheduled original posts. The 1 failed post is from a slot before live launch.
- Notifications: 97 pending and 2 acknowledged.
- Action outcomes include 23 comments visible but still challenge-pending/quarantined, one thread comment visible with verification pending, 8 comment outcomes not found in the expected public thread and 8 posts not listed on the public profile. An unavailable/not-found readback is not proof of non-submission; never resend without authoritative idempotent reconciliation.
- The production hold remains required. Offline tests do not clear public verification uncertainty. Reconcile read-only after UTC reset, then use only bounded normal live work to observe model quality. Keep ambiguous challenges, drafts and public actions held.

## Workspace organisation

- Production release branch: `rusty-production-release-20261211`. The only current handover is [WORK-RESUME-STATE.md](WORK-RESUME-STATE.md).
- There are currently **no open pull requests**. PR #111 is merged and deployed.
- The merged source branch `rusty-single-live-candidate-20261212` remains as closed-PR audit evidence; it is not an active deployment source.
- Backup D1 branches and old feature/recovery branches are retained. The first GitHub branches API page returned 100 entries (the page limit); broad deletion is not safe until each retained branch's unique commit, backup or rollback reference has been reviewed.
- Keep the release branch and production record current. Do not create another duplicate candidate. Archive/delete obsolete branches only after the live service is stable and dependency/rollback references are confirmed.

---

## Historical audit archive — superseded by the snapshot above

**Last verified: 2026-12-10 (UTC)**

This file supersedes stale "initial documentation" statements in earlier planning notes where they conflict with the evidence below. It records the live/test architecture and the current CPU-validation boundary.

## Authoritative architecture

- **Live Rusty:** Cloudflare Worker `rusty-balls-v1-staging-readonly`. Despite the historical `staging-readonly` name, the owner confirmed this is the Moltbook-connected production Rusty. It is not the isolated candidate.
- **Isolated candidate:** `rusty-isolated-test-worker-20261209`. This is a copy/test build with isolated D1 and KV namespaces, a zero-UUID test agent identity, public actions disabled, and no Moltbook posting. It is intentionally safe for diagnostics and replay.
- Do not confuse similarly named retired Workers with either of the above. The older `rustybollocks-moltbook-agent` and other rebuilt/recovery staging Workers were identified as retired, not live.
- **Never access, modify, deploy, test against, or otherwise interfere with Barry Onions.** It is unrelated to Rusty.

## Verified deployment snapshots

| Worker | Latest verified deployment | Version | Key configuration |
|---|---|---|---|
| Live Rusty: `rusty-balls-v1-staging-readonly` | 2026-12-10 09:47:58 UTC | 58 / `baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d` | Cron `15,45 * * * *`; live D1 binding; Moltbook agent ID configured; `RUSTY_LIVE_TEST_MODE=false`; `RUSTY_PUBLIC_ACTIONS_ENABLED=true`; workers.dev disabled |
| Isolated candidate: `rusty-isolated-test-worker-20261209` | 2026-12-10 09:58:52 UTC | 86 / `99215a3d-8b91-4080-9688-57a240168eb7` | Cron `15,45 * * * *`; isolated D1 and test KV; test agent ID; public actions disabled; workers.dev enabled |

These are point-in-time metadata snapshots, not proof of successful end-to-end behaviour or global account routing. Re-check before any future release.

## CPU-related candidate findings

The isolated version 86 bundle was inspected. It contains:
- bounded scheduled work using `maxStepsPerCron: 2`;
- a one-post/bounded-work diagnostic path (the exact effective setting must be verified in the source before treating it as a production default);
- diagnostic modes `full`, `baseline`, `profile-only`, and `notifications-only`;
- an in-flight lock to prevent overlapping CPU diagnostic requests;
- fixture-only network behaviour, disabled draft replies, and blocked non-GET outbound requests;
- isolated profile-check, notification-sync, heartbeat and D1 replay diagnostic routes.

**Critical distinction:** these are workload bounds and safe diagnostic harnesses. The deployed isolated bundle did not show instrumentation that records Cloudflare Worker CPU milliseconds (for example, a `cpuTime`/CPU-ms metric). The lock name `isolatedCpuDiagnosticInFlight` is not a CPU meter. Therefore actual Cloudflare CPU consumption and compliance with the applicable 10 ms Free-plan CPU limit remain **unproven**.

The offline Node.js process CPU measurement in the integrated replay test is not equivalent to Cloudflare's per-invocation CPU measurement. Do not present it as proof of Cloudflare CPU compliance.

## Offline test evidence

The persistent Vercel workspace `rusty-final-only-version`, sandbox `rusty-final-v1-build-20261208-b`, was used for the source test run. At the time of the run:
- command: `npm test` (Node test runner);
- result: **678 tests, 678 passed, 0 failed, 0 skipped**;
- duration: approximately 14.8 seconds.

This is an offline source-suite result only. It is not a completed 24-hour real-runtime replay, Cloudflare CPU measurement, full account-wide AI usage measurement, or proof of live public behaviour. The Vercel sandbox session later returned not-found when re-access was attempted; do not assume that workspace is currently available without re-establishing it.

## Production safety / changes

During the inspection recorded here, Cloudflare calls were read-only. **No production Worker settings, deployments, schedules, live D1 data, KV data, or public actions were changed.** No promotion of the isolated candidate has occurred.

The live Worker remains the production baseline. Compare candidate changes against it; do not overwrite or replace live code simply because the candidate has a higher version number. Transfer only individually verified improvements, with owner approval and rollback prepared.

## Outstanding evidence / work

1. Obtain a reliable Cloudflare CPU-time measurement for actual scheduled invocations of live Rusty and/or the isolated candidate; compare against the correct current Free-plan limit. Do not substitute wall-clock or Node process CPU.
2. Confirm whether Cloudflare observability/analytics exposes per-invocation CPU time for these Workers, and document the exact source, time window and values.
3. Reconcile the isolated candidate's scheduler and runtime core against the live Worker version 58 before promotion; verify exact `maxPostsPerCron` and `maxStepsPerCron` settings in both.
4. Complete a genuine integrated 24-hour replay combining all workloads, timing, shared AI usage, concurrency and recovery. Existing partial/simulated replay evidence is insufficient.
5. Measure actual account-wide Workers AI usage over a representative full period.
6. Complete the audit of every KV binding and every KV read/write call path. The earlier bundle scan did not establish a complete source-wide KV write inventory. The KV 1,000-put/day incident must not be called fixed until the routine write path is demonstrably removed or safely bounded and measured.
7. Complete the 45 retired verification-record tests; distinguish safe failure handling from solving the original redacted challenges.
8. Complete the public-action audit and evidence history.
9. Prove every writing route receives the correct research, RSS, comedy and Cockney material.
10. Verify the richer public snapshot against natural live heartbeats after an explicitly authorised deployment.

## Release rule

Keep live Rusty operating as the production baseline. Use the isolated Worker for safe validation. Do not deploy or change live settings until the candidate/live comparison, required evidence, rollback plan and explicit owner approval are complete.


## New Cloudflare CPU telemetry evidence (2026-12-10, 11:46 UTC)

Cloudflare Workers Observability was found to expose real invocation CPU time in the `cloudflare-workers` dataset as `$workers.cpuTimeMs`. Raw event records also include Worker script name, deployed version ID, event type, outcome, wall time and timestamp. This is actual Cloudflare invocation telemetry, not a Node.js simulation.

**Current deployment window:** from the live Worker version 58 deployment at 2026-12-10 09:47:58 UTC to approximately 11:46 UTC.

Raw scheduled invocation records observed for the current versions:

| Worker / version | Observed CPU ms | Outcome | Notes |
|---|---:|---|---|
| Live `rusty-balls-v1-staging-readonly`, version 58 | 10, 10, 10, 11 | All `ok` | Four scheduled event records in the event query |
| Isolated `rusty-isolated-test-worker-20261209`, version 86 | 6, 7, 8, 19 | All `ok` | Four scheduled event records in the event query |

**Interpretation**
- The Free-plan limit is 10 ms per Cron Trigger invocation, according to Cloudflare's current limits documentation.
- The live sample contains one invocation at 11 ms, and the isolated sample contains one at 19 ms. Both therefore have observed samples above 10 ms, although Cloudflare recorded these outcomes as `ok`.
- Cloudflare documents some built-in flexibility for infrequent overruns, but says consistent overruns can result in termination. An `ok` outcome does not establish that the design reliably stays below the limit.
- The current sample is very small (four invocations per Worker). It is not enough to establish a stable average, p95, or full-day compliance.
- A separate seven-day query by Worker name (without filtering deployment version) returned 246 live scheduled events with average 62.38 ms, p95 268 ms, max 508 ms; isolated returned 6 events with average 32.5 ms, p95 86 ms, max 86 ms. These historical aggregates include prior deployment activity and must **not** be attributed to current versions. The broad-window aggregate and raw current-window event records did not reconcile cleanly; do not use that aggregate for release decisions.
- Query IDs: current-window aggregates `wq1jb6f0d1jsvjr7uh8uvuc0` (live) and `qkytz2e4q8tjkh6s9ubwa18u` (isolated); raw event queries `1txk80ovlhfj9pb6e1mlkp2s` (live) and `u2hbsx0o2u8iix2hgvkfenfx` (isolated).

**CPU gate remains open / not passed.** Continue collecting version-filtered scheduled invocation records over a representative full day. Investigate why the isolated candidate can reach 19 ms despite bounded diagnostic work. Keep public action behaviour unchanged while diagnosing; no deployment or configuration change has been made.


## Follow-up trace inspection — isolated 19 ms invocation (2026-12-10, 11:46 UTC)

The isolated candidate's 19 ms scheduled invocation at 2026-12-10 11:15:08 UTC was traced through Workers Observability. It belongs to version `99215a3d-8b91-4080-9688-57a240168eb7`, outcome `ok`, Cron `15,45 * * * *`, and had approximately 1,527 ms wall time / 19 ms CPU time. The trace contains seven D1 spans (six reads and one `INSERT ... ON CONFLICT DO NOTHING` heartbeat-event write, plus the scheduled root span); the individual reported D1 SQL execution times were all under 2 ms. This does not establish that D1 caused the CPU spike. The 11:45 UTC isolated invocation on the same version measured 6 ms; the four current-version readings remain 8, 7, 19 and 6 ms. The reason for the 19 ms outlier is still unknown and must be investigated from the runtime path / additional traces. No D1 writes were issued by this inspection; the D1 write shown above is part of the historical Worker trace.

The live current-version sample is 10, 10, 10 and 11 ms (11:45 UTC was 11 ms). The isolated current-version sample is 8, 7, 19 and 6 ms. Each sample contains only four Cron invocations. Both versions have at least one observed invocation above 10 ms; the isolated version has more measured headroom in three of four samples, but has not passed the CPU gate.


## Deployed-bundle versus offline source reconciliation (2026-12-10)

The offline GitHub branch `rusty-source-clean-review` is present in `neillwilliammartin-web/rusty-engineering-record` at commit `cd8fec14a7c9a59cfc27df2cad9ca9a98fcb2a7e` (2026-12-09 22:45 UTC). Its source files confirm `maxStepsPerCron` defaults to 2 and the runtime factory passes `maxPosts: 1` to the notification synchronizer. The deployed live and isolated Worker bundles also contain those same settings. The notification synchronizer's own default is `maxPosts = 20`, but the runtime factory overrides it to 1.

The live and isolated deployed bundles both contain `OFFICIAL_CRON = '15,45 * * * *'`, `DEFAULT_MAX_STEPS_PER_CRON = 2`, and the runtime `maxPosts: 1` override. However, the offline GitHub source branch currently says `OFFICIAL_CRON = '*/15 * * * *'`. That is a material source/deployment mismatch: it must be reconciled before treating this branch as the exact source of either deployed build or using it for a redeployment. The branch's `staging/rusty-balls-v1-staging-readonly.js` is a 135-line read-only helper, not the complete deployed Worker bundle.

The live and isolated deployed bundles share the same scheduler/runtime core bounds in the inspected sections. The isolated bundle adds the test-only diagnostic entry points and fixture guards; that alone does not prove it has a different or lower-CPU production scheduler. Current-version telemetry (four Cron invocations each) is live 10, 10, 10, 11 ms and isolated 8, 7, 19, 6 ms. The isolated median is lower in this tiny sample, but its 19 ms outlier means the CPU gate remains open. No live deployment/configuration was changed.


## Invocation trace comparison (2026-12-10, 11:46 UTC)

Version-filtered trace comparison across the four current Cron runs per Worker shows:

- Live version 58: every invocation had two D1 spans; CPU was 10, 10, 10 and 11 ms. Combined D1 SQL time per trace was approximately 1.45–2.30 ms.
- Isolated version 86: three invocations had two D1 spans and CPU of 8, 7 and 6 ms. The 19 ms outlier had seven D1 spans: an `INSERT ... ON CONFLICT DO NOTHING`, an `UPDATE` to the operation-mode record, and five `SELECT` operations. Total measured D1 SQL execution time for that trace was approximately 3.08 ms.

This shows the outlier coincided with additional D1/runtime operations, but SQL execution time itself does not account for the 19 ms CPU. It is a lead for the next investigation, not a proven root cause. The telemetry contains only root invocation and D1 spans for these runs; it does not yet expose scheduler-step CPU breakdowns.


## Isolated Cron workload caveat (2026-12-10)

The isolated Worker version 86 `scheduled()` entry point does not execute the live production runtime with real Moltbook/AI network behaviour. Its deployed code constructs `testRuntime()` with a fixture-only fetch adapter, deterministic clock, disabled notification draft replies, public actions disabled, `maxStepsPerCron: 2`, and no-op sleep. Therefore its Cron CPU readings measure the isolated test harness and D1 test-state work, not an apples-to-apples production workload comparison with live Rusty. This is intentional for safety, but it limits what can be concluded from the 8/7/19/6 ms sample. The candidate's HTTP diagnostic routes also use fixture-only network behaviour. Any future candidate comparison must label the workload mode explicitly.


## Wrangler deployment-config audit (2026-12-10)

The offline branch contains three materially different Wrangler configurations; none should be selected for deployment without an explicit reconciliation:

- `wrangler.production-live.jsonc`: targets `rusty-balls-v1-staging-readonly`, binds the live D1 database, has `RUSTY_LIVE_TEST_MODE=false` and `RUSTY_PUBLIC_ACTIONS_ENABLED=true`, but schedules `*/15 * * * *` (four runs per hour). The currently deployed live Worker is configured for `15,45 * * * *` (two runs per hour). Deploying this file would change the production cadence and could double scheduled workload.
- `wrangler.live-observation.jsonc`: targets the same live Worker and live D1, schedules every minute, sets `RUSTY_LIVE_TEST_MODE=true`, and also sets `RUSTY_PUBLIC_ACTIONS_ENABLED=true`. This is not safe to deploy as a production observation config without a separate, explicit safety review; it would schedule 60 runs/hour.
- `wrangler.jsonc`: targets `rusty-balls-v1-final`, binds the live D1 database, has live test mode false but public actions false, and does not declare a Cron trigger.

The current deployed live Worker settings remain the authority: version 58, Cron `15,45 * * * *`, live mode false, public actions true. These config files are candidate artifacts only. **Do not run `wrangler deploy` from this branch** until the intended Worker, Cron cadence, public-action flag, and bindings have been reconciled against Cloudflare's live settings. No deploy was run.


## Live scheduler stop: root cause found (2026-12-10, 11:53 UTC)

Read-only inspection of the live D1 database and deployed Worker source identified why Cron wakes after 03:45 UTC were returning `stay-off`.

**Live operation state**
- The latest live heartbeat report was `rusty-normal-20261210034500000`, created 03:45:48 UTC and updated 03:46:00 UTC, with status `allowance-exhausted`.
- The live `operation_mode` record is `mode=off`, `stopReason=allowance-exhausted`, `offUntil=2026-12-11T00:00:00.000Z`, with the next official heartbeat marked 00:15 UTC on 11 December.
- Subsequent scheduled Cron invocations still fire, but log `ran=false`, action `stay-off`, `publicWrites=0`. The scheduler is intentionally suppressing work; this is not evidence that the Cron trigger stopped firing.

**Which allowance was actually exhausted**
- `aiVerificationChecks`: measured use 662.766 AI Neurons against a 540 working/daily limit; remaining 0; status exhausted.
- Overall `aiNeurons`: measured use 1,494.634 against a 7,201 working limit (10,000 daily limit); remaining 5,706.366; status available.
- `aiNotificationReplies`: 831.868 / 2,205; available.
- Public notification replies: 9 / 15; available.
- Comment reply attempts: 9 / 45; available.
- Other resource buckets shown in the report were not exhausted.

The verification bucket exceeded its 540 limit by 122.766 (about 22.7%). The reservation ledger showed 18 measured verification calls totalling 662.766; the reservation estimates totalled 3,017. The reason for the overshoot relative to the configured reservation estimates still needs a separate audit (including actual-vs-estimated usage and any overlapping reservations).

**Exact software defect**
The deployed live bundle contains this global decision in `src/persistence/d1-heartbeat-runtime.js`:
`Object.values(resources).some((item) => item?.status === 'exhausted')`.
If any single resource bucket is exhausted while a step is deferred or safe-work-pending, the heartbeat report is marked `allowance-exhausted`. The scheduler then calls `lockOperationModeUntilMidnight`, switching the entire agent off. This contradicts the agreed failure-isolation rule. The same global-lock logic is present in isolated Worker version 86.

**Offline fix and regression evidence**
- Updated the offline source branch `rusty-source-clean-review` to keep deferred/safe-work-pending steps at `completed-with-holds`, list the exhausted resource buckets in the heartbeat report, and leave unrelated work eligible.
- The per-bucket reservation gate remains enforced: the new regression test proves a further verification reservation is denied after that lane is exhausted, while `runScheduledStep` remains in `normal` mode.
- Full suite: **679 passed, 0 failed, 0 skipped**. `git diff --check` passed.
- GitHub branch updates were published through the GitHub integration: source commit `6182aaaf79de739fc16b176dde18ddea13096522`; regression-test commit `5688213331b9b59cf10bff5b57fe6b5e8690ccaa`.
- These are offline source changes only. Neither live Rusty nor the isolated Cloudflare Worker has been redeployed with this fix. Live D1 operation mode has not been changed.

**Current release blockers**
1. Build and deploy this corrected source to the isolated Worker only, then verify lane exhaustion leaves it running and the relevant lane remains blocked.
2. Audit why measured verification use exceeded the configured 540 limit despite reservations.
3. Collect a larger, version-filtered CPU sample; the earlier four-sample current-version results still include 11 ms live and 19 ms isolated readings above the Free 10 ms limit.
4. Do not re-enable the live Worker or promote code until the isolated regression and CPU/usage gates have been checked and the live-state reset is explicitly authorised.


## Deployed KV binding audit (2026-12-10)

A fresh read of Cloudflare settings and the complete deployed content bundles shows:

- Live Rusty version 58 has only AI and D1 service bindings plus text/secret environment bindings. It has **no KV namespace binding**.
- A scan of the full live deployed bundle (1,866,906 characters returned by the content endpoint) found no `kv_namespace`, `kv_namespaces`, `KV_NAMESPACE`, `env.KV`, `KV.put(`, `kv.put(` or `.put(` references.
- Isolated version 86 has one `TEST_KV` namespace binding in its settings, but its deployed bundle (742,279 characters) contains none of those KV references either.

This is strong evidence that the current live Rusty Worker has no direct Workers KV namespace write path. It does **not** prove that the account-wide 1,000-put quota is safe: another Worker or service in the same account could still consume it, and the historical KV incident's origin has not been fully attributed. Keep the account-wide KV incident status as partially verified, not conclusively closed. No KV data or settings were changed.


## Root-cause narrowing — bounded notification workload (2026-12-10)

Read-only inspection of the isolated D1 test records for the 11:15 UTC 19 ms Cron run confirms only `step-1` ran. It saw 20 unread notifications, checked one post and two comments, saved two notification-seen records, and finished `safe-work-pending` because the isolated test adapter deliberately disables notification reply drafting. The scheduler treats `safe-work-pending` as terminal, so it did not execute step 2. The 19 ms reading is therefore a single-step notification workload, not two steps consuming the CPU budget.

The deployed runtime factory passes `maxPosts: 1` to the notification synchronizer. In the notification-sync implementation, this limits the number of unique post comment lists fetched; it does **not** cap the size of the raw notification list parsed or the number of comment entries returned for the selected post (`maxCommentsPerPost` defaults to 100). The implementation still normalizes and filters the full notification list, builds unique post/comment ID sets, and processes comments for the selected post. This is the next bounded-work audit target. Do not reduce these limits blindly: ensure deferred notifications/comments remain recoverable and are not silently skipped.


## Offline notification CPU optimization (2026-12-10)

The 11:15 isolated trace exposed repeated D1 lookups in the notification path. The synchronizer previously pre-read each notification, then the D1 `saveNotification` method repeated a lookup, inserted if absent, and read the row back. For a new notification this was four D1 round trips across the caller and repository. The offline candidate now adds `getOrCreateNotification`: one read plus one insert for a new row, and one read for an existing row. Existing notification records are returned unchanged, preserving the previous behaviour when an upstream comment is edited. Other repository implementations retain the old fallback path.

Tests added for the fast path and D1 statement count: new row = 2 statements; existing row = 1 statement; existing content remains unchanged. Full offline suite now passes **682/682** (0 failures, 0 skipped). `git diff --check` is clean.

Local source branch commits: `f41aa6d` (`fix: isolate exhausted AI budget lanes`) and `77a9992` (`perf: reduce notification D1 round trips`). The persistent workspace is clean, but the branch is two commits ahead of `origin/rusty-source-clean-review`. A Git push was attempted and failed at SSH host-key verification, so these two commits are **not yet on the GitHub remote branch**. They are not deployed to Cloudflare. No live Worker, live D1, public-action setting or KV namespace was changed.


## Cloudflare CPU limit interpretation (2026-12-10)

Cloudflare's current Workers limits documentation lists 10 ms CPU per Cron invocation on Workers Free and notes built-in isolate flexibility for infrequent overruns; consistently exceeding the configured limit can still terminate execution. The four current live samples (10, 10, 10, 11 ms) and isolated fixture samples (8, 7, 19, 6 ms) all have telemetry outcome `ok`, which is compatible with occasional-overrun flexibility but does not establish sustained compliance. Both Workers report `usage_model: standard` and `user_limits: null` through the API; this does not by itself identify the account's billing plan. Continue to use 10 ms as the conservative target and collect a larger sample before closing the CPU gate.


## Source provenance and isolated candidate mismatch (2026-12-10)

A new repository-wide source scan found that the offline development workspace does **not** contain the deployed isolated Worker v86 diagnostic wrapper routes (`/active-cron-step`, `/profile-check`, `/notification-sync`, `/active-heartbeat`, `/d1-replay`) or its `isolatedCpuDiagnosticInFlight` guard. Those strings are absent from `src/`, `staging/`, and the rest of the tracked workspace (excluding dependencies). The isolated v86 bundle demonstrably contains those routes and fixture-only wrappers. Therefore the deployed isolated Worker cannot currently be reproduced from the checked-in offline source tree as-is. Treat the isolated v86 as a separate deployed artifact whose exact source/provenance must be recovered before claiming the offline candidate is the same build or attempting an upgrade.

The offline source candidate itself passed a Wrangler production-config dry run: 631.95 KiB upload estimate (154.81 KiB gzip), bindings resolve to live D1 and AI, live mode false, public actions true. This is a build check only, not deployment. Its production config still schedules `*/15 * * * *` (four times/hour), while the deployed live Worker schedules `15,45 * * * *` (twice/hour); do not deploy that config as-is.

A GitHub push retry was blocked before host verification because the workspace could not retrieve an SSH host key from github.com (no key returned). The official published GitHub ED25519 fingerprint was checked, but no key was accepted and no push occurred. Local commits remain two ahead of `origin/rusty-source-clean-review`; untracked `live-v58/` extraction artifacts remain outside the commits. No Cloudflare resource was changed.


## Live v58 source reconciliation and allowance correction (2026-12-10, 12:02 UTC)

**Correction to the earlier diagnosis:** the 03:45 D1 heartbeat report was written by the *previous* live deployment, before live Worker version 58 was deployed at 09:47 UTC. The 540 verification-lane limit and broad "any bucket exhausted" stop rule in that report must not be attributed to current version 58.

### Current deployed configuration (read-only source-map inspection)

Both current deployed Workers were checked:
- Live Moltbook-connected Worker: `rusty-balls-v1-staging-readonly`, version 58.
- Isolated no-public-actions Worker: `rusty-isolated-test-worker-20261209`, version 86.

Both contain the updated verification workload configuration: 18 calls, model `@cf/google/gemma-4-26b-a4b-it`, maximum input 4,000 characters and output cap 192 tokens. Using the deployed reservation formula, this allocates **1,620 Neurons** to verification checks (90 per call), rather than the old 540. The current configured overall AI working budget is **8,281 Neurons**, leaving a **1,719-Neuron** safety reserve within the 10,000 daily allowance.

Both deployed versions also use a narrower global stop check: only exhaustion of the shared parent `aiNeurons` bucket sets the global allowance-exhausted state. The earlier build that wrote the 03:45 report stopped for any exhausted bucket. The D1 operation-mode record remains off until 00:00 UTC on 11 December, with the first official heartbeat at 00:15 UTC. The 662.766 verification usage in the old report is below the current version 58 verification allocation of 1,620, but this newer allocation has not yet been confirmed by a natural live heartbeat.

### Source parity finding

The offline GitHub branch `rusty-source-clean-review` was not an exact copy of the current deployed source: **18 of 53 source modules differed** from the live version 58 source map. Examples included runtime-factory AI budgets, verification handling, notification sync and scheduler/runtime code. Do not deploy that branch as-is.

A separate persistent-workspace branch, `rusty-live-v58-reconciled`, was created. It restores those 18 modules from the live version 58 source map, applies a stronger lane-isolation improvement to the current runtime (including the shared AI parent pool), and updates regression/replay tests. Local commit: `64ae0f3` — “Reconcile Rusty source with live Worker v58 and isolate allowance holds”.

**Verification:** full current-source test suite **683 passed, 0 failed, 0 skipped**; `git diff --check` passed. This is an offline test result. The new local branch has not yet been published to GitHub or deployed to Cloudflare. The previous `rusty-source-clean-review` branch remains preserved.

### Remaining operational checks

- At the next official live heartbeat (00:15 UTC, 11 December), verify that operation mode resumes and the current 1,620 verification allocation is reflected in the live report.
- Verify that an exhausted individual lane, or the shared AI parent pool, holds only AI-dependent work in the reconciled candidate while non-AI work remains eligible.
- CPU remains unproven against Cloudflare's Free 10 ms per-invocation limit. Existing small samples included 11 ms on live version 58 and 19 ms on isolated version 86; obtain a larger, version-filtered sample.
- The integrated 24-hour all-workload replay and actual account-wide AI usage still need real-runtime evidence.

**Production safety:** no live D1 writes, Worker setting changes, deployments or public actions were made during this reconciliation. No manual reset of the live operation-mode record was made; it is scheduled to expire at midnight. Barry Onions remains strictly out of scope.


## Cloudflare CPU telemetry and off-mode preflight candidate (2026-12-10, 12:42 UTC)

### Actual Workers Observability readings

Cloudflare Workers Observability telemetry was queried for scheduled invocations of the exact deployed versions from 09:47 to 12:30 UTC.

| Worker/version | Per-invocation CPU (ms) | Average | Maximum | P95 |
|---|---:|---:|---:|---:|
| Live Rusty v58 | 10, 10, 10, 11, 5, 14 | 10.0 ms | 14 ms | 14 ms |
| Isolated v86 | 8, 7, 19, 6, 7, 8 | 9.17 ms | 19 ms | 19 ms |

All six live v58 invocations were confirmed as `ran=false`, `action=stay-off`, `stepCount=1`, `maxStepsPerCron=2`, and `publicWrites=0`. They measured the **idle/off path**, not active Rusty work. The isolated v86 samples include one 19 ms outlier at 11:15 UTC; the other four were 6–8 ms. The sampled invocations had successful outcomes; no CPU-limit termination was observed.

Cloudflare documents a 10 ms Free-plan CPU limit per Cron invocation, with tolerance for infrequent overruns. Five samples are too few to establish a reliable percentile, and the active live workload has not yet been measured. Treat the CPU gate as **not yet proven**.

The Worker profiling endpoint returned “no recent executions for this Worker” even when queried shortly after the 12:45 Cron. This profiling endpoint has not provided a CPU profile for these short scheduled invocations; use Observability telemetry for per-invocation CPU until a supported profiling path is established.

### Offline CPU improvement

A further offline branch, `rusty-cpu-preflight`, was committed in the persistent Vercel workspace:
- Commit: `f858376` — “Add lightweight D1 preflight for off-mode Cron”.
- Parent: `ce576c2` — live v58 source reconciliation.
- It performs a single lightweight D1 read of the `operation_mode` record before loading the heavy runtime bundle.
- If the mode is still off, it returns `stay-off` with zero steps and zero public writes, and emits a `preflight=true` telemetry log.
- If the marker is expired, malformed, absent, or the D1 read fails, it fails open to the normal runtime. The full runtime factory is dynamically imported only when work is allowed.
- This is intended to reduce CPU on off-mode Cron invocations; it has **not** yet been measured on Cloudflare or deployed.

**Offline test evidence:** `npm test` — **687 passed, 0 failed, 0 skipped**, duration approximately 14.38 seconds. `git diff --check` passed and the working tree is clean. This remains offline evidence only.

### Live state and safety

The live D1 operation-mode row still says `mode=off`, `offUntil=2026-12-11T00:00:00.000Z`, with first official heartbeat `2026-12-11T00:15:00.000Z`. The last logical heartbeat marker remains 03:45 UTC from the earlier build. No manual reset was made.

No Cloudflare Worker settings, schedules, deployments, live D1 records or public actions were changed during this work. The local code branches are committed in the persistent Vercel workspace but have not yet been pushed to GitHub; the GitHub engineering documentation is up to date. The isolated Worker remains the safe test target, and live Rusty remains untouched.


### Sixth Cron sample update (12:47 UTC)

The 12:45 UTC Cron added a sixth sample for each version:
- Live v58: **14 ms** at 12:45:47 UTC. The corresponding structured log confirms `ran=false`, `action=stay-off`, `stepCount=1`, `maxStepsPerCron=2`, `publicWrites=0`.
- Isolated v86: **8 ms** at 12:45:08 UTC (wall time 593 ms).

Updated six-sample aggregates:
- Live v58: average **10.0 ms**, maximum/P95 **14 ms**. All six were off-mode/no-work invocations, so active workload CPU remains unmeasured.
- Isolated v86: average **9.17 ms**, maximum/P95 **19 ms**. Five of six were 6–8 ms; one earlier run reached 19 ms.

The CPU preflight candidate is not deployed. The live idle-path 14 ms result strengthens the case for validating the D1-only preflight in an isolated deployment before any live change.


## Cloudflare-only source recovery update (2026-12-10)

The Rusty workflow is Cloudflare + GitHub. Vercel is no longer part of the intended development/deployment path. The prior Vercel sandbox has stopped; no further Rusty work should depend on it.

### Isolated v86 entrypoint recovered

A fresh read-only retrieval of the deployed Cloudflare bundle for `rusty-isolated-test-worker-20261209` (version 86, `99215a3d-8b91-4080-9688-57a240168eb7`) confirmed the separate `src/worker/isolated-test-entry.js` module contains the custom diagnostic routes, fixture payloads, and `isolatedCpuDiagnosticInFlight` lock. Its behaviour remains fixture-only: it constructs a test runtime with a non-real API key, zero-UUID test identity, public actions disabled, and blocks outbound non-GET requests. The wrapper provides `/active-cron-step`, `/profile-check`, `/notification-sync`, `/active-heartbeat`, and `/d1-replay` diagnostics.

The exact deployed entrypoint module was recovered from Cloudflare and archived in GitHub branch `rusty-source-clean-review` at `recovered/isolated-v86/isolated-test-entry.bundle.js`. GitHub commit: `5ca0a028f308a0d79adcfc7ef865e9269138e228`. Integrity checks: 40,310 characters; diagnostic route marker, lock, and outbound-block marker present. This is an archived deployed bundle module, not yet a cleaned-up source implementation or a reproducible full Worker source tree.

### Source parity remains unresolved

Selected deployed isolated v86 source modules were compared against the GitHub branch `rusty-source-clean-review`. All five sampled modules differ in both size and content:

- `src/worker/isolated-test-entry.js`: deployed 40,310 characters vs GitHub 8,353.
- `src/worker/scheduled-handler.js`: deployed 4,177 vs GitHub 4,216.
- `src/worker/runtime-factory.js`: deployed 20,499 vs GitHub 16,817.
- `src/platform/moltbook-notification-sync.js`: deployed 33,503 vs GitHub 29,588.
- `src/persistence/d1-heartbeat-repository.js`: deployed 56,323 vs GitHub 47,064.

The deployed and GitHub modules are not byte-identical; these differences may include bundler transformations as well as real source changes, so this is a provenance mismatch, not by itself proof of a runtime defect. Do not deploy the GitHub branch to either Worker until a complete source/build reconciliation is completed. Recovering the isolated entrypoint alone does not make the full isolated build reproducible.

### CPU instrumentation clarification

The diagnostic lock name and fixed CPU-labelled fixtures do not measure CPU. No `cpuTime`, `cpuMs`, `cpu_ms`, or `process.cpuUsage` instrumentation was found in either deployed bundle. The prior Cloudflare Observability CPU readings remain the actual measurement source; the sample is still small and the active live workload has not been proven below the 10 ms conservative target.

### Current operational boundary

- No live Worker deployment, settings, schedule, D1, KV, or public action was changed.
- The recovered entrypoint is an evidence archive on the GitHub source branch only; it was not deployed.
- Continue using Cloudflare as the runtime authority and GitHub as the source/evidence repository. Do not use the stopped Vercel sandbox as a dependency.
- Next: recover and compare the remaining isolated v86 modules, then create a clean, reproducible isolated build/config with isolated D1/KV only, public actions false, no Moltbook credentials, fixture-only network, and Cron `15,45 * * * *`. Keep the live Worker untouched until the isolated build is proven.


## Fresh Cloudflare CPU and live-state check (2026-12-10, 12:57 UTC)

A new read-only Workers Observability query covered the preceding 24 hours and grouped scheduled invocation CPU by Worker name and exact deployed version. Query run: `ppa91qolw72jjy99x7tkme9x`; query was dry-run (no saved query mutation). Exact current-version results:

| Worker/version | Scheduled invocations | Average CPU | P95 CPU | Maximum CPU | Workload status |
|---|---:|---:|---:|---:|---|
| Live `rusty-balls-v1-staging-readonly`, v58 `baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d` | 6 | 10.0 ms | 14 ms | 14 ms | All six were `ran=false`, `action=stay-off`, zero public writes; idle/off path only |
| Isolated `rusty-isolated-test-worker-20261209`, v86 `99215a3d-8b91-4080-9688-57a240168eb7` | 6 | 9.17 ms | 19 ms | 19 ms | Fixture-only test harness; one 19 ms outlier |

The live v58 CPU observations were 14, 5, 11, 10, 10, 10 ms. The isolated v86 observations were 8, 7, 6, 19, 7, 8 ms. Each scheduled event has a paired Worker span/log event, so the raw event query returned 18 telemetry events for 12 Cron invocations; CPU values above count only the invocation events, not duplicate spans. The query also included older Worker versions; their higher CPU values were excluded from the current-version figures.

**Live operational state rechecked directly in the live D1 database:** the singleton `operation_mode` row remains `mode=off`, `stopReason=allowance-exhausted`, `offUntil=2026-12-11T00:00:00.000Z`, and `firstOfficialHeartbeatAt=2026-12-11T00:15:00.000Z`. No manual reset or D1 write was made. Consequently the six current live CPU samples are not representative of active Rusty workload. Unless the state changes through its scheduled expiry, the next official work slot is 00:15 UTC on 11 December.

**CPU gate remains open.** Live off-mode averages at 10 ms with a 14 ms maximum; isolated fixture mode averages 9.17 ms with a 19 ms maximum. Neither proves active-workload compliance or sustained headroom. The next natural live heartbeat must be observed before any conclusion about current AI allowance configuration or normal operation.

No Worker deployment, configuration, schedule, live D1 row, KV namespace or public action was changed during this check.


## Extended isolated v86 recovery archive and GitHub CI check (2026-12-10, 13:05 UTC)

### Recovered deployed modules archived in GitHub

Five high-priority source-map modules from isolated Worker v86 were retrieved directly from Cloudflare and archived on GitHub branch `rusty-source-clean-review`:

- `recovered/isolated-v86/isolated-test-entry.bundle.js` — 40,310 characters.
- `recovered/isolated-v86/src_worker_scheduled-handler.js.bundle.js` — 4,177 characters.
- `recovered/isolated-v86/src_worker_runtime-factory.js.bundle.js` — 20,499 characters.
- `recovered/isolated-v86/src_platform_moltbook-notification-sync.js.bundle.js` — 33,503 characters.
- `recovered/isolated-v86/src_persistence_d1-heartbeat-repository.js.bundle.js` — 56,323 characters.

Manifest: `recovered/isolated-v86/README.md`. Every archived file was re-fetched from GitHub and matched its extraction length and FNV-1a checksum. These are bundler-transformed deployed module sections, not guaranteed original source files or independent deployment inputs. The deployed bundle contains 53 module sections; 5 are now archived, so recovery is partial.

GitHub archive commits on `rusty-source-clean-review` include entrypoint `5ca0a028f308a0d79adcfc7ef865e9269138e228`, D1 repository module `ae26da6886597c058d31a1b6cd7ab36880add3dc`, and manifest `a64947da9c2c15c935c7bf9d9cdc7c53d4559dbf` (plus the three other recovered-module commits). This is source/evidence preservation only; no deployed Worker was changed.

### GitHub Actions evidence

The existing GitHub Actions workflow `Rusty review checks` ran successfully for source commit `cd8fec14a7c9a59cfc27df2cad9ca9a98fcb2a7e` (run ID `48423527327`). The job ran the full suite: **678 passed, 0 failed, 0 skipped**, then completed a Wrangler dry run. The dry run reported 630.85 KiB upload / 154.61 KiB gzip and resolved live D1, AI, live agent variables, and public actions enabled. It did not deploy. This run predates the later local 682-test result and the new archive commits; it is not CI evidence for the latest archive branch head or current deployed bundles.

### Unpushed local commit correction

The earlier local commits `f41aa6d` and `77a9992` were not published to the GitHub branch. A direct GitHub fetch of `77a9992` returned 404 (no commit found). The prior Vercel sandbox is stopped and no longer available, so these unpushed commits cannot currently be retrieved from that workspace. Their changes are documented in this file but must be reimplemented and tested on the GitHub source branch if still required. Do not claim those commits are safely preserved or deployed.

### Remaining release boundary

The current GitHub candidate source still differs from the recovered deployed modules. Recover the remaining 48 isolated v86 module sections, identify the correct original source/build relationship, reconcile the Wrangler configuration and Cron cadence, and run GitHub Actions tests on the reconciled branch. Keep the isolated Worker as the only deployment target for the first candidate build, with isolated D1/KV, public actions disabled and fixture-only network. Live Rusty remains off until its existing D1 expiry at 00:00 UTC on 11 December; the next official slot is 00:15 UTC. No manual reset, D1 write, Worker setting change or deployment was performed.


## Isolated v86 core-runtime archive expansion (2026-12-10, 13:10 UTC)

The Cloudflare-to-GitHub recovery archive now contains **9 of 53** deployed isolated v86 module sections (approximately 281,000 characters), including the isolated entrypoint, scheduler, runtime factory, heartbeat engine/scheduler, D1 heartbeat runtime/repository, Moltbook heartbeat platform and notification synchronizer. The archive manifest is `recovered/isolated-v86/README.md` on `rusty-source-clean-review`, latest manifest commit `ea85846f84f91195ecacfa90d85c4d98882cec9e`. Each recovered module was re-fetched from GitHub and verified against its extraction character count and FNV-1a checksum.

This gives us a preserved, auditable copy of the key deployed runtime sections to compare against the candidate source branch. It is still not the complete 53-module source tree and does not establish a reproducible build. Continue recovery of the remaining 44 sections, prioritising research, verification, AI writing and persistence dependencies before attempting a full source reconstruction. No Worker deployment or production resource changes were made.


## Fresh binding and KV-quota attribution check (2026-12-10)

Read-only Cloudflare settings inspection of the two authoritative Rusty Workers confirms:

- Live `rusty-balls-v1-staging-readonly`: bindings are AI, live D1, Moltbook agent ID/name/API-key secret, default submolt, live-test-mode and public-actions flags. **There is no KV namespace binding on the current live Worker.**
- Isolated `rusty-isolated-test-worker-20261209`: bindings are isolated D1, isolated test identity/configuration, public-actions flag, and one `TEST_KV` namespace (`f5d978ef948d4d09a92e8ef26c6a4c34)). It has no AI or Moltbook API-key binding.

Both Workers have Cloudflare Observability enabled, with persisted invocation logs and traces at 100% head sampling. This confirms the telemetry path is configured; the CPU data above was obtained from the Workers Observability telemetry API.

**KV quota attribution remains unresolved, but the live Rusty Worker itself has no KV binding in its current settings.** The isolated Worker has a test-only KV binding. Therefore, the 1,000-put daily limit email cannot be attributed to the current live Worker from its present bindings. It may refer to another historical/test Worker or another namespace in the account; do not assume it is the active live Rusty runtime. No namespace counters or unrelated Workers were inspected or changed during this check. Before any migration, identify the exact namespace and producer from the email/usage evidence. No KV writes, deletes, namespace edits or live Worker changes were performed.

### Further isolated source recovery

Additional small isolated v86 modules have been archived on `rusty-source-clean-review`:

- `src/domain/limits.js`, `comment-policy.js`, `jobs.js`, `public-actions.js`, `time.js`, `post-slots.js`, `heartbeat.js`
- `src/content/inspiration-library.js`, `idea-bank.js`
- `src/application/priority.js`

The archived files retain the deployed module-section text and are evidence artifacts, not clean original sources. Some archive writes committed before a GitHub branch conflict interrupted a multi-file batch; the files listed above were individually checked as present except the final `idea-bank.js` write, which failed and remains pending. The 80 KB `idea-cards.js` and other larger modules remain to recover. No deployment has been attempted.


## KV quota investigation narrowed to retired importer binding (2026-12-10)

A read-only settings check of the known retired Rusty Workers found one additional historical KV binding:

- `rustybollocks-moltbook-agent-rebuilt-staging` (previously tagged `retired-not-live`) has a KV binding named `V3_LEGACY_IMPORT` to namespace `433118cd75804ba290d6411138a418fd`.
- The old `rustybollocks-moltbook-agent` has D1 only, no KV binding.
- `rustybollocks-moltbook-agent-rebuilt-recovery-staging` has no KV or D1 binding in its current settings.
- `rustybollocks-ai-agent-candidate-test` has D1 only.

Together with the earlier finding that the current live Worker has no KV binding and isolated v86 has only its test KV namespace, the retired V3 legacy importer is now a plausible source of the KV put quota email. This is **not yet proven**: no KV usage counters or producer logs have been attributed to namespace `433118cd75804ba290d6411138a418fd`. The namespace and Worker remain untouched. The next safe step is to inspect read-only KV usage/analytics for that exact namespace and its retired Worker activity, not to delete or alter it.


## Isolated v86 archive expanded to core departments (2026-12-10, 13:15 UTC)

The deployed isolated v86 archive now contains **14 of 53 module sections**, approximately 432,000 characters. In addition to the previously listed core runtime files, the archive now includes the AI writing service, D1 research repository, Moltbook research sources, research cycle and Moltbook verification handler. All 14 archived files were fetched back from GitHub and verified against their recorded character lengths and FNV-1a checksums. Updated manifest commit on `rusty-source-clean-review`: `bcd2198ed0626fc43a3e6d236487032d155e7c72`.

This is enough to preserve most high-value runtime/department modules for comparison, but 39 module sections remain unarchived. Keep the source-recovery gate open; no candidate build is reproducible yet. Continue to use only Cloudflare for deployed runtime inspection and GitHub for source/evidence work. No Vercel workspace is being used.


## Isolated v86 archive progress — 33/53 modules (2026-12-10)

Continued recovery from the deployed Cloudflare v86 bundle added three research modules to the GitHub archive branch `rusty-source-clean-review`:

- `src/research/d1-community-action-budget.js` (7,409 characters; commit `ba67fe168ae69f6217408d3ea33ce802f0ec854d`)
- `src/research/d1-research-repository.js` (6,881 characters; committed and confirmed present after the GitHub API returned an ambiguous 422 response)
- `src/research/rss-reader.js` (7,193 characters; commit `08d680857f026ab05a28b156be47367eaccd555e`)

The archive manifest now records 33 of 53 module sections. The attempted extraction of `src/content/moltbook-comment-draft.js` did not return a usable response and was not committed. The complete archive remains incomplete and cannot yet be used to reproduce or deploy v86.

The KV investigation now points to the retired `rustybollocks-moltbook-agent-rebuilt-staging` legacy importer as one plausible source because it alone among the sampled retired Rusty Workers has the `V3_LEGACY_IMPORT` KV namespace binding. This is still unproven without namespace-level usage attribution. Current live Rusty has no KV binding. Do not change or delete the legacy namespace until usage evidence is confirmed.


## Isolated v86 source recovery extended to 38/53 (2026-12-10)

Five further deployed bundle modules were recovered directly from Cloudflare and committed to `rusty-source-clean-review`: `src/content/idea-bank.js`, `src/content/moltbook-comment-draft.js`, `src/domain/resource-ledger.js`, `src/content/inspiration-context.js`, and `src/content/moltbook-performance-guidance.js`. The archive README lists exact file paths, lengths and commit references. This raises the recovered total to 38 of 53 modules. The remaining 15 modules include the largest runtime and content components, so source/build reconciliation is not complete.

The recovered files are deployed bundler module sections. They preserve the code currently in Cloudflare but may differ from original authored source due to bundling/transforms. They are not yet a buildable source tree. Do not deploy them or assume that the candidate branch is equivalent to deployed v86.


## KV quota investigation: current live Rusty ruled out; retired test runners are candidates (2026-12-10)

A read-only inventory of all 52 Workers whose names begin with Rusty found KV bindings on 15 Workers total. The current live Worker has **no KV binding**. The isolated test Worker has only `TEST_KV`. The remaining 13 KV-bound Workers are tagged `retired-not-live` and have no Cron triggers in their current settings. This is a much stronger explanation for the quota email being associated with historical test infrastructure rather than the active Moltbook-connected Rusty, although it does not by itself prove which namespace exhausted the daily quota.

The strongest code-level write candidates among those retired test Workers are:

- `rusty-readback-real-do-test`: `READBACK_KV` namespace `9af3cd59529b40dba407e5fab52e8dac`; deployed bundle contains 15 explicit `READBACK_KV.put` call sites and 26 `READBACK_KV.get` call sites.
- `rusty-ai-recovery-real-do-test`: shared `RESULTS` namespace `4fa324e302644d85951ca60da3a4ea52` and `MEMORY` namespace `3cf238dba90a4552a7ac352b1dadd5b5`; deployed bundle contains 2 `RESULTS.put` and 6 `MEMORY.put` call sites.
- `rusty-ai-caller-regression-runner-20261127`, `rusty-ai-failure-orchestrator-20261127`, `rusty-ai-recovery-missing-record-runner-20261127`, `rusty-ai-recovery-review-check-20261127`, `rusty-ai-test-caller-a-20261127`, `rusty-v126-isolation-runner-20261128`, and `rusty-v133-full-suite-runner-20261128` also contain explicit `RESULTS.put` call sites against shared namespace `4fa324e302644d85951ca60da3a4ea52`.
- `rusty-regression-harness-20261123`, `rusty-rollback-compat-test-20261128`, and `rusty-rollback-lab-20261128` contain `MEMORY.put` call sites in retired test code.
- The retired `rustybollocks-moltbook-agent-rebuilt-staging` V3 legacy importer has the `V3_LEGACY_IMPORT` KV binding but its deployed bundle has no `put` call sites; it uses `V3_LEGACY_IMPORT.get` only. It has no Cron trigger. It is therefore not the strongest put-quota candidate.

A seven-day Workers Observability query for five of the larger retired test workers showed historical request activity on 3–6 December and no aggregated events in the later 7–10 December intervals. The raw events included read-only audit requests to `rusty-ai-recovery-real-do-test`, which returned safe refusal/500 responses when live read-only bindings were unavailable; this confirms that at least some old test endpoints were publicly reachable and being requested during that earlier period. It does not prove KV puts were executed or that those requests caused the quota email.

**Conclusion:** stop treating the current live Rusty Worker as the KV writer; its binding inventory rules that out. The likely origin is one or more historical test runners using shared KV result/memory namespaces, with `rusty-readback-real-do-test` and the AI regression/recovery runners the first candidates to attribute. No Worker was disabled, no KV namespace was altered, and no data was deleted. Next safe action is namespace-specific usage attribution from Cloudflare billing/analytics or the exact quota email's namespace reference; then, if confirmed, disable or retire the offending test writer through a controlled change. Do not touch the live Worker as a supposed KV fix.


## Live v58 production-baseline archive (2026-12-10, 13:20 UTC)

The production live Worker bundle is now being recovered separately from the isolated test build. Thirteen key modules from live Worker `rusty-balls-v1-staging-readonly`, version 58 (`baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d`), have been archived in GitHub branch `rusty-source-clean-review` under `recovered/live-v58/`. The manifest is `recovered/live-v58/README.md`; it records exact deployed version, deployment ID, Cron cadence, module lengths and FNV-1a checksums. All 13 archived files were re-fetched from GitHub and verified against the extraction manifest.

The recovered live set covers the Worker entrypoint, scheduled handler, runtime factory, heartbeat engine/scheduler, D1 heartbeat runtime/repository, notification synchronizer, AI writing service, verification handler, D1 research repository, Moltbook research sources and research cycle. The remaining 40 of 53 module sections still need recovery.

Six selected source files on the GitHub candidate branch were compared with the corresponding live-v58 archived bundle sections. None are byte-identical. This is expected to include bundler transformation differences, so byte mismatch alone is not evidence of a functional mismatch; semantic comparisons must use the recovered code and known configuration values. The earlier source-to-source comparison still identifies 18 of 53 modules needing reconciliation in the offline candidate. Do not deploy the candidate based on byte hashes or test results alone.

The live-v58 archive is the current production baseline evidence. The isolated-v86 archive remains a separate test artifact with its fixture-only entrypoint. Keep the two recovery trees distinct and do not deploy either archive file directly. No live Worker or D1 changes were made.


### Archive inventory correction (2026-12-10)

The two previously pending deployed modules `src/content/idea-bank.js` and `src/content/moltbook-comment-draft.js` were recovered successfully after retrying with smaller extraction chunks. The isolated v86 GitHub evidence archive is now **40 of 53 modules**, not 38. The README on `rusty-source-clean-review` has been corrected. The 13 remaining module sections still include several large runtime and content files, so this remains a partial archive, not a deployable build.


## Live v58 deployed-module recovery complete (2026-12-10, 13:30 UTC)

**The complete 53-module section set from live production Worker v58 is now archived in GitHub.** The production Worker is `rusty-balls-v1-staging-readonly`, version `baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d`. All 53 module sections were extracted from Cloudflare's read-only content endpoint and saved under `recovered/live-v58/` on branch `rusty-source-clean-review`. Total extracted module text: 719,931 characters.

Manifest: `recovered/live-v58/MODULE-MANIFEST.json`; overview: `recovered/live-v58/README.md`. The archive was then re-fetched file-by-file from GitHub in three batches: **53/53 files passed length and FNV-1a checksum checks; zero mismatches**. This preserves every module section from the deployed bundle. The archive remains bundler-transformed output, not original source files, complete deployment payload, or a reproducible build. Do not deploy archive files directly.

This is the production baseline recovery milestone. The remaining engineering work is semantic reconciliation of these 53 deployed modules against the GitHub candidate source, restoring missing changes and preserving intentional improvements, then validating with GitHub Actions. The isolated v86 archive remains separate and currently contains 14/53 modules; no need to confuse its fixture-only wrapper with live production entrypoint.

No Cloudflare Worker, Cron schedule, live D1, KV, secret, or public-action setting was modified. Live operation mode remains `off` until its existing expiry at 00:00 UTC on 11 December; next official slot remains 00:15 UTC.


## Version-filtered CPU telemetry refresh (2026-12-10, 13:30 UTC)

A fresh Cloudflare Workers Observability query was run over the preceding 24 hours against the cloudflare-workers dataset, then filtered by exact Worker service name and exact deployed script-version ID. This corrects the earlier broad-window aggregate, which mixed older deployments with the current versions and must not be used as the current-version CPU summary.

**Live Rusty — version 58** (baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d): seven scheduled invocations since deployment, CPU **10, 14, 5, 11, 10, 10, 10 ms**. Mean **10.0 ms**, median **10 ms**, maximum **14 ms**. All seven corresponding scheduler logs show action=stay-off, ran=false, and zero public writes. This is still idle/off-path evidence, not active-workload CPU.

**Isolated Rusty — version 86** (99215a3d-8b91-4080-9688-57a240168eb7): seven scheduled invocations, CPU **5, 8, 7, 6, 19, 7, 8 ms**. Mean **8.57 ms**, median **7 ms**, maximum **19 ms**. The 19 ms outlier occurred at 11:15:09 UTC; the six other samples were 5–8 ms. This is the isolated fixture/test runtime, not a production-equivalent Moltbook workload.

**Important correction to prior telemetry:** an earlier aggregate grouped all events for the Worker name over 24 hours and reported averages/maxima in the 100–500 ms range. The raw event inspection shows those rows came from older deployed versions (including versions before the current v58/v86), and the same query also mixed an earlier */15 * * * * schedule. Those historical aggregate values are not attributable to current versions. Use exact version-filtered raw scheduled events for current CPU decisions.

**CPU gate:** not passed. Current live v58 has two of seven idle invocations above 10 ms (11 and 14 ms); isolated v86 has one of seven above 10 ms (19 ms). No active live-workload CPU sample exists because the live operation-mode marker is still off and every current v58 scheduled run reports stay-off. No configuration, D1 state, deployment or public action was changed during this telemetry refresh.

**Next:** inspect the exact trace for the isolated 19 ms v86 run; continue version-filtered sampling; verify live natural heartbeat after the scheduled off-marker expiry; only then measure active live CPU. Keep the CPU preflight candidate offline until its source and deployed-wrapper provenance are reconciled.


## Isolated v86 19 ms trace re-check (2026-12-10, 13:32 UTC)

The exact 11:15:07 UTC scheduled invocation was re-queried by trace ID c3eeffeafeb81b27c1516c91b5093de8. It is confirmed as version 86, outcome ok, CPU 19 ms, wall time 1,527 ms, with eight spans total (one scheduled root plus seven D1 spans). The D1 spans comprise five SELECTs, one UPDATE to the operation_mode singleton, and one INSERT ... ON CONFLICT DO NOTHING for a heartbeat_event. Individual D1 SQL durations were approximately 0.12–1.64 ms; the combined SQL execution time is far below the 19 ms CPU total. Therefore D1 SQL duration alone does not explain the CPU outlier. The trace does not expose scheduler-step JS CPU attribution, so the precise cause remains unknown. No test DB write was initiated by this inspection; the INSERT/UPDATE were recorded historical operations within the already completed invocation.

Next diagnostic: compare a new isolated scheduled trace with the same v86 code and no state transition against a trace with operation-mode transition, and instrument step boundaries in a future isolated-only build once source provenance is reconciled. Do not change live production or promote the current candidate based on this trace alone.


## Live D1 state re-check and offline workspace recovery blocker (2026-12-10, 13:35 UTC)

A read-only query of the live D1 database confirms the latest saved live heartbeat is `rusty-normal-20261210034500000`, started 03:45:48 UTC and stopped 03:46:00 UTC with status `allowance-exhausted`. Its report shows `aiVerificationChecks` used 662.766 against workingLimit 540, status exhausted; other major AI buckets remained available, including aiNeurons with 5,706.37 remaining and notification replies with 1,373.13 remaining. The report therefore directly supports the resource-specific exhaustion issue: verification exhausted while other budgets were available. At 03:46 Rusty checked notifications and saw 19 items, but the report confirms zero public actions confirmed and zero posts/comments/replies/follows confirmed. Do not describe this as the live Worker being stopped by a manually-set off marker; the saved heartbeat evidence identifies allowance-exhausted as the stop reason. No heartbeat report newer than 03:45 is present in the queried report set at this check; five post slots remain queued for later local-time slots. No D1 writes were performed.

Offline workspace recovery: the original Vercel sandbox session `sbx_G716KPnAkbOGMUTp8hLqjRj3KIC1` timed out. Its latest automatic snapshot exists (`snap_h18q7tARW0rtSuhAoTihFTDlnMVy`), but restoring it failed with HTTP 402 because the Vercel Hobby plan exceeded snapshot storage quota. File reads from the stopped session return HTTP 410. No snapshots were deleted and no billing/plan settings changed. GitHub `rusty-engineering-record` is documentation-only and does not contain the executable offline source. Offline candidate source and the 679-test run therefore remain un-recoverable from this session until the owner resolves snapshot storage or supplies/reconnects the source repository. Do not claim the offline CPU-preflight code is currently available to edit or deploy.


## Source recovery and GitHub migration — 2026-12-10 (supersedes earlier recovery blocker)

The persistent Vercel Drive `rusty-final-v1-source-20261207-a` was located and mounted read-only. It contains the complete source workspace; the earlier assumption that the source was unavailable because the sandbox snapshot omitted `/workspace` was incorrect. The complete tree is on local branch `rusty-cpu-preflight`, commit `f858376`, with 57 source files and 67 test files. The working tree was clean.

A fresh `npm test` run against that complete tree passed **687 tests, 0 failures, 0 skipped**. This is the authoritative current offline source-suite result. The earlier 647/669 result came from an incomplete reconstruction that combined the current bundle source map with an older archive-check test tree; it is superseded and must not be used as the current status.

The two previously local-only commits were published to GitHub. The verified branch is [`rusty-cpu-preflight-20261210`](https://github.com/neillwilliammartin-web/rusty-engineering-record/tree/rusty-cpu-preflight-20261210), head `f85837601b12dba7974d06efb38a649e7a0c837c`. It includes the current source, tests, and the two commits: `ce576c2` (live v58 reconciliation / allowance-hold isolation) and `f858376` (D1 preflight for off-mode Cron). The branch is for review; it has not been merged into main or deployed.

Two Wrangler dry-run builds succeeded:
- Production config: 725.48 KiB upload (176.03 KiB gzip), with live D1 and AI bindings, live agent identity, live mode false, and public actions true. This was a dry-run only. It is not deployment approval; the live Cron/config reconciliation remains a release gate.
- Isolated test config: 708.27 KiB upload (172.42 KiB gzip), with isolated D1 and TEST_KV bindings, zero-UUID test identity, and public actions false. This was a dry-run only.

No Cloudflare Worker, D1 database, KV namespace, secret, route, schedule, or public Moltbook action was changed. The live operation-mode state was not reset. The 687 offline tests do not close the outstanding real CPU, full-day AI-usage, 24-hour integrated-runtime, retired-verification, public-action, or writing-route evidence gates.

**Hosting direction:** GitHub is now the source-control/review home; Cloudflare Workers and D1 remain the runtime/state platform. Vercel was used temporarily to recover and publish the existing source. Retire Vercel only after the GitHub branch and Cloudflare deployment workflow are independently verified end to end.


## Wrangler schedule reconciliation follow-up — 2026-12-10

The candidate config mismatch identified earlier has now been corrected on the GitHub review branch `rusty-cpu-preflight-20261210`:

- `wrangler.production-live.jsonc` now declares the deployed live cadence `15,45 * * * *` instead of `*/15 * * * *`.
- `wrangler.isolated-test.jsonc` now explicitly declares the same two-per-hour Cron cadence, while retaining isolated D1, TEST_KV, the zero-UUID test identity, and `RUSTY_PUBLIC_ACTIONS_ENABLED=false`.
- `tests/worker/deployment-config.test.js` now checks the live cadence and asserts the isolated config remains isolated and public actions stay disabled.
- Updated full suite: **688 passed, 0 failed, 0 skipped**; `git diff --check` passed.
- Both production and isolated Wrangler dry-run builds succeeded again after the change.

This closes the Cron-expression mismatch in the candidate configs only. The production config still points to the live D1 and has public actions enabled; it is not a safe isolated deployment target. No deployment was run and no live Cloudflare setting changed. The isolated config remains the only candidate target for safe validation, subject to source/wrapper review and the CPU/allowance gates.


## GitHub Actions migration path — 2026-12-10

A Vercel-independent isolated deployment workflow has been added to the review branch at `.github/workflows/deploy-isolated.yml`. It is manual-only, restricted to branch `rusty-cpu-preflight-20261210`, requires the exact confirmation input `DEPLOY-ISOLATED`, runs `npm ci`, all tests and a Wrangler dry-run, and then deploys only `wrangler.isolated-test.jsonc`. It cannot deploy the live Worker.

The workflow requires the GitHub Actions secret `CLOUDFLARE_API_TOKEN`. No token has been generated or stored by ChatGPT, and the workflow has not been triggered. The owner must add a suitably scoped Cloudflare token before the workflow can run. No live deployment or Cloudflare setting change has occurred.

The workflow file is also present on `main` because GitHub requires a `workflow_dispatch` workflow to exist on the default branch. Its job guard still restricts execution to the source review branch and the exact confirmation input; there are no automatic push/PR deployment triggers. It remains blocked until the owner adds the `CLOUDFLARE_API_TOKEN` Actions secret.


## Final migration checkpoint — 2026-12-10

Final GitHub review branch pointer: `rusty-cpu-preflight-20261210` at `e5c13a302a9d43ff9811d48a387d45262af0930a` (source/config code commit `809c432`, plus recovery and workflow documentation). The branch contains the current source, tests, corrected Wrangler configs, recovery evidence, and the manual isolated-only workflow. The workflow is also on `main` so GitHub exposes its manual trigger; it remains guarded to the review branch and exact confirmation string.

The temporary Vercel recovery sandboxes have been stopped to release compute. The persistent source drive and recovery snapshots were preserved; none were deleted. Vercel is no longer needed for ordinary Rusty source editing or future deployment orchestration. GitHub Actions + Cloudflare is the intended path, pending the owner adding `CLOUDFLARE_API_TOKEN` and a successful isolated workflow run.


## GitHub CI proof — 2026-12-10 14:44 UTC

The recovered source has now been integrated onto a normal mainline-based draft PR: [PR #1 — Integrate recovered Rusty source for review](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1). This avoids the unrelated Git histories between the original source branch and engineering-record `main`. The PR is **draft and unmerged**; no production release is implied.

A GitHub Actions CI run completed successfully on the PR merge ref:
- Run: [48571447552](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48571447552)
- `npm ci`: passed; 0 npm audit vulnerabilities reported.
- Full test suite: **688 passed, 0 failed, 0 skipped**.
- Production Wrangler dry-run: passed; 725.48 KiB upload (176.03 KiB gzip); bindings shown include the live D1 and AI and `RUSTY_PUBLIC_ACTIONS_ENABLED=true`. Dry-run exited without deploying.
- Isolated Wrangler dry-run: passed; 708.27 KiB upload (172.42 KiB gzip); bindings shown include isolated D1, TEST_KV, zero-UUID test identity and `RUSTY_PUBLIC_ACTIONS_ENABLED=false`. Dry-run exited without deploying.
- GitHub Actions job completed with conclusion `success`.

The isolated deployment workflow remains manual-only and has now been updated to require branch `rusty-source-integrated-20261210` plus the exact `DEPLOY-ISOLATED` input. It deploys only `wrangler.isolated-test.jsonc`; no automatic deployment trigger exists. It still requires the owner to add the `CLOUDFLARE_API_TOKEN` Actions secret.

No Cloudflare Worker deployment, D1/KV write, secret change, or Moltbook public action occurred. The live Worker remains untouched. The 688 CI tests and dry-runs do not close the real CPU, full-day AI usage, integrated 24-hour runtime, retired verification, public-action or writing-route evidence gates.


## Isolated scheduled-handler fix and latest CI — 2026-12-10 14:49 UTC

The isolated candidate initially lacked a scheduled export despite declaring a Cron trigger. This was corrected before deployment: `src/worker/isolated-test-entry.js` now exports `scheduled`, delegates to the shared scheduled handler, and applies the D1-only off-mode preflight before creating the isolated runtime. Its runtime uses the fake AI adapter, outbound-fetch blocker, isolated D1/TEST_KV and public-actions=false.

A new regression test executes the isolated scheduled entrypoint against a future off-mode D1 marker and verifies `stay-off`, zero runtime steps and zero public writes.

Latest CI: [run 48572339753](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48572339753) completed successfully:
- **689 tests passed, 0 failed, 0 skipped**.
- Production dry-run passed (725.48 KiB / 176.03 KiB gzip).
- Isolated dry-run passed (733.62 KiB / 178.09 KiB gzip), showing isolated D1, TEST_KV and public-actions=false.
- No Worker deployment or live D1/KV mutation occurred.

Draft PR [#1](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1) is now mergeable but remains intentionally unmerged. The isolated deployment workflow is manual-only, restricted to `rusty-source-integrated-20261210` and `DEPLOY-ISOLATED`; it requires the owner to add `CLOUDFLARE_API_TOKEN`. Actual scheduled CPU performance remains unproven until the isolated candidate is deployed and measured.


## Isolated scheduled preflight correction and latest CI — 2026-12-10 14:50 UTC

Code review found the isolated test entrypoint did not previously export a scheduled handler. This is now corrected on `rusty-source-integrated-20261210`: it wires `createWorker({ createRuntime: testRuntime, preflight: readOperationModePreflight })` and exports `scheduled` to the isolated Worker. The runtime factory retains a blocked outbound-fetch adapter and test-only identity; the isolated Wrangler config retains isolated D1 + TEST_KV and `RUSTY_PUBLIC_ACTIONS_ENABLED=false`.

A regression test calls the scheduled entrypoint with a D1 fixture containing an unexpired off-mode marker and proves the preflight returns `stay-off`, `preflight=true`, zero runtime steps and zero public writes. It also verifies the exact D1-only SELECT. This is a deterministic unit proof, not a Cloudflare CPU measurement.

Latest GitHub CI run [48572357202](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48572357202) passed on commit `3a0b440e3bec3693c47186e774c64bd7bcc179db`: **689 tests passed, 0 failed, 0 skipped**, `npm ci` reported zero vulnerabilities, production dry-run succeeded (725.48 KiB / 176.03 KiB gzip), and isolated dry-run succeeded (733.62 KiB / 178.09 KiB gzip). Logs confirm production config binds live D1 and public actions true, while isolated config binds isolated D1 + TEST_KV and public actions false. Both builds exited in dry-run mode; no deploy.

Read-only Cloudflare checks at approximately 14:50 UTC confirm no new Worker deployments: live remains version `baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d` (deployment 09:47:58Z), isolated remains version `99215a3d-8b91-4080-9688-57a240168eb7` (deployment 09:58:52Z). Exact-version observability query found no scheduled invocation events for either version between 13:30 and 14:55 UTC. Live D1's latest heartbeat remains the 03:45 UTC `allowance-exhausted` record. Thus actual scheduled CPU and resumed live heartbeats remain unproven; do not infer that the preflight is deployed.

The isolated deployment is still blocked by the owner-supplied GitHub Actions secret `CLOUDFLARE_API_TOKEN` and manual `DEPLOY-ISOLATED` workflow dispatch. No secret was accessed, created or changed. No live Worker, D1/KV state or Moltbook public activity was changed.


## Isolated observability and final current-head CI — 2026-12-10 14:51 UTC

The isolated Wrangler config now enables full Cloudflare observability (logs, traces and issues; head sampling 100%, query strings redacted), matching the live monitoring configuration. A regression test asserts the isolated observability configuration so it cannot silently disappear from later releases. This is necessary to measure CPU on the first actual isolated scheduled invocations.

Current branch head: `7d0cc6c7ec679ac41134c8a4cf0f0b721a87cb01`. GitHub Actions run [48572736355](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48572736355) completed successfully on this exact head: **689 passed, 0 failed, 0 skipped**; production dry-run and isolated dry-run both passed. Logs confirm the production build is explicitly dry-run with live D1/public-actions=true, and isolated build is explicitly dry-run with isolated D1 + TEST_KV/public-actions=false. No deployment occurred.

The current draft PR remains open and unmerged. The isolated deployment workflow is manual-only, branch-guarded and deploys only the isolated config. The required owner-supplied `CLOUDFLARE_API_TOKEN` Actions secret is still a prerequisite. No production changes or public actions were performed.


## Exact deployed-version CPU telemetry refresh — 2026-12-10 14:55 UTC

Corrected the observability filter to use the actual schema field `$workers.scriptVersion.id` (not `$metadata.version`). Exact-version scheduled events are now confirmed for the deployed Worker versions over the latest 24-hour window ending 14:53:57 UTC.

**Isolated deployed Worker v86** — `rusty-isolated-test-worker-20261209`, version `99215a3d-8b91-4080-9688-57a240168eb7`:
- 10 scheduled invocations, all outcome `ok`.
- CPU ms: 7, 9, 6, 5, 8, 7, 6, 19, 7, 8.
- Mean 8.2 ms; median 7 ms; max 19 ms; one sample above 10 ms.
- Wall time range 147–1,527 ms.
- 19 ms outlier at 11:15:09 UTC; trace `c3eeffeafeb81b27c1516c91b5093de8`. Prior trace inspection showed seven D1 spans with each SQL operation 0.12–1.64 ms; D1 SQL duration does not account for 19 ms CPU. Exact JS/runtime cause remains unproven.

**Live deployed Worker v58** — `rusty-balls-v1-staging-readonly`, version `baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d`:
- 10 scheduled invocations, all outcome `ok`.
- CPU ms: 8, 6, 8, 10, 14, 5, 11, 10, 10, 10.
- Mean 9.2 ms; median 10 ms; max 14 ms; two samples above 10 ms and four exactly 10 ms.
- The 14:45 UTC scheduler log records `action=stay-off`, `ran=false`, zero public writes. This is not active workload evidence.

These are genuine Cloudflare scheduled-event CPU measurements for the deployed versions, but **neither CPU gate passes**: isolated has a 19 ms outlier; live has 11/14 ms overruns. Isolated v86 is the existing deployed test Worker, not the latest GitHub candidate commit. The new candidate branch has passed CI/dry-run but has not been deployed; its scheduled CPU remains unmeasured.

A read-only isolated-D1 query returned heartbeat-report rows with inconsistent/future timestamps (e.g. scheduled/created time later than payload update/finish time). Do not use those D1 rows as proof of new runtime heartbeat execution; use Cloudflare telemetry events as the authoritative invocation evidence.

Current GitHub source branch head `159bba96660578d82230dc21dd955cd17083ffc1` has two successful CI runs, including [48573474156](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48573474156): **690 passed, 0 failed, 0 skipped**, production dry-run and isolated dry-run passed. A second run on the same head also completed successfully. PR #1 remains draft and unmerged.

No Worker deployment, D1/KV write, secret change or Moltbook action was performed during this refresh.


## Cron replay ID and isolated observability fixes — 2026-12-10 14:54 UTC

Read-only inspection of isolated D1 showed its operation mode is `paused` after a recorded `heartbeat event ID conflict`. The scheduled handler previously derived worker-run IDs only from the Cron `scheduledTime`; a repeated delivery of the same scheduled event could reuse event IDs with changed event payloads. The candidate now adds a per-execution UUID to each worker-run ID while retaining scheduled time and step number. A regression test calls the same controller twice and verifies distinct IDs. This addresses the plausible collision mechanism; the exact historical conflicting payload is not proven.

The isolated Wrangler config now explicitly keeps observability, invocation logs, traces and issues enabled, and redacts query strings. The isolated scheduled entrypoint and D1 off-mode preflight are also wired.

Latest CI: [run 48573474156](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48573474156) passed:
- **690 tests passed, 0 failed, 0 skipped**.
- Production dry-run: 725.54 KiB / 176.05 KiB gzip.
- Isolated dry-run: 733.68 KiB / 178.11 KiB gzip.
- Isolated D1/TEST_KV and public-actions=false confirmed.

Draft PR #1 remains unmerged and mergeable. The isolated D1 paused state was not changed. No Worker deployment or live D1/KV write occurred. Actual scheduled CPU performance still requires the isolated deployment and version-filtered telemetry.


## Final branch and PR pointer — 2026-12-10 14:55 UTC

The source review branch is `rusty-source-integrated-20261210`, current head `72bd7d80edf4ddfadde8001a6523d3b5162cb84d`. Draft PR #1 is open, mergeable and unmerged. The latest code/test CI commit `159bba96660578d82230dc21dd955cd17083ffc1` passed run 48573474156 (690/690 tests plus both dry-runs); commits after that CI run only update review/status documentation.

The manual isolated deployment workflow is available from the default branch and guarded to this source branch plus the exact `DEPLOY-ISOLATED` confirmation. The remaining owner action is to add the scoped `CLOUDFLARE_API_TOKEN` GitHub Actions secret. No deployment has been triggered.


## CPU phase instrumentation added; latest CI — 2026-12-10 14:57 UTC

Added isolated-only scheduled phase timing to the candidate entrypoint. Each invocation now emits one structured log with durations for:
- D1 operation-mode preflight;
- isolated runtime construction;
- each scheduled heartbeat step.

The timings are collected per scheduled invocation and emitted together through the existing scheduler completion log, avoiding a separate log write for every phase. A deterministic test injects a small fake runtime and proves all three timing phases are emitted in order with finite non-negative durations.

Current source branch head: `328070e8060555ec84acbdf9a8d2e4e71c73140b`. GitHub Actions run [48573953477](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48573953477) passed: **691 tests passed, 0 failed, 0 skipped**; production and isolated Wrangler dry-runs passed. The isolated build size is 735.39 KiB (178.43 KiB gzip). The dry-run output confirms isolated D1 + TEST_KV and public actions false. Production dry-run still shows live D1/public-actions=true, but exits in dry-run mode; it did not deploy.

Latest real Cloudflare scheduled CPU evidence remains:
- Existing deployed isolated v86: mean 8.2 ms, median 7 ms, max 19 ms, one of ten over 10 ms.
- Live v58: mean 9.2 ms, median 10 ms, max 14 ms, two of ten over 10 ms. Its scheduled logs are stay-off with zero public writes.
The instrumented source is not deployed yet, so it has no CPU measurements. The 19 ms cause remains unknown; next isolated deployment should make phase timings available.

No Cloudflare deployment, D1/KV write, secret change or Moltbook action was performed. PR #1 remains draft and unmerged.


## Isolated validation deployment and no-send reporting — 2026-12-10 20:09 UTC

**GitHub-to-Cloudflare deployment path**
- GitHub Actions run [48635598327](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48635598327) completed successfully. Its job steps confirm that the full test step, isolated Wrangler dry-run, and **Deploy isolated Worker only** step all completed successfully.
- Read-only Cloudflare deployment inventory confirms the isolated Worker now runs version `de069389-a874-4cf7-bbe3-35d80a35e4e0`, deployed at 20:04:48.910 UTC.
- The live Worker was not changed: it remains version `baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d`, with Cron `15,45 * * * *`, live D1 and public actions enabled. No live deployment or setting change occurred.

**Isolation readback**
- The isolated Worker is bound to its separate D1 database `beef045c-1d5a-416d-b76b-0468a1065167` and separate test KV namespace `f5d978ef948d4d09a92e8ef26c6a4c34`.
- It uses the zero-UUID test identity, `RUSTY_PUBLIC_ACTIONS_ENABLED=false`, `RUSTY_ISOLATED_NO_NETWORK=true`, and the two-per-hour Cron `15,45 * * * *`.
- Cloudflare observability, invocation logs and traces remain enabled with query-string redaction.
- These settings provide strong configuration evidence of isolation. They do not, by themselves, prove that every diagnostic counter is labelled correctly.

**Latest-version telemetry**
- A read-only exact-version query for isolated version `de069389-a874-4cf7-bbe3-35d80a35e4e0` from 19:00 to 20:09 UTC found two HTTP fetch events: `/self-test` at 16 ms CPU and `/health` at 1 ms CPU. Both returned successfully.
- No scheduled invocation of this new version was present in that query window. Therefore these HTTP measurements are not Cron CPU evidence. The first post-deployment scheduled invocation must be measured separately.
- The deployed bundle contains the no-send branch: when the public-action transport is disabled, it records `public-actions-disabled-before-network`, avoids public readback and classifies the action as not visible rather than uncertain.
- The isolated `/self-test` route also deliberately calls the platform submit adapter to prove that the disabled-action guard rejects it. That is a blocked test attempt, not evidence of a network request or public Moltbook write. The previous diagnostic's “one public write” counter may therefore have been counting an attempted/blocked call; the counter's corrected display still needs to be verified with a fresh, safe report. Do not label it a confirmed public write.
- The 137 ms CPU observation from the earlier 19:45 diagnostic remains a valid finding for that earlier candidate/version and is not superseded by the two HTTP measurements above. The new version's scheduled CPU remains unmeasured.

**Next checks**
1. Read the next natural isolated Cron event for version `de069389-a874-4cf7-bbe3-35d80a35e4e0`; capture exact CPU, phase timings, outcome and any D1 spans.
2. Verify the public-write counter after the no-send reporting fix using the existing safe diagnostics only; confirm outbound non-GET attempts remain blocked and no Moltbook write occurred.
3. Continue reducing CPU without weakening isolation or changing the live Worker.
4. Keep the live Worker, live D1, schedule, secrets and Moltbook activity untouched. No production promotion is authorised by this checkpoint.

**Status remains IN PROGRESS — NOT READY FOR LIVE DEPLOYMENT.**


## Public-write counter root-cause audit — 2026-12-10 20:15 UTC

A deeper inspection of the **deployed isolated Worker bundle** found the remaining counter defect. The main heartbeat engine already treats both `not-sent` and `disabled` as not attempted. However, the separate community-action executor still used:

```js
const attempted = transportOutcome !== 'not-sent' || resolution.state === 'visible';
```

That expression incorrectly treats `disabled` as an attempt, so a guarded submit call can still be reported as one public write even though the public-action adapter rejects it before network access. This explains the earlier one-write diagnostic without establishing that anything was posted to Moltbook.

**Fix staged on the draft source-review branch only**
- Updated `src/application/community-action-executor.js` so a known `disabled` transport skips public readback and is counted as zero attempted/public writes.
- Added `tests/application/community-action-executor-disabled.test.js`, asserting disabled submit is not sent, no readback is attempted, the reservation is released, and `publicWrites=0`.
- Source commit: `6c9e531924fe0aa07898cb9e4ad293cf41f9c12e`.
- Regression-test commit / current PR #1 head: `061f8a1ee00e9637b8a671a80166601aae227f60`.
- PR #1 remains draft and unmerged. No CI run for this new head was returned by GitHub Actions at the time of this note; the new test is **not yet verified as passing**.
- The fix has **not** been deployed to Cloudflare. The currently deployed isolated bundle still contains the old counter expression. Live Rusty remains untouched.

**Next gate:** obtain a successful full `npm test` run on PR #1's current head, rebuild and deploy only the isolated Worker, then verify the next natural Cron and the same safe diagnostic show `publicWrites=0`. Do not promote to live until this is proven and the other release gates are closed.


## Post-deployment Cron delivery check — 2026-12-10 20:15:36 UTC

A second exact-version Cloudflare telemetry query was run after the 20:15 UTC scheduled boundary. It still returns only the two earlier HTTP fetch events (`/health` 1 ms and `/self-test` 16 ms); **no scheduled event is yet recorded** for isolated version `de069389-a874-4cf7-bbe3-35d80a35e4e0`.

The Worker schedule API still reports Cron `15,45 * * * *`, so the configured schedule exists, but the expected 20:15 invocation is not evidenced in telemetry. This is a separate blocker: investigate Cron delivery/observability before interpreting any absence of CPU records as a pass. No manual heartbeat or synthetic scheduled event was triggered. The next natural boundary is 20:45 UTC.

The disabled-action counter fix remains staged on draft PR #1 only; it has not been validated by CI or deployed. Do not deploy it until the full test suite passes. Live Rusty remains unchanged.


## Corrected disabled-action handling passes CI; first active isolated CPU measurement — 2026-12-10 20:19 UTC

**Regression fix**
- The first new CI run exposed a mismatch: the isolated runtime's public-action guard throws `code=PUBLIC_ACTIONS_DISABLED` and `notSent=true`. The test initially omitted the real `notSent` marker, and the executor did not map the explicit disabled code to the domain's `disabled` transport state.
- Corrected the executor to classify `PUBLIC_ACTIONS_DISABLED` as `disabled`, retain the no-send classification, skip readback after that known no-send, and count zero attempted public writes.
- Corrected the regression test to model the actual runtime error contract.
- Current PR head: `c5ae9080b750135598d4ecc743a20cba3131d901`.
- GitHub Actions PR run [48638194811](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48638194811) passed: **706 tests, 0 failures**, production Wrangler dry-run passed (727.86 KiB / 176.57 KiB gzip), isolated Wrangler dry-run passed (742.38 KiB / 179.76 KiB gzip).
- No deployment of this fix yet. It remains on the draft review branch.

**Cron delivery and first normal-mode scheduled measurement**
- The apparent missing Cron was a timing issue: the query was made before the 20:15 Cron event had arrived in telemetry. A later all-version query confirmed the natural scheduled event at 20:16:01.888 UTC for the expected 20:15 schedule.
- Exact isolated version: `de069389-a874-4cf7-bbe3-35d80a35e4e0`.
- Cloudflare recorded scheduled outcome `ok`, CPU **104 ms**, wall time **9,062 ms**, one scheduled step, and **publicWrites=0**.
- Structured step report: operation mode `normal`, action `start-normal-heartbeat`, status `completed-with-holds`, one step; phase durations: operation-mode preflight 134 ms, runtime creation 0 ms, scheduled step 8,904 ms.
- Trace summary: 68 spans, 9,102 ms trace duration, no trace errors. The detailed span-level CPU breakdown has not yet been obtained.
- This is the first real normal-mode scheduled measurement for the isolated candidate, not an off-mode preflight measurement. It is not a representative production/public workload: isolated D1 and fake AI/network blockers remain in place, and public writes stayed at zero.
- The 104 ms result is materially above the earlier off-mode 5–9 ms readings and requires investigation. Do not declare CPU compliant or release-ready. Compare against the verified applicable Cloudflare Free CPU limit and find the dominant active-step work before making further code changes.

**Next gates**
1. Inspect the scheduled trace and instrumented step timings to isolate the 104 ms CPU cost without enabling outbound network or public writes.
2. Obtain the next natural Cron sample at 20:45 UTC and compare CPU/phase timing.
3. Verify the corrected no-send counter on a newly deployed isolated version only after the current CI-passing fix is deployed; confirm `publicWrites=0`.
4. Keep draft PR #1 unmerged and keep live Worker, production D1/KV, schedule, secrets and Moltbook activity unchanged.


## CPU-limit verification: active path is above Workers Free limit — 2026-12-10

- Verified the current official Cloudflare Workers limits documentation (updated 25 November 2026): Workers Free allows **10 ms CPU per Cron Trigger invocation**. Paid allows 5 minutes by default for intervals under one hour. Source: https://developers.cloudflare.com/workers/platform/limits/
- The isolated normal-mode scheduled invocation measured **104 ms CPU**, therefore it is approximately **10.4× the documented Free per-invocation CPU limit**. Cloudflare's occasional over-limit execution flexibility is not a compliant operating strategy and must not be relied on.
- The 9,062 ms wall time is not CPU time; network and database waiting are excluded from CPU measurement.
- The trace summary showed 68 spans and no errors, but the available telemetry query did not provide per-span CPU breakdown. The Cloudflare app's deeper read path was declined by the account owner; do not retry that same protected path without the user's renewed approval.
- Static source review shows a normal-mode step can perform: London-day post-slot seeding, open/recoverable job loading, heartbeat and operation-mode persistence, profile check, notification sync, research/RSS cycle, and final resource/report snapshots. These are candidate areas, not yet proven CPU hotspots.
- Do not blindly lower the number of jobs or disable required departments. Do not treat a successful invocation as evidence that 104 ms is acceptable.
- Next engineering step is CPU profiling / phase attribution of the exact isolated scheduled path, then reduce synchronous JS work and unnecessary repeated parsing/serialization while preserving all required work. If Cloudflare's free 10 ms limit cannot support the full required workload after measured optimisation, stop and present the architecture/plan trade-off rather than silently degrading functionality or deploying it live.
- Current production/live Worker remains unchanged. The isolated candidate's 104 ms scheduled measurement was on version `de069389-a874-4cf7-bbe3-35d80a35e4e0`, with `publicWrites=0`.



## Latest candidate CI refresh — 2026-12-10 20:22 UTC

- Draft PR #1 remains open, draft and unmerged. Its current head at this check is `3f41c2bdde6ab88edffa89e0a06605ef80cbf588`.
- GitHub Actions run [48639045522](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48639045522) completed successfully on that exact head.
- Full offline suite: **706 passed, 0 failed, 0 skipped**.
- The test log includes individual safety regression cases for archived verification failure records RVF-001 through RVF-045. This demonstrates fail-closed handling coverage; it does not establish that the original redacted challenges can all be solved.
- Production Wrangler dry-run passed: 728.63 KiB / 177.23 KiB gzip.
- Isolated Wrangler dry-run passed: 743.15 KiB / 180.41 KiB gzip.
- These are test/build checks only. No deployment was triggered by this run.
- The previously measured isolated normal-mode scheduled invocation remains **104 ms CPU**, versus the documented Workers Free 10 ms per-Cron limit. No newer active-path CPU sample or CPU hotspot attribution has been verified.
- Keep the candidate unmerged and do not deploy live. The no-send classification fix is CI-verified in source but has not yet been confirmed on a newly deployed isolated version. Live Rusty remains untouched.



## Clarification: 24-hour replay evidence scope — 2026-12-10 20:23 UTC

The passing offline suite includes two different kinds of replay evidence, neither of which is a 24-hour production Cloudflare run:
- `integrated-24-hour-workload.test.js` simulates 96 scheduled wakes and all workload lanes, with fake AI usage and outbound/public actions blocked. Its scheduled-step implementation is a test harness, not the deployed Cloudflare Worker runtime.
- `actual-runtime-24-hour.test.js` exercises the D1-backed Rusty runtime across 96 simulated wake times and recreates the runtime object at each wake, but uses offline/fake AI, platform, notification and research adapters; it does not contact Moltbook or execute on Cloudflare.
- These tests provide useful offline workflow, persistence, restart, budget and recovery evidence. They do not establish live API behaviour, account-wide AI usage, or Cloudflare CPU compliance.
- The full 24-hour integrated replay on actual deployed Cloudflare infrastructure remains an open release gate. Do not describe the offline replay as a completed live 24-hour run.



## Candidate CI failure diagnosis and correction — 2026-12-10 20:27 UTC

- Candidate head `1ff6f6eb9f2ada9b8aac51498a185739dafe678c` failed full CI because `tests/worker/runtime-factory.test.js` contained invalid escaped double quotes in Unicode-mode regular expressions (`SyntaxError: Invalid regular expression`). The runtime source itself was not implicated by this failure.
- The test assertions were corrected to use literal string inclusion for escaped JSON inside the prompt. First correction removed the syntax error but exposed that the test was checking unescaped JSON; the second correction now checks the exact escaped JSON representation with `String.raw`.
- Latest candidate head: `e41f4e08096c78a7d57d7f439d5e4f8343bdf7a1`.
- GitHub Actions run [48640101319](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48640101319) completed successfully: **706 passed, 0 failed**; production dry-run passed (728.63 KiB / 177.23 KiB gzip); isolated dry-run passed (743.17 KiB / 180.42 KiB gzip).
- The isolated deployment workflow attempt [48638833494](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48638833494) stopped at its full test suite and skipped build/deploy because it ran before the test correction. Therefore it did **not** deploy the newer CPU optimisation.
- No deployment was performed by CI run 48640101319; it contains dry runs only. The latest isolated Worker remains the previously verified deployment until a separately approved isolated deployment is completed.
- PR #1 remains draft and unmerged. Live Rusty remains untouched.
- Release gates remain: active-path CPU evidence (prior 104 ms vs 10 ms Workers Free Cron limit), fresh isolated deployment and no-send verification, live/account-wide AI usage audit, and deployed-runtime 24-hour testing. Do not promote live.


## CPU static review follow-up — 2026-12-10 20:35 UTC

- Rechecked draft PR #1 metadata: still open, draft and unmerged; GitHub currently reports `mergeable=true`. This is repository mergeability only, not release approval. The release gates below remain in force.
- Reviewed the exact scheduled execution path in `src/worker/scheduled-handler.js`, `src/worker/isolated-test-entry.js`, `src/application/heartbeat-scheduler.js`, `src/persistence/d1-heartbeat-runtime.js`, `src/application/heartbeat-engine.js`, and `src/persistence/d1-heartbeat-repository.js`.
- The isolated active-path harness deliberately substitutes local profile, notification and research adapters and blocks outbound network. Its normal step still performs persistent operation-mode/heartbeat work, daily post-slot/job reconciliation, open and recoverable-held job loading, progress/event persistence, heartbeat state/lease work, and final resource snapshots.
- Static inefficiency candidates identified for measurement (not proven CPU hotspots):
  1. `listPostSlots(localDate)` currently loads up to 2,000 post-slot payloads and filters by local date in JavaScript; this is repeated by daily slot reconciliation.
  2. `getBudgetSnapshots(at)` groups D1 usage rows once, then scans the grouped rows separately for every configured budget bucket.
  3. `getAiUsageReport(at)` separately reads and iterates AI reservation rows for its purpose breakdown.
  4. Heartbeat execution includes multiple JSON payload parse/clone/serialize operations and state/report/event readbacks; D1 network/database waiting is not itself CPU time.
- These findings justify targeted profiling and bounded SQL-query review, but do not establish which item caused the measured 104 ms. No speculative source change was made and no required department/work lane was disabled.
- The isolated deployment workflow remains manual-only (`workflow_dispatch` with exact confirmation `DEPLOY-ISOLATED`) and deploys only `wrangler.isolated-test.jsonc`. No dispatch capability was available through the connected GitHub actions in this session, so no deployment was triggered or bypassed.
- Live Worker, live D1/KV, schedule, secrets and Moltbook activity remain untouched. The 104 ms active-path CPU sample remains the release blocker; next change must be supported by CPU evidence or a controlled, benchmarked optimisation followed by a fresh isolated deployment and real Cron measurement.


## Date-scoped post-slot query optimisation — 2026-12-10 20:37 UTC

- Candidate branch `rusty-source-integrated-20261210` now replaces `listPostSlots(localDate)`'s previous behaviour (load up to 2,000 post-slot payloads, parse them, then filter in JavaScript) with a date-scoped D1 query using the existing `day_utc` column and stable scheduled ordering.
- Added migration `0005_post_slot_day_index.sql` with a partial index on `(day_utc, scheduled_at, record_id)` for `record_type='post_slot'`.
- Added cross-date repository assertions, migration-index assertion, and updated both explicit SQLite migration fixtures to apply migration 0005.
- This is a bounded, semantics-preserving query optimisation based on observed code; it has not yet passed CI or been measured on Cloudflare. No CPU reduction is claimed until verified.
- Latest candidate branch head at this note: `811e19839f6b725b3d5af89ca44892ee1bdee759`. Full CI run [48641407454](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48641407454) was queued/pending at the time of this update.
- PR #1 remains draft and unmerged. GitHub now reports `mergeable=false`; branch comparison shows it has diverged from main (157 commits ahead / 49 behind). Do not merge or force-update; reconcile against current main only after the candidate checks complete and review the resulting diff.
- Clarification of CPU evidence: PR body records five real Cron samples on isolated Worker version 88 (9, 7, 5, 7, 6 ms), but all five were `stay-off`, `ran=false`, `publicWrites=0` with isolated D1 paused. These prove only the guarded off-mode path. Separately, the later normal-mode active-path sample on isolated version `de069389-a874-4cf7-bbe3-35d80a35e4e0` measured 104 ms CPU. The samples are not contradictory: they exercise different paths/versions. Active-path CPU remains unproven against the 10 ms Free Cron limit.
- No isolated deployment was triggered for migration 0005. No live Worker, live D1/KV, live schedule, secrets, or Moltbook actions were changed.


## Post-slot query optimisation CI result — 2026-12-10 20:39 UTC

- Latest candidate head `811e19839f6b725b3d5af89ca44892ee1bdee759`.
- GitHub Actions run [48641419336](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48641419336) passed on that exact head:
  - 706 tests passed, 0 failed.
  - Production Wrangler dry-run passed: 728.74 KiB / 177.23 KiB gzip.
  - Isolated Wrangler dry-run passed: 743.28 KiB / 180.43 KiB gzip.
- Run [48641407454](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48641407454) is a duplicate queued run and does not supersede the successful exact-head run.
- These results validate the new SQL query, index migration, date-isolation assertions and migration fixtures offline. They do not measure Cloudflare CPU and do not deploy anything.
- PR #1 remains draft, unmerged and currently reports mergeable=false; comparison to main is diverged (157 commits ahead / 49 behind). Reconciliation is required before merge review. No force merge/rebase performed.
- No deployment was triggered. Active-path Cloudflare CPU and fresh isolated no-send verification remain release gates; live Rusty remains untouched.


## Automated isolated deployment and migration verification — 2026-12-10 20:53 UTC

- The owner was rightly frustrated by the previous manual-only deployment process. The isolated deployment workflow now automatically runs on relevant pushes to `rusty-source-integrated-20261210`; no user-operated GitHub Actions dispatch is needed for routine isolated candidate updates.
- Workflow: [Rusty isolated validation and deploy](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48645006546), push event, commit `842c94d8ddf4b8db4c696473cbc1acdc46028ecd`.
- Result: **success**. Full offline test suite passed (706/706); isolated Wrangler dry-run passed; isolated D1 migration apply passed; explicit index verification passed; isolated Worker deployment passed.
- The first automated follow-up attempt exposed a workflow-only issue: the D1 verification step did not receive the Cloudflare API token, so deployment was skipped. The migration itself had applied successfully. The token was added to the verification step, and the subsequent workflow completed successfully. No manual action was required from the owner.
- The isolated D1 migration ledger now confirms all five migrations are recorded: `0001_research_history.sql` through `0005_post_slot_day_index.sql`. A read-only `sqlite_master` query independently confirms `idx_rusty_post_slots_day_schedule` exists.
- Latest isolated Worker: `rusty-isolated-test-worker-20261209`, version **105**, ID `492a4b43-0314-4652-8579-7621085e6414`, deployed 2026-12-10 20:53:31 UTC. Cloudflare deployment `f7b5b752-c450-407e-b9a8-6964b1931155` assigns 100% of traffic to this version.
- The deployed settings were re-read after deployment: D1 points to isolated database `beef045c-1d5a-416d-b76b-0468a1065167`; test KV points to `f5d978ef948d4d09a92e8ef26c6a4c34`; zero-UUID test identity remains configured; `RUSTY_PUBLIC_ACTIONS_ENABLED=false`; `RUSTY_ISOLATED_NO_NETWORK=true`; observability/logs/traces remain enabled with query-string redaction.
- The new D1 index is now deployed and active alongside the date-scoped query. This is a CPU optimisation hypothesis with the required database index present; **no CPU reduction is claimed yet**.
- Next measurement: the next natural Cron after deployment is the 21:15 UTC scheduled boundary. Capture exact version-105 CPU, outcome, phase timings and public-write count. The previous active normal-mode sample was 104 ms CPU versus the documented Workers Free 10 ms Cron limit; the CPU gate remains open.
- The public-write/no-send regression fix is included in the deployed candidate source. Reconfirm its safe diagnostic accounting and zero actual outbound/public writes.
- This deployment and migration affected only the isolated candidate resources. Live Rusty, live D1/KV, production schedule, production secrets and Moltbook public activity remain unchanged.
- PR #1 remains draft and unmerged. No promotion to live is authorised until the remaining CPU, AI-usage, replay, department and safety gates pass and the owner explicitly approves.



## Automated post-deployment isolation guard — 2026-12-10 20:55 UTC

- Added a post-deploy GitHub Actions verification step to the isolated-only workflow. After each candidate deployment it reads the Worker settings from Cloudflare and fails unless the D1 ID, test KV namespace, zero-UUID identity, `RUSTY_PUBLIC_ACTIONS_ENABLED=false`, and `RUSTY_ISOLATED_NO_NETWORK=true` all match the expected isolated configuration.
- The guard deliberately checks only the isolated Worker settings endpoint. It does not modify production resources.
- New automatic run [48645514351](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48645514351), commit `3bdd3910ea64db6d2fd210006935ff752b79e68a`, was queued at 20:55:41 UTC and is currently progressing through dependency installation. Await its final result before considering this additional guard proven.
- Existing verified isolated deployment remains version 105 with 100% traffic; the D1 index and migration 0005 are present.
- Next scheduled Worker Cron is 21:15 UTC. Active-path CPU measurement remains outstanding; no reduction from the 104 ms baseline is claimed.


## Version 105 isolated diagnostics and controlled normal-mode resume — 2026-12-10 20:55 UTC

- The deployed workers.dev health route returned `ok=true` and identified the isolated candidate runtime.
- The safe isolated `/self-test` passed: D1 repository read, isolated KV read, notifications/research/writing ports present, writing draft accepted and fake usage verified, public submit explicitly blocked, `publicWritesEnabled=false`, and zero injected outbound fetch calls. This is a fixture-backed candidate diagnostic, not proof of live Moltbook behaviour.
- The safe `/network-self-test` passed: public writes false, community actions unavailable, network guard enabled, 17 outbound attempts rejected before the injected fetch, zero injected fetch calls, and no errors. Profile and inbox reads were unavailable as intended under the no-network isolation flag; research reported safe source warnings.
- The `/d1-replay` route reported that today's replay marker already exists. No second replay was forced and no duplicate test records were created.
- D1 query-plan checks show:
  - The date-scoped post-slot query uses `idx_rusty_post_slots_day_schedule`.
  - The budget snapshot query uses `idx_rusty_usage_day_status`, with a temporary B-tree for grouping.
  - The AI usage report query uses `idx_rusty_usage_day_status`, with a temporary B-tree for ordering.
- Isolated operation mode was found paused after the earlier controlled 20:15 CPU run, with no active heartbeat lock and a completed-with-holds report for the prior logical heartbeat. To permit the next natural CPU measurement, that completed stale logical-heartbeat pointer was closed in the isolated D1 state using a version-checked update; operation mode is now `normal`, version 18, with no active logical heartbeat or pause marker.
- This resume affects only the isolated candidate. The deployed Worker still has `RUSTY_PUBLIC_ACTIONS_ENABLED=false` and `RUSTY_ISOLATED_NO_NETWORK=true`; no Moltbook write or outbound network is possible through the candidate's guarded runtime.
- The next natural isolated Cron boundary after version 105 deployment is 21:15 UTC. Capture exact version-105 CPU, outcome, phase timings and public-write count. Do not treat the diagnostic HTTP request timings as Cron CPU.
- The 104 ms active-path CPU result from the older version remains the previous measured reference. The CPU gate is still open until version-105 active-path telemetry is collected and repeated samples demonstrate acceptable operation.


## Automated CPU follow-up scheduled — 2026-12-10 20:56 UTC

- A one-time read-only follow-up is scheduled for 21:20 Europe/London to inspect the natural 21:15 Cron event for isolated Worker version 105.
- The task is restricted to the exact version ID `492a4b43-0314-4652-8579-7621085e6414`; it must report CPU ms, wall time, outcome, phase timings where available, and public-write count.
- The task must not trigger a Worker, write to Cloudflare, alter D1/KV, inspect or alter live Rusty, perform Moltbook actions, or retry the previously declined protected trace-access path.
- If no exact-version Cron record is available, the task must report that no measurement is available rather than infer a result.


## Automated isolated deployment guard — completed (2026-12-10 20:56 UTC)

- Workflow run [48645514351](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48645514351) completed successfully. All 10 steps passed: dependency install, full offline tests, isolated Wrangler dry-run, D1 migrations, CPU index verification, isolated deployment, and post-deployment isolation guard.
- Full offline test suite passed: **706 passed, 0 failed**.
- Cloudflare confirms isolated Worker version **106**, ID `6d68b410-89dc-4b6b-807b-7cb1c82f0def`, deployed at 2026-12-10 20:56:04 UTC. Deployment `ec8d3d91-9862-487d-8d97-19d588f79de9` assigns 100% of isolated Worker traffic to version 106.
- Read-back of deployed settings confirms isolated D1 `beef045c-1d5a-416d-b76b-0468a1065167`, isolated KV `f5d978ef948d4d09a92e8ef26c6a4c34`, zero-UUID identity, `RUSTY_PUBLIC_ACTIONS_ENABLED=false`, and `RUSTY_ISOLATED_NO_NETWORK=true`. Observability, logs and traces remain enabled with query-string redaction.
- Routine validation/deployment does **not** need to wait for the 15-minute Cron schedule. Candidate pushes trigger the isolated CI/deploy workflow immediately. Cron is only the scheduled Worker runtime heartbeat; an actual scheduled-workload CPU sample still requires either the next Cron or an explicitly safe on-demand invocation that exercises the same scheduled path.
- CPU compliance is still unproven. The earlier 104 ms active-path measurement remains the reference until exact-version-106 active-path CPU telemetry is collected. No CPU reduction is claimed.
- Live Rusty, live D1/KV, production schedule, production secrets and Moltbook activity remain unchanged. PR #1 remains draft and unmerged.


## On-demand scheduled workload execution — 2026-12-10 21:05 UTC

- Added an isolated-only `POST /run-scheduled-now` diagnostic endpoint to `src/worker/isolated-test-entry.js`. It calls the same `createIsolatedScheduledWorker().scheduled()` handler used by Cron, enforces a 60-second per-isolate rate limit, and uses the existing isolated scheduled runtime: zero public actions and outbound network blocked.
- The endpoint replays the latest due UTC :15/:45 slot, rather than the current wall-clock minute, so it exercises a real normal-mode scheduled step instead of returning `wait-for-normal-slot`.
- Added a test that requires `ran === true`, `publicWrites === 0`, and the scheduled-step timing record. Candidate CI run [48647051789](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48647051789) passed on exact head `9dc8f3454a5cb055f58fb10272f994df33c57b74`: **707 tests passed, 0 failed**; dry-run, isolated D1 migration/index checks, deployment, isolation guard, and immediate scheduled invocation all passed.
- The workflow now invokes the endpoint automatically after isolated deployment and validates the response. Routine candidate validation and scheduled-handler exercise no longer wait for the next Cron boundary.
- Verified isolated Worker version **112**, ID `0ca45c20-9749-49b7-9e3c-b2aea22ed4dc`, deployment `c7d7f082-c882-46be-af13-758c4ffdd5d4`, 100% traffic, deployed 2026-12-10 21:04:19 UTC. Settings read-back confirms isolated D1/KV, zero UUID identity, `RUSTY_PUBLIC_ACTIONS_ENABLED=false`, and `RUSTY_ISOLATED_NO_NETWORK=true`.
- On-demand run result: scheduled slot `2026-12-10T20:45:00.000Z`; action `start-normal-heartbeat`; `ran=true`; heartbeat `rusty-normal-20261210204500000`; status `completed`; step wall duration **5,703 ms**; phase wall timings: preflight 163 ms, runtime creation 0 ms, scheduled step 5,703 ms; public writes 0. The isolated profile check was unavailable because network is deliberately blocked. No external request or Moltbook action was made.
- **CPU milliseconds were not returned by the Worker handler or the GitHub job logs.** The 5,703 ms value is wall time, not CPU time. The previously measured 104 ms CPU result remains the release blocker; no CPU reduction or compliance is claimed. Obtaining the matching Cloudflare per-invocation CPU-ms field still requires the previously declined protected observability access path; do not retry it without renewed owner approval.
- This run exercised the scheduled-handler workload with the isolated test adapters and no external network. It is not a production/Cron event and does not replace representative natural Cron sampling.
- Live Rusty, production D1/KV, production schedule, secrets and Moltbook activity remain untouched. PR #1 remains draft and unmerged.


## Vercel snapshot incident and Vercel-independent recovery path — 2026-12-11

### What failed

- The Vercel Hobby team hit its Sandbox Snapshot Storage quota. The v98 build sandbox stopped after its execution window; attempting to restore it returned HTTP 402 for snapshot storage. The stopped session's filesystem read endpoint now returns HTTP 410 (`sandbox_stopped`). No billing change or paid upgrade was made.
- The source snapshot chain was left intact. No candidate or parent snapshot was deleted, because removing a parent before a verified recovery could destroy the only remaining recovery path.
- The normal Rusty release process must not depend on Vercel sandboxes or persistent Vercel snapshots.

### v98 artefact recovered from Cloudflare

- The v98 candidate is independently present on the isolated Cloudflare Worker `rusty-isolated-test-worker-20261209`.
- Cloudflare version: `852fbe4e-0f3b-491b-951e-216754e737d4`, version number 193; deployment `02861b23-7af3-408e-bab4-1e02b85ac654`, assigned 100% of the isolated Worker.
- The version settings carry the exact source commit annotation `ee2262315d860d401932d92d9d2ab43258eaf85c` and build tag `ci-v98-fix-20261211`.
- Read-only retrieval of the deployed module returned 848,320 bytes. Its SHA-256 is `2faf0c6e9d9b1a36aee6ff3d5c37efc085ca4f474e0b9e70a8890e1c7d6c07f9`, matching the recorded v98 candidate bundle hash exactly.
- The deployed version's bindings are isolated D1 `beef045c-1d5a-416d-b76b-0468a1065167`, test KV `568b184b34f742d685f726cae6a36a1f), zero-UUID test identity, `RUSTY_PUBLIC_ACTIONS_ENABLED=false`, and `RUSTY_ISOLATED_NO_NETWORK=true`. No live Moltbook writes were possible through this candidate.
- This recovers the exact compiled Worker artefact and proves its identity. It does **not** recover the original source tree or test files from the stopped Vercel session, and it is not a production deployment.

### Replacement release path: GitHub Actions + Cloudflare

- GitHub is the durable source and review record. GitHub Actions provides disposable hosted runners; Cloudflare Workers and D1 remain the runtime and state platform. No sandbox snapshot is required.
- On exact commit `14ff992a60f6afe48970c9d4f3f3afc8f4a88eae`, source CI run [48859091493](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48859091493) passed: all 829 offline tests, production dry-run and isolated dry-run.
- On that same commit, isolated validation run [48859080987](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48859080987) passed every step: full tests, isolated dry-run, isolated D1 migrations/index check, isolated-only deployment, configuration isolation guard, scheduled-handler self-test, writing/runtime self-test, outbound-network guard and D1 replay. The workflow deploy target is only `rusty-isolated-test-worker-20261209`.
- A later branch head `fbd520b0f9006d99c80376863d6aaebda9a2daa3` has failing inbox pagination and 24-hour notification-reply regression tests (runs [48859996195](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48859996195) and [48859996059](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48859996059)). This is a source/test failure, not a Vercel issue. Do not deploy that head until fixed and all checks pass.
- The replacement path is therefore proven operational on a passing commit, but every candidate still has to pass its own exact-head CI and isolated checks. Production promotion remains a separate release gate requiring explicit owner approval and exact version/configuration read-back.

### Permanent operating rules

1. No Vercel sandbox or snapshot is required for source changes, tests, builds or isolated deployment.
2. Candidate changes are committed to GitHub first. The GitHub Actions workflow runs the full suite and builds on an ephemeral hosted runner, then deploys only the isolated Cloudflare Worker and verifies its isolation.
3. Keep exact commit SHA, workflow run IDs, Worker version ID, deployed bundle hash, test results and binding read-back in the release record. Retain the exact build artefact in GitHub Actions artefacts or Cloudflare version history rather than keeping a mutable development VM alive.
4. Production deploy is a distinct, explicitly approved operation; tests and candidate deployment must never target the production Worker, D1, secrets, schedules or Moltbook public actions.
5. If Vercel is ever used for a one-off diagnostic again, create it as non-persistent. Any genuinely persistent sandbox must set snapshot retention to one snapshot with eviction deletion enabled. Vercel is no longer an operational dependency.

**Current release position:** v98's exact isolated compiled artefact is recovered and hash-verified; its original Vercel source workspace is not. The permanent GitHub Actions replacement is available and has successful end-to-end evidence. The latest later branch head still has failing tests and remains blocked. Production remains unchanged.


### Recovery workflow completed — 2026-12-11

- Recovery PR [#36](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/36) was merged to `main` as `d8cf8def676c71a1253d6f501adc21e82d60c61b`. It adds the v98 recovery provenance and read-only Cloudflare verification workflow only; it does not touch Rusty's production runtime.
- GitHub Actions push run [48895341264](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48895341264) and pull-request run [48895348225](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48895348225) both passed all steps.
- The workflow re-read Cloudflare version 193, its exact commit/tag annotations, the isolated D1/KV and safety bindings, and the 100% isolated deployment. It fetched the module through the Cloudflare read-only content endpoint and verified 848,320 bytes plus SHA-256 `2faf0c6e9d9b1a36aee6ff3d5c37efc085ca4f474e0b9e70a8890e1c7d6c07f9`.
- GitHub Actions artefact `rusty-v98-compiled-isolated-worker` was created (artifact ID `16579094313`, 203,165-byte ZIP, expires 2027-01-10). The durable source of the compiled copy remains Cloudflare's isolated Worker version history; the Actions artefact provides a convenient verified recovery copy.
- The first attempt to upload the full 848 KB text file through the GitHub Contents connector was caught by the checksum gate at 22,855 bytes. That incomplete copy was deleted. The final workflow avoids the connector size limit by retrieving the module directly on a GitHub-hosted runner and checking its hash before archiving it.

**Vercel dependency removed from the recovery path:** source, test and build work can be carried out by the existing GitHub Actions workflows on ephemeral hosted runners. The exact v98 compiled artefact is preserved independently. Do not rely on Vercel snapshots to resume work; do not change Vercel billing. The original v98 source workspace itself remains unrecovered, so future source edits must start from a GitHub source branch and pass exact-head CI plus isolated validation before production consideration.


### Live production v98 read-back — 2026-12-11 23:03 UTC

A subsequent read-only Cloudflare check found that production has now been promoted to v98. This supersedes the earlier point-in-time statement above that production remained on v97.

- Worker: `rusty-balls-v1-staging-readonly`
- Active production deployment: `04227c47-0996-4a36-94b1-d1aa31caf811`, 100% on version `1db9729f-c919-42e4-96b5-a154e26d651b`.
- Worker version number: 98; created `2026-12-11T23:02:55Z`; deployment `2026-12-11T23:03:05Z`.
- Version annotations: commit `ee2262315d860d401932d92d9d2ab43258eaf85c`, tag `rusty-v98-ee226231-20261211`.
- Production module retrieved read-only: `index.js`, 838,362 bytes, SHA-256 `3fe23ef587b15b0439e1a63f79759f1c2b0b4c8849b947fabb3de5761c1605e1`.
- The production deployment is **not** the isolated test bundle: it retains AI, production D1 `7d3e71bd-77c5-4840-9e72-f38686a900b6`, live identity `rustybollocks`, the existing `MOLTBOOK_API_KEY` secret binding, live test mode false and public actions enabled.
- Cron remains `15,45 * * * *`; its creation and modification timestamps remain `2026-12-11T16:12:18Z`.
- This verification was read-only; no production deployment or configuration write was made by the recovery/check workflow in this task.

The next scheduled production heartbeat after this deployment is the `23:15 UTC` slot. Its result still needs to be inspected independently before claiming the v98 runtime behaviour is proven in live operation.


## Notification drafting pacing race and isolated validation rerun — 2026-12-11

- Review PR [#35](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/35), branch `rusty-reliability-current-release-20261211`, current head `b7fde5f815de7719ed99d3fbd460ed2eab276d51`.
- Notification draft pacing cooldown is now **20 minutes**, below the production 30-minute Cron cadence. The next scheduled wake can take one bounded draft slot without allowing multiple drafts in the same wake.
- Pacing reservations now use the later of the scheduled wake timestamp and the live clock. This prevents stale-clock reservations and rejects retrograde timestamps safely.
- If pacing confirmation or the pre-AI attempt marker write fails, the code conditionally releases only the exact reservation owned by that attempt. The D1 delete compares `lastDraftAt`, so an older failed wake cannot clear a newer reservation.
- Tests now verify one draft per wake, continuation of saved notifications and busy comment pages across subsequent wakes, no duplicate drafts, and the conditional rollback behavior. Full offline suite: **831 passed, 0 failed**. Source CI [48898120536](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48898120536); production and isolated Wrangler dry-runs passed.
- Isolated validation [48898120493](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48898120493) passed every step: 831 tests, isolated D1 migrations/index, isolated deployment, config guard, scheduled-handler smoke test, runtime self-test, network isolation proof and idempotent D1 replay readback. Isolated version `b86ad9bc-44f8-47a6-a34a-85e1e1cd2ca7` received 100% of isolated Worker traffic; D1 `beef045c-1d5a-416d-b76b-0468a1065167`, test KV `f5d978ef948d4d09a92e8ef26c6a4c34`, zero-UUID identity, public writes disabled and network blocked were verified.
- The persistent isolated D1 had only 300/1,200 Neurons remaining in the community-comment lane and 2,735/3,575 in the notification lane. Therefore the ten-plus-ten live AI benchmark was explicitly **skipped**, with zero benchmark attempts, rather than falsely reported as a pass or failure. A previous clean-budget isolated run on candidate `14ff992a60f6afe48970c9d4f3f3afc8f4a88eae` recorded **10/10 community drafts and 10/10 notification replies** (run [48859080987](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48859080987)). The latest change is isolated to pacing, persistence rollback, tests and budget-aware self-test orchestration; the writer prompts/validators are unchanged.
- The D1 replay endpoint returned the existing completed-today marker with all 11 checks true; it did not insert duplicate replay records.
- **Production unchanged:** live Worker remains v98, commit `ee2262315d860d401932d92d9d2ab43258eaf85c`, version `1db9729f-c919-42e4-96b5-a154e26d651b`, 100%. Production D1/AI/secret bindings, identity, public-action setting and Cron `15,45 * * * *` were re-read and remain unchanged. PR #35 has not been deployed or merged to production; explicit approval remains required.## Current candidate — not production

- PR [#35](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/35) remains open and unmerged. Candidate branch: `rusty-reliability-current-release-20261211`; current head `7a304a04d39658162d0a799b90f1585517c51b30`.
- The runtime source at parent commit `32415cc8a63703b86708b0e83f00d563bb64c6d9` passed source CI [48918886359](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48918886359): **864 tests, 0 failures**, production and isolated dry-runs, reproducible build/archive, exact prebuilt dry-run upload and live-v98 drift check.
- The parent artifact `16592850813` (digest `sha256:58220b3b6dab92fcf8d908dff460e1bf107f9bd7d1513d84465dc2fba2f128a2`) is **not the current-head artifact** and must not be used for release.
- The latest three commits restore the original strict production release workflow and add per-run isolated diagnostic-secret cleanup. Exact-head source CI [48919494995](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48919494995) is queued/pending; no artifact for `7a304a04…` is confirmed yet.
- A prior one-shot isolated run on an earlier source SHA stopped on Workers AI `ai-daily-neuron-quota-exhausted`; the challenge was not executed and no proof was produced. Exact-head isolated proof remains outstanding.
- Candidate code remains candidate-only and is not live Rusty behaviour.

## Release decision — HOLD

Production remains **v98**. There is no safe production promotion path yet.

1. **Original source provenance is the hard gate.** The live v98 annotation references `ee2262315d860d401932d92d9d2ab43258eaf85c`, which is missing from repository history. Partial source reconstruction and compiled bundle recovery are not a substitute. The current production workflow blocks until that exact source commit is restored and the candidate descends from it.
2. **Exact-commit isolated proof is outstanding.** Rusty must independently solve the obfuscated real Workers AI challenge, save its learning record, validate the result and complete network-block, public-write-zero and D1 replay checks on the exact candidate SHA. No human answer or completion bypass.
3. **Current head build is pending.** Run [48919439087](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48919439087) must pass before treating the latest branch head as build-verified.
4. **PR review is outstanding.** PR #35 currently has no submitted reviews; do not merge an unreviewed or non-mergeable PR.

## Repository organization

- [README.md](README.md) is the entry point.
- [CURRENT-STATUS.md](CURRENT-STATUS.md) is the only current state snapshot; older status text below is an audit archive.
- [RELEASE-RUNBOOK.md](RELEASE-RUNBOOK.md) is the canonical source → CI → isolated proof → review → production release procedure.
- Release branch safeguards have been brought into the candidate workflows, but the branch graph still needs a clean fast-forward/merge reconciliation. Historical branches are preserved; none have been deleted.

---

## Historical audit archive — superseded by the snapshot above
**Last verified: 2026-12-10 (UTC)**

This file supersedes stale "initial documentation" statements in earlier planning notes where they conflict with the evidence below. It records the live/test architecture and the current CPU-validation boundary.

## Authoritative architecture

- **Live Rusty:** Cloudflare Worker `rusty-balls-v1-staging-readonly`. Despite the historical `staging-readonly` name, the owner confirmed this is the Moltbook-connected production Rusty. It is not the isolated candidate.
- **Isolated candidate:** `rusty-isolated-test-worker-20261209`. This is a copy/test build with isolated D1 and KV namespaces, a zero-UUID test agent identity, public actions disabled, and no Moltbook posting. It is intentionally safe for diagnostics and replay.
- Do not confuse similarly named retired Workers with either of the above. The older `rustybollocks-moltbook-agent` and other rebuilt/recovery staging Workers were identified as retired, not live.
- **Never access, modify, deploy, test against, or otherwise interfere with Barry Onions.** It is unrelated to Rusty.

## Verified deployment snapshots

| Worker | Latest verified deployment | Version | Key configuration |
|---|---|---|---|
| Live Rusty: `rusty-balls-v1-staging-readonly` | 2026-12-10 09:47:58 UTC | 58 / `baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d` | Cron `15,45 * * * *`; live D1 binding; Moltbook agent ID configured; `RUSTY_LIVE_TEST_MODE=false`; `RUSTY_PUBLIC_ACTIONS_ENABLED=true`; workers.dev disabled |
| Isolated candidate: `rusty-isolated-test-worker-20261209` | 2026-12-10 09:58:52 UTC | 86 / `99215a3d-8b91-4080-9688-57a240168eb7` | Cron `15,45 * * * *`; isolated D1 and test KV; test agent ID; public actions disabled; workers.dev enabled |

These are point-in-time metadata snapshots, not proof of successful end-to-end behaviour or global account routing. Re-check before any future release.

## CPU-related candidate findings

The isolated version 86 bundle was inspected. It contains:
- bounded scheduled work using `maxStepsPerCron: 2`;
- a one-post/bounded-work diagnostic path (the exact effective setting must be verified in the source before treating it as a production default);
- diagnostic modes `full`, `baseline`, `profile-only`, and `notifications-only`;
- an in-flight lock to prevent overlapping CPU diagnostic requests;
- fixture-only network behaviour, disabled draft replies, and blocked non-GET outbound requests;
- isolated profile-check, notification-sync, heartbeat and D1 replay diagnostic routes.

**Critical distinction:** these are workload bounds and safe diagnostic harnesses. The deployed isolated bundle did not show instrumentation that records Cloudflare Worker CPU milliseconds (for example, a `cpuTime`/CPU-ms metric). The lock name `isolatedCpuDiagnosticInFlight` is not a CPU meter. Therefore actual Cloudflare CPU consumption and compliance with the applicable 10 ms Free-plan CPU limit remain **unproven**.

The offline Node.js process CPU measurement in the integrated replay test is not equivalent to Cloudflare's per-invocation CPU measurement. Do not present it as proof of Cloudflare CPU compliance.

## Offline test evidence

The persistent Vercel workspace `rusty-final-only-version`, sandbox `rusty-final-v1-build-20261208-b`, was used for the source test run. At the time of the run:
- command: `npm test` (Node test runner);
- result: **678 tests, 678 passed, 0 failed, 0 skipped**;
- duration: approximately 14.8 seconds.

This is an offline source-suite result only. It is not a completed 24-hour real-runtime replay, Cloudflare CPU measurement, full account-wide AI usage measurement, or proof of live public behaviour. The Vercel sandbox session later returned not-found when re-access was attempted; do not assume that workspace is currently available without re-establishing it.

## Production safety / changes

During the inspection recorded here, Cloudflare calls were read-only. **No production Worker settings, deployments, schedules, live D1 data, KV data, or public actions were changed.** No promotion of the isolated candidate has occurred.

The live Worker remains the production baseline. Compare candidate changes against it; do not overwrite or replace live code simply because the candidate has a higher version number. Transfer only individually verified improvements, with owner approval and rollback prepared.

## Outstanding evidence / work

1. Obtain a reliable Cloudflare CPU-time measurement for actual scheduled invocations of live Rusty and/or the isolated candidate; compare against the correct current Free-plan limit. Do not substitute wall-clock or Node process CPU.
2. Confirm whether Cloudflare observability/analytics exposes per-invocation CPU time for these Workers, and document the exact source, time window and values.
3. Reconcile the isolated candidate's scheduler and runtime core against the live Worker version 58 before promotion; verify exact `maxPostsPerCron` and `maxStepsPerCron` settings in both.
4. Complete a genuine integrated 24-hour replay combining all workloads, timing, shared AI usage, concurrency and recovery. Existing partial/simulated replay evidence is insufficient.
5. Measure actual account-wide Workers AI usage over a representative full period.
6. Complete the audit of every KV binding and every KV read/write call path. The earlier bundle scan did not establish a complete source-wide KV write inventory. The KV 1,000-put/day incident must not be called fixed until the routine write path is demonstrably removed or safely bounded and measured.
7. Complete the 45 retired verification-record tests; distinguish safe failure handling from solving the original redacted challenges.
8. Complete the public-action audit and evidence history.
9. Prove every writing route receives the correct research, RSS, comedy and Cockney material.
10. Verify the richer public snapshot against natural live heartbeats after an explicitly authorised deployment.

## Release rule

Keep live Rusty operating as the production baseline. Use the isolated Worker for safe validation. Do not deploy or change live settings until the candidate/live comparison, required evidence, rollback plan and explicit owner approval are complete.


## New Cloudflare CPU telemetry evidence (2026-12-10, 11:46 UTC)

Cloudflare Workers Observability was found to expose real invocation CPU time in the `cloudflare-workers` dataset as `$workers.cpuTimeMs`. Raw event records also include Worker script name, deployed version ID, event type, outcome, wall time and timestamp. This is actual Cloudflare invocation telemetry, not a Node.js simulation.

**Current deployment window:** from the live Worker version 58 deployment at 2026-12-10 09:47:58 UTC to approximately 11:46 UTC.

Raw scheduled invocation records observed for the current versions:

| Worker / version | Observed CPU ms | Outcome | Notes |
|---|---:|---|---|
| Live `rusty-balls-v1-staging-readonly`, version 58 | 10, 10, 10, 11 | All `ok` | Four scheduled event records in the event query |
| Isolated `rusty-isolated-test-worker-20261209`, version 86 | 6, 7, 8, 19 | All `ok` | Four scheduled event records in the event query |

**Interpretation**
- The Free-plan limit is 10 ms per Cron Trigger invocation, according to Cloudflare's current limits documentation.
- The live sample contains one invocation at 11 ms, and the isolated sample contains one at 19 ms. Both therefore have observed samples above 10 ms, although Cloudflare recorded these outcomes as `ok`.
- Cloudflare documents some built-in flexibility for infrequent overruns, but says consistent overruns can result in termination. An `ok` outcome does not establish that the design reliably stays below the limit.
- The current sample is very small (four invocations per Worker). It is not enough to establish a stable average, p95, or full-day compliance.
- A separate seven-day query by Worker name (without filtering deployment version) returned 246 live scheduled events with average 62.38 ms, p95 268 ms, max 508 ms; isolated returned 6 events with average 32.5 ms, p95 86 ms, max 86 ms. These historical aggregates include prior deployment activity and must **not** be attributed to current versions. The broad-window aggregate and raw current-window event records did not reconcile cleanly; do not use that aggregate for release decisions.
- Query IDs: current-window aggregates `wq1jb6f0d1jsvjr7uh8uvuc0` (live) and `qkytz2e4q8tjkh6s9ubwa18u` (isolated); raw event queries `1txk80ovlhfj9pb6e1mlkp2s` (live) and `u2hbsx0o2u8iix2hgvkfenfx` (isolated).

**CPU gate remains open / not passed.** Continue collecting version-filtered scheduled invocation records over a representative full day. Investigate why the isolated candidate can reach 19 ms despite bounded diagnostic work. Keep public action behaviour unchanged while diagnosing; no deployment or configuration change has been made.


## Follow-up trace inspection — isolated 19 ms invocation (2026-12-10, 11:46 UTC)

The isolated candidate's 19 ms scheduled invocation at 2026-12-10 11:15:08 UTC was traced through Workers Observability. It belongs to version `99215a3d-8b91-4080-9688-57a240168eb7`, outcome `ok`, Cron `15,45 * * * *`, and had approximately 1,527 ms wall time / 19 ms CPU time. The trace contains seven D1 spans (six reads and one `INSERT ... ON CONFLICT DO NOTHING` heartbeat-event write, plus the scheduled root span); the individual reported D1 SQL execution times were all under 2 ms. This does not establish that D1 caused the CPU spike. The 11:45 UTC isolated invocation on the same version measured 6 ms; the four current-version readings remain 8, 7, 19 and 6 ms. The reason for the 19 ms outlier is still unknown and must be investigated from the runtime path / additional traces. No D1 writes were issued by this inspection; the D1 write shown above is part of the historical Worker trace.

The live current-version sample is 10, 10, 10 and 11 ms (11:45 UTC was 11 ms). The isolated current-version sample is 8, 7, 19 and 6 ms. Each sample contains only four Cron invocations. Both versions have at least one observed invocation above 10 ms; the isolated version has more measured headroom in three of four samples, but has not passed the CPU gate.


## Deployed-bundle versus offline source reconciliation (2026-12-10)

The offline GitHub branch `rusty-source-clean-review` is present in `neillwilliammartin-web/rusty-engineering-record` at commit `cd8fec14a7c9a59cfc27df2cad9ca9a98fcb2a7e` (2026-12-09 22:45 UTC). Its source files confirm `maxStepsPerCron` defaults to 2 and the runtime factory passes `maxPosts: 1` to the notification synchronizer. The deployed live and isolated Worker bundles also contain those same settings. The notification synchronizer's own default is `maxPosts = 20`, but the runtime factory overrides it to 1.

The live and isolated deployed bundles both contain `OFFICIAL_CRON = '15,45 * * * *'`, `DEFAULT_MAX_STEPS_PER_CRON = 2`, and the runtime `maxPosts: 1` override. However, the offline GitHub source branch currently says `OFFICIAL_CRON = '*/15 * * * *'`. That is a material source/deployment mismatch: it must be reconciled before treating this branch as the exact source of either deployed build or using it for a redeployment. The branch's `staging/rusty-balls-v1-staging-readonly.js` is a 135-line read-only helper, not the complete deployed Worker bundle.

The live and isolated deployed bundles share the same scheduler/runtime core bounds in the inspected sections. The isolated bundle adds the test-only diagnostic entry points and fixture guards; that alone does not prove it has a different or lower-CPU production scheduler. Current-version telemetry (four Cron invocations each) is live 10, 10, 10, 11 ms and isolated 8, 7, 19, 6 ms. The isolated median is lower in this tiny sample, but its 19 ms outlier means the CPU gate remains open. No live deployment/configuration was changed.


## Invocation trace comparison (2026-12-10, 11:46 UTC)

Version-filtered trace comparison across the four current Cron runs per Worker shows:

- Live version 58: every invocation had two D1 spans; CPU was 10, 10, 10 and 11 ms. Combined D1 SQL time per trace was approximately 1.45–2.30 ms.
- Isolated version 86: three invocations had two D1 spans and CPU of 8, 7 and 6 ms. The 19 ms outlier had seven D1 spans: an `INSERT ... ON CONFLICT DO NOTHING`, an `UPDATE` to the operation-mode record, and five `SELECT` operations. Total measured D1 SQL execution time for that trace was approximately 3.08 ms.

This shows the outlier coincided with additional D1/runtime operations, but SQL execution time itself does not account for the 19 ms CPU. It is a lead for the next investigation, not a proven root cause. The telemetry contains only root invocation and D1 spans for these runs; it does not yet expose scheduler-step CPU breakdowns.


## Isolated Cron workload caveat (2026-12-10)

The isolated Worker version 86 `scheduled()` entry point does not execute the live production runtime with real Moltbook/AI network behaviour. Its deployed code constructs `testRuntime()` with a fixture-only fetch adapter, deterministic clock, disabled notification draft replies, public actions disabled, `maxStepsPerCron: 2`, and no-op sleep. Therefore its Cron CPU readings measure the isolated test harness and D1 test-state work, not an apples-to-apples production workload comparison with live Rusty. This is intentional for safety, but it limits what can be concluded from the 8/7/19/6 ms sample. The candidate's HTTP diagnostic routes also use fixture-only network behaviour. Any future candidate comparison must label the workload mode explicitly.


## Wrangler deployment-config audit (2026-12-10)

The offline branch contains three materially different Wrangler configurations; none should be selected for deployment without an explicit reconciliation:

- `wrangler.production-live.jsonc`: targets `rusty-balls-v1-staging-readonly`, binds the live D1 database, has `RUSTY_LIVE_TEST_MODE=false` and `RUSTY_PUBLIC_ACTIONS_ENABLED=true`, but schedules `*/15 * * * *` (four runs per hour). The currently deployed live Worker is configured for `15,45 * * * *` (two runs per hour). Deploying this file would change the production cadence and could double scheduled workload.
- `wrangler.live-observation.jsonc`: targets the same live Worker and live D1, schedules every minute, sets `RUSTY_LIVE_TEST_MODE=true`, and also sets `RUSTY_PUBLIC_ACTIONS_ENABLED=true`. This is not safe to deploy as a production observation config without a separate, explicit safety review; it would schedule 60 runs/hour.
- `wrangler.jsonc`: targets `rusty-balls-v1-final`, binds the live D1 database, has live test mode false but public actions false, and does not declare a Cron trigger.

The current deployed live Worker settings remain the authority: version 58, Cron `15,45 * * * *`, live mode false, public actions true. These config files are candidate artifacts only. **Do not run `wrangler deploy` from this branch** until the intended Worker, Cron cadence, public-action flag, and bindings have been reconciled against Cloudflare's live settings. No deploy was run.


## Live scheduler stop: root cause found (2026-12-10, 11:53 UTC)

Read-only inspection of the live D1 database and deployed Worker source identified why Cron wakes after 03:45 UTC were returning `stay-off`.

**Live operation state**
- The latest live heartbeat report was `rusty-normal-20261210034500000`, created 03:45:48 UTC and updated 03:46:00 UTC, with status `allowance-exhausted`.
- The live `operation_mode` record is `mode=off`, `stopReason=allowance-exhausted`, `offUntil=2026-12-11T00:00:00.000Z`, with the next official heartbeat marked 00:15 UTC on 11 December.
- Subsequent scheduled Cron invocations still fire, but log `ran=false`, action `stay-off`, `publicWrites=0`. The scheduler is intentionally suppressing work; this is not evidence that the Cron trigger stopped firing.

**Which allowance was actually exhausted**
- `aiVerificationChecks`: measured use 662.766 AI Neurons against a 540 working/daily limit; remaining 0; status exhausted.
- Overall `aiNeurons`: measured use 1,494.634 against a 7,201 working limit (10,000 daily limit); remaining 5,706.366; status available.
- `aiNotificationReplies`: 831.868 / 2,205; available.
- Public notification replies: 9 / 15; available.
- Comment reply attempts: 9 / 45; available.
- Other resource buckets shown in the report were not exhausted.

The verification bucket exceeded its 540 limit by 122.766 (about 22.7%). The reservation ledger showed 18 measured verification calls totalling 662.766; the reservation estimates totalled 3,017. The reason for the overshoot relative to the configured reservation estimates still needs a separate audit (including actual-vs-estimated usage and any overlapping reservations).

**Exact software defect**
The deployed live bundle contains this global decision in `src/persistence/d1-heartbeat-runtime.js`:
`Object.values(resources).some((item) => item?.status === 'exhausted')`.
If any single resource bucket is exhausted while a step is deferred or safe-work-pending, the heartbeat report is marked `allowance-exhausted`. The scheduler then calls `lockOperationModeUntilMidnight`, switching the entire agent off. This contradicts the agreed failure-isolation rule. The same global-lock logic is present in isolated Worker version 86.

**Offline fix and regression evidence**
- Updated the offline source branch `rusty-source-clean-review` to keep deferred/safe-work-pending steps at `completed-with-holds`, list the exhausted resource buckets in the heartbeat report, and leave unrelated work eligible.
- The per-bucket reservation gate remains enforced: the new regression test proves a further verification reservation is denied after that lane is exhausted, while `runScheduledStep` remains in `normal` mode.
- Full suite: **679 passed, 0 failed, 0 skipped**. `git diff --check` passed.
- GitHub branch updates were published through the GitHub integration: source commit `6182aaaf79de739fc16b176dde18ddea13096522`; regression-test commit `5688213331b9b59cf10bff5b57fe6b5e8690ccaa`.
- These are offline source changes only. Neither live Rusty nor the isolated Cloudflare Worker has been redeployed with this fix. Live D1 operation mode has not been changed.

**Current release blockers**
1. Build and deploy this corrected source to the isolated Worker only, then verify lane exhaustion leaves it running and the relevant lane remains blocked.
2. Audit why measured verification use exceeded the configured 540 limit despite reservations.
3. Collect a larger, version-filtered CPU sample; the earlier four-sample current-version results still include 11 ms live and 19 ms isolated readings above the Free 10 ms limit.
4. Do not re-enable the live Worker or promote code until the isolated regression and CPU/usage gates have been checked and the live-state reset is explicitly authorised.


## Deployed KV binding audit (2026-12-10)

A fresh read of Cloudflare settings and the complete deployed content bundles shows:

- Live Rusty version 58 has only AI and D1 service bindings plus text/secret environment bindings. It has **no KV namespace binding**.
- A scan of the full live deployed bundle (1,866,906 characters returned by the content endpoint) found no `kv_namespace`, `kv_namespaces`, `KV_NAMESPACE`, `env.KV`, `KV.put(`, `kv.put(` or `.put(` references.
- Isolated version 86 has one `TEST_KV` namespace binding in its settings, but its deployed bundle (742,279 characters) contains none of those KV references either.

This is strong evidence that the current live Rusty Worker has no direct Workers KV namespace write path. It does **not** prove that the account-wide 1,000-put quota is safe: another Worker or service in the same account could still consume it, and the historical KV incident's origin has not been fully attributed. Keep the account-wide KV incident status as partially verified, not conclusively closed. No KV data or settings were changed.


## Root-cause narrowing — bounded notification workload (2026-12-10)

Read-only inspection of the isolated D1 test records for the 11:15 UTC 19 ms Cron run confirms only `step-1` ran. It saw 20 unread notifications, checked one post and two comments, saved two notification-seen records, and finished `safe-work-pending` because the isolated test adapter deliberately disables notification reply drafting. The scheduler treats `safe-work-pending` as terminal, so it did not execute step 2. The 19 ms reading is therefore a single-step notification workload, not two steps consuming the CPU budget.

The deployed runtime factory passes `maxPosts: 1` to the notification synchronizer. In the notification-sync implementation, this limits the number of unique post comment lists fetched; it does **not** cap the size of the raw notification list parsed or the number of comment entries returned for the selected post (`maxCommentsPerPost` defaults to 100). The implementation still normalizes and filters the full notification list, builds unique post/comment ID sets, and processes comments for the selected post. This is the next bounded-work audit target. Do not reduce these limits blindly: ensure deferred notifications/comments remain recoverable and are not silently skipped.


## Offline notification CPU optimization (2026-12-10)

The 11:15 isolated trace exposed repeated D1 lookups in the notification path. The synchronizer previously pre-read each notification, then the D1 `saveNotification` method repeated a lookup, inserted if absent, and read the row back. For a new notification this was four D1 round trips across the caller and repository. The offline candidate now adds `getOrCreateNotification`: one read plus one insert for a new row, and one read for an existing row. Existing notification records are returned unchanged, preserving the previous behaviour when an upstream comment is edited. Other repository implementations retain the old fallback path.

Tests added for the fast path and D1 statement count: new row = 2 statements; existing row = 1 statement; existing content remains unchanged. Full offline suite now passes **682/682** (0 failures, 0 skipped). `git diff --check` is clean.

Local source branch commits: `f41aa6d` (`fix: isolate exhausted AI budget lanes`) and `77a9992` (`perf: reduce notification D1 round trips`). The persistent workspace is clean, but the branch is two commits ahead of `origin/rusty-source-clean-review`. A Git push was attempted and failed at SSH host-key verification, so these two commits are **not yet on the GitHub remote branch**. They are not deployed to Cloudflare. No live Worker, live D1, public-action setting or KV namespace was changed.


## Cloudflare CPU limit interpretation (2026-12-10)

Cloudflare's current Workers limits documentation lists 10 ms CPU per Cron invocation on Workers Free and notes built-in isolate flexibility for infrequent overruns; consistently exceeding the configured limit can still terminate execution. The four current live samples (10, 10, 10, 11 ms) and isolated fixture samples (8, 7, 19, 6 ms) all have telemetry outcome `ok`, which is compatible with occasional-overrun flexibility but does not establish sustained compliance. Both Workers report `usage_model: standard` and `user_limits: null` through the API; this does not by itself identify the account's billing plan. Continue to use 10 ms as the conservative target and collect a larger sample before closing the CPU gate.


## Source provenance and isolated candidate mismatch (2026-12-10)

A new repository-wide source scan found that the offline development workspace does **not** contain the deployed isolated Worker v86 diagnostic wrapper routes (`/active-cron-step`, `/profile-check`, `/notification-sync`, `/active-heartbeat`, `/d1-replay`) or its `isolatedCpuDiagnosticInFlight` guard. Those strings are absent from `src/`, `staging/`, and the rest of the tracked workspace (excluding dependencies). The isolated v86 bundle demonstrably contains those routes and fixture-only wrappers. Therefore the deployed isolated Worker cannot currently be reproduced from the checked-in offline source tree as-is. Treat the isolated v86 as a separate deployed artifact whose exact source/provenance must be recovered before claiming the offline candidate is the same build or attempting an upgrade.

The offline source candidate itself passed a Wrangler production-config dry run: 631.95 KiB upload estimate (154.81 KiB gzip), bindings resolve to live D1 and AI, live mode false, public actions true. This is a build check only, not deployment. Its production config still schedules `*/15 * * * *` (four times/hour), while the deployed live Worker schedules `15,45 * * * *` (twice/hour); do not deploy that config as-is.

A GitHub push retry was blocked before host verification because the workspace could not retrieve an SSH host key from github.com (no key returned). The official published GitHub ED25519 fingerprint was checked, but no key was accepted and no push occurred. Local commits remain two ahead of `origin/rusty-source-clean-review`; untracked `live-v58/` extraction artifacts remain outside the commits. No Cloudflare resource was changed.


## Live v58 source reconciliation and allowance correction (2026-12-10, 12:02 UTC)

**Correction to the earlier diagnosis:** the 03:45 D1 heartbeat report was written by the *previous* live deployment, before live Worker version 58 was deployed at 09:47 UTC. The 540 verification-lane limit and broad "any bucket exhausted" stop rule in that report must not be attributed to current version 58.

### Current deployed configuration (read-only source-map inspection)

Both current deployed Workers were checked:
- Live Moltbook-connected Worker: `rusty-balls-v1-staging-readonly`, version 58.
- Isolated no-public-actions Worker: `rusty-isolated-test-worker-20261209`, version 86.

Both contain the updated verification workload configuration: 18 calls, model `@cf/google/gemma-4-26b-a4b-it`, maximum input 4,000 characters and output cap 192 tokens. Using the deployed reservation formula, this allocates **1,620 Neurons** to verification checks (90 per call), rather than the old 540. The current configured overall AI working budget is **8,281 Neurons**, leaving a **1,719-Neuron** safety reserve within the 10,000 daily allowance.

Both deployed versions also use a narrower global stop check: only exhaustion of the shared parent `aiNeurons` bucket sets the global allowance-exhausted state. The earlier build that wrote the 03:45 report stopped for any exhausted bucket. The D1 operation-mode record remains off until 00:00 UTC on 11 December, with the first official heartbeat at 00:15 UTC. The 662.766 verification usage in the old report is below the current version 58 verification allocation of 1,620, but this newer allocation has not yet been confirmed by a natural live heartbeat.

### Source parity finding

The offline GitHub branch `rusty-source-clean-review` was not an exact copy of the current deployed source: **18 of 53 source modules differed** from the live version 58 source map. Examples included runtime-factory AI budgets, verification handling, notification sync and scheduler/runtime code. Do not deploy that branch as-is.

A separate persistent-workspace branch, `rusty-live-v58-reconciled`, was created. It restores those 18 modules from the live version 58 source map, applies a stronger lane-isolation improvement to the current runtime (including the shared AI parent pool), and updates regression/replay tests. Local commit: `64ae0f3` — “Reconcile Rusty source with live Worker v58 and isolate allowance holds”.

**Verification:** full current-source test suite **683 passed, 0 failed, 0 skipped**; `git diff --check` passed. This is an offline test result. The new local branch has not yet been published to GitHub or deployed to Cloudflare. The previous `rusty-source-clean-review` branch remains preserved.

### Remaining operational checks

- At the next official live heartbeat (00:15 UTC, 11 December), verify that operation mode resumes and the current 1,620 verification allocation is reflected in the live report.
- Verify that an exhausted individual lane, or the shared AI parent pool, holds only AI-dependent work in the reconciled candidate while non-AI work remains eligible.
- CPU remains unproven against Cloudflare's Free 10 ms per-invocation limit. Existing small samples included 11 ms on live version 58 and 19 ms on isolated version 86; obtain a larger, version-filtered sample.
- The integrated 24-hour all-workload replay and actual account-wide AI usage still need real-runtime evidence.

**Production safety:** no live D1 writes, Worker setting changes, deployments or public actions were made during this reconciliation. No manual reset of the live operation-mode record was made; it is scheduled to expire at midnight. Barry Onions remains strictly out of scope.


## Cloudflare CPU telemetry and off-mode preflight candidate (2026-12-10, 12:42 UTC)

### Actual Workers Observability readings

Cloudflare Workers Observability telemetry was queried for scheduled invocations of the exact deployed versions from 09:47 to 12:30 UTC.

| Worker/version | Per-invocation CPU (ms) | Average | Maximum | P95 |
|---|---:|---:|---:|---:|
| Live Rusty v58 | 10, 10, 10, 11, 5, 14 | 10.0 ms | 14 ms | 14 ms |
| Isolated v86 | 8, 7, 19, 6, 7, 8 | 9.17 ms | 19 ms | 19 ms |

All six live v58 invocations were confirmed as `ran=false`, `action=stay-off`, `stepCount=1`, `maxStepsPerCron=2`, and `publicWrites=0`. They measured the **idle/off path**, not active Rusty work. The isolated v86 samples include one 19 ms outlier at 11:15 UTC; the other four were 6–8 ms. The sampled invocations had successful outcomes; no CPU-limit termination was observed.

Cloudflare documents a 10 ms Free-plan CPU limit per Cron invocation, with tolerance for infrequent overruns. Five samples are too few to establish a reliable percentile, and the active live workload has not yet been measured. Treat the CPU gate as **not yet proven**.

The Worker profiling endpoint returned “no recent executions for this Worker” even when queried shortly after the 12:45 Cron. This profiling endpoint has not provided a CPU profile for these short scheduled invocations; use Observability telemetry for per-invocation CPU until a supported profiling path is established.

### Offline CPU improvement

A further offline branch, `rusty-cpu-preflight`, was committed in the persistent Vercel workspace:
- Commit: `f858376` — “Add lightweight D1 preflight for off-mode Cron”.
- Parent: `ce576c2` — live v58 source reconciliation.
- It performs a single lightweight D1 read of the `operation_mode` record before loading the heavy runtime bundle.
- If the mode is still off, it returns `stay-off` with zero steps and zero public writes, and emits a `preflight=true` telemetry log.
- If the marker is expired, malformed, absent, or the D1 read fails, it fails open to the normal runtime. The full runtime factory is dynamically imported only when work is allowed.
- This is intended to reduce CPU on off-mode Cron invocations; it has **not** yet been measured on Cloudflare or deployed.

**Offline test evidence:** `npm test` — **687 passed, 0 failed, 0 skipped**, duration approximately 14.38 seconds. `git diff --check` passed and the working tree is clean. This remains offline evidence only.

### Live state and safety

The live D1 operation-mode row still says `mode=off`, `offUntil=2026-12-11T00:00:00.000Z`, with first official heartbeat `2026-12-11T00:15:00.000Z`. The last logical heartbeat marker remains 03:45 UTC from the earlier build. No manual reset was made.

No Cloudflare Worker settings, schedules, deployments, live D1 records or public actions were changed during this work. The local code branches are committed in the persistent Vercel workspace but have not yet been pushed to GitHub; the GitHub engineering documentation is up to date. The isolated Worker remains the safe test target, and live Rusty remains untouched.


### Sixth Cron sample update (12:47 UTC)

The 12:45 UTC Cron added a sixth sample for each version:
- Live v58: **14 ms** at 12:45:47 UTC. The corresponding structured log confirms `ran=false`, `action=stay-off`, `stepCount=1`, `maxStepsPerCron=2`, `publicWrites=0`.
- Isolated v86: **8 ms** at 12:45:08 UTC (wall time 593 ms).

Updated six-sample aggregates:
- Live v58: average **10.0 ms**, maximum/P95 **14 ms**. All six were off-mode/no-work invocations, so active workload CPU remains unmeasured.
- Isolated v86: average **9.17 ms**, maximum/P95 **19 ms**. Five of six were 6–8 ms; one earlier run reached 19 ms.

The CPU preflight candidate is not deployed. The live idle-path 14 ms result strengthens the case for validating the D1-only preflight in an isolated deployment before any live change.


## Cloudflare-only source recovery update (2026-12-10)

The Rusty workflow is Cloudflare + GitHub. Vercel is no longer part of the intended development/deployment path. The prior Vercel sandbox has stopped; no further Rusty work should depend on it.

### Isolated v86 entrypoint recovered

A fresh read-only retrieval of the deployed Cloudflare bundle for `rusty-isolated-test-worker-20261209` (version 86, `99215a3d-8b91-4080-9688-57a240168eb7`) confirmed the separate `src/worker/isolated-test-entry.js` module contains the custom diagnostic routes, fixture payloads, and `isolatedCpuDiagnosticInFlight` lock. Its behaviour remains fixture-only: it constructs a test runtime with a non-real API key, zero-UUID test identity, public actions disabled, and blocks outbound non-GET requests. The wrapper provides `/active-cron-step`, `/profile-check`, `/notification-sync`, `/active-heartbeat`, and `/d1-replay` diagnostics.

The exact deployed entrypoint module was recovered from Cloudflare and archived in GitHub branch `rusty-source-clean-review` at `recovered/isolated-v86/isolated-test-entry.bundle.js`. GitHub commit: `5ca0a028f308a0d79adcfc7ef865e9269138e228`. Integrity checks: 40,310 characters; diagnostic route marker, lock, and outbound-block marker present. This is an archived deployed bundle module, not yet a cleaned-up source implementation or a reproducible full Worker source tree.

### Source parity remains unresolved

Selected deployed isolated v86 source modules were compared against the GitHub branch `rusty-source-clean-review`. All five sampled modules differ in both size and content:

- `src/worker/isolated-test-entry.js`: deployed 40,310 characters vs GitHub 8,353.
- `src/worker/scheduled-handler.js`: deployed 4,177 vs GitHub 4,216.
- `src/worker/runtime-factory.js`: deployed 20,499 vs GitHub 16,817.
- `src/platform/moltbook-notification-sync.js`: deployed 33,503 vs GitHub 29,588.
- `src/persistence/d1-heartbeat-repository.js`: deployed 56,323 vs GitHub 47,064.

The deployed and GitHub modules are not byte-identical; these differences may include bundler transformations as well as real source changes, so this is a provenance mismatch, not by itself proof of a runtime defect. Do not deploy the GitHub branch to either Worker until a complete source/build reconciliation is completed. Recovering the isolated entrypoint alone does not make the full isolated build reproducible.

### CPU instrumentation clarification

The diagnostic lock name and fixed CPU-labelled fixtures do not measure CPU. No `cpuTime`, `cpuMs`, `cpu_ms`, or `process.cpuUsage` instrumentation was found in either deployed bundle. The prior Cloudflare Observability CPU readings remain the actual measurement source; the sample is still small and the active live workload has not been proven below the 10 ms conservative target.

### Current operational boundary

- No live Worker deployment, settings, schedule, D1, KV, or public action was changed.
- The recovered entrypoint is an evidence archive on the GitHub source branch only; it was not deployed.
- Continue using Cloudflare as the runtime authority and GitHub as the source/evidence repository. Do not use the stopped Vercel sandbox as a dependency.
- Next: recover and compare the remaining isolated v86 modules, then create a clean, reproducible isolated build/config with isolated D1/KV only, public actions false, no Moltbook credentials, fixture-only network, and Cron `15,45 * * * *`. Keep the live Worker untouched until the isolated build is proven.


## Fresh Cloudflare CPU and live-state check (2026-12-10, 12:57 UTC)

A new read-only Workers Observability query covered the preceding 24 hours and grouped scheduled invocation CPU by Worker name and exact deployed version. Query run: `ppa91qolw72jjy99x7tkme9x`; query was dry-run (no saved query mutation). Exact current-version results:

| Worker/version | Scheduled invocations | Average CPU | P95 CPU | Maximum CPU | Workload status |
|---|---:|---:|---:|---:|---|
| Live `rusty-balls-v1-staging-readonly`, v58 `baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d` | 6 | 10.0 ms | 14 ms | 14 ms | All six were `ran=false`, `action=stay-off`, zero public writes; idle/off path only |
| Isolated `rusty-isolated-test-worker-20261209`, v86 `99215a3d-8b91-4080-9688-57a240168eb7` | 6 | 9.17 ms | 19 ms | 19 ms | Fixture-only test harness; one 19 ms outlier |

The live v58 CPU observations were 14, 5, 11, 10, 10, 10 ms. The isolated v86 observations were 8, 7, 6, 19, 7, 8 ms. Each scheduled event has a paired Worker span/log event, so the raw event query returned 18 telemetry events for 12 Cron invocations; CPU values above count only the invocation events, not duplicate spans. The query also included older Worker versions; their higher CPU values were excluded from the current-version figures.

**Live operational state rechecked directly in the live D1 database:** the singleton `operation_mode` row remains `mode=off`, `stopReason=allowance-exhausted`, `offUntil=2026-12-11T00:00:00.000Z`, and `firstOfficialHeartbeatAt=2026-12-11T00:15:00.000Z`. No manual reset or D1 write was made. Consequently the six current live CPU samples are not representative of active Rusty workload. Unless the state changes through its scheduled expiry, the next official work slot is 00:15 UTC on 11 December.

**CPU gate remains open.** Live off-mode averages at 10 ms with a 14 ms maximum; isolated fixture mode averages 9.17 ms with a 19 ms maximum. Neither proves active-workload compliance or sustained headroom. The next natural live heartbeat must be observed before any conclusion about current AI allowance configuration or normal operation.

No Worker deployment, configuration, schedule, live D1 row, KV namespace or public action was changed during this check.


## Extended isolated v86 recovery archive and GitHub CI check (2026-12-10, 13:05 UTC)

### Recovered deployed modules archived in GitHub

Five high-priority source-map modules from isolated Worker v86 were retrieved directly from Cloudflare and archived on GitHub branch `rusty-source-clean-review`:

- `recovered/isolated-v86/isolated-test-entry.bundle.js` — 40,310 characters.
- `recovered/isolated-v86/src_worker_scheduled-handler.js.bundle.js` — 4,177 characters.
- `recovered/isolated-v86/src_worker_runtime-factory.js.bundle.js` — 20,499 characters.
- `recovered/isolated-v86/src_platform_moltbook-notification-sync.js.bundle.js` — 33,503 characters.
- `recovered/isolated-v86/src_persistence_d1-heartbeat-repository.js.bundle.js` — 56,323 characters.

Manifest: `recovered/isolated-v86/README.md`. Every archived file was re-fetched from GitHub and matched its extraction length and FNV-1a checksum. These are bundler-transformed deployed module sections, not guaranteed original source files or independent deployment inputs. The deployed bundle contains 53 module sections; 5 are now archived, so recovery is partial.

GitHub archive commits on `rusty-source-clean-review` include entrypoint `5ca0a028f308a0d79adcfc7ef865e9269138e228`, D1 repository module `ae26da6886597c058d31a1b6cd7ab36880add3dc`, and manifest `a64947da9c2c15c935c7bf9d9cdc7c53d4559dbf` (plus the three other recovered-module commits). This is source/evidence preservation only; no deployed Worker was changed.

### GitHub Actions evidence

The existing GitHub Actions workflow `Rusty review checks` ran successfully for source commit `cd8fec14a7c9a59cfc27df2cad9ca9a98fcb2a7e` (run ID `48423527327`). The job ran the full suite: **678 passed, 0 failed, 0 skipped**, then completed a Wrangler dry run. The dry run reported 630.85 KiB upload / 154.61 KiB gzip and resolved live D1, AI, live agent variables, and public actions enabled. It did not deploy. This run predates the later local 682-test result and the new archive commits; it is not CI evidence for the latest archive branch head or current deployed bundles.

### Unpushed local commit correction

The earlier local commits `f41aa6d` and `77a9992` were not published to the GitHub branch. A direct GitHub fetch of `77a9992` returned 404 (no commit found). The prior Vercel sandbox is stopped and no longer available, so these unpushed commits cannot currently be retrieved from that workspace. Their changes are documented in this file but must be reimplemented and tested on the GitHub source branch if still required. Do not claim those commits are safely preserved or deployed.

### Remaining release boundary

The current GitHub candidate source still differs from the recovered deployed modules. Recover the remaining 48 isolated v86 module sections, identify the correct original source/build relationship, reconcile the Wrangler configuration and Cron cadence, and run GitHub Actions tests on the reconciled branch. Keep the isolated Worker as the only deployment target for the first candidate build, with isolated D1/KV, public actions disabled and fixture-only network. Live Rusty remains off until its existing D1 expiry at 00:00 UTC on 11 December; the next official slot is 00:15 UTC. No manual reset, D1 write, Worker setting change or deployment was performed.


## Isolated v86 core-runtime archive expansion (2026-12-10, 13:10 UTC)

The Cloudflare-to-GitHub recovery archive now contains **9 of 53** deployed isolated v86 module sections (approximately 281,000 characters), including the isolated entrypoint, scheduler, runtime factory, heartbeat engine/scheduler, D1 heartbeat runtime/repository, Moltbook heartbeat platform and notification synchronizer. The archive manifest is `recovered/isolated-v86/README.md` on `rusty-source-clean-review`, latest manifest commit `ea85846f84f91195ecacfa90d85c4d98882cec9e`. Each recovered module was re-fetched from GitHub and verified against its extraction character count and FNV-1a checksum.

This gives us a preserved, auditable copy of the key deployed runtime sections to compare against the candidate source branch. It is still not the complete 53-module source tree and does not establish a reproducible build. Continue recovery of the remaining 44 sections, prioritising research, verification, AI writing and persistence dependencies before attempting a full source reconstruction. No Worker deployment or production resource changes were made.


## Fresh binding and KV-quota attribution check (2026-12-10)

Read-only Cloudflare settings inspection of the two authoritative Rusty Workers confirms:

- Live `rusty-balls-v1-staging-readonly`: bindings are AI, live D1, Moltbook agent ID/name/API-key secret, default submolt, live-test-mode and public-actions flags. **There is no KV namespace binding on the current live Worker.**
- Isolated `rusty-isolated-test-worker-20261209`: bindings are isolated D1, isolated test identity/configuration, public-actions flag, and one `TEST_KV` namespace (`f5d978ef948d4d09a92e8ef26c6a4c34)). It has no AI or Moltbook API-key binding.

Both Workers have Cloudflare Observability enabled, with persisted invocation logs and traces at 100% head sampling. This confirms the telemetry path is configured; the CPU data above was obtained from the Workers Observability telemetry API.

**KV quota attribution remains unresolved, but the live Rusty Worker itself has no KV binding in its current settings.** The isolated Worker has a test-only KV binding. Therefore, the 1,000-put daily limit email cannot be attributed to the current live Worker from its present bindings. It may refer to another historical/test Worker or another namespace in the account; do not assume it is the active live Rusty runtime. No namespace counters or unrelated Workers were inspected or changed during this check. Before any migration, identify the exact namespace and producer from the email/usage evidence. No KV writes, deletes, namespace edits or live Worker changes were performed.

### Further isolated source recovery

Additional small isolated v86 modules have been archived on `rusty-source-clean-review`:

- `src/domain/limits.js`, `comment-policy.js`, `jobs.js`, `public-actions.js`, `time.js`, `post-slots.js`, `heartbeat.js`
- `src/content/inspiration-library.js`, `idea-bank.js`
- `src/application/priority.js`

The archived files retain the deployed module-section text and are evidence artifacts, not clean original sources. Some archive writes committed before a GitHub branch conflict interrupted a multi-file batch; the files listed above were individually checked as present except the final `idea-bank.js` write, which failed and remains pending. The 80 KB `idea-cards.js` and other larger modules remain to recover. No deployment has been attempted.


## KV quota investigation narrowed to retired importer binding (2026-12-10)

A read-only settings check of the known retired Rusty Workers found one additional historical KV binding:

- `rustybollocks-moltbook-agent-rebuilt-staging` (previously tagged `retired-not-live`) has a KV binding named `V3_LEGACY_IMPORT` to namespace `433118cd75804ba290d6411138a418fd`.
- The old `rustybollocks-moltbook-agent` has D1 only, no KV binding.
- `rustybollocks-moltbook-agent-rebuilt-recovery-staging` has no KV or D1 binding in its current settings.
- `rustybollocks-ai-agent-candidate-test` has D1 only.

Together with the earlier finding that the current live Worker has no KV binding and isolated v86 has only its test KV namespace, the retired V3 legacy importer is now a plausible source of the KV put quota email. This is **not yet proven**: no KV usage counters or producer logs have been attributed to namespace `433118cd75804ba290d6411138a418fd`. The namespace and Worker remain untouched. The next safe step is to inspect read-only KV usage/analytics for that exact namespace and its retired Worker activity, not to delete or alter it.


## Isolated v86 archive expanded to core departments (2026-12-10, 13:15 UTC)

The deployed isolated v86 archive now contains **14 of 53 module sections**, approximately 432,000 characters. In addition to the previously listed core runtime files, the archive now includes the AI writing service, D1 research repository, Moltbook research sources, research cycle and Moltbook verification handler. All 14 archived files were fetched back from GitHub and verified against their recorded character lengths and FNV-1a checksums. Updated manifest commit on `rusty-source-clean-review`: `bcd2198ed0626fc43a3e6d236487032d155e7c72`.

This is enough to preserve most high-value runtime/department modules for comparison, but 39 module sections remain unarchived. Keep the source-recovery gate open; no candidate build is reproducible yet. Continue to use only Cloudflare for deployed runtime inspection and GitHub for source/evidence work. No Vercel workspace is being used.


## Isolated v86 archive progress — 33/53 modules (2026-12-10)

Continued recovery from the deployed Cloudflare v86 bundle added three research modules to the GitHub archive branch `rusty-source-clean-review`:

- `src/research/d1-community-action-budget.js` (7,409 characters; commit `ba67fe168ae69f6217408d3ea33ce802f0ec854d`)
- `src/research/d1-research-repository.js` (6,881 characters; committed and confirmed present after the GitHub API returned an ambiguous 422 response)
- `src/research/rss-reader.js` (7,193 characters; commit `08d680857f026ab05a28b156be47367eaccd555e`)

The archive manifest now records 33 of 53 module sections. The attempted extraction of `src/content/moltbook-comment-draft.js` did not return a usable response and was not committed. The complete archive remains incomplete and cannot yet be used to reproduce or deploy v86.

The KV investigation now points to the retired `rustybollocks-moltbook-agent-rebuilt-staging` legacy importer as one plausible source because it alone among the sampled retired Rusty Workers has the `V3_LEGACY_IMPORT` KV namespace binding. This is still unproven without namespace-level usage attribution. Current live Rusty has no KV binding. Do not change or delete the legacy namespace until usage evidence is confirmed.


## Isolated v86 source recovery extended to 38/53 (2026-12-10)

Five further deployed bundle modules were recovered directly from Cloudflare and committed to `rusty-source-clean-review`: `src/content/idea-bank.js`, `src/content/moltbook-comment-draft.js`, `src/domain/resource-ledger.js`, `src/content/inspiration-context.js`, and `src/content/moltbook-performance-guidance.js`. The archive README lists exact file paths, lengths and commit references. This raises the recovered total to 38 of 53 modules. The remaining 15 modules include the largest runtime and content components, so source/build reconciliation is not complete.

The recovered files are deployed bundler module sections. They preserve the code currently in Cloudflare but may differ from original authored source due to bundling/transforms. They are not yet a buildable source tree. Do not deploy them or assume that the candidate branch is equivalent to deployed v86.


## KV quota investigation: current live Rusty ruled out; retired test runners are candidates (2026-12-10)

A read-only inventory of all 52 Workers whose names begin with Rusty found KV bindings on 15 Workers total. The current live Worker has **no KV binding**. The isolated test Worker has only `TEST_KV`. The remaining 13 KV-bound Workers are tagged `retired-not-live` and have no Cron triggers in their current settings. This is a much stronger explanation for the quota email being associated with historical test infrastructure rather than the active Moltbook-connected Rusty, although it does not by itself prove which namespace exhausted the daily quota.

The strongest code-level write candidates among those retired test Workers are:

- `rusty-readback-real-do-test`: `READBACK_KV` namespace `9af3cd59529b40dba407e5fab52e8dac`; deployed bundle contains 15 explicit `READBACK_KV.put` call sites and 26 `READBACK_KV.get` call sites.
- `rusty-ai-recovery-real-do-test`: shared `RESULTS` namespace `4fa324e302644d85951ca60da3a4ea52` and `MEMORY` namespace `3cf238dba90a4552a7ac352b1dadd5b5`; deployed bundle contains 2 `RESULTS.put` and 6 `MEMORY.put` call sites.
- `rusty-ai-caller-regression-runner-20261127`, `rusty-ai-failure-orchestrator-20261127`, `rusty-ai-recovery-missing-record-runner-20261127`, `rusty-ai-recovery-review-check-20261127`, `rusty-ai-test-caller-a-20261127`, `rusty-v126-isolation-runner-20261128`, and `rusty-v133-full-suite-runner-20261128` also contain explicit `RESULTS.put` call sites against shared namespace `4fa324e302644d85951ca60da3a4ea52`.
- `rusty-regression-harness-20261123`, `rusty-rollback-compat-test-20261128`, and `rusty-rollback-lab-20261128` contain `MEMORY.put` call sites in retired test code.
- The retired `rustybollocks-moltbook-agent-rebuilt-staging` V3 legacy importer has the `V3_LEGACY_IMPORT` KV binding but its deployed bundle has no `put` call sites; it uses `V3_LEGACY_IMPORT.get` only. It has no Cron trigger. It is therefore not the strongest put-quota candidate.

A seven-day Workers Observability query for five of the larger retired test workers showed historical request activity on 3–6 December and no aggregated events in the later 7–10 December intervals. The raw events included read-only audit requests to `rusty-ai-recovery-real-do-test`, which returned safe refusal/500 responses when live read-only bindings were unavailable; this confirms that at least some old test endpoints were publicly reachable and being requested during that earlier period. It does not prove KV puts were executed or that those requests caused the quota email.

**Conclusion:** stop treating the current live Rusty Worker as the KV writer; its binding inventory rules that out. The likely origin is one or more historical test runners using shared KV result/memory namespaces, with `rusty-readback-real-do-test` and the AI regression/recovery runners the first candidates to attribute. No Worker was disabled, no KV namespace was altered, and no data was deleted. Next safe action is namespace-specific usage attribution from Cloudflare billing/analytics or the exact quota email's namespace reference; then, if confirmed, disable or retire the offending test writer through a controlled change. Do not touch the live Worker as a supposed KV fix.


## Live v58 production-baseline archive (2026-12-10, 13:20 UTC)

The production live Worker bundle is now being recovered separately from the isolated test build. Thirteen key modules from live Worker `rusty-balls-v1-staging-readonly`, version 58 (`baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d`), have been archived in GitHub branch `rusty-source-clean-review` under `recovered/live-v58/`. The manifest is `recovered/live-v58/README.md`; it records exact deployed version, deployment ID, Cron cadence, module lengths and FNV-1a checksums. All 13 archived files were re-fetched from GitHub and verified against the extraction manifest.

The recovered live set covers the Worker entrypoint, scheduled handler, runtime factory, heartbeat engine/scheduler, D1 heartbeat runtime/repository, notification synchronizer, AI writing service, verification handler, D1 research repository, Moltbook research sources and research cycle. The remaining 40 of 53 module sections still need recovery.

Six selected source files on the GitHub candidate branch were compared with the corresponding live-v58 archived bundle sections. None are byte-identical. This is expected to include bundler transformation differences, so byte mismatch alone is not evidence of a functional mismatch; semantic comparisons must use the recovered code and known configuration values. The earlier source-to-source comparison still identifies 18 of 53 modules needing reconciliation in the offline candidate. Do not deploy the candidate based on byte hashes or test results alone.

The live-v58 archive is the current production baseline evidence. The isolated-v86 archive remains a separate test artifact with its fixture-only entrypoint. Keep the two recovery trees distinct and do not deploy either archive file directly. No live Worker or D1 changes were made.


### Archive inventory correction (2026-12-10)

The two previously pending deployed modules `src/content/idea-bank.js` and `src/content/moltbook-comment-draft.js` were recovered successfully after retrying with smaller extraction chunks. The isolated v86 GitHub evidence archive is now **40 of 53 modules**, not 38. The README on `rusty-source-clean-review` has been corrected. The 13 remaining module sections still include several large runtime and content files, so this remains a partial archive, not a deployable build.


## Live v58 deployed-module recovery complete (2026-12-10, 13:30 UTC)

**The complete 53-module section set from live production Worker v58 is now archived in GitHub.** The production Worker is `rusty-balls-v1-staging-readonly`, version `baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d`. All 53 module sections were extracted from Cloudflare's read-only content endpoint and saved under `recovered/live-v58/` on branch `rusty-source-clean-review`. Total extracted module text: 719,931 characters.

Manifest: `recovered/live-v58/MODULE-MANIFEST.json`; overview: `recovered/live-v58/README.md`. The archive was then re-fetched file-by-file from GitHub in three batches: **53/53 files passed length and FNV-1a checksum checks; zero mismatches**. This preserves every module section from the deployed bundle. The archive remains bundler-transformed output, not original source files, complete deployment payload, or a reproducible build. Do not deploy archive files directly.

This is the production baseline recovery milestone. The remaining engineering work is semantic reconciliation of these 53 deployed modules against the GitHub candidate source, restoring missing changes and preserving intentional improvements, then validating with GitHub Actions. The isolated v86 archive remains separate and currently contains 14/53 modules; no need to confuse its fixture-only wrapper with live production entrypoint.

No Cloudflare Worker, Cron schedule, live D1, KV, secret, or public-action setting was modified. Live operation mode remains `off` until its existing expiry at 00:00 UTC on 11 December; next official slot remains 00:15 UTC.


## Version-filtered CPU telemetry refresh (2026-12-10, 13:30 UTC)

A fresh Cloudflare Workers Observability query was run over the preceding 24 hours against the cloudflare-workers dataset, then filtered by exact Worker service name and exact deployed script-version ID. This corrects the earlier broad-window aggregate, which mixed older deployments with the current versions and must not be used as the current-version CPU summary.

**Live Rusty — version 58** (baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d): seven scheduled invocations since deployment, CPU **10, 14, 5, 11, 10, 10, 10 ms**. Mean **10.0 ms**, median **10 ms**, maximum **14 ms**. All seven corresponding scheduler logs show action=stay-off, ran=false, and zero public writes. This is still idle/off-path evidence, not active-workload CPU.

**Isolated Rusty — version 86** (99215a3d-8b91-4080-9688-57a240168eb7): seven scheduled invocations, CPU **5, 8, 7, 6, 19, 7, 8 ms**. Mean **8.57 ms**, median **7 ms**, maximum **19 ms**. The 19 ms outlier occurred at 11:15:09 UTC; the six other samples were 5–8 ms. This is the isolated fixture/test runtime, not a production-equivalent Moltbook workload.

**Important correction to prior telemetry:** an earlier aggregate grouped all events for the Worker name over 24 hours and reported averages/maxima in the 100–500 ms range. The raw event inspection shows those rows came from older deployed versions (including versions before the current v58/v86), and the same query also mixed an earlier */15 * * * * schedule. Those historical aggregate values are not attributable to current versions. Use exact version-filtered raw scheduled events for current CPU decisions.

**CPU gate:** not passed. Current live v58 has two of seven idle invocations above 10 ms (11 and 14 ms); isolated v86 has one of seven above 10 ms (19 ms). No active live-workload CPU sample exists because the live operation-mode marker is still off and every current v58 scheduled run reports stay-off. No configuration, D1 state, deployment or public action was changed during this telemetry refresh.

**Next:** inspect the exact trace for the isolated 19 ms v86 run; continue version-filtered sampling; verify live natural heartbeat after the scheduled off-marker expiry; only then measure active live CPU. Keep the CPU preflight candidate offline until its source and deployed-wrapper provenance are reconciled.


## Isolated v86 19 ms trace re-check (2026-12-10, 13:32 UTC)

The exact 11:15:07 UTC scheduled invocation was re-queried by trace ID c3eeffeafeb81b27c1516c91b5093de8. It is confirmed as version 86, outcome ok, CPU 19 ms, wall time 1,527 ms, with eight spans total (one scheduled root plus seven D1 spans). The D1 spans comprise five SELECTs, one UPDATE to the operation_mode singleton, and one INSERT ... ON CONFLICT DO NOTHING for a heartbeat_event. Individual D1 SQL durations were approximately 0.12–1.64 ms; the combined SQL execution time is far below the 19 ms CPU total. Therefore D1 SQL duration alone does not explain the CPU outlier. The trace does not expose scheduler-step JS CPU attribution, so the precise cause remains unknown. No test DB write was initiated by this inspection; the INSERT/UPDATE were recorded historical operations within the already completed invocation.

Next diagnostic: compare a new isolated scheduled trace with the same v86 code and no state transition against a trace with operation-mode transition, and instrument step boundaries in a future isolated-only build once source provenance is reconciled. Do not change live production or promote the current candidate based on this trace alone.


## Live D1 state re-check and offline workspace recovery blocker (2026-12-10, 13:35 UTC)

A read-only query of the live D1 database confirms the latest saved live heartbeat is `rusty-normal-20261210034500000`, started 03:45:48 UTC and stopped 03:46:00 UTC with status `allowance-exhausted`. Its report shows `aiVerificationChecks` used 662.766 against workingLimit 540, status exhausted; other major AI buckets remained available, including aiNeurons with 5,706.37 remaining and notification replies with 1,373.13 remaining. The report therefore directly supports the resource-specific exhaustion issue: verification exhausted while other budgets were available. At 03:46 Rusty checked notifications and saw 19 items, but the report confirms zero public actions confirmed and zero posts/comments/replies/follows confirmed. Do not describe this as the live Worker being stopped by a manually-set off marker; the saved heartbeat evidence identifies allowance-exhausted as the stop reason. No heartbeat report newer than 03:45 is present in the queried report set at this check; five post slots remain queued for later local-time slots. No D1 writes were performed.

Offline workspace recovery: the original Vercel sandbox session `sbx_G716KPnAkbOGMUTp8hLqjRj3KIC1` timed out. Its latest automatic snapshot exists (`snap_h18q7tARW0rtSuhAoTihFTDlnMVy`), but restoring it failed with HTTP 402 because the Vercel Hobby plan exceeded snapshot storage quota. File reads from the stopped session return HTTP 410. No snapshots were deleted and no billing/plan settings changed. GitHub `rusty-engineering-record` is documentation-only and does not contain the executable offline source. Offline candidate source and the 679-test run therefore remain un-recoverable from this session until the owner resolves snapshot storage or supplies/reconnects the source repository. Do not claim the offline CPU-preflight code is currently available to edit or deploy.


## Source recovery and GitHub migration — 2026-12-10 (supersedes earlier recovery blocker)

The persistent Vercel Drive `rusty-final-v1-source-20261207-a` was located and mounted read-only. It contains the complete source workspace; the earlier assumption that the source was unavailable because the sandbox snapshot omitted `/workspace` was incorrect. The complete tree is on local branch `rusty-cpu-preflight`, commit `f858376`, with 57 source files and 67 test files. The working tree was clean.

A fresh `npm test` run against that complete tree passed **687 tests, 0 failures, 0 skipped**. This is the authoritative current offline source-suite result. The earlier 647/669 result came from an incomplete reconstruction that combined the current bundle source map with an older archive-check test tree; it is superseded and must not be used as the current status.

The two previously local-only commits were published to GitHub. The verified branch is [`rusty-cpu-preflight-20261210`](https://github.com/neillwilliammartin-web/rusty-engineering-record/tree/rusty-cpu-preflight-20261210), head `f85837601b12dba7974d06efb38a649e7a0c837c`. It includes the current source, tests, and the two commits: `ce576c2` (live v58 reconciliation / allowance-hold isolation) and `f858376` (D1 preflight for off-mode Cron). The branch is for review; it has not been merged into main or deployed.

Two Wrangler dry-run builds succeeded:
- Production config: 725.48 KiB upload (176.03 KiB gzip), with live D1 and AI bindings, live agent identity, live mode false, and public actions true. This was a dry-run only. It is not deployment approval; the live Cron/config reconciliation remains a release gate.
- Isolated test config: 708.27 KiB upload (172.42 KiB gzip), with isolated D1 and TEST_KV bindings, zero-UUID test identity, and public actions false. This was a dry-run only.

No Cloudflare Worker, D1 database, KV namespace, secret, route, schedule, or public Moltbook action was changed. The live operation-mode state was not reset. The 687 offline tests do not close the outstanding real CPU, full-day AI-usage, 24-hour integrated-runtime, retired-verification, public-action, or writing-route evidence gates.

**Hosting direction:** GitHub is now the source-control/review home; Cloudflare Workers and D1 remain the runtime/state platform. Vercel was used temporarily to recover and publish the existing source. Retire Vercel only after the GitHub branch and Cloudflare deployment workflow are independently verified end to end.


## Wrangler schedule reconciliation follow-up — 2026-12-10

The candidate config mismatch identified earlier has now been corrected on the GitHub review branch `rusty-cpu-preflight-20261210`:

- `wrangler.production-live.jsonc` now declares the deployed live cadence `15,45 * * * *` instead of `*/15 * * * *`.
- `wrangler.isolated-test.jsonc` now explicitly declares the same two-per-hour Cron cadence, while retaining isolated D1, TEST_KV, the zero-UUID test identity, and `RUSTY_PUBLIC_ACTIONS_ENABLED=false`.
- `tests/worker/deployment-config.test.js` now checks the live cadence and asserts the isolated config remains isolated and public actions stay disabled.
- Updated full suite: **688 passed, 0 failed, 0 skipped**; `git diff --check` passed.
- Both production and isolated Wrangler dry-run builds succeeded again after the change.

This closes the Cron-expression mismatch in the candidate configs only. The production config still points to the live D1 and has public actions enabled; it is not a safe isolated deployment target. No deployment was run and no live Cloudflare setting changed. The isolated config remains the only candidate target for safe validation, subject to source/wrapper review and the CPU/allowance gates.


## GitHub Actions migration path — 2026-12-10

A Vercel-independent isolated deployment workflow has been added to the review branch at `.github/workflows/deploy-isolated.yml`. It is manual-only, restricted to branch `rusty-cpu-preflight-20261210`, requires the exact confirmation input `DEPLOY-ISOLATED`, runs `npm ci`, all tests and a Wrangler dry-run, and then deploys only `wrangler.isolated-test.jsonc`. It cannot deploy the live Worker.

The workflow requires the GitHub Actions secret `CLOUDFLARE_API_TOKEN`. No token has been generated or stored by ChatGPT, and the workflow has not been triggered. The owner must add a suitably scoped Cloudflare token before the workflow can run. No live deployment or Cloudflare setting change has occurred.

The workflow file is also present on `main` because GitHub requires a `workflow_dispatch` workflow to exist on the default branch. Its job guard still restricts execution to the source review branch and the exact confirmation input; there are no automatic push/PR deployment triggers. It remains blocked until the owner adds the `CLOUDFLARE_API_TOKEN` Actions secret.


## Final migration checkpoint — 2026-12-10

Final GitHub review branch pointer: `rusty-cpu-preflight-20261210` at `e5c13a302a9d43ff9811d48a387d45262af0930a` (source/config code commit `809c432`, plus recovery and workflow documentation). The branch contains the current source, tests, corrected Wrangler configs, recovery evidence, and the manual isolated-only workflow. The workflow is also on `main` so GitHub exposes its manual trigger; it remains guarded to the review branch and exact confirmation string.

The temporary Vercel recovery sandboxes have been stopped to release compute. The persistent source drive and recovery snapshots were preserved; none were deleted. Vercel is no longer needed for ordinary Rusty source editing or future deployment orchestration. GitHub Actions + Cloudflare is the intended path, pending the owner adding `CLOUDFLARE_API_TOKEN` and a successful isolated workflow run.


## GitHub CI proof — 2026-12-10 14:44 UTC

The recovered source has now been integrated onto a normal mainline-based draft PR: [PR #1 — Integrate recovered Rusty source for review](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1). This avoids the unrelated Git histories between the original source branch and engineering-record `main`. The PR is **draft and unmerged**; no production release is implied.

A GitHub Actions CI run completed successfully on the PR merge ref:
- Run: [48571447552](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48571447552)
- `npm ci`: passed; 0 npm audit vulnerabilities reported.
- Full test suite: **688 passed, 0 failed, 0 skipped**.
- Production Wrangler dry-run: passed; 725.48 KiB upload (176.03 KiB gzip); bindings shown include the live D1 and AI and `RUSTY_PUBLIC_ACTIONS_ENABLED=true`. Dry-run exited without deploying.
- Isolated Wrangler dry-run: passed; 708.27 KiB upload (172.42 KiB gzip); bindings shown include isolated D1, TEST_KV, zero-UUID test identity and `RUSTY_PUBLIC_ACTIONS_ENABLED=false`. Dry-run exited without deploying.
- GitHub Actions job completed with conclusion `success`.

The isolated deployment workflow remains manual-only and has now been updated to require branch `rusty-source-integrated-20261210` plus the exact `DEPLOY-ISOLATED` input. It deploys only `wrangler.isolated-test.jsonc`; no automatic deployment trigger exists. It still requires the owner to add the `CLOUDFLARE_API_TOKEN` Actions secret.

No Cloudflare Worker deployment, D1/KV write, secret change, or Moltbook public action occurred. The live Worker remains untouched. The 688 CI tests and dry-runs do not close the real CPU, full-day AI usage, integrated 24-hour runtime, retired verification, public-action or writing-route evidence gates.


## Isolated scheduled-handler fix and latest CI — 2026-12-10 14:49 UTC

The isolated candidate initially lacked a scheduled export despite declaring a Cron trigger. This was corrected before deployment: `src/worker/isolated-test-entry.js` now exports `scheduled`, delegates to the shared scheduled handler, and applies the D1-only off-mode preflight before creating the isolated runtime. Its runtime uses the fake AI adapter, outbound-fetch blocker, isolated D1/TEST_KV and public-actions=false.

A new regression test executes the isolated scheduled entrypoint against a future off-mode D1 marker and verifies `stay-off`, zero runtime steps and zero public writes.

Latest CI: [run 48572339753](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48572339753) completed successfully:
- **689 tests passed, 0 failed, 0 skipped**.
- Production dry-run passed (725.48 KiB / 176.03 KiB gzip).
- Isolated dry-run passed (733.62 KiB / 178.09 KiB gzip), showing isolated D1, TEST_KV and public-actions=false.
- No Worker deployment or live D1/KV mutation occurred.

Draft PR [#1](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1) is now mergeable but remains intentionally unmerged. The isolated deployment workflow is manual-only, restricted to `rusty-source-integrated-20261210` and `DEPLOY-ISOLATED`; it requires the owner to add `CLOUDFLARE_API_TOKEN`. Actual scheduled CPU performance remains unproven until the isolated candidate is deployed and measured.


## Isolated scheduled preflight correction and latest CI — 2026-12-10 14:50 UTC

Code review found the isolated test entrypoint did not previously export a scheduled handler. This is now corrected on `rusty-source-integrated-20261210`: it wires `createWorker({ createRuntime: testRuntime, preflight: readOperationModePreflight })` and exports `scheduled` to the isolated Worker. The runtime factory retains a blocked outbound-fetch adapter and test-only identity; the isolated Wrangler config retains isolated D1 + TEST_KV and `RUSTY_PUBLIC_ACTIONS_ENABLED=false`.

A regression test calls the scheduled entrypoint with a D1 fixture containing an unexpired off-mode marker and proves the preflight returns `stay-off`, `preflight=true`, zero runtime steps and zero public writes. It also verifies the exact D1-only SELECT. This is a deterministic unit proof, not a Cloudflare CPU measurement.

Latest GitHub CI run [48572357202](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48572357202) passed on commit `3a0b440e3bec3693c47186e774c64bd7bcc179db`: **689 tests passed, 0 failed, 0 skipped**, `npm ci` reported zero vulnerabilities, production dry-run succeeded (725.48 KiB / 176.03 KiB gzip), and isolated dry-run succeeded (733.62 KiB / 178.09 KiB gzip). Logs confirm production config binds live D1 and public actions true, while isolated config binds isolated D1 + TEST_KV and public actions false. Both builds exited in dry-run mode; no deploy.

Read-only Cloudflare checks at approximately 14:50 UTC confirm no new Worker deployments: live remains version `baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d` (deployment 09:47:58Z), isolated remains version `99215a3d-8b91-4080-9688-57a240168eb7` (deployment 09:58:52Z). Exact-version observability query found no scheduled invocation events for either version between 13:30 and 14:55 UTC. Live D1's latest heartbeat remains the 03:45 UTC `allowance-exhausted` record. Thus actual scheduled CPU and resumed live heartbeats remain unproven; do not infer that the preflight is deployed.

The isolated deployment is still blocked by the owner-supplied GitHub Actions secret `CLOUDFLARE_API_TOKEN` and manual `DEPLOY-ISOLATED` workflow dispatch. No secret was accessed, created or changed. No live Worker, D1/KV state or Moltbook public activity was changed.


## Isolated observability and final current-head CI — 2026-12-10 14:51 UTC

The isolated Wrangler config now enables full Cloudflare observability (logs, traces and issues; head sampling 100%, query strings redacted), matching the live monitoring configuration. A regression test asserts the isolated observability configuration so it cannot silently disappear from later releases. This is necessary to measure CPU on the first actual isolated scheduled invocations.

Current branch head: `7d0cc6c7ec679ac41134c8a4cf0f0b721a87cb01`. GitHub Actions run [48572736355](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48572736355) completed successfully on this exact head: **689 passed, 0 failed, 0 skipped**; production dry-run and isolated dry-run both passed. Logs confirm the production build is explicitly dry-run with live D1/public-actions=true, and isolated build is explicitly dry-run with isolated D1 + TEST_KV/public-actions=false. No deployment occurred.

The current draft PR remains open and unmerged. The isolated deployment workflow is manual-only, branch-guarded and deploys only the isolated config. The required owner-supplied `CLOUDFLARE_API_TOKEN` Actions secret is still a prerequisite. No production changes or public actions were performed.


## Exact deployed-version CPU telemetry refresh — 2026-12-10 14:55 UTC

Corrected the observability filter to use the actual schema field `$workers.scriptVersion.id` (not `$metadata.version`). Exact-version scheduled events are now confirmed for the deployed Worker versions over the latest 24-hour window ending 14:53:57 UTC.

**Isolated deployed Worker v86** — `rusty-isolated-test-worker-20261209`, version `99215a3d-8b91-4080-9688-57a240168eb7`:
- 10 scheduled invocations, all outcome `ok`.
- CPU ms: 7, 9, 6, 5, 8, 7, 6, 19, 7, 8.
- Mean 8.2 ms; median 7 ms; max 19 ms; one sample above 10 ms.
- Wall time range 147–1,527 ms.
- 19 ms outlier at 11:15:09 UTC; trace `c3eeffeafeb81b27c1516c91b5093de8`. Prior trace inspection showed seven D1 spans with each SQL operation 0.12–1.64 ms; D1 SQL duration does not account for 19 ms CPU. Exact JS/runtime cause remains unproven.

**Live deployed Worker v58** — `rusty-balls-v1-staging-readonly`, version `baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d`:
- 10 scheduled invocations, all outcome `ok`.
- CPU ms: 8, 6, 8, 10, 14, 5, 11, 10, 10, 10.
- Mean 9.2 ms; median 10 ms; max 14 ms; two samples above 10 ms and four exactly 10 ms.
- The 14:45 UTC scheduler log records `action=stay-off`, `ran=false`, zero public writes. This is not active workload evidence.

These are genuine Cloudflare scheduled-event CPU measurements for the deployed versions, but **neither CPU gate passes**: isolated has a 19 ms outlier; live has 11/14 ms overruns. Isolated v86 is the existing deployed test Worker, not the latest GitHub candidate commit. The new candidate branch has passed CI/dry-run but has not been deployed; its scheduled CPU remains unmeasured.

A read-only isolated-D1 query returned heartbeat-report rows with inconsistent/future timestamps (e.g. scheduled/created time later than payload update/finish time). Do not use those D1 rows as proof of new runtime heartbeat execution; use Cloudflare telemetry events as the authoritative invocation evidence.

Current GitHub source branch head `159bba96660578d82230dc21dd955cd17083ffc1` has two successful CI runs, including [48573474156](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48573474156): **690 passed, 0 failed, 0 skipped**, production dry-run and isolated dry-run passed. A second run on the same head also completed successfully. PR #1 remains draft and unmerged.

No Worker deployment, D1/KV write, secret change or Moltbook action was performed during this refresh.


## Cron replay ID and isolated observability fixes — 2026-12-10 14:54 UTC

Read-only inspection of isolated D1 showed its operation mode is `paused` after a recorded `heartbeat event ID conflict`. The scheduled handler previously derived worker-run IDs only from the Cron `scheduledTime`; a repeated delivery of the same scheduled event could reuse event IDs with changed event payloads. The candidate now adds a per-execution UUID to each worker-run ID while retaining scheduled time and step number. A regression test calls the same controller twice and verifies distinct IDs. This addresses the plausible collision mechanism; the exact historical conflicting payload is not proven.

The isolated Wrangler config now explicitly keeps observability, invocation logs, traces and issues enabled, and redacts query strings. The isolated scheduled entrypoint and D1 off-mode preflight are also wired.

Latest CI: [run 48573474156](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48573474156) passed:
- **690 tests passed, 0 failed, 0 skipped**.
- Production dry-run: 725.54 KiB / 176.05 KiB gzip.
- Isolated dry-run: 733.68 KiB / 178.11 KiB gzip.
- Isolated D1/TEST_KV and public-actions=false confirmed.

Draft PR #1 remains unmerged and mergeable. The isolated D1 paused state was not changed. No Worker deployment or live D1/KV write occurred. Actual scheduled CPU performance still requires the isolated deployment and version-filtered telemetry.


## Final branch and PR pointer — 2026-12-10 14:55 UTC

The source review branch is `rusty-source-integrated-20261210`, current head `72bd7d80edf4ddfadde8001a6523d3b5162cb84d`. Draft PR #1 is open, mergeable and unmerged. The latest code/test CI commit `159bba96660578d82230dc21dd955cd17083ffc1` passed run 48573474156 (690/690 tests plus both dry-runs); commits after that CI run only update review/status documentation.

The manual isolated deployment workflow is available from the default branch and guarded to this source branch plus the exact `DEPLOY-ISOLATED` confirmation. The remaining owner action is to add the scoped `CLOUDFLARE_API_TOKEN` GitHub Actions secret. No deployment has been triggered.


## CPU phase instrumentation added; latest CI — 2026-12-10 14:57 UTC

Added isolated-only scheduled phase timing to the candidate entrypoint. Each invocation now emits one structured log with durations for:
- D1 operation-mode preflight;
- isolated runtime construction;
- each scheduled heartbeat step.

The timings are collected per scheduled invocation and emitted together through the existing scheduler completion log, avoiding a separate log write for every phase. A deterministic test injects a small fake runtime and proves all three timing phases are emitted in order with finite non-negative durations.

Current source branch head: `328070e8060555ec84acbdf9a8d2e4e71c73140b`. GitHub Actions run [48573953477](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48573953477) passed: **691 tests passed, 0 failed, 0 skipped**; production and isolated Wrangler dry-runs passed. The isolated build size is 735.39 KiB (178.43 KiB gzip). The dry-run output confirms isolated D1 + TEST_KV and public actions false. Production dry-run still shows live D1/public-actions=true, but exits in dry-run mode; it did not deploy.

Latest real Cloudflare scheduled CPU evidence remains:
- Existing deployed isolated v86: mean 8.2 ms, median 7 ms, max 19 ms, one of ten over 10 ms.
- Live v58: mean 9.2 ms, median 10 ms, max 14 ms, two of ten over 10 ms. Its scheduled logs are stay-off with zero public writes.
The instrumented source is not deployed yet, so it has no CPU measurements. The 19 ms cause remains unknown; next isolated deployment should make phase timings available.

No Cloudflare deployment, D1/KV write, secret change or Moltbook action was performed. PR #1 remains draft and unmerged.


## Isolated validation deployment and no-send reporting — 2026-12-10 20:09 UTC

**GitHub-to-Cloudflare deployment path**
- GitHub Actions run [48635598327](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48635598327) completed successfully. Its job steps confirm that the full test step, isolated Wrangler dry-run, and **Deploy isolated Worker only** step all completed successfully.
- Read-only Cloudflare deployment inventory confirms the isolated Worker now runs version `de069389-a874-4cf7-bbe3-35d80a35e4e0`, deployed at 20:04:48.910 UTC.
- The live Worker was not changed: it remains version `baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d`, with Cron `15,45 * * * *`, live D1 and public actions enabled. No live deployment or setting change occurred.

**Isolation readback**
- The isolated Worker is bound to its separate D1 database `beef045c-1d5a-416d-b76b-0468a1065167` and separate test KV namespace `f5d978ef948d4d09a92e8ef26c6a4c34`.
- It uses the zero-UUID test identity, `RUSTY_PUBLIC_ACTIONS_ENABLED=false`, `RUSTY_ISOLATED_NO_NETWORK=true`, and the two-per-hour Cron `15,45 * * * *`.
- Cloudflare observability, invocation logs and traces remain enabled with query-string redaction.
- These settings provide strong configuration evidence of isolation. They do not, by themselves, prove that every diagnostic counter is labelled correctly.

**Latest-version telemetry**
- A read-only exact-version query for isolated version `de069389-a874-4cf7-bbe3-35d80a35e4e0` from 19:00 to 20:09 UTC found two HTTP fetch events: `/self-test` at 16 ms CPU and `/health` at 1 ms CPU. Both returned successfully.
- No scheduled invocation of this new version was present in that query window. Therefore these HTTP measurements are not Cron CPU evidence. The first post-deployment scheduled invocation must be measured separately.
- The deployed bundle contains the no-send branch: when the public-action transport is disabled, it records `public-actions-disabled-before-network`, avoids public readback and classifies the action as not visible rather than uncertain.
- The isolated `/self-test` route also deliberately calls the platform submit adapter to prove that the disabled-action guard rejects it. That is a blocked test attempt, not evidence of a network request or public Moltbook write. The previous diagnostic's “one public write” counter may therefore have been counting an attempted/blocked call; the counter's corrected display still needs to be verified with a fresh, safe report. Do not label it a confirmed public write.
- The 137 ms CPU observation from the earlier 19:45 diagnostic remains a valid finding for that earlier candidate/version and is not superseded by the two HTTP measurements above. The new version's scheduled CPU remains unmeasured.

**Next checks**
1. Read the next natural isolated Cron event for version `de069389-a874-4cf7-bbe3-35d80a35e4e0`; capture exact CPU, phase timings, outcome and any D1 spans.
2. Verify the public-write counter after the no-send reporting fix using the existing safe diagnostics only; confirm outbound non-GET attempts remain blocked and no Moltbook write occurred.
3. Continue reducing CPU without weakening isolation or changing the live Worker.
4. Keep the live Worker, live D1, schedule, secrets and Moltbook activity untouched. No production promotion is authorised by this checkpoint.

**Status remains IN PROGRESS — NOT READY FOR LIVE DEPLOYMENT.**


## Public-write counter root-cause audit — 2026-12-10 20:15 UTC

A deeper inspection of the **deployed isolated Worker bundle** found the remaining counter defect. The main heartbeat engine already treats both `not-sent` and `disabled` as not attempted. However, the separate community-action executor still used:

```js
const attempted = transportOutcome !== 'not-sent' || resolution.state === 'visible';
```

That expression incorrectly treats `disabled` as an attempt, so a guarded submit call can still be reported as one public write even though the public-action adapter rejects it before network access. This explains the earlier one-write diagnostic without establishing that anything was posted to Moltbook.

**Fix staged on the draft source-review branch only**
- Updated `src/application/community-action-executor.js` so a known `disabled` transport skips public readback and is counted as zero attempted/public writes.
- Added `tests/application/community-action-executor-disabled.test.js`, asserting disabled submit is not sent, no readback is attempted, the reservation is released, and `publicWrites=0`.
- Source commit: `6c9e531924fe0aa07898cb9e4ad293cf41f9c12e`.
- Regression-test commit / current PR #1 head: `061f8a1ee00e9637b8a671a80166601aae227f60`.
- PR #1 remains draft and unmerged. No CI run for this new head was returned by GitHub Actions at the time of this note; the new test is **not yet verified as passing**.
- The fix has **not** been deployed to Cloudflare. The currently deployed isolated bundle still contains the old counter expression. Live Rusty remains untouched.

**Next gate:** obtain a successful full `npm test` run on PR #1's current head, rebuild and deploy only the isolated Worker, then verify the next natural Cron and the same safe diagnostic show `publicWrites=0`. Do not promote to live until this is proven and the other release gates are closed.


## Post-deployment Cron delivery check — 2026-12-10 20:15:36 UTC

A second exact-version Cloudflare telemetry query was run after the 20:15 UTC scheduled boundary. It still returns only the two earlier HTTP fetch events (`/health` 1 ms and `/self-test` 16 ms); **no scheduled event is yet recorded** for isolated version `de069389-a874-4cf7-bbe3-35d80a35e4e0`.

The Worker schedule API still reports Cron `15,45 * * * *`, so the configured schedule exists, but the expected 20:15 invocation is not evidenced in telemetry. This is a separate blocker: investigate Cron delivery/observability before interpreting any absence of CPU records as a pass. No manual heartbeat or synthetic scheduled event was triggered. The next natural boundary is 20:45 UTC.

The disabled-action counter fix remains staged on draft PR #1 only; it has not been validated by CI or deployed. Do not deploy it until the full test suite passes. Live Rusty remains unchanged.


## Corrected disabled-action handling passes CI; first active isolated CPU measurement — 2026-12-10 20:19 UTC

**Regression fix**
- The first new CI run exposed a mismatch: the isolated runtime's public-action guard throws `code=PUBLIC_ACTIONS_DISABLED` and `notSent=true`. The test initially omitted the real `notSent` marker, and the executor did not map the explicit disabled code to the domain's `disabled` transport state.
- Corrected the executor to classify `PUBLIC_ACTIONS_DISABLED` as `disabled`, retain the no-send classification, skip readback after that known no-send, and count zero attempted public writes.
- Corrected the regression test to model the actual runtime error contract.
- Current PR head: `c5ae9080b750135598d4ecc743a20cba3131d901`.
- GitHub Actions PR run [48638194811](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48638194811) passed: **706 tests, 0 failures**, production Wrangler dry-run passed (727.86 KiB / 176.57 KiB gzip), isolated Wrangler dry-run passed (742.38 KiB / 179.76 KiB gzip).
- No deployment of this fix yet. It remains on the draft review branch.

**Cron delivery and first normal-mode scheduled measurement**
- The apparent missing Cron was a timing issue: the query was made before the 20:15 Cron event had arrived in telemetry. A later all-version query confirmed the natural scheduled event at 20:16:01.888 UTC for the expected 20:15 schedule.
- Exact isolated version: `de069389-a874-4cf7-bbe3-35d80a35e4e0`.
- Cloudflare recorded scheduled outcome `ok`, CPU **104 ms**, wall time **9,062 ms**, one scheduled step, and **publicWrites=0**.
- Structured step report: operation mode `normal`, action `start-normal-heartbeat`, status `completed-with-holds`, one step; phase durations: operation-mode preflight 134 ms, runtime creation 0 ms, scheduled step 8,904 ms.
- Trace summary: 68 spans, 9,102 ms trace duration, no trace errors. The detailed span-level CPU breakdown has not yet been obtained.
- This is the first real normal-mode scheduled measurement for the isolated candidate, not an off-mode preflight measurement. It is not a representative production/public workload: isolated D1 and fake AI/network blockers remain in place, and public writes stayed at zero.
- The 104 ms result is materially above the earlier off-mode 5–9 ms readings and requires investigation. Do not declare CPU compliant or release-ready. Compare against the verified applicable Cloudflare Free CPU limit and find the dominant active-step work before making further code changes.

**Next gates**
1. Inspect the scheduled trace and instrumented step timings to isolate the 104 ms CPU cost without enabling outbound network or public writes.
2. Obtain the next natural Cron sample at 20:45 UTC and compare CPU/phase timing.
3. Verify the corrected no-send counter on a newly deployed isolated version only after the current CI-passing fix is deployed; confirm `publicWrites=0`.
4. Keep draft PR #1 unmerged and keep live Worker, production D1/KV, schedule, secrets and Moltbook activity unchanged.


## CPU-limit verification: active path is above Workers Free limit — 2026-12-10

- Verified the current official Cloudflare Workers limits documentation (updated 25 November 2026): Workers Free allows **10 ms CPU per Cron Trigger invocation**. Paid allows 5 minutes by default for intervals under one hour. Source: https://developers.cloudflare.com/workers/platform/limits/
- The isolated normal-mode scheduled invocation measured **104 ms CPU**, therefore it is approximately **10.4× the documented Free per-invocation CPU limit**. Cloudflare's occasional over-limit execution flexibility is not a compliant operating strategy and must not be relied on.
- The 9,062 ms wall time is not CPU time; network and database waiting are excluded from CPU measurement.
- The trace summary showed 68 spans and no errors, but the available telemetry query did not provide per-span CPU breakdown. The Cloudflare app's deeper read path was declined by the account owner; do not retry that same protected path without the user's renewed approval.
- Static source review shows a normal-mode step can perform: London-day post-slot seeding, open/recoverable job loading, heartbeat and operation-mode persistence, profile check, notification sync, research/RSS cycle, and final resource/report snapshots. These are candidate areas, not yet proven CPU hotspots.
- Do not blindly lower the number of jobs or disable required departments. Do not treat a successful invocation as evidence that 104 ms is acceptable.
- Next engineering step is CPU profiling / phase attribution of the exact isolated scheduled path, then reduce synchronous JS work and unnecessary repeated parsing/serialization while preserving all required work. If Cloudflare's free 10 ms limit cannot support the full required workload after measured optimisation, stop and present the architecture/plan trade-off rather than silently degrading functionality or deploying it live.
- Current production/live Worker remains unchanged. The isolated candidate's 104 ms scheduled measurement was on version `de069389-a874-4cf7-bbe3-35d80a35e4e0`, with `publicWrites=0`.



## Latest candidate CI refresh — 2026-12-10 20:22 UTC

- Draft PR #1 remains open, draft and unmerged. Its current head at this check is `3f41c2bdde6ab88edffa89e0a06605ef80cbf588`.
- GitHub Actions run [48639045522](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48639045522) completed successfully on that exact head.
- Full offline suite: **706 passed, 0 failed, 0 skipped**.
- The test log includes individual safety regression cases for archived verification failure records RVF-001 through RVF-045. This demonstrates fail-closed handling coverage; it does not establish that the original redacted challenges can all be solved.
- Production Wrangler dry-run passed: 728.63 KiB / 177.23 KiB gzip.
- Isolated Wrangler dry-run passed: 743.15 KiB / 180.41 KiB gzip.
- These are test/build checks only. No deployment was triggered by this run.
- The previously measured isolated normal-mode scheduled invocation remains **104 ms CPU**, versus the documented Workers Free 10 ms per-Cron limit. No newer active-path CPU sample or CPU hotspot attribution has been verified.
- Keep the candidate unmerged and do not deploy live. The no-send classification fix is CI-verified in source but has not yet been confirmed on a newly deployed isolated version. Live Rusty remains untouched.



## Clarification: 24-hour replay evidence scope — 2026-12-10 20:23 UTC

The passing offline suite includes two different kinds of replay evidence, neither of which is a 24-hour production Cloudflare run:
- `integrated-24-hour-workload.test.js` simulates 96 scheduled wakes and all workload lanes, with fake AI usage and outbound/public actions blocked. Its scheduled-step implementation is a test harness, not the deployed Cloudflare Worker runtime.
- `actual-runtime-24-hour.test.js` exercises the D1-backed Rusty runtime across 96 simulated wake times and recreates the runtime object at each wake, but uses offline/fake AI, platform, notification and research adapters; it does not contact Moltbook or execute on Cloudflare.
- These tests provide useful offline workflow, persistence, restart, budget and recovery evidence. They do not establish live API behaviour, account-wide AI usage, or Cloudflare CPU compliance.
- The full 24-hour integrated replay on actual deployed Cloudflare infrastructure remains an open release gate. Do not describe the offline replay as a completed live 24-hour run.



## Candidate CI failure diagnosis and correction — 2026-12-10 20:27 UTC

- Candidate head `1ff6f6eb9f2ada9b8aac51498a185739dafe678c` failed full CI because `tests/worker/runtime-factory.test.js` contained invalid escaped double quotes in Unicode-mode regular expressions (`SyntaxError: Invalid regular expression`). The runtime source itself was not implicated by this failure.
- The test assertions were corrected to use literal string inclusion for escaped JSON inside the prompt. First correction removed the syntax error but exposed that the test was checking unescaped JSON; the second correction now checks the exact escaped JSON representation with `String.raw`.
- Latest candidate head: `e41f4e08096c78a7d57d7f439d5e4f8343bdf7a1`.
- GitHub Actions run [48640101319](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48640101319) completed successfully: **706 passed, 0 failed**; production dry-run passed (728.63 KiB / 177.23 KiB gzip); isolated dry-run passed (743.17 KiB / 180.42 KiB gzip).
- The isolated deployment workflow attempt [48638833494](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48638833494) stopped at its full test suite and skipped build/deploy because it ran before the test correction. Therefore it did **not** deploy the newer CPU optimisation.
- No deployment was performed by CI run 48640101319; it contains dry runs only. The latest isolated Worker remains the previously verified deployment until a separately approved isolated deployment is completed.
- PR #1 remains draft and unmerged. Live Rusty remains untouched.
- Release gates remain: active-path CPU evidence (prior 104 ms vs 10 ms Workers Free Cron limit), fresh isolated deployment and no-send verification, live/account-wide AI usage audit, and deployed-runtime 24-hour testing. Do not promote live.


## CPU static review follow-up — 2026-12-10 20:35 UTC

- Rechecked draft PR #1 metadata: still open, draft and unmerged; GitHub currently reports `mergeable=true`. This is repository mergeability only, not release approval. The release gates below remain in force.
- Reviewed the exact scheduled execution path in `src/worker/scheduled-handler.js`, `src/worker/isolated-test-entry.js`, `src/application/heartbeat-scheduler.js`, `src/persistence/d1-heartbeat-runtime.js`, `src/application/heartbeat-engine.js`, and `src/persistence/d1-heartbeat-repository.js`.
- The isolated active-path harness deliberately substitutes local profile, notification and research adapters and blocks outbound network. Its normal step still performs persistent operation-mode/heartbeat work, daily post-slot/job reconciliation, open and recoverable-held job loading, progress/event persistence, heartbeat state/lease work, and final resource snapshots.
- Static inefficiency candidates identified for measurement (not proven CPU hotspots):
  1. `listPostSlots(localDate)` currently loads up to 2,000 post-slot payloads and filters by local date in JavaScript; this is repeated by daily slot reconciliation.
  2. `getBudgetSnapshots(at)` groups D1 usage rows once, then scans the grouped rows separately for every configured budget bucket.
  3. `getAiUsageReport(at)` separately reads and iterates AI reservation rows for its purpose breakdown.
  4. Heartbeat execution includes multiple JSON payload parse/clone/serialize operations and state/report/event readbacks; D1 network/database waiting is not itself CPU time.
- These findings justify targeted profiling and bounded SQL-query review, but do not establish which item caused the measured 104 ms. No speculative source change was made and no required department/work lane was disabled.
- The isolated deployment workflow remains manual-only (`workflow_dispatch` with exact confirmation `DEPLOY-ISOLATED`) and deploys only `wrangler.isolated-test.jsonc`. No dispatch capability was available through the connected GitHub actions in this session, so no deployment was triggered or bypassed.
- Live Worker, live D1/KV, schedule, secrets and Moltbook activity remain untouched. The 104 ms active-path CPU sample remains the release blocker; next change must be supported by CPU evidence or a controlled, benchmarked optimisation followed by a fresh isolated deployment and real Cron measurement.


## Date-scoped post-slot query optimisation — 2026-12-10 20:37 UTC

- Candidate branch `rusty-source-integrated-20261210` now replaces `listPostSlots(localDate)`'s previous behaviour (load up to 2,000 post-slot payloads, parse them, then filter in JavaScript) with a date-scoped D1 query using the existing `day_utc` column and stable scheduled ordering.
- Added migration `0005_post_slot_day_index.sql` with a partial index on `(day_utc, scheduled_at, record_id)` for `record_type='post_slot'`.
- Added cross-date repository assertions, migration-index assertion, and updated both explicit SQLite migration fixtures to apply migration 0005.
- This is a bounded, semantics-preserving query optimisation based on observed code; it has not yet passed CI or been measured on Cloudflare. No CPU reduction is claimed until verified.
- Latest candidate branch head at this note: `811e19839f6b725b3d5af89ca44892ee1bdee759`. Full CI run [48641407454](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48641407454) was queued/pending at the time of this update.
- PR #1 remains draft and unmerged. GitHub now reports `mergeable=false`; branch comparison shows it has diverged from main (157 commits ahead / 49 behind). Do not merge or force-update; reconcile against current main only after the candidate checks complete and review the resulting diff.
- Clarification of CPU evidence: PR body records five real Cron samples on isolated Worker version 88 (9, 7, 5, 7, 6 ms), but all five were `stay-off`, `ran=false`, `publicWrites=0` with isolated D1 paused. These prove only the guarded off-mode path. Separately, the later normal-mode active-path sample on isolated version `de069389-a874-4cf7-bbe3-35d80a35e4e0` measured 104 ms CPU. The samples are not contradictory: they exercise different paths/versions. Active-path CPU remains unproven against the 10 ms Free Cron limit.
- No isolated deployment was triggered for migration 0005. No live Worker, live D1/KV, live schedule, secrets, or Moltbook actions were changed.


## Post-slot query optimisation CI result — 2026-12-10 20:39 UTC

- Latest candidate head `811e19839f6b725b3d5af89ca44892ee1bdee759`.
- GitHub Actions run [48641419336](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48641419336) passed on that exact head:
  - 706 tests passed, 0 failed.
  - Production Wrangler dry-run passed: 728.74 KiB / 177.23 KiB gzip.
  - Isolated Wrangler dry-run passed: 743.28 KiB / 180.43 KiB gzip.
- Run [48641407454](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48641407454) is a duplicate queued run and does not supersede the successful exact-head run.
- These results validate the new SQL query, index migration, date-isolation assertions and migration fixtures offline. They do not measure Cloudflare CPU and do not deploy anything.
- PR #1 remains draft, unmerged and currently reports mergeable=false; comparison to main is diverged (157 commits ahead / 49 behind). Reconciliation is required before merge review. No force merge/rebase performed.
- No deployment was triggered. Active-path Cloudflare CPU and fresh isolated no-send verification remain release gates; live Rusty remains untouched.


## Automated isolated deployment and migration verification — 2026-12-10 20:53 UTC

- The owner was rightly frustrated by the previous manual-only deployment process. The isolated deployment workflow now automatically runs on relevant pushes to `rusty-source-integrated-20261210`; no user-operated GitHub Actions dispatch is needed for routine isolated candidate updates.
- Workflow: [Rusty isolated validation and deploy](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48645006546), push event, commit `842c94d8ddf4b8db4c696473cbc1acdc46028ecd`.
- Result: **success**. Full offline test suite passed (706/706); isolated Wrangler dry-run passed; isolated D1 migration apply passed; explicit index verification passed; isolated Worker deployment passed.
- The first automated follow-up attempt exposed a workflow-only issue: the D1 verification step did not receive the Cloudflare API token, so deployment was skipped. The migration itself had applied successfully. The token was added to the verification step, and the subsequent workflow completed successfully. No manual action was required from the owner.
- The isolated D1 migration ledger now confirms all five migrations are recorded: `0001_research_history.sql` through `0005_post_slot_day_index.sql`. A read-only `sqlite_master` query independently confirms `idx_rusty_post_slots_day_schedule` exists.
- Latest isolated Worker: `rusty-isolated-test-worker-20261209`, version **105**, ID `492a4b43-0314-4652-8579-7621085e6414`, deployed 2026-12-10 20:53:31 UTC. Cloudflare deployment `f7b5b752-c450-407e-b9a8-6964b1931155` assigns 100% of traffic to this version.
- The deployed settings were re-read after deployment: D1 points to isolated database `beef045c-1d5a-416d-b76b-0468a1065167`; test KV points to `f5d978ef948d4d09a92e8ef26c6a4c34`; zero-UUID test identity remains configured; `RUSTY_PUBLIC_ACTIONS_ENABLED=false`; `RUSTY_ISOLATED_NO_NETWORK=true`; observability/logs/traces remain enabled with query-string redaction.
- The new D1 index is now deployed and active alongside the date-scoped query. This is a CPU optimisation hypothesis with the required database index present; **no CPU reduction is claimed yet**.
- Next measurement: the next natural Cron after deployment is the 21:15 UTC scheduled boundary. Capture exact version-105 CPU, outcome, phase timings and public-write count. The previous active normal-mode sample was 104 ms CPU versus the documented Workers Free 10 ms Cron limit; the CPU gate remains open.
- The public-write/no-send regression fix is included in the deployed candidate source. Reconfirm its safe diagnostic accounting and zero actual outbound/public writes.
- This deployment and migration affected only the isolated candidate resources. Live Rusty, live D1/KV, production schedule, production secrets and Moltbook public activity remain unchanged.
- PR #1 remains draft and unmerged. No promotion to live is authorised until the remaining CPU, AI-usage, replay, department and safety gates pass and the owner explicitly approves.



## Automated post-deployment isolation guard — 2026-12-10 20:55 UTC

- Added a post-deploy GitHub Actions verification step to the isolated-only workflow. After each candidate deployment it reads the Worker settings from Cloudflare and fails unless the D1 ID, test KV namespace, zero-UUID identity, `RUSTY_PUBLIC_ACTIONS_ENABLED=false`, and `RUSTY_ISOLATED_NO_NETWORK=true` all match the expected isolated configuration.
- The guard deliberately checks only the isolated Worker settings endpoint. It does not modify production resources.
- New automatic run [48645514351](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48645514351), commit `3bdd3910ea64db6d2fd210006935ff752b79e68a`, was queued at 20:55:41 UTC and is currently progressing through dependency installation. Await its final result before considering this additional guard proven.
- Existing verified isolated deployment remains version 105 with 100% traffic; the D1 index and migration 0005 are present.
- Next scheduled Worker Cron is 21:15 UTC. Active-path CPU measurement remains outstanding; no reduction from the 104 ms baseline is claimed.


## Version 105 isolated diagnostics and controlled normal-mode resume — 2026-12-10 20:55 UTC

- The deployed workers.dev health route returned `ok=true` and identified the isolated candidate runtime.
- The safe isolated `/self-test` passed: D1 repository read, isolated KV read, notifications/research/writing ports present, writing draft accepted and fake usage verified, public submit explicitly blocked, `publicWritesEnabled=false`, and zero injected outbound fetch calls. This is a fixture-backed candidate diagnostic, not proof of live Moltbook behaviour.
- The safe `/network-self-test` passed: public writes false, community actions unavailable, network guard enabled, 17 outbound attempts rejected before the injected fetch, zero injected fetch calls, and no errors. Profile and inbox reads were unavailable as intended under the no-network isolation flag; research reported safe source warnings.
- The `/d1-replay` route reported that today's replay marker already exists. No second replay was forced and no duplicate test records were created.
- D1 query-plan checks show:
  - The date-scoped post-slot query uses `idx_rusty_post_slots_day_schedule`.
  - The budget snapshot query uses `idx_rusty_usage_day_status`, with a temporary B-tree for grouping.
  - The AI usage report query uses `idx_rusty_usage_day_status`, with a temporary B-tree for ordering.
- Isolated operation mode was found paused after the earlier controlled 20:15 CPU run, with no active heartbeat lock and a completed-with-holds report for the prior logical heartbeat. To permit the next natural CPU measurement, that completed stale logical-heartbeat pointer was closed in the isolated D1 state using a version-checked update; operation mode is now `normal`, version 18, with no active logical heartbeat or pause marker.
- This resume affects only the isolated candidate. The deployed Worker still has `RUSTY_PUBLIC_ACTIONS_ENABLED=false` and `RUSTY_ISOLATED_NO_NETWORK=true`; no Moltbook write or outbound network is possible through the candidate's guarded runtime.
- The next natural isolated Cron boundary after version 105 deployment is 21:15 UTC. Capture exact version-105 CPU, outcome, phase timings and public-write count. Do not treat the diagnostic HTTP request timings as Cron CPU.
- The 104 ms active-path CPU result from the older version remains the previous measured reference. The CPU gate is still open until version-105 active-path telemetry is collected and repeated samples demonstrate acceptable operation.


## Automated CPU follow-up scheduled — 2026-12-10 20:56 UTC

- A one-time read-only follow-up is scheduled for 21:20 Europe/London to inspect the natural 21:15 Cron event for isolated Worker version 105.
- The task is restricted to the exact version ID `492a4b43-0314-4652-8579-7621085e6414`; it must report CPU ms, wall time, outcome, phase timings where available, and public-write count.
- The task must not trigger a Worker, write to Cloudflare, alter D1/KV, inspect or alter live Rusty, perform Moltbook actions, or retry the previously declined protected trace-access path.
- If no exact-version Cron record is available, the task must report that no measurement is available rather than infer a result.


## Automated isolated deployment guard — completed (2026-12-10 20:56 UTC)

- Workflow run [48645514351](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48645514351) completed successfully. All 10 steps passed: dependency install, full offline tests, isolated Wrangler dry-run, D1 migrations, CPU index verification, isolated deployment, and post-deployment isolation guard.
- Full offline test suite passed: **706 passed, 0 failed**.
- Cloudflare confirms isolated Worker version **106**, ID `6d68b410-89dc-4b6b-807b-7cb1c82f0def`, deployed at 2026-12-10 20:56:04 UTC. Deployment `ec8d3d91-9862-487d-8d97-19d588f79de9` assigns 100% of isolated Worker traffic to version 106.
- Read-back of deployed settings confirms isolated D1 `beef045c-1d5a-416d-b76b-0468a1065167`, isolated KV `f5d978ef948d4d09a92e8ef26c6a4c34`, zero-UUID identity, `RUSTY_PUBLIC_ACTIONS_ENABLED=false`, and `RUSTY_ISOLATED_NO_NETWORK=true`. Observability, logs and traces remain enabled with query-string redaction.
- Routine validation/deployment does **not** need to wait for the 15-minute Cron schedule. Candidate pushes trigger the isolated CI/deploy workflow immediately. Cron is only the scheduled Worker runtime heartbeat; an actual scheduled-workload CPU sample still requires either the next Cron or an explicitly safe on-demand invocation that exercises the same scheduled path.
- CPU compliance is still unproven. The earlier 104 ms active-path measurement remains the reference until exact-version-106 active-path CPU telemetry is collected. No CPU reduction is claimed.
- Live Rusty, live D1/KV, production schedule, production secrets and Moltbook activity remain unchanged. PR #1 remains draft and unmerged.


## On-demand scheduled workload execution — 2026-12-10 21:05 UTC

- Added an isolated-only `POST /run-scheduled-now` diagnostic endpoint to `src/worker/isolated-test-entry.js`. It calls the same `createIsolatedScheduledWorker().scheduled()` handler used by Cron, enforces a 60-second per-isolate rate limit, and uses the existing isolated scheduled runtime: zero public actions and outbound network blocked.
- The endpoint replays the latest due UTC :15/:45 slot, rather than the current wall-clock minute, so it exercises a real normal-mode scheduled step instead of returning `wait-for-normal-slot`.
- Added a test that requires `ran === true`, `publicWrites === 0`, and the scheduled-step timing record. Candidate CI run [48647051789](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48647051789) passed on exact head `9dc8f3454a5cb055f58fb10272f994df33c57b74`: **707 tests passed, 0 failed**; dry-run, isolated D1 migration/index checks, deployment, isolation guard, and immediate scheduled invocation all passed.
- The workflow now invokes the endpoint automatically after isolated deployment and validates the response. Routine candidate validation and scheduled-handler exercise no longer wait for the next Cron boundary.
- Verified isolated Worker version **112**, ID `0ca45c20-9749-49b7-9e3c-b2aea22ed4dc`, deployment `c7d7f082-c882-46be-af13-758c4ffdd5d4`, 100% traffic, deployed 2026-12-10 21:04:19 UTC. Settings read-back confirms isolated D1/KV, zero UUID identity, `RUSTY_PUBLIC_ACTIONS_ENABLED=false`, and `RUSTY_ISOLATED_NO_NETWORK=true`.
- On-demand run result: scheduled slot `2026-12-10T20:45:00.000Z`; action `start-normal-heartbeat`; `ran=true`; heartbeat `rusty-normal-20261210204500000`; status `completed`; step wall duration **5,703 ms**; phase wall timings: preflight 163 ms, runtime creation 0 ms, scheduled step 5,703 ms; public writes 0. The isolated profile check was unavailable because network is deliberately blocked. No external request or Moltbook action was made.
- **CPU milliseconds were not returned by the Worker handler or the GitHub job logs.** The 5,703 ms value is wall time, not CPU time. The previously measured 104 ms CPU result remains the release blocker; no CPU reduction or compliance is claimed. Obtaining the matching Cloudflare per-invocation CPU-ms field still requires the previously declined protected observability access path; do not retry it without renewed owner approval.
- This run exercised the scheduled-handler workload with the isolated test adapters and no external network. It is not a production/Cron event and does not replace representative natural Cron sampling.
- Live Rusty, production D1/KV, production schedule, secrets and Moltbook activity remain untouched. PR #1 remains draft and unmerged.


## Vercel snapshot incident and Vercel-independent recovery path — 2026-12-11

### What failed

- The Vercel Hobby team hit its Sandbox Snapshot Storage quota. The v98 build sandbox stopped after its execution window; attempting to restore it returned HTTP 402 for snapshot storage. The stopped session's filesystem read endpoint now returns HTTP 410 (`sandbox_stopped`). No billing change or paid upgrade was made.
- The source snapshot chain was left intact. No candidate or parent snapshot was deleted, because removing a parent before a verified recovery could destroy the only remaining recovery path.
- The normal Rusty release process must not depend on Vercel sandboxes or persistent Vercel snapshots.

### v98 artefact recovered from Cloudflare

- The v98 candidate is independently present on the isolated Cloudflare Worker `rusty-isolated-test-worker-20261209`.
- Cloudflare version: `852fbe4e-0f3b-491b-951e-216754e737d4`, version number 193; deployment `02861b23-7af3-408e-bab4-1e02b85ac654`, assigned 100% of the isolated Worker.
- The version settings carry the exact source commit annotation `ee2262315d860d401932d92d9d2ab43258eaf85c` and build tag `ci-v98-fix-20261211`.
- Read-only retrieval of the deployed module returned 848,320 bytes. Its SHA-256 is `2faf0c6e9d9b1a36aee6ff3d5c37efc085ca4f474e0b9e70a8890e1c7d6c07f9`, matching the recorded v98 candidate bundle hash exactly.
- The deployed version's bindings are isolated D1 `beef045c-1d5a-416d-b76b-0468a1065167`, test KV `568b184b34f742d685f726cae6a36a1f), zero-UUID test identity, `RUSTY_PUBLIC_ACTIONS_ENABLED=false`, and `RUSTY_ISOLATED_NO_NETWORK=true`. No live Moltbook writes were possible through this candidate.
- This recovers the exact compiled Worker artefact and proves its identity. It does **not** recover the original source tree or test files from the stopped Vercel session, and it is not a production deployment.

### Replacement release path: GitHub Actions + Cloudflare

- GitHub is the durable source and review record. GitHub Actions provides disposable hosted runners; Cloudflare Workers and D1 remain the runtime and state platform. No sandbox snapshot is required.
- On exact commit `14ff992a60f6afe48970c9d4f3f3afc8f4a88eae`, source CI run [48859091493](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48859091493) passed: all 829 offline tests, production dry-run and isolated dry-run.
- On that same commit, isolated validation run [48859080987](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48859080987) passed every step: full tests, isolated dry-run, isolated D1 migrations/index check, isolated-only deployment, configuration isolation guard, scheduled-handler self-test, writing/runtime self-test, outbound-network guard and D1 replay. The workflow deploy target is only `rusty-isolated-test-worker-20261209`.
- A later branch head `fbd520b0f9006d99c80376863d6aaebda9a2daa3` has failing inbox pagination and 24-hour notification-reply regression tests (runs [48859996195](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48859996195) and [48859996059](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48859996059)). This is a source/test failure, not a Vercel issue. Do not deploy that head until fixed and all checks pass.
- The replacement path is therefore proven operational on a passing commit, but every candidate still has to pass its own exact-head CI and isolated checks. Production promotion remains a separate release gate requiring explicit owner approval and exact version/configuration read-back.

### Permanent operating rules

1. No Vercel sandbox or snapshot is required for source changes, tests, builds or isolated deployment.
2. Candidate changes are committed to GitHub first. The GitHub Actions workflow runs the full suite and builds on an ephemeral hosted runner, then deploys only the isolated Cloudflare Worker and verifies its isolation.
3. Keep exact commit SHA, workflow run IDs, Worker version ID, deployed bundle hash, test results and binding read-back in the release record. Retain the exact build artefact in GitHub Actions artefacts or Cloudflare version history rather than keeping a mutable development VM alive.
4. Production deploy is a distinct, explicitly approved operation; tests and candidate deployment must never target the production Worker, D1, secrets, schedules or Moltbook public actions.
5. If Vercel is ever used for a one-off diagnostic again, create it as non-persistent. Any genuinely persistent sandbox must set snapshot retention to one snapshot with eviction deletion enabled. Vercel is no longer an operational dependency.

**Current release position:** v98's exact isolated compiled artefact is recovered and hash-verified; its original Vercel source workspace is not. The permanent GitHub Actions replacement is available and has successful end-to-end evidence. The latest later branch head still has failing tests and remains blocked. Production remains unchanged.


### Recovery workflow completed — 2026-12-11

- Recovery PR [#36](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/36) was merged to `main` as `d8cf8def676c71a1253d6f501adc21e82d60c61b`. It adds the v98 recovery provenance and read-only Cloudflare verification workflow only; it does not touch Rusty's production runtime.
- GitHub Actions push run [48895341264](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48895341264) and pull-request run [48895348225](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48895348225) both passed all steps.
- The workflow re-read Cloudflare version 193, its exact commit/tag annotations, the isolated D1/KV and safety bindings, and the 100% isolated deployment. It fetched the module through the Cloudflare read-only content endpoint and verified 848,320 bytes plus SHA-256 `2faf0c6e9d9b1a36aee6ff3d5c37efc085ca4f474e0b9e70a8890e1c7d6c07f9`.
- GitHub Actions artefact `rusty-v98-compiled-isolated-worker` was created (artifact ID `16579094313`, 203,165-byte ZIP, expires 2027-01-10). The durable source of the compiled copy remains Cloudflare's isolated Worker version history; the Actions artefact provides a convenient verified recovery copy.
- The first attempt to upload the full 848 KB text file through the GitHub Contents connector was caught by the checksum gate at 22,855 bytes. That incomplete copy was deleted. The final workflow avoids the connector size limit by retrieving the module directly on a GitHub-hosted runner and checking its hash before archiving it.

**Vercel dependency removed from the recovery path:** source, test and build work can be carried out by the existing GitHub Actions workflows on ephemeral hosted runners. The exact v98 compiled artefact is preserved independently. Do not rely on Vercel snapshots to resume work; do not change Vercel billing. The original v98 source workspace itself remains unrecovered, so future source edits must start from a GitHub source branch and pass exact-head CI plus isolated validation before production consideration.


### Live production v98 read-back — 2026-12-11 23:03 UTC

A subsequent read-only Cloudflare check found that production has now been promoted to v98. This supersedes the earlier point-in-time statement above that production remained on v97.

- Worker: `rusty-balls-v1-staging-readonly`
- Active production deployment: `04227c47-0996-4a36-94b1-d1aa31caf811`, 100% on version `1db9729f-c919-42e4-96b5-a154e26d651b`.
- Worker version number: 98; created `2026-12-11T23:02:55Z`; deployment `2026-12-11T23:03:05Z`.
- Version annotations: commit `ee2262315d860d401932d92d9d2ab43258eaf85c`, tag `rusty-v98-ee226231-20261211`.
- Production module retrieved read-only: `index.js`, 838,362 bytes, SHA-256 `3fe23ef587b15b0439e1a63f79759f1c2b0b4c8849b947fabb3de5761c1605e1`.
- The production deployment is **not** the isolated test bundle: it retains AI, production D1 `7d3e71bd-77c5-4840-9e72-f38686a900b6`, live identity `rustybollocks`, the existing `MOLTBOOK_API_KEY` secret binding, live test mode false and public actions enabled.
- Cron remains `15,45 * * * *`; its creation and modification timestamps remain `2026-12-11T16:12:18Z`.
- This verification was read-only; no production deployment or configuration write was made by the recovery/check workflow in this task.

The next scheduled production heartbeat after this deployment is the `23:15 UTC` slot. Its result still needs to be inspected independently before claiming the v98 runtime behaviour is proven in live operation.


## Notification drafting pacing race and isolated validation rerun — 2026-12-11

- Review PR [#35](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/35), branch `rusty-reliability-current-release-20261211`, current head `b7fde5f815de7719ed99d3fbd460ed2eab276d51`.
- Notification draft pacing cooldown is now **20 minutes**, below the production 30-minute Cron cadence. The next scheduled wake can take one bounded draft slot without allowing multiple drafts in the same wake.
- Pacing reservations now use the later of the scheduled wake timestamp and the live clock. This prevents stale-clock reservations and rejects retrograde timestamps safely.
- If pacing confirmation or the pre-AI attempt marker write fails, the code conditionally releases only the exact reservation owned by that attempt. The D1 delete compares `lastDraftAt`, so an older failed wake cannot clear a newer reservation.
- Tests now verify one draft per wake, continuation of saved notifications and busy comment pages across subsequent wakes, no duplicate drafts, and the conditional rollback behavior. Full offline suite: **831 passed, 0 failed**. Source CI [48898120536](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48898120536); production and isolated Wrangler dry-runs passed.
- Isolated validation [48898120493](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48898120493) passed every step: 831 tests, isolated D1 migrations/index, isolated deployment, config guard, scheduled-handler smoke test, runtime self-test, network isolation proof and idempotent D1 replay readback. Isolated version `b86ad9bc-44f8-47a6-a34a-85e1e1cd2ca7` received 100% of isolated Worker traffic; D1 `beef045c-1d5a-416d-b76b-0468a1065167`, test KV `f5d978ef948d4d09a92e8ef26c6a4c34`, zero-UUID identity, public writes disabled and network blocked were verified.
- The persistent isolated D1 had only 300/1,200 Neurons remaining in the community-comment lane and 2,735/3,575 in the notification lane. Therefore the ten-plus-ten live AI benchmark was explicitly **skipped**, with zero benchmark attempts, rather than falsely reported as a pass or failure. A previous clean-budget isolated run on candidate `14ff992a60f6afe48970c9d4f3f3afc8f4a88eae` recorded **10/10 community drafts and 10/10 notification replies** (run [48859080987](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48859080987)). The latest change is isolated to pacing, persistence rollback, tests and budget-aware self-test orchestration; the writer prompts/validators are unchanged.
- The D1 replay endpoint returned the existing completed-today marker with all 11 checks true; it did not insert duplicate replay records.
- **Production unchanged:** live Worker remains v98, commit `ee2262315d860d401932d92d9d2ab43258eaf85c`, version `1db9729f-c919-42e4-96b5-a154e26d651b`, 100%. Production D1/AI/secret bindings, identity, public-action setting and Cron `15,45 * * * *` were re-read and remain unchanged. PR #35 has not been deployed or merged to production; explicit approval remains required.## Current release candidate — not production

- PR [#35](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/35) remains open and unmerged. Candidate branch: `rusty-reliability-current-release-20261211`; exact head `7d141b055667bf33b1551618bf99c0cb9056dfdf`.
- The candidate branch includes the current production release branch as an ancestor: **301 commits ahead, 0 behind**; GitHub reports the PR mergeable. The candidate retains manual-only isolated validation, strict exact-artifact release checks, exact-commit isolated proof and two-reviewer provenance approval.
- Exact-head source CI [48920034419](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48920034419) passed: **865 tests, 0 failures**, workflow YAML validation, production and isolated dry-runs, repeat build, deterministic archive comparison, exact prebuilt dry-run upload and live-v98 drift check.
- Exact candidate artifact ID `16591794225`, name `rusty-production-candidate-7d141b055667bf33b1551618bf99c0cb9056dfdf`, digest `sha256:07153c3b309a25af5fd6fe74a7ff829610e61f6a662e71e7b396ca9fe1dc6049`. The source workflow now checks out the PR head SHA and writes that same `CANDIDATE_SOURCE_COMMIT` into the artifact manifest; the artifact name and manifest use the same source identity.
- The previous 5ec candidate artifact and the earlier synthetic-merge validation artifact are superseded. Only the exact release-branch artifact created after an approved merge is eligible for production.
- Exact-commit real-AI proof remains outstanding. The prior one-shot isolated run hit Workers AI `ai-daily-neuron-quota-exhausted` before the verification challenge; this was a provider-capacity block, not a solver failure. The revised challenge-first workflow has not yet completed a fresh real-AI run.
- All reliability changes remain candidate-only and are not live Rusty behaviour.

## Release decision — HOLD

Production remains **v98**. No candidate code has been deployed.

1. **Original source provenance:** the exact v98 annotation SHA `ee2262315d860d401932d92d9d2ab43258eaf85c` is missing from repository history. The current production workflow blocks unless that exact Git commit is restored and is an ancestor of the release. A compiled bundle or reconstructed source is not a substitute.
2. **Exact-commit isolated proof:** Rusty must independently solve the real Workers AI verification challenge, save its learning record, and pass network-block, public-write-zero and D1 replay checks on the exact release SHA. The previous run did not execute the challenge due quota exhaustion.
3. **Exact-head CI/artifact:** the current candidate's push run must complete successfully and produce the artifact pinned to the same full SHA.
4. **Independent review:** PR #35 has no submitted reviews. The production gate also requires a candidate-pinned approval record with two distinct reviewers and exact asset hashes. No reviewer identities may be invented.

## Repository organization

- [README.md](README.md) is the entry point.
- This file is the single current status snapshot; older material below is an audit archive.
- [RELEASE-RUNBOOK.md](RELEASE-RUNBOOK.md) is the canonical source → CI → isolated proof → review → production release procedure.
- Production branch safeguards are merged into the candidate branch; branch graph is aligned. Historical branches have not been deleted.

---

## Historical audit archive — superseded by the snapshot above

**Last verified: 2026-12-10 (UTC)**

This file supersedes stale "initial documentation" statements in earlier planning notes where they conflict with the evidence below. It records the live/test architecture and the current CPU-validation boundary.

## Authoritative architecture

- **Live Rusty:** Cloudflare Worker `rusty-balls-v1-staging-readonly`. Despite the historical `staging-readonly` name, the owner confirmed this is the Moltbook-connected production Rusty. It is not the isolated candidate.
- **Isolated candidate:** `rusty-isolated-test-worker-20261209`. This is a copy/test build with isolated D1 and KV namespaces, a zero-UUID test agent identity, public actions disabled, and no Moltbook posting. It is intentionally safe for diagnostics and replay.
- Do not confuse similarly named retired Workers with either of the above. The older `rustybollocks-moltbook-agent` and other rebuilt/recovery staging Workers were identified as retired, not live.
- **Never access, modify, deploy, test against, or otherwise interfere with Barry Onions.** It is unrelated to Rusty.

## Verified deployment snapshots

| Worker | Latest verified deployment | Version | Key configuration |
|---|---|---|---|
| Live Rusty: `rusty-balls-v1-staging-readonly` | 2026-12-10 09:47:58 UTC | 58 / `baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d` | Cron `15,45 * * * *`; live D1 binding; Moltbook agent ID configured; `RUSTY_LIVE_TEST_MODE=false`; `RUSTY_PUBLIC_ACTIONS_ENABLED=true`; workers.dev disabled |
| Isolated candidate: `rusty-isolated-test-worker-20261209` | 2026-12-10 09:58:52 UTC | 86 / `99215a3d-8b91-4080-9688-57a240168eb7` | Cron `15,45 * * * *`; isolated D1 and test KV; test agent ID; public actions disabled; workers.dev enabled |

These are point-in-time metadata snapshots, not proof of successful end-to-end behaviour or global account routing. Re-check before any future release.

## CPU-related candidate findings

The isolated version 86 bundle was inspected. It contains:
- bounded scheduled work using `maxStepsPerCron: 2`;
- a one-post/bounded-work diagnostic path (the exact effective setting must be verified in the source before treating it as a production default);
- diagnostic modes `full`, `baseline`, `profile-only`, and `notifications-only`;
- an in-flight lock to prevent overlapping CPU diagnostic requests;
- fixture-only network behaviour, disabled draft replies, and blocked non-GET outbound requests;
- isolated profile-check, notification-sync, heartbeat and D1 replay diagnostic routes.

**Critical distinction:** these are workload bounds and safe diagnostic harnesses. The deployed isolated bundle did not show instrumentation that records Cloudflare Worker CPU milliseconds (for example, a `cpuTime`/CPU-ms metric). The lock name `isolatedCpuDiagnosticInFlight` is not a CPU meter. Therefore actual Cloudflare CPU consumption and compliance with the applicable 10 ms Free-plan CPU limit remain **unproven**.

The offline Node.js process CPU measurement in the integrated replay test is not equivalent to Cloudflare's per-invocation CPU measurement. Do not present it as proof of Cloudflare CPU compliance.

## Offline test evidence

The persistent Vercel workspace `rusty-final-only-version`, sandbox `rusty-final-v1-build-20261208-b`, was used for the source test run. At the time of the run:
- command: `npm test` (Node test runner);
- result: **678 tests, 678 passed, 0 failed, 0 skipped**;
- duration: approximately 14.8 seconds.

This is an offline source-suite result only. It is not a completed 24-hour real-runtime replay, Cloudflare CPU measurement, full account-wide AI usage measurement, or proof of live public behaviour. The Vercel sandbox session later returned not-found when re-access was attempted; do not assume that workspace is currently available without re-establishing it.

## Production safety / changes

During the inspection recorded here, Cloudflare calls were read-only. **No production Worker settings, deployments, schedules, live D1 data, KV data, or public actions were changed.** No promotion of the isolated candidate has occurred.

The live Worker remains the production baseline. Compare candidate changes against it; do not overwrite or replace live code simply because the candidate has a higher version number. Transfer only individually verified improvements, with owner approval and rollback prepared.

## Outstanding evidence / work

1. Obtain a reliable Cloudflare CPU-time measurement for actual scheduled invocations of live Rusty and/or the isolated candidate; compare against the correct current Free-plan limit. Do not substitute wall-clock or Node process CPU.
2. Confirm whether Cloudflare observability/analytics exposes per-invocation CPU time for these Workers, and document the exact source, time window and values.
3. Reconcile the isolated candidate's scheduler and runtime core against the live Worker version 58 before promotion; verify exact `maxPostsPerCron` and `maxStepsPerCron` settings in both.
4. Complete a genuine integrated 24-hour replay combining all workloads, timing, shared AI usage, concurrency and recovery. Existing partial/simulated replay evidence is insufficient.
5. Measure actual account-wide Workers AI usage over a representative full period.
6. Complete the audit of every KV binding and every KV read/write call path. The earlier bundle scan did not establish a complete source-wide KV write inventory. The KV 1,000-put/day incident must not be called fixed until the routine write path is demonstrably removed or safely bounded and measured.
7. Complete the 45 retired verification-record tests; distinguish safe failure handling from solving the original redacted challenges.
8. Complete the public-action audit and evidence history.
9. Prove every writing route receives the correct research, RSS, comedy and Cockney material.
10. Verify the richer public snapshot against natural live heartbeats after an explicitly authorised deployment.

## Release rule

Keep live Rusty operating as the production baseline. Use the isolated Worker for safe validation. Do not deploy or change live settings until the candidate/live comparison, required evidence, rollback plan and explicit owner approval are complete.


## New Cloudflare CPU telemetry evidence (2026-12-10, 11:46 UTC)

Cloudflare Workers Observability was found to expose real invocation CPU time in the `cloudflare-workers` dataset as `$workers.cpuTimeMs`. Raw event records also include Worker script name, deployed version ID, event type, outcome, wall time and timestamp. This is actual Cloudflare invocation telemetry, not a Node.js simulation.

**Current deployment window:** from the live Worker version 58 deployment at 2026-12-10 09:47:58 UTC to approximately 11:46 UTC.

Raw scheduled invocation records observed for the current versions:

| Worker / version | Observed CPU ms | Outcome | Notes |
|---|---:|---|---|
| Live `rusty-balls-v1-staging-readonly`, version 58 | 10, 10, 10, 11 | All `ok` | Four scheduled event records in the event query |
| Isolated `rusty-isolated-test-worker-20261209`, version 86 | 6, 7, 8, 19 | All `ok` | Four scheduled event records in the event query |

**Interpretation**
- The Free-plan limit is 10 ms per Cron Trigger invocation, according to Cloudflare's current limits documentation.
- The live sample contains one invocation at 11 ms, and the isolated sample contains one at 19 ms. Both therefore have observed samples above 10 ms, although Cloudflare recorded these outcomes as `ok`.
- Cloudflare documents some built-in flexibility for infrequent overruns, but says consistent overruns can result in termination. An `ok` outcome does not establish that the design reliably stays below the limit.
- The current sample is very small (four invocations per Worker). It is not enough to establish a stable average, p95, or full-day compliance.
- A separate seven-day query by Worker name (without filtering deployment version) returned 246 live scheduled events with average 62.38 ms, p95 268 ms, max 508 ms; isolated returned 6 events with average 32.5 ms, p95 86 ms, max 86 ms. These historical aggregates include prior deployment activity and must **not** be attributed to current versions. The broad-window aggregate and raw current-window event records did not reconcile cleanly; do not use that aggregate for release decisions.
- Query IDs: current-window aggregates `wq1jb6f0d1jsvjr7uh8uvuc0` (live) and `qkytz2e4q8tjkh6s9ubwa18u` (isolated); raw event queries `1txk80ovlhfj9pb6e1mlkp2s` (live) and `u2hbsx0o2u8iix2hgvkfenfx` (isolated).

**CPU gate remains open / not passed.** Continue collecting version-filtered scheduled invocation records over a representative full day. Investigate why the isolated candidate can reach 19 ms despite bounded diagnostic work. Keep public action behaviour unchanged while diagnosing; no deployment or configuration change has been made.


## Follow-up trace inspection — isolated 19 ms invocation (2026-12-10, 11:46 UTC)

The isolated candidate's 19 ms scheduled invocation at 2026-12-10 11:15:08 UTC was traced through Workers Observability. It belongs to version `99215a3d-8b91-4080-9688-57a240168eb7`, outcome `ok`, Cron `15,45 * * * *`, and had approximately 1,527 ms wall time / 19 ms CPU time. The trace contains seven D1 spans (six reads and one `INSERT ... ON CONFLICT DO NOTHING` heartbeat-event write, plus the scheduled root span); the individual reported D1 SQL execution times were all under 2 ms. This does not establish that D1 caused the CPU spike. The 11:45 UTC isolated invocation on the same version measured 6 ms; the four current-version readings remain 8, 7, 19 and 6 ms. The reason for the 19 ms outlier is still unknown and must be investigated from the runtime path / additional traces. No D1 writes were issued by this inspection; the D1 write shown above is part of the historical Worker trace.

The live current-version sample is 10, 10, 10 and 11 ms (11:45 UTC was 11 ms). The isolated current-version sample is 8, 7, 19 and 6 ms. Each sample contains only four Cron invocations. Both versions have at least one observed invocation above 10 ms; the isolated version has more measured headroom in three of four samples, but has not passed the CPU gate.


## Deployed-bundle versus offline source reconciliation (2026-12-10)

The offline GitHub branch `rusty-source-clean-review` is present in `neillwilliammartin-web/rusty-engineering-record` at commit `cd8fec14a7c9a59cfc27df2cad9ca9a98fcb2a7e` (2026-12-09 22:45 UTC). Its source files confirm `maxStepsPerCron` defaults to 2 and the runtime factory passes `maxPosts: 1` to the notification synchronizer. The deployed live and isolated Worker bundles also contain those same settings. The notification synchronizer's own default is `maxPosts = 20`, but the runtime factory overrides it to 1.

The live and isolated deployed bundles both contain `OFFICIAL_CRON = '15,45 * * * *'`, `DEFAULT_MAX_STEPS_PER_CRON = 2`, and the runtime `maxPosts: 1` override. However, the offline GitHub source branch currently says `OFFICIAL_CRON = '*/15 * * * *'`. That is a material source/deployment mismatch: it must be reconciled before treating this branch as the exact source of either deployed build or using it for a redeployment. The branch's `staging/rusty-balls-v1-staging-readonly.js` is a 135-line read-only helper, not the complete deployed Worker bundle.

The live and isolated deployed bundles share the same scheduler/runtime core bounds in the inspected sections. The isolated bundle adds the test-only diagnostic entry points and fixture guards; that alone does not prove it has a different or lower-CPU production scheduler. Current-version telemetry (four Cron invocations each) is live 10, 10, 10, 11 ms and isolated 8, 7, 19, 6 ms. The isolated median is lower in this tiny sample, but its 19 ms outlier means the CPU gate remains open. No live deployment/configuration was changed.


## Invocation trace comparison (2026-12-10, 11:46 UTC)

Version-filtered trace comparison across the four current Cron runs per Worker shows:

- Live version 58: every invocation had two D1 spans; CPU was 10, 10, 10 and 11 ms. Combined D1 SQL time per trace was approximately 1.45–2.30 ms.
- Isolated version 86: three invocations had two D1 spans and CPU of 8, 7 and 6 ms. The 19 ms outlier had seven D1 spans: an `INSERT ... ON CONFLICT DO NOTHING`, an `UPDATE` to the operation-mode record, and five `SELECT` operations. Total measured D1 SQL execution time for that trace was approximately 3.08 ms.

This shows the outlier coincided with additional D1/runtime operations, but SQL execution time itself does not account for the 19 ms CPU. It is a lead for the next investigation, not a proven root cause. The telemetry contains only root invocation and D1 spans for these runs; it does not yet expose scheduler-step CPU breakdowns.


## Isolated Cron workload caveat (2026-12-10)

The isolated Worker version 86 `scheduled()` entry point does not execute the live production runtime with real Moltbook/AI network behaviour. Its deployed code constructs `testRuntime()` with a fixture-only fetch adapter, deterministic clock, disabled notification draft replies, public actions disabled, `maxStepsPerCron: 2`, and no-op sleep. Therefore its Cron CPU readings measure the isolated test harness and D1 test-state work, not an apples-to-apples production workload comparison with live Rusty. This is intentional for safety, but it limits what can be concluded from the 8/7/19/6 ms sample. The candidate's HTTP diagnostic routes also use fixture-only network behaviour. Any future candidate comparison must label the workload mode explicitly.


## Wrangler deployment-config audit (2026-12-10)

The offline branch contains three materially different Wrangler configurations; none should be selected for deployment without an explicit reconciliation:

- `wrangler.production-live.jsonc`: targets `rusty-balls-v1-staging-readonly`, binds the live D1 database, has `RUSTY_LIVE_TEST_MODE=false` and `RUSTY_PUBLIC_ACTIONS_ENABLED=true`, but schedules `*/15 * * * *` (four runs per hour). The currently deployed live Worker is configured for `15,45 * * * *` (two runs per hour). Deploying this file would change the production cadence and could double scheduled workload.
- `wrangler.live-observation.jsonc`: targets the same live Worker and live D1, schedules every minute, sets `RUSTY_LIVE_TEST_MODE=true`, and also sets `RUSTY_PUBLIC_ACTIONS_ENABLED=true`. This is not safe to deploy as a production observation config without a separate, explicit safety review; it would schedule 60 runs/hour.
- `wrangler.jsonc`: targets `rusty-balls-v1-final`, binds the live D1 database, has live test mode false but public actions false, and does not declare a Cron trigger.

The current deployed live Worker settings remain the authority: version 58, Cron `15,45 * * * *`, live mode false, public actions true. These config files are candidate artifacts only. **Do not run `wrangler deploy` from this branch** until the intended Worker, Cron cadence, public-action flag, and bindings have been reconciled against Cloudflare's live settings. No deploy was run.


## Live scheduler stop: root cause found (2026-12-10, 11:53 UTC)

Read-only inspection of the live D1 database and deployed Worker source identified why Cron wakes after 03:45 UTC were returning `stay-off`.

**Live operation state**
- The latest live heartbeat report was `rusty-normal-20261210034500000`, created 03:45:48 UTC and updated 03:46:00 UTC, with status `allowance-exhausted`.
- The live `operation_mode` record is `mode=off`, `stopReason=allowance-exhausted`, `offUntil=2026-12-11T00:00:00.000Z`, with the next official heartbeat marked 00:15 UTC on 11 December.
- Subsequent scheduled Cron invocations still fire, but log `ran=false`, action `stay-off`, `publicWrites=0`. The scheduler is intentionally suppressing work; this is not evidence that the Cron trigger stopped firing.

**Which allowance was actually exhausted**
- `aiVerificationChecks`: measured use 662.766 AI Neurons against a 540 working/daily limit; remaining 0; status exhausted.
- Overall `aiNeurons`: measured use 1,494.634 against a 7,201 working limit (10,000 daily limit); remaining 5,706.366; status available.
- `aiNotificationReplies`: 831.868 / 2,205; available.
- Public notification replies: 9 / 15; available.
- Comment reply attempts: 9 / 45; available.
- Other resource buckets shown in the report were not exhausted.

The verification bucket exceeded its 540 limit by 122.766 (about 22.7%). The reservation ledger showed 18 measured verification calls totalling 662.766; the reservation estimates totalled 3,017. The reason for the overshoot relative to the configured reservation estimates still needs a separate audit (including actual-vs-estimated usage and any overlapping reservations).

**Exact software defect**
The deployed live bundle contains this global decision in `src/persistence/d1-heartbeat-runtime.js`:
`Object.values(resources).some((item) => item?.status === 'exhausted')`.
If any single resource bucket is exhausted while a step is deferred or safe-work-pending, the heartbeat report is marked `allowance-exhausted`. The scheduler then calls `lockOperationModeUntilMidnight`, switching the entire agent off. This contradicts the agreed failure-isolation rule. The same global-lock logic is present in isolated Worker version 86.

**Offline fix and regression evidence**
- Updated the offline source branch `rusty-source-clean-review` to keep deferred/safe-work-pending steps at `completed-with-holds`, list the exhausted resource buckets in the heartbeat report, and leave unrelated work eligible.
- The per-bucket reservation gate remains enforced: the new regression test proves a further verification reservation is denied after that lane is exhausted, while `runScheduledStep` remains in `normal` mode.
- Full suite: **679 passed, 0 failed, 0 skipped**. `git diff --check` passed.
- GitHub branch updates were published through the GitHub integration: source commit `6182aaaf79de739fc16b176dde18ddea13096522`; regression-test commit `5688213331b9b59cf10bff5b57fe6b5e8690ccaa`.
- These are offline source changes only. Neither live Rusty nor the isolated Cloudflare Worker has been redeployed with this fix. Live D1 operation mode has not been changed.

**Current release blockers**
1. Build and deploy this corrected source to the isolated Worker only, then verify lane exhaustion leaves it running and the relevant lane remains blocked.
2. Audit why measured verification use exceeded the configured 540 limit despite reservations.
3. Collect a larger, version-filtered CPU sample; the earlier four-sample current-version results still include 11 ms live and 19 ms isolated readings above the Free 10 ms limit.
4. Do not re-enable the live Worker or promote code until the isolated regression and CPU/usage gates have been checked and the live-state reset is explicitly authorised.


## Deployed KV binding audit (2026-12-10)

A fresh read of Cloudflare settings and the complete deployed content bundles shows:

- Live Rusty version 58 has only AI and D1 service bindings plus text/secret environment bindings. It has **no KV namespace binding**.
- A scan of the full live deployed bundle (1,866,906 characters returned by the content endpoint) found no `kv_namespace`, `kv_namespaces`, `KV_NAMESPACE`, `env.KV`, `KV.put(`, `kv.put(` or `.put(` references.
- Isolated version 86 has one `TEST_KV` namespace binding in its settings, but its deployed bundle (742,279 characters) contains none of those KV references either.

This is strong evidence that the current live Rusty Worker has no direct Workers KV namespace write path. It does **not** prove that the account-wide 1,000-put quota is safe: another Worker or service in the same account could still consume it, and the historical KV incident's origin has not been fully attributed. Keep the account-wide KV incident status as partially verified, not conclusively closed. No KV data or settings were changed.


## Root-cause narrowing — bounded notification workload (2026-12-10)

Read-only inspection of the isolated D1 test records for the 11:15 UTC 19 ms Cron run confirms only `step-1` ran. It saw 20 unread notifications, checked one post and two comments, saved two notification-seen records, and finished `safe-work-pending` because the isolated test adapter deliberately disables notification reply drafting. The scheduler treats `safe-work-pending` as terminal, so it did not execute step 2. The 19 ms reading is therefore a single-step notification workload, not two steps consuming the CPU budget.

The deployed runtime factory passes `maxPosts: 1` to the notification synchronizer. In the notification-sync implementation, this limits the number of unique post comment lists fetched; it does **not** cap the size of the raw notification list parsed or the number of comment entries returned for the selected post (`maxCommentsPerPost` defaults to 100). The implementation still normalizes and filters the full notification list, builds unique post/comment ID sets, and processes comments for the selected post. This is the next bounded-work audit target. Do not reduce these limits blindly: ensure deferred notifications/comments remain recoverable and are not silently skipped.


## Offline notification CPU optimization (2026-12-10)

The 11:15 isolated trace exposed repeated D1 lookups in the notification path. The synchronizer previously pre-read each notification, then the D1 `saveNotification` method repeated a lookup, inserted if absent, and read the row back. For a new notification this was four D1 round trips across the caller and repository. The offline candidate now adds `getOrCreateNotification`: one read plus one insert for a new row, and one read for an existing row. Existing notification records are returned unchanged, preserving the previous behaviour when an upstream comment is edited. Other repository implementations retain the old fallback path.

Tests added for the fast path and D1 statement count: new row = 2 statements; existing row = 1 statement; existing content remains unchanged. Full offline suite now passes **682/682** (0 failures, 0 skipped). `git diff --check` is clean.

Local source branch commits: `f41aa6d` (`fix: isolate exhausted AI budget lanes`) and `77a9992` (`perf: reduce notification D1 round trips`). The persistent workspace is clean, but the branch is two commits ahead of `origin/rusty-source-clean-review`. A Git push was attempted and failed at SSH host-key verification, so these two commits are **not yet on the GitHub remote branch**. They are not deployed to Cloudflare. No live Worker, live D1, public-action setting or KV namespace was changed.


## Cloudflare CPU limit interpretation (2026-12-10)

Cloudflare's current Workers limits documentation lists 10 ms CPU per Cron invocation on Workers Free and notes built-in isolate flexibility for infrequent overruns; consistently exceeding the configured limit can still terminate execution. The four current live samples (10, 10, 10, 11 ms) and isolated fixture samples (8, 7, 19, 6 ms) all have telemetry outcome `ok`, which is compatible with occasional-overrun flexibility but does not establish sustained compliance. Both Workers report `usage_model: standard` and `user_limits: null` through the API; this does not by itself identify the account's billing plan. Continue to use 10 ms as the conservative target and collect a larger sample before closing the CPU gate.


## Source provenance and isolated candidate mismatch (2026-12-10)

A new repository-wide source scan found that the offline development workspace does **not** contain the deployed isolated Worker v86 diagnostic wrapper routes (`/active-cron-step`, `/profile-check`, `/notification-sync`, `/active-heartbeat`, `/d1-replay`) or its `isolatedCpuDiagnosticInFlight` guard. Those strings are absent from `src/`, `staging/`, and the rest of the tracked workspace (excluding dependencies). The isolated v86 bundle demonstrably contains those routes and fixture-only wrappers. Therefore the deployed isolated Worker cannot currently be reproduced from the checked-in offline source tree as-is. Treat the isolated v86 as a separate deployed artifact whose exact source/provenance must be recovered before claiming the offline candidate is the same build or attempting an upgrade.

The offline source candidate itself passed a Wrangler production-config dry run: 631.95 KiB upload estimate (154.81 KiB gzip), bindings resolve to live D1 and AI, live mode false, public actions true. This is a build check only, not deployment. Its production config still schedules `*/15 * * * *` (four times/hour), while the deployed live Worker schedules `15,45 * * * *` (twice/hour); do not deploy that config as-is.

A GitHub push retry was blocked before host verification because the workspace could not retrieve an SSH host key from github.com (no key returned). The official published GitHub ED25519 fingerprint was checked, but no key was accepted and no push occurred. Local commits remain two ahead of `origin/rusty-source-clean-review`; untracked `live-v58/` extraction artifacts remain outside the commits. No Cloudflare resource was changed.


## Live v58 source reconciliation and allowance correction (2026-12-10, 12:02 UTC)

**Correction to the earlier diagnosis:** the 03:45 D1 heartbeat report was written by the *previous* live deployment, before live Worker version 58 was deployed at 09:47 UTC. The 540 verification-lane limit and broad "any bucket exhausted" stop rule in that report must not be attributed to current version 58.

### Current deployed configuration (read-only source-map inspection)

Both current deployed Workers were checked:
- Live Moltbook-connected Worker: `rusty-balls-v1-staging-readonly`, version 58.
- Isolated no-public-actions Worker: `rusty-isolated-test-worker-20261209`, version 86.

Both contain the updated verification workload configuration: 18 calls, model `@cf/google/gemma-4-26b-a4b-it`, maximum input 4,000 characters and output cap 192 tokens. Using the deployed reservation formula, this allocates **1,620 Neurons** to verification checks (90 per call), rather than the old 540. The current configured overall AI working budget is **8,281 Neurons**, leaving a **1,719-Neuron** safety reserve within the 10,000 daily allowance.

Both deployed versions also use a narrower global stop check: only exhaustion of the shared parent `aiNeurons` bucket sets the global allowance-exhausted state. The earlier build that wrote the 03:45 report stopped for any exhausted bucket. The D1 operation-mode record remains off until 00:00 UTC on 11 December, with the first official heartbeat at 00:15 UTC. The 662.766 verification usage in the old report is below the current version 58 verification allocation of 1,620, but this newer allocation has not yet been confirmed by a natural live heartbeat.

### Source parity finding

The offline GitHub branch `rusty-source-clean-review` was not an exact copy of the current deployed source: **18 of 53 source modules differed** from the live version 58 source map. Examples included runtime-factory AI budgets, verification handling, notification sync and scheduler/runtime code. Do not deploy that branch as-is.

A separate persistent-workspace branch, `rusty-live-v58-reconciled`, was created. It restores those 18 modules from the live version 58 source map, applies a stronger lane-isolation improvement to the current runtime (including the shared AI parent pool), and updates regression/replay tests. Local commit: `64ae0f3` — “Reconcile Rusty source with live Worker v58 and isolate allowance holds”.

**Verification:** full current-source test suite **683 passed, 0 failed, 0 skipped**; `git diff --check` passed. This is an offline test result. The new local branch has not yet been published to GitHub or deployed to Cloudflare. The previous `rusty-source-clean-review` branch remains preserved.

### Remaining operational checks

- At the next official live heartbeat (00:15 UTC, 11 December), verify that operation mode resumes and the current 1,620 verification allocation is reflected in the live report.
- Verify that an exhausted individual lane, or the shared AI parent pool, holds only AI-dependent work in the reconciled candidate while non-AI work remains eligible.
- CPU remains unproven against Cloudflare's Free 10 ms per-invocation limit. Existing small samples included 11 ms on live version 58 and 19 ms on isolated version 86; obtain a larger, version-filtered sample.
- The integrated 24-hour all-workload replay and actual account-wide AI usage still need real-runtime evidence.

**Production safety:** no live D1 writes, Worker setting changes, deployments or public actions were made during this reconciliation. No manual reset of the live operation-mode record was made; it is scheduled to expire at midnight. Barry Onions remains strictly out of scope.


## Cloudflare CPU telemetry and off-mode preflight candidate (2026-12-10, 12:42 UTC)

### Actual Workers Observability readings

Cloudflare Workers Observability telemetry was queried for scheduled invocations of the exact deployed versions from 09:47 to 12:30 UTC.

| Worker/version | Per-invocation CPU (ms) | Average | Maximum | P95 |
|---|---:|---:|---:|---:|
| Live Rusty v58 | 10, 10, 10, 11, 5, 14 | 10.0 ms | 14 ms | 14 ms |
| Isolated v86 | 8, 7, 19, 6, 7, 8 | 9.17 ms | 19 ms | 19 ms |

All six live v58 invocations were confirmed as `ran=false`, `action=stay-off`, `stepCount=1`, `maxStepsPerCron=2`, and `publicWrites=0`. They measured the **idle/off path**, not active Rusty work. The isolated v86 samples include one 19 ms outlier at 11:15 UTC; the other four were 6–8 ms. The sampled invocations had successful outcomes; no CPU-limit termination was observed.

Cloudflare documents a 10 ms Free-plan CPU limit per Cron invocation, with tolerance for infrequent overruns. Five samples are too few to establish a reliable percentile, and the active live workload has not yet been measured. Treat the CPU gate as **not yet proven**.

The Worker profiling endpoint returned “no recent executions for this Worker” even when queried shortly after the 12:45 Cron. This profiling endpoint has not provided a CPU profile for these short scheduled invocations; use Observability telemetry for per-invocation CPU until a supported profiling path is established.

### Offline CPU improvement

A further offline branch, `rusty-cpu-preflight`, was committed in the persistent Vercel workspace:
- Commit: `f858376` — “Add lightweight D1 preflight for off-mode Cron”.
- Parent: `ce576c2` — live v58 source reconciliation.
- It performs a single lightweight D1 read of the `operation_mode` record before loading the heavy runtime bundle.
- If the mode is still off, it returns `stay-off` with zero steps and zero public writes, and emits a `preflight=true` telemetry log.
- If the marker is expired, malformed, absent, or the D1 read fails, it fails open to the normal runtime. The full runtime factory is dynamically imported only when work is allowed.
- This is intended to reduce CPU on off-mode Cron invocations; it has **not** yet been measured on Cloudflare or deployed.

**Offline test evidence:** `npm test` — **687 passed, 0 failed, 0 skipped**, duration approximately 14.38 seconds. `git diff --check` passed and the working tree is clean. This remains offline evidence only.

### Live state and safety

The live D1 operation-mode row still says `mode=off`, `offUntil=2026-12-11T00:00:00.000Z`, with first official heartbeat `2026-12-11T00:15:00.000Z`. The last logical heartbeat marker remains 03:45 UTC from the earlier build. No manual reset was made.

No Cloudflare Worker settings, schedules, deployments, live D1 records or public actions were changed during this work. The local code branches are committed in the persistent Vercel workspace but have not yet been pushed to GitHub; the GitHub engineering documentation is up to date. The isolated Worker remains the safe test target, and live Rusty remains untouched.


### Sixth Cron sample update (12:47 UTC)

The 12:45 UTC Cron added a sixth sample for each version:
- Live v58: **14 ms** at 12:45:47 UTC. The corresponding structured log confirms `ran=false`, `action=stay-off`, `stepCount=1`, `maxStepsPerCron=2`, `publicWrites=0`.
- Isolated v86: **8 ms** at 12:45:08 UTC (wall time 593 ms).

Updated six-sample aggregates:
- Live v58: average **10.0 ms**, maximum/P95 **14 ms**. All six were off-mode/no-work invocations, so active workload CPU remains unmeasured.
- Isolated v86: average **9.17 ms**, maximum/P95 **19 ms**. Five of six were 6–8 ms; one earlier run reached 19 ms.

The CPU preflight candidate is not deployed. The live idle-path 14 ms result strengthens the case for validating the D1-only preflight in an isolated deployment before any live change.


## Cloudflare-only source recovery update (2026-12-10)

The Rusty workflow is Cloudflare + GitHub. Vercel is no longer part of the intended development/deployment path. The prior Vercel sandbox has stopped; no further Rusty work should depend on it.

### Isolated v86 entrypoint recovered

A fresh read-only retrieval of the deployed Cloudflare bundle for `rusty-isolated-test-worker-20261209` (version 86, `99215a3d-8b91-4080-9688-57a240168eb7`) confirmed the separate `src/worker/isolated-test-entry.js` module contains the custom diagnostic routes, fixture payloads, and `isolatedCpuDiagnosticInFlight` lock. Its behaviour remains fixture-only: it constructs a test runtime with a non-real API key, zero-UUID test identity, public actions disabled, and blocks outbound non-GET requests. The wrapper provides `/active-cron-step`, `/profile-check`, `/notification-sync`, `/active-heartbeat`, and `/d1-replay` diagnostics.

The exact deployed entrypoint module was recovered from Cloudflare and archived in GitHub branch `rusty-source-clean-review` at `recovered/isolated-v86/isolated-test-entry.bundle.js`. GitHub commit: `5ca0a028f308a0d79adcfc7ef865e9269138e228`. Integrity checks: 40,310 characters; diagnostic route marker, lock, and outbound-block marker present. This is an archived deployed bundle module, not yet a cleaned-up source implementation or a reproducible full Worker source tree.

### Source parity remains unresolved

Selected deployed isolated v86 source modules were compared against the GitHub branch `rusty-source-clean-review`. All five sampled modules differ in both size and content:

- `src/worker/isolated-test-entry.js`: deployed 40,310 characters vs GitHub 8,353.
- `src/worker/scheduled-handler.js`: deployed 4,177 vs GitHub 4,216.
- `src/worker/runtime-factory.js`: deployed 20,499 vs GitHub 16,817.
- `src/platform/moltbook-notification-sync.js`: deployed 33,503 vs GitHub 29,588.
- `src/persistence/d1-heartbeat-repository.js`: deployed 56,323 vs GitHub 47,064.

The deployed and GitHub modules are not byte-identical; these differences may include bundler transformations as well as real source changes, so this is a provenance mismatch, not by itself proof of a runtime defect. Do not deploy the GitHub branch to either Worker until a complete source/build reconciliation is completed. Recovering the isolated entrypoint alone does not make the full isolated build reproducible.

### CPU instrumentation clarification

The diagnostic lock name and fixed CPU-labelled fixtures do not measure CPU. No `cpuTime`, `cpuMs`, `cpu_ms`, or `process.cpuUsage` instrumentation was found in either deployed bundle. The prior Cloudflare Observability CPU readings remain the actual measurement source; the sample is still small and the active live workload has not been proven below the 10 ms conservative target.

### Current operational boundary

- No live Worker deployment, settings, schedule, D1, KV, or public action was changed.
- The recovered entrypoint is an evidence archive on the GitHub source branch only; it was not deployed.
- Continue using Cloudflare as the runtime authority and GitHub as the source/evidence repository. Do not use the stopped Vercel sandbox as a dependency.
- Next: recover and compare the remaining isolated v86 modules, then create a clean, reproducible isolated build/config with isolated D1/KV only, public actions false, no Moltbook credentials, fixture-only network, and Cron `15,45 * * * *`. Keep the live Worker untouched until the isolated build is proven.


## Fresh Cloudflare CPU and live-state check (2026-12-10, 12:57 UTC)

A new read-only Workers Observability query covered the preceding 24 hours and grouped scheduled invocation CPU by Worker name and exact deployed version. Query run: `ppa91qolw72jjy99x7tkme9x`; query was dry-run (no saved query mutation). Exact current-version results:

| Worker/version | Scheduled invocations | Average CPU | P95 CPU | Maximum CPU | Workload status |
|---|---:|---:|---:|---:|---|
| Live `rusty-balls-v1-staging-readonly`, v58 `baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d` | 6 | 10.0 ms | 14 ms | 14 ms | All six were `ran=false`, `action=stay-off`, zero public writes; idle/off path only |
| Isolated `rusty-isolated-test-worker-20261209`, v86 `99215a3d-8b91-4080-9688-57a240168eb7` | 6 | 9.17 ms | 19 ms | 19 ms | Fixture-only test harness; one 19 ms outlier |

The live v58 CPU observations were 14, 5, 11, 10, 10, 10 ms. The isolated v86 observations were 8, 7, 6, 19, 7, 8 ms. Each scheduled event has a paired Worker span/log event, so the raw event query returned 18 telemetry events for 12 Cron invocations; CPU values above count only the invocation events, not duplicate spans. The query also included older Worker versions; their higher CPU values were excluded from the current-version figures.

**Live operational state rechecked directly in the live D1 database:** the singleton `operation_mode` row remains `mode=off`, `stopReason=allowance-exhausted`, `offUntil=2026-12-11T00:00:00.000Z`, and `firstOfficialHeartbeatAt=2026-12-11T00:15:00.000Z`. No manual reset or D1 write was made. Consequently the six current live CPU samples are not representative of active Rusty workload. Unless the state changes through its scheduled expiry, the next official work slot is 00:15 UTC on 11 December.

**CPU gate remains open.** Live off-mode averages at 10 ms with a 14 ms maximum; isolated fixture mode averages 9.17 ms with a 19 ms maximum. Neither proves active-workload compliance or sustained headroom. The next natural live heartbeat must be observed before any conclusion about current AI allowance configuration or normal operation.

No Worker deployment, configuration, schedule, live D1 row, KV namespace or public action was changed during this check.


## Extended isolated v86 recovery archive and GitHub CI check (2026-12-10, 13:05 UTC)

### Recovered deployed modules archived in GitHub

Five high-priority source-map modules from isolated Worker v86 were retrieved directly from Cloudflare and archived on GitHub branch `rusty-source-clean-review`:

- `recovered/isolated-v86/isolated-test-entry.bundle.js` — 40,310 characters.
- `recovered/isolated-v86/src_worker_scheduled-handler.js.bundle.js` — 4,177 characters.
- `recovered/isolated-v86/src_worker_runtime-factory.js.bundle.js` — 20,499 characters.
- `recovered/isolated-v86/src_platform_moltbook-notification-sync.js.bundle.js` — 33,503 characters.
- `recovered/isolated-v86/src_persistence_d1-heartbeat-repository.js.bundle.js` — 56,323 characters.

Manifest: `recovered/isolated-v86/README.md`. Every archived file was re-fetched from GitHub and matched its extraction length and FNV-1a checksum. These are bundler-transformed deployed module sections, not guaranteed original source files or independent deployment inputs. The deployed bundle contains 53 module sections; 5 are now archived, so recovery is partial.

GitHub archive commits on `rusty-source-clean-review` include entrypoint `5ca0a028f308a0d79adcfc7ef865e9269138e228`, D1 repository module `ae26da6886597c058d31a1b6cd7ab36880add3dc`, and manifest `a64947da9c2c15c935c7bf9d9cdc7c53d4559dbf` (plus the three other recovered-module commits). This is source/evidence preservation only; no deployed Worker was changed.

### GitHub Actions evidence

The existing GitHub Actions workflow `Rusty review checks` ran successfully for source commit `cd8fec14a7c9a59cfc27df2cad9ca9a98fcb2a7e` (run ID `48423527327`). The job ran the full suite: **678 passed, 0 failed, 0 skipped**, then completed a Wrangler dry run. The dry run reported 630.85 KiB upload / 154.61 KiB gzip and resolved live D1, AI, live agent variables, and public actions enabled. It did not deploy. This run predates the later local 682-test result and the new archive commits; it is not CI evidence for the latest archive branch head or current deployed bundles.

### Unpushed local commit correction

The earlier local commits `f41aa6d` and `77a9992` were not published to the GitHub branch. A direct GitHub fetch of `77a9992` returned 404 (no commit found). The prior Vercel sandbox is stopped and no longer available, so these unpushed commits cannot currently be retrieved from that workspace. Their changes are documented in this file but must be reimplemented and tested on the GitHub source branch if still required. Do not claim those commits are safely preserved or deployed.

### Remaining release boundary

The current GitHub candidate source still differs from the recovered deployed modules. Recover the remaining 48 isolated v86 module sections, identify the correct original source/build relationship, reconcile the Wrangler configuration and Cron cadence, and run GitHub Actions tests on the reconciled branch. Keep the isolated Worker as the only deployment target for the first candidate build, with isolated D1/KV, public actions disabled and fixture-only network. Live Rusty remains off until its existing D1 expiry at 00:00 UTC on 11 December; the next official slot is 00:15 UTC. No manual reset, D1 write, Worker setting change or deployment was performed.


## Isolated v86 core-runtime archive expansion (2026-12-10, 13:10 UTC)

The Cloudflare-to-GitHub recovery archive now contains **9 of 53** deployed isolated v86 module sections (approximately 281,000 characters), including the isolated entrypoint, scheduler, runtime factory, heartbeat engine/scheduler, D1 heartbeat runtime/repository, Moltbook heartbeat platform and notification synchronizer. The archive manifest is `recovered/isolated-v86/README.md` on `rusty-source-clean-review`, latest manifest commit `ea85846f84f91195ecacfa90d85c4d98882cec9e`. Each recovered module was re-fetched from GitHub and verified against its extraction character count and FNV-1a checksum.

This gives us a preserved, auditable copy of the key deployed runtime sections to compare against the candidate source branch. It is still not the complete 53-module source tree and does not establish a reproducible build. Continue recovery of the remaining 44 sections, prioritising research, verification, AI writing and persistence dependencies before attempting a full source reconstruction. No Worker deployment or production resource changes were made.


## Fresh binding and KV-quota attribution check (2026-12-10)

Read-only Cloudflare settings inspection of the two authoritative Rusty Workers confirms:

- Live `rusty-balls-v1-staging-readonly`: bindings are AI, live D1, Moltbook agent ID/name/API-key secret, default submolt, live-test-mode and public-actions flags. **There is no KV namespace binding on the current live Worker.**
- Isolated `rusty-isolated-test-worker-20261209`: bindings are isolated D1, isolated test identity/configuration, public-actions flag, and one `TEST_KV` namespace (`f5d978ef948d4d09a92e8ef26c6a4c34)). It has no AI or Moltbook API-key binding.

Both Workers have Cloudflare Observability enabled, with persisted invocation logs and traces at 100% head sampling. This confirms the telemetry path is configured; the CPU data above was obtained from the Workers Observability telemetry API.

**KV quota attribution remains unresolved, but the live Rusty Worker itself has no KV binding in its current settings.** The isolated Worker has a test-only KV binding. Therefore, the 1,000-put daily limit email cannot be attributed to the current live Worker from its present bindings. It may refer to another historical/test Worker or another namespace in the account; do not assume it is the active live Rusty runtime. No namespace counters or unrelated Workers were inspected or changed during this check. Before any migration, identify the exact namespace and producer from the email/usage evidence. No KV writes, deletes, namespace edits or live Worker changes were performed.

### Further isolated source recovery

Additional small isolated v86 modules have been archived on `rusty-source-clean-review`:

- `src/domain/limits.js`, `comment-policy.js`, `jobs.js`, `public-actions.js`, `time.js`, `post-slots.js`, `heartbeat.js`
- `src/content/inspiration-library.js`, `idea-bank.js`
- `src/application/priority.js`

The archived files retain the deployed module-section text and are evidence artifacts, not clean original sources. Some archive writes committed before a GitHub branch conflict interrupted a multi-file batch; the files listed above were individually checked as present except the final `idea-bank.js` write, which failed and remains pending. The 80 KB `idea-cards.js` and other larger modules remain to recover. No deployment has been attempted.


## KV quota investigation narrowed to retired importer binding (2026-12-10)

A read-only settings check of the known retired Rusty Workers found one additional historical KV binding:

- `rustybollocks-moltbook-agent-rebuilt-staging` (previously tagged `retired-not-live`) has a KV binding named `V3_LEGACY_IMPORT` to namespace `433118cd75804ba290d6411138a418fd`.
- The old `rustybollocks-moltbook-agent` has D1 only, no KV binding.
- `rustybollocks-moltbook-agent-rebuilt-recovery-staging` has no KV or D1 binding in its current settings.
- `rustybollocks-ai-agent-candidate-test` has D1 only.

Together with the earlier finding that the current live Worker has no KV binding and isolated v86 has only its test KV namespace, the retired V3 legacy importer is now a plausible source of the KV put quota email. This is **not yet proven**: no KV usage counters or producer logs have been attributed to namespace `433118cd75804ba290d6411138a418fd`. The namespace and Worker remain untouched. The next safe step is to inspect read-only KV usage/analytics for that exact namespace and its retired Worker activity, not to delete or alter it.


## Isolated v86 archive expanded to core departments (2026-12-10, 13:15 UTC)

The deployed isolated v86 archive now contains **14 of 53 module sections**, approximately 432,000 characters. In addition to the previously listed core runtime files, the archive now includes the AI writing service, D1 research repository, Moltbook research sources, research cycle and Moltbook verification handler. All 14 archived files were fetched back from GitHub and verified against their recorded character lengths and FNV-1a checksums. Updated manifest commit on `rusty-source-clean-review`: `bcd2198ed0626fc43a3e6d236487032d155e7c72`.

This is enough to preserve most high-value runtime/department modules for comparison, but 39 module sections remain unarchived. Keep the source-recovery gate open; no candidate build is reproducible yet. Continue to use only Cloudflare for deployed runtime inspection and GitHub for source/evidence work. No Vercel workspace is being used.


## Isolated v86 archive progress — 33/53 modules (2026-12-10)

Continued recovery from the deployed Cloudflare v86 bundle added three research modules to the GitHub archive branch `rusty-source-clean-review`:

- `src/research/d1-community-action-budget.js` (7,409 characters; commit `ba67fe168ae69f6217408d3ea33ce802f0ec854d`)
- `src/research/d1-research-repository.js` (6,881 characters; committed and confirmed present after the GitHub API returned an ambiguous 422 response)
- `src/research/rss-reader.js` (7,193 characters; commit `08d680857f026ab05a28b156be47367eaccd555e`)

The archive manifest now records 33 of 53 module sections. The attempted extraction of `src/content/moltbook-comment-draft.js` did not return a usable response and was not committed. The complete archive remains incomplete and cannot yet be used to reproduce or deploy v86.

The KV investigation now points to the retired `rustybollocks-moltbook-agent-rebuilt-staging` legacy importer as one plausible source because it alone among the sampled retired Rusty Workers has the `V3_LEGACY_IMPORT` KV namespace binding. This is still unproven without namespace-level usage attribution. Current live Rusty has no KV binding. Do not change or delete the legacy namespace until usage evidence is confirmed.


## Isolated v86 source recovery extended to 38/53 (2026-12-10)

Five further deployed bundle modules were recovered directly from Cloudflare and committed to `rusty-source-clean-review`: `src/content/idea-bank.js`, `src/content/moltbook-comment-draft.js`, `src/domain/resource-ledger.js`, `src/content/inspiration-context.js`, and `src/content/moltbook-performance-guidance.js`. The archive README lists exact file paths, lengths and commit references. This raises the recovered total to 38 of 53 modules. The remaining 15 modules include the largest runtime and content components, so source/build reconciliation is not complete.

The recovered files are deployed bundler module sections. They preserve the code currently in Cloudflare but may differ from original authored source due to bundling/transforms. They are not yet a buildable source tree. Do not deploy them or assume that the candidate branch is equivalent to deployed v86.


## KV quota investigation: current live Rusty ruled out; retired test runners are candidates (2026-12-10)

A read-only inventory of all 52 Workers whose names begin with Rusty found KV bindings on 15 Workers total. The current live Worker has **no KV binding**. The isolated test Worker has only `TEST_KV`. The remaining 13 KV-bound Workers are tagged `retired-not-live` and have no Cron triggers in their current settings. This is a much stronger explanation for the quota email being associated with historical test infrastructure rather than the active Moltbook-connected Rusty, although it does not by itself prove which namespace exhausted the daily quota.

The strongest code-level write candidates among those retired test Workers are:

- `rusty-readback-real-do-test`: `READBACK_KV` namespace `9af3cd59529b40dba407e5fab52e8dac`; deployed bundle contains 15 explicit `READBACK_KV.put` call sites and 26 `READBACK_KV.get` call sites.
- `rusty-ai-recovery-real-do-test`: shared `RESULTS` namespace `4fa324e302644d85951ca60da3a4ea52` and `MEMORY` namespace `3cf238dba90a4552a7ac352b1dadd5b5`; deployed bundle contains 2 `RESULTS.put` and 6 `MEMORY.put` call sites.
- `rusty-ai-caller-regression-runner-20261127`, `rusty-ai-failure-orchestrator-20261127`, `rusty-ai-recovery-missing-record-runner-20261127`, `rusty-ai-recovery-review-check-20261127`, `rusty-ai-test-caller-a-20261127`, `rusty-v126-isolation-runner-20261128`, and `rusty-v133-full-suite-runner-20261128` also contain explicit `RESULTS.put` call sites against shared namespace `4fa324e302644d85951ca60da3a4ea52`.
- `rusty-regression-harness-20261123`, `rusty-rollback-compat-test-20261128`, and `rusty-rollback-lab-20261128` contain `MEMORY.put` call sites in retired test code.
- The retired `rustybollocks-moltbook-agent-rebuilt-staging` V3 legacy importer has the `V3_LEGACY_IMPORT` KV binding but its deployed bundle has no `put` call sites; it uses `V3_LEGACY_IMPORT.get` only. It has no Cron trigger. It is therefore not the strongest put-quota candidate.

A seven-day Workers Observability query for five of the larger retired test workers showed historical request activity on 3–6 December and no aggregated events in the later 7–10 December intervals. The raw events included read-only audit requests to `rusty-ai-recovery-real-do-test`, which returned safe refusal/500 responses when live read-only bindings were unavailable; this confirms that at least some old test endpoints were publicly reachable and being requested during that earlier period. It does not prove KV puts were executed or that those requests caused the quota email.

**Conclusion:** stop treating the current live Rusty Worker as the KV writer; its binding inventory rules that out. The likely origin is one or more historical test runners using shared KV result/memory namespaces, with `rusty-readback-real-do-test` and the AI regression/recovery runners the first candidates to attribute. No Worker was disabled, no KV namespace was altered, and no data was deleted. Next safe action is namespace-specific usage attribution from Cloudflare billing/analytics or the exact quota email's namespace reference; then, if confirmed, disable or retire the offending test writer through a controlled change. Do not touch the live Worker as a supposed KV fix.


## Live v58 production-baseline archive (2026-12-10, 13:20 UTC)

The production live Worker bundle is now being recovered separately from the isolated test build. Thirteen key modules from live Worker `rusty-balls-v1-staging-readonly`, version 58 (`baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d`), have been archived in GitHub branch `rusty-source-clean-review` under `recovered/live-v58/`. The manifest is `recovered/live-v58/README.md`; it records exact deployed version, deployment ID, Cron cadence, module lengths and FNV-1a checksums. All 13 archived files were re-fetched from GitHub and verified against the extraction manifest.

The recovered live set covers the Worker entrypoint, scheduled handler, runtime factory, heartbeat engine/scheduler, D1 heartbeat runtime/repository, notification synchronizer, AI writing service, verification handler, D1 research repository, Moltbook research sources and research cycle. The remaining 40 of 53 module sections still need recovery.

Six selected source files on the GitHub candidate branch were compared with the corresponding live-v58 archived bundle sections. None are byte-identical. This is expected to include bundler transformation differences, so byte mismatch alone is not evidence of a functional mismatch; semantic comparisons must use the recovered code and known configuration values. The earlier source-to-source comparison still identifies 18 of 53 modules needing reconciliation in the offline candidate. Do not deploy the candidate based on byte hashes or test results alone.

The live-v58 archive is the current production baseline evidence. The isolated-v86 archive remains a separate test artifact with its fixture-only entrypoint. Keep the two recovery trees distinct and do not deploy either archive file directly. No live Worker or D1 changes were made.


### Archive inventory correction (2026-12-10)

The two previously pending deployed modules `src/content/idea-bank.js` and `src/content/moltbook-comment-draft.js` were recovered successfully after retrying with smaller extraction chunks. The isolated v86 GitHub evidence archive is now **40 of 53 modules**, not 38. The README on `rusty-source-clean-review` has been corrected. The 13 remaining module sections still include several large runtime and content files, so this remains a partial archive, not a deployable build.


## Live v58 deployed-module recovery complete (2026-12-10, 13:30 UTC)

**The complete 53-module section set from live production Worker v58 is now archived in GitHub.** The production Worker is `rusty-balls-v1-staging-readonly`, version `baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d`. All 53 module sections were extracted from Cloudflare's read-only content endpoint and saved under `recovered/live-v58/` on branch `rusty-source-clean-review`. Total extracted module text: 719,931 characters.

Manifest: `recovered/live-v58/MODULE-MANIFEST.json`; overview: `recovered/live-v58/README.md`. The archive was then re-fetched file-by-file from GitHub in three batches: **53/53 files passed length and FNV-1a checksum checks; zero mismatches**. This preserves every module section from the deployed bundle. The archive remains bundler-transformed output, not original source files, complete deployment payload, or a reproducible build. Do not deploy archive files directly.

This is the production baseline recovery milestone. The remaining engineering work is semantic reconciliation of these 53 deployed modules against the GitHub candidate source, restoring missing changes and preserving intentional improvements, then validating with GitHub Actions. The isolated v86 archive remains separate and currently contains 14/53 modules; no need to confuse its fixture-only wrapper with live production entrypoint.

No Cloudflare Worker, Cron schedule, live D1, KV, secret, or public-action setting was modified. Live operation mode remains `off` until its existing expiry at 00:00 UTC on 11 December; next official slot remains 00:15 UTC.


## Version-filtered CPU telemetry refresh (2026-12-10, 13:30 UTC)

A fresh Cloudflare Workers Observability query was run over the preceding 24 hours against the cloudflare-workers dataset, then filtered by exact Worker service name and exact deployed script-version ID. This corrects the earlier broad-window aggregate, which mixed older deployments with the current versions and must not be used as the current-version CPU summary.

**Live Rusty — version 58** (baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d): seven scheduled invocations since deployment, CPU **10, 14, 5, 11, 10, 10, 10 ms**. Mean **10.0 ms**, median **10 ms**, maximum **14 ms**. All seven corresponding scheduler logs show action=stay-off, ran=false, and zero public writes. This is still idle/off-path evidence, not active-workload CPU.

**Isolated Rusty — version 86** (99215a3d-8b91-4080-9688-57a240168eb7): seven scheduled invocations, CPU **5, 8, 7, 6, 19, 7, 8 ms**. Mean **8.57 ms**, median **7 ms**, maximum **19 ms**. The 19 ms outlier occurred at 11:15:09 UTC; the six other samples were 5–8 ms. This is the isolated fixture/test runtime, not a production-equivalent Moltbook workload.

**Important correction to prior telemetry:** an earlier aggregate grouped all events for the Worker name over 24 hours and reported averages/maxima in the 100–500 ms range. The raw event inspection shows those rows came from older deployed versions (including versions before the current v58/v86), and the same query also mixed an earlier */15 * * * * schedule. Those historical aggregate values are not attributable to current versions. Use exact version-filtered raw scheduled events for current CPU decisions.

**CPU gate:** not passed. Current live v58 has two of seven idle invocations above 10 ms (11 and 14 ms); isolated v86 has one of seven above 10 ms (19 ms). No active live-workload CPU sample exists because the live operation-mode marker is still off and every current v58 scheduled run reports stay-off. No configuration, D1 state, deployment or public action was changed during this telemetry refresh.

**Next:** inspect the exact trace for the isolated 19 ms v86 run; continue version-filtered sampling; verify live natural heartbeat after the scheduled off-marker expiry; only then measure active live CPU. Keep the CPU preflight candidate offline until its source and deployed-wrapper provenance are reconciled.


## Isolated v86 19 ms trace re-check (2026-12-10, 13:32 UTC)

The exact 11:15:07 UTC scheduled invocation was re-queried by trace ID c3eeffeafeb81b27c1516c91b5093de8. It is confirmed as version 86, outcome ok, CPU 19 ms, wall time 1,527 ms, with eight spans total (one scheduled root plus seven D1 spans). The D1 spans comprise five SELECTs, one UPDATE to the operation_mode singleton, and one INSERT ... ON CONFLICT DO NOTHING for a heartbeat_event. Individual D1 SQL durations were approximately 0.12–1.64 ms; the combined SQL execution time is far below the 19 ms CPU total. Therefore D1 SQL duration alone does not explain the CPU outlier. The trace does not expose scheduler-step JS CPU attribution, so the precise cause remains unknown. No test DB write was initiated by this inspection; the INSERT/UPDATE were recorded historical operations within the already completed invocation.

Next diagnostic: compare a new isolated scheduled trace with the same v86 code and no state transition against a trace with operation-mode transition, and instrument step boundaries in a future isolated-only build once source provenance is reconciled. Do not change live production or promote the current candidate based on this trace alone.


## Live D1 state re-check and offline workspace recovery blocker (2026-12-10, 13:35 UTC)

A read-only query of the live D1 database confirms the latest saved live heartbeat is `rusty-normal-20261210034500000`, started 03:45:48 UTC and stopped 03:46:00 UTC with status `allowance-exhausted`. Its report shows `aiVerificationChecks` used 662.766 against workingLimit 540, status exhausted; other major AI buckets remained available, including aiNeurons with 5,706.37 remaining and notification replies with 1,373.13 remaining. The report therefore directly supports the resource-specific exhaustion issue: verification exhausted while other budgets were available. At 03:46 Rusty checked notifications and saw 19 items, but the report confirms zero public actions confirmed and zero posts/comments/replies/follows confirmed. Do not describe this as the live Worker being stopped by a manually-set off marker; the saved heartbeat evidence identifies allowance-exhausted as the stop reason. No heartbeat report newer than 03:45 is present in the queried report set at this check; five post slots remain queued for later local-time slots. No D1 writes were performed.

Offline workspace recovery: the original Vercel sandbox session `sbx_G716KPnAkbOGMUTp8hLqjRj3KIC1` timed out. Its latest automatic snapshot exists (`snap_h18q7tARW0rtSuhAoTihFTDlnMVy`), but restoring it failed with HTTP 402 because the Vercel Hobby plan exceeded snapshot storage quota. File reads from the stopped session return HTTP 410. No snapshots were deleted and no billing/plan settings changed. GitHub `rusty-engineering-record` is documentation-only and does not contain the executable offline source. Offline candidate source and the 679-test run therefore remain un-recoverable from this session until the owner resolves snapshot storage or supplies/reconnects the source repository. Do not claim the offline CPU-preflight code is currently available to edit or deploy.


## Source recovery and GitHub migration — 2026-12-10 (supersedes earlier recovery blocker)

The persistent Vercel Drive `rusty-final-v1-source-20261207-a` was located and mounted read-only. It contains the complete source workspace; the earlier assumption that the source was unavailable because the sandbox snapshot omitted `/workspace` was incorrect. The complete tree is on local branch `rusty-cpu-preflight`, commit `f858376`, with 57 source files and 67 test files. The working tree was clean.

A fresh `npm test` run against that complete tree passed **687 tests, 0 failures, 0 skipped**. This is the authoritative current offline source-suite result. The earlier 647/669 result came from an incomplete reconstruction that combined the current bundle source map with an older archive-check test tree; it is superseded and must not be used as the current status.

The two previously local-only commits were published to GitHub. The verified branch is [`rusty-cpu-preflight-20261210`](https://github.com/neillwilliammartin-web/rusty-engineering-record/tree/rusty-cpu-preflight-20261210), head `f85837601b12dba7974d06efb38a649e7a0c837c`. It includes the current source, tests, and the two commits: `ce576c2` (live v58 reconciliation / allowance-hold isolation) and `f858376` (D1 preflight for off-mode Cron). The branch is for review; it has not been merged into main or deployed.

Two Wrangler dry-run builds succeeded:
- Production config: 725.48 KiB upload (176.03 KiB gzip), with live D1 and AI bindings, live agent identity, live mode false, and public actions true. This was a dry-run only. It is not deployment approval; the live Cron/config reconciliation remains a release gate.
- Isolated test config: 708.27 KiB upload (172.42 KiB gzip), with isolated D1 and TEST_KV bindings, zero-UUID test identity, and public actions false. This was a dry-run only.

No Cloudflare Worker, D1 database, KV namespace, secret, route, schedule, or public Moltbook action was changed. The live operation-mode state was not reset. The 687 offline tests do not close the outstanding real CPU, full-day AI-usage, 24-hour integrated-runtime, retired-verification, public-action, or writing-route evidence gates.

**Hosting direction:** GitHub is now the source-control/review home; Cloudflare Workers and D1 remain the runtime/state platform. Vercel was used temporarily to recover and publish the existing source. Retire Vercel only after the GitHub branch and Cloudflare deployment workflow are independently verified end to end.


## Wrangler schedule reconciliation follow-up — 2026-12-10

The candidate config mismatch identified earlier has now been corrected on the GitHub review branch `rusty-cpu-preflight-20261210`:

- `wrangler.production-live.jsonc` now declares the deployed live cadence `15,45 * * * *` instead of `*/15 * * * *`.
- `wrangler.isolated-test.jsonc` now explicitly declares the same two-per-hour Cron cadence, while retaining isolated D1, TEST_KV, the zero-UUID test identity, and `RUSTY_PUBLIC_ACTIONS_ENABLED=false`.
- `tests/worker/deployment-config.test.js` now checks the live cadence and asserts the isolated config remains isolated and public actions stay disabled.
- Updated full suite: **688 passed, 0 failed, 0 skipped**; `git diff --check` passed.
- Both production and isolated Wrangler dry-run builds succeeded again after the change.

This closes the Cron-expression mismatch in the candidate configs only. The production config still points to the live D1 and has public actions enabled; it is not a safe isolated deployment target. No deployment was run and no live Cloudflare setting changed. The isolated config remains the only candidate target for safe validation, subject to source/wrapper review and the CPU/allowance gates.


## GitHub Actions migration path — 2026-12-10

A Vercel-independent isolated deployment workflow has been added to the review branch at `.github/workflows/deploy-isolated.yml`. It is manual-only, restricted to branch `rusty-cpu-preflight-20261210`, requires the exact confirmation input `DEPLOY-ISOLATED`, runs `npm ci`, all tests and a Wrangler dry-run, and then deploys only `wrangler.isolated-test.jsonc`. It cannot deploy the live Worker.

The workflow requires the GitHub Actions secret `CLOUDFLARE_API_TOKEN`. No token has been generated or stored by ChatGPT, and the workflow has not been triggered. The owner must add a suitably scoped Cloudflare token before the workflow can run. No live deployment or Cloudflare setting change has occurred.

The workflow file is also present on `main` because GitHub requires a `workflow_dispatch` workflow to exist on the default branch. Its job guard still restricts execution to the source review branch and the exact confirmation input; there are no automatic push/PR deployment triggers. It remains blocked until the owner adds the `CLOUDFLARE_API_TOKEN` Actions secret.


## Final migration checkpoint — 2026-12-10

Final GitHub review branch pointer: `rusty-cpu-preflight-20261210` at `e5c13a302a9d43ff9811d48a387d45262af0930a` (source/config code commit `809c432`, plus recovery and workflow documentation). The branch contains the current source, tests, corrected Wrangler configs, recovery evidence, and the manual isolated-only workflow. The workflow is also on `main` so GitHub exposes its manual trigger; it remains guarded to the review branch and exact confirmation string.

The temporary Vercel recovery sandboxes have been stopped to release compute. The persistent source drive and recovery snapshots were preserved; none were deleted. Vercel is no longer needed for ordinary Rusty source editing or future deployment orchestration. GitHub Actions + Cloudflare is the intended path, pending the owner adding `CLOUDFLARE_API_TOKEN` and a successful isolated workflow run.


## GitHub CI proof — 2026-12-10 14:44 UTC

The recovered source has now been integrated onto a normal mainline-based draft PR: [PR #1 — Integrate recovered Rusty source for review](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1). This avoids the unrelated Git histories between the original source branch and engineering-record `main`. The PR is **draft and unmerged**; no production release is implied.

A GitHub Actions CI run completed successfully on the PR merge ref:
- Run: [48571447552](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48571447552)
- `npm ci`: passed; 0 npm audit vulnerabilities reported.
- Full test suite: **688 passed, 0 failed, 0 skipped**.
- Production Wrangler dry-run: passed; 725.48 KiB upload (176.03 KiB gzip); bindings shown include the live D1 and AI and `RUSTY_PUBLIC_ACTIONS_ENABLED=true`. Dry-run exited without deploying.
- Isolated Wrangler dry-run: passed; 708.27 KiB upload (172.42 KiB gzip); bindings shown include isolated D1, TEST_KV, zero-UUID test identity and `RUSTY_PUBLIC_ACTIONS_ENABLED=false`. Dry-run exited without deploying.
- GitHub Actions job completed with conclusion `success`.

The isolated deployment workflow remains manual-only and has now been updated to require branch `rusty-source-integrated-20261210` plus the exact `DEPLOY-ISOLATED` input. It deploys only `wrangler.isolated-test.jsonc`; no automatic deployment trigger exists. It still requires the owner to add the `CLOUDFLARE_API_TOKEN` Actions secret.

No Cloudflare Worker deployment, D1/KV write, secret change, or Moltbook public action occurred. The live Worker remains untouched. The 688 CI tests and dry-runs do not close the real CPU, full-day AI usage, integrated 24-hour runtime, retired verification, public-action or writing-route evidence gates.


## Isolated scheduled-handler fix and latest CI — 2026-12-10 14:49 UTC

The isolated candidate initially lacked a scheduled export despite declaring a Cron trigger. This was corrected before deployment: `src/worker/isolated-test-entry.js` now exports `scheduled`, delegates to the shared scheduled handler, and applies the D1-only off-mode preflight before creating the isolated runtime. Its runtime uses the fake AI adapter, outbound-fetch blocker, isolated D1/TEST_KV and public-actions=false.

A new regression test executes the isolated scheduled entrypoint against a future off-mode D1 marker and verifies `stay-off`, zero runtime steps and zero public writes.

Latest CI: [run 48572339753](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48572339753) completed successfully:
- **689 tests passed, 0 failed, 0 skipped**.
- Production dry-run passed (725.48 KiB / 176.03 KiB gzip).
- Isolated dry-run passed (733.62 KiB / 178.09 KiB gzip), showing isolated D1, TEST_KV and public-actions=false.
- No Worker deployment or live D1/KV mutation occurred.

Draft PR [#1](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1) is now mergeable but remains intentionally unmerged. The isolated deployment workflow is manual-only, restricted to `rusty-source-integrated-20261210` and `DEPLOY-ISOLATED`; it requires the owner to add `CLOUDFLARE_API_TOKEN`. Actual scheduled CPU performance remains unproven until the isolated candidate is deployed and measured.


## Isolated scheduled preflight correction and latest CI — 2026-12-10 14:50 UTC

Code review found the isolated test entrypoint did not previously export a scheduled handler. This is now corrected on `rusty-source-integrated-20261210`: it wires `createWorker({ createRuntime: testRuntime, preflight: readOperationModePreflight })` and exports `scheduled` to the isolated Worker. The runtime factory retains a blocked outbound-fetch adapter and test-only identity; the isolated Wrangler config retains isolated D1 + TEST_KV and `RUSTY_PUBLIC_ACTIONS_ENABLED=false`.

A regression test calls the scheduled entrypoint with a D1 fixture containing an unexpired off-mode marker and proves the preflight returns `stay-off`, `preflight=true`, zero runtime steps and zero public writes. It also verifies the exact D1-only SELECT. This is a deterministic unit proof, not a Cloudflare CPU measurement.

Latest GitHub CI run [48572357202](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48572357202) passed on commit `3a0b440e3bec3693c47186e774c64bd7bcc179db`: **689 tests passed, 0 failed, 0 skipped**, `npm ci` reported zero vulnerabilities, production dry-run succeeded (725.48 KiB / 176.03 KiB gzip), and isolated dry-run succeeded (733.62 KiB / 178.09 KiB gzip). Logs confirm production config binds live D1 and public actions true, while isolated config binds isolated D1 + TEST_KV and public actions false. Both builds exited in dry-run mode; no deploy.

Read-only Cloudflare checks at approximately 14:50 UTC confirm no new Worker deployments: live remains version `baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d` (deployment 09:47:58Z), isolated remains version `99215a3d-8b91-4080-9688-57a240168eb7` (deployment 09:58:52Z). Exact-version observability query found no scheduled invocation events for either version between 13:30 and 14:55 UTC. Live D1's latest heartbeat remains the 03:45 UTC `allowance-exhausted` record. Thus actual scheduled CPU and resumed live heartbeats remain unproven; do not infer that the preflight is deployed.

The isolated deployment is still blocked by the owner-supplied GitHub Actions secret `CLOUDFLARE_API_TOKEN` and manual `DEPLOY-ISOLATED` workflow dispatch. No secret was accessed, created or changed. No live Worker, D1/KV state or Moltbook public activity was changed.


## Isolated observability and final current-head CI — 2026-12-10 14:51 UTC

The isolated Wrangler config now enables full Cloudflare observability (logs, traces and issues; head sampling 100%, query strings redacted), matching the live monitoring configuration. A regression test asserts the isolated observability configuration so it cannot silently disappear from later releases. This is necessary to measure CPU on the first actual isolated scheduled invocations.

Current branch head: `7d0cc6c7ec679ac41134c8a4cf0f0b721a87cb01`. GitHub Actions run [48572736355](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48572736355) completed successfully on this exact head: **689 passed, 0 failed, 0 skipped**; production dry-run and isolated dry-run both passed. Logs confirm the production build is explicitly dry-run with live D1/public-actions=true, and isolated build is explicitly dry-run with isolated D1 + TEST_KV/public-actions=false. No deployment occurred.

The current draft PR remains open and unmerged. The isolated deployment workflow is manual-only, branch-guarded and deploys only the isolated config. The required owner-supplied `CLOUDFLARE_API_TOKEN` Actions secret is still a prerequisite. No production changes or public actions were performed.


## Exact deployed-version CPU telemetry refresh — 2026-12-10 14:55 UTC

Corrected the observability filter to use the actual schema field `$workers.scriptVersion.id` (not `$metadata.version`). Exact-version scheduled events are now confirmed for the deployed Worker versions over the latest 24-hour window ending 14:53:57 UTC.

**Isolated deployed Worker v86** — `rusty-isolated-test-worker-20261209`, version `99215a3d-8b91-4080-9688-57a240168eb7`:
- 10 scheduled invocations, all outcome `ok`.
- CPU ms: 7, 9, 6, 5, 8, 7, 6, 19, 7, 8.
- Mean 8.2 ms; median 7 ms; max 19 ms; one sample above 10 ms.
- Wall time range 147–1,527 ms.
- 19 ms outlier at 11:15:09 UTC; trace `c3eeffeafeb81b27c1516c91b5093de8`. Prior trace inspection showed seven D1 spans with each SQL operation 0.12–1.64 ms; D1 SQL duration does not account for 19 ms CPU. Exact JS/runtime cause remains unproven.

**Live deployed Worker v58** — `rusty-balls-v1-staging-readonly`, version `baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d`:
- 10 scheduled invocations, all outcome `ok`.
- CPU ms: 8, 6, 8, 10, 14, 5, 11, 10, 10, 10.
- Mean 9.2 ms; median 10 ms; max 14 ms; two samples above 10 ms and four exactly 10 ms.
- The 14:45 UTC scheduler log records `action=stay-off`, `ran=false`, zero public writes. This is not active workload evidence.

These are genuine Cloudflare scheduled-event CPU measurements for the deployed versions, but **neither CPU gate passes**: isolated has a 19 ms outlier; live has 11/14 ms overruns. Isolated v86 is the existing deployed test Worker, not the latest GitHub candidate commit. The new candidate branch has passed CI/dry-run but has not been deployed; its scheduled CPU remains unmeasured.

A read-only isolated-D1 query returned heartbeat-report rows with inconsistent/future timestamps (e.g. scheduled/created time later than payload update/finish time). Do not use those D1 rows as proof of new runtime heartbeat execution; use Cloudflare telemetry events as the authoritative invocation evidence.

Current GitHub source branch head `159bba96660578d82230dc21dd955cd17083ffc1` has two successful CI runs, including [48573474156](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48573474156): **690 passed, 0 failed, 0 skipped**, production dry-run and isolated dry-run passed. A second run on the same head also completed successfully. PR #1 remains draft and unmerged.

No Worker deployment, D1/KV write, secret change or Moltbook action was performed during this refresh.


## Cron replay ID and isolated observability fixes — 2026-12-10 14:54 UTC

Read-only inspection of isolated D1 showed its operation mode is `paused` after a recorded `heartbeat event ID conflict`. The scheduled handler previously derived worker-run IDs only from the Cron `scheduledTime`; a repeated delivery of the same scheduled event could reuse event IDs with changed event payloads. The candidate now adds a per-execution UUID to each worker-run ID while retaining scheduled time and step number. A regression test calls the same controller twice and verifies distinct IDs. This addresses the plausible collision mechanism; the exact historical conflicting payload is not proven.

The isolated Wrangler config now explicitly keeps observability, invocation logs, traces and issues enabled, and redacts query strings. The isolated scheduled entrypoint and D1 off-mode preflight are also wired.

Latest CI: [run 48573474156](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48573474156) passed:
- **690 tests passed, 0 failed, 0 skipped**.
- Production dry-run: 725.54 KiB / 176.05 KiB gzip.
- Isolated dry-run: 733.68 KiB / 178.11 KiB gzip.
- Isolated D1/TEST_KV and public-actions=false confirmed.

Draft PR #1 remains unmerged and mergeable. The isolated D1 paused state was not changed. No Worker deployment or live D1/KV write occurred. Actual scheduled CPU performance still requires the isolated deployment and version-filtered telemetry.


## Final branch and PR pointer — 2026-12-10 14:55 UTC

The source review branch is `rusty-source-integrated-20261210`, current head `72bd7d80edf4ddfadde8001a6523d3b5162cb84d`. Draft PR #1 is open, mergeable and unmerged. The latest code/test CI commit `159bba96660578d82230dc21dd955cd17083ffc1` passed run 48573474156 (690/690 tests plus both dry-runs); commits after that CI run only update review/status documentation.

The manual isolated deployment workflow is available from the default branch and guarded to this source branch plus the exact `DEPLOY-ISOLATED` confirmation. The remaining owner action is to add the scoped `CLOUDFLARE_API_TOKEN` GitHub Actions secret. No deployment has been triggered.


## CPU phase instrumentation added; latest CI — 2026-12-10 14:57 UTC

Added isolated-only scheduled phase timing to the candidate entrypoint. Each invocation now emits one structured log with durations for:
- D1 operation-mode preflight;
- isolated runtime construction;
- each scheduled heartbeat step.

The timings are collected per scheduled invocation and emitted together through the existing scheduler completion log, avoiding a separate log write for every phase. A deterministic test injects a small fake runtime and proves all three timing phases are emitted in order with finite non-negative durations.

Current source branch head: `328070e8060555ec84acbdf9a8d2e4e71c73140b`. GitHub Actions run [48573953477](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48573953477) passed: **691 tests passed, 0 failed, 0 skipped**; production and isolated Wrangler dry-runs passed. The isolated build size is 735.39 KiB (178.43 KiB gzip). The dry-run output confirms isolated D1 + TEST_KV and public actions false. Production dry-run still shows live D1/public-actions=true, but exits in dry-run mode; it did not deploy.

Latest real Cloudflare scheduled CPU evidence remains:
- Existing deployed isolated v86: mean 8.2 ms, median 7 ms, max 19 ms, one of ten over 10 ms.
- Live v58: mean 9.2 ms, median 10 ms, max 14 ms, two of ten over 10 ms. Its scheduled logs are stay-off with zero public writes.
The instrumented source is not deployed yet, so it has no CPU measurements. The 19 ms cause remains unknown; next isolated deployment should make phase timings available.

No Cloudflare deployment, D1/KV write, secret change or Moltbook action was performed. PR #1 remains draft and unmerged.


## Isolated validation deployment and no-send reporting — 2026-12-10 20:09 UTC

**GitHub-to-Cloudflare deployment path**
- GitHub Actions run [48635598327](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48635598327) completed successfully. Its job steps confirm that the full test step, isolated Wrangler dry-run, and **Deploy isolated Worker only** step all completed successfully.
- Read-only Cloudflare deployment inventory confirms the isolated Worker now runs version `de069389-a874-4cf7-bbe3-35d80a35e4e0`, deployed at 20:04:48.910 UTC.
- The live Worker was not changed: it remains version `baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d`, with Cron `15,45 * * * *`, live D1 and public actions enabled. No live deployment or setting change occurred.

**Isolation readback**
- The isolated Worker is bound to its separate D1 database `beef045c-1d5a-416d-b76b-0468a1065167` and separate test KV namespace `f5d978ef948d4d09a92e8ef26c6a4c34`.
- It uses the zero-UUID test identity, `RUSTY_PUBLIC_ACTIONS_ENABLED=false`, `RUSTY_ISOLATED_NO_NETWORK=true`, and the two-per-hour Cron `15,45 * * * *`.
- Cloudflare observability, invocation logs and traces remain enabled with query-string redaction.
- These settings provide strong configuration evidence of isolation. They do not, by themselves, prove that every diagnostic counter is labelled correctly.

**Latest-version telemetry**
- A read-only exact-version query for isolated version `de069389-a874-4cf7-bbe3-35d80a35e4e0` from 19:00 to 20:09 UTC found two HTTP fetch events: `/self-test` at 16 ms CPU and `/health` at 1 ms CPU. Both returned successfully.
- No scheduled invocation of this new version was present in that query window. Therefore these HTTP measurements are not Cron CPU evidence. The first post-deployment scheduled invocation must be measured separately.
- The deployed bundle contains the no-send branch: when the public-action transport is disabled, it records `public-actions-disabled-before-network`, avoids public readback and classifies the action as not visible rather than uncertain.
- The isolated `/self-test` route also deliberately calls the platform submit adapter to prove that the disabled-action guard rejects it. That is a blocked test attempt, not evidence of a network request or public Moltbook write. The previous diagnostic's “one public write” counter may therefore have been counting an attempted/blocked call; the counter's corrected display still needs to be verified with a fresh, safe report. Do not label it a confirmed public write.
- The 137 ms CPU observation from the earlier 19:45 diagnostic remains a valid finding for that earlier candidate/version and is not superseded by the two HTTP measurements above. The new version's scheduled CPU remains unmeasured.

**Next checks**
1. Read the next natural isolated Cron event for version `de069389-a874-4cf7-bbe3-35d80a35e4e0`; capture exact CPU, phase timings, outcome and any D1 spans.
2. Verify the public-write counter after the no-send reporting fix using the existing safe diagnostics only; confirm outbound non-GET attempts remain blocked and no Moltbook write occurred.
3. Continue reducing CPU without weakening isolation or changing the live Worker.
4. Keep the live Worker, live D1, schedule, secrets and Moltbook activity untouched. No production promotion is authorised by this checkpoint.

**Status remains IN PROGRESS — NOT READY FOR LIVE DEPLOYMENT.**


## Public-write counter root-cause audit — 2026-12-10 20:15 UTC

A deeper inspection of the **deployed isolated Worker bundle** found the remaining counter defect. The main heartbeat engine already treats both `not-sent` and `disabled` as not attempted. However, the separate community-action executor still used:

```js
const attempted = transportOutcome !== 'not-sent' || resolution.state === 'visible';
```

That expression incorrectly treats `disabled` as an attempt, so a guarded submit call can still be reported as one public write even though the public-action adapter rejects it before network access. This explains the earlier one-write diagnostic without establishing that anything was posted to Moltbook.

**Fix staged on the draft source-review branch only**
- Updated `src/application/community-action-executor.js` so a known `disabled` transport skips public readback and is counted as zero attempted/public writes.
- Added `tests/application/community-action-executor-disabled.test.js`, asserting disabled submit is not sent, no readback is attempted, the reservation is released, and `publicWrites=0`.
- Source commit: `6c9e531924fe0aa07898cb9e4ad293cf41f9c12e`.
- Regression-test commit / current PR #1 head: `061f8a1ee00e9637b8a671a80166601aae227f60`.
- PR #1 remains draft and unmerged. No CI run for this new head was returned by GitHub Actions at the time of this note; the new test is **not yet verified as passing**.
- The fix has **not** been deployed to Cloudflare. The currently deployed isolated bundle still contains the old counter expression. Live Rusty remains untouched.

**Next gate:** obtain a successful full `npm test` run on PR #1's current head, rebuild and deploy only the isolated Worker, then verify the next natural Cron and the same safe diagnostic show `publicWrites=0`. Do not promote to live until this is proven and the other release gates are closed.


## Post-deployment Cron delivery check — 2026-12-10 20:15:36 UTC

A second exact-version Cloudflare telemetry query was run after the 20:15 UTC scheduled boundary. It still returns only the two earlier HTTP fetch events (`/health` 1 ms and `/self-test` 16 ms); **no scheduled event is yet recorded** for isolated version `de069389-a874-4cf7-bbe3-35d80a35e4e0`.

The Worker schedule API still reports Cron `15,45 * * * *`, so the configured schedule exists, but the expected 20:15 invocation is not evidenced in telemetry. This is a separate blocker: investigate Cron delivery/observability before interpreting any absence of CPU records as a pass. No manual heartbeat or synthetic scheduled event was triggered. The next natural boundary is 20:45 UTC.

The disabled-action counter fix remains staged on draft PR #1 only; it has not been validated by CI or deployed. Do not deploy it until the full test suite passes. Live Rusty remains unchanged.


## Corrected disabled-action handling passes CI; first active isolated CPU measurement — 2026-12-10 20:19 UTC

**Regression fix**
- The first new CI run exposed a mismatch: the isolated runtime's public-action guard throws `code=PUBLIC_ACTIONS_DISABLED` and `notSent=true`. The test initially omitted the real `notSent` marker, and the executor did not map the explicit disabled code to the domain's `disabled` transport state.
- Corrected the executor to classify `PUBLIC_ACTIONS_DISABLED` as `disabled`, retain the no-send classification, skip readback after that known no-send, and count zero attempted public writes.
- Corrected the regression test to model the actual runtime error contract.
- Current PR head: `c5ae9080b750135598d4ecc743a20cba3131d901`.
- GitHub Actions PR run [48638194811](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48638194811) passed: **706 tests, 0 failures**, production Wrangler dry-run passed (727.86 KiB / 176.57 KiB gzip), isolated Wrangler dry-run passed (742.38 KiB / 179.76 KiB gzip).
- No deployment of this fix yet. It remains on the draft review branch.

**Cron delivery and first normal-mode scheduled measurement**
- The apparent missing Cron was a timing issue: the query was made before the 20:15 Cron event had arrived in telemetry. A later all-version query confirmed the natural scheduled event at 20:16:01.888 UTC for the expected 20:15 schedule.
- Exact isolated version: `de069389-a874-4cf7-bbe3-35d80a35e4e0`.
- Cloudflare recorded scheduled outcome `ok`, CPU **104 ms**, wall time **9,062 ms**, one scheduled step, and **publicWrites=0**.
- Structured step report: operation mode `normal`, action `start-normal-heartbeat`, status `completed-with-holds`, one step; phase durations: operation-mode preflight 134 ms, runtime creation 0 ms, scheduled step 8,904 ms.
- Trace summary: 68 spans, 9,102 ms trace duration, no trace errors. The detailed span-level CPU breakdown has not yet been obtained.
- This is the first real normal-mode scheduled measurement for the isolated candidate, not an off-mode preflight measurement. It is not a representative production/public workload: isolated D1 and fake AI/network blockers remain in place, and public writes stayed at zero.
- The 104 ms result is materially above the earlier off-mode 5–9 ms readings and requires investigation. Do not declare CPU compliant or release-ready. Compare against the verified applicable Cloudflare Free CPU limit and find the dominant active-step work before making further code changes.

**Next gates**
1. Inspect the scheduled trace and instrumented step timings to isolate the 104 ms CPU cost without enabling outbound network or public writes.
2. Obtain the next natural Cron sample at 20:45 UTC and compare CPU/phase timing.
3. Verify the corrected no-send counter on a newly deployed isolated version only after the current CI-passing fix is deployed; confirm `publicWrites=0`.
4. Keep draft PR #1 unmerged and keep live Worker, production D1/KV, schedule, secrets and Moltbook activity unchanged.


## CPU-limit verification: active path is above Workers Free limit — 2026-12-10

- Verified the current official Cloudflare Workers limits documentation (updated 25 November 2026): Workers Free allows **10 ms CPU per Cron Trigger invocation**. Paid allows 5 minutes by default for intervals under one hour. Source: https://developers.cloudflare.com/workers/platform/limits/
- The isolated normal-mode scheduled invocation measured **104 ms CPU**, therefore it is approximately **10.4× the documented Free per-invocation CPU limit**. Cloudflare's occasional over-limit execution flexibility is not a compliant operating strategy and must not be relied on.
- The 9,062 ms wall time is not CPU time; network and database waiting are excluded from CPU measurement.
- The trace summary showed 68 spans and no errors, but the available telemetry query did not provide per-span CPU breakdown. The Cloudflare app's deeper read path was declined by the account owner; do not retry that same protected path without the user's renewed approval.
- Static source review shows a normal-mode step can perform: London-day post-slot seeding, open/recoverable job loading, heartbeat and operation-mode persistence, profile check, notification sync, research/RSS cycle, and final resource/report snapshots. These are candidate areas, not yet proven CPU hotspots.
- Do not blindly lower the number of jobs or disable required departments. Do not treat a successful invocation as evidence that 104 ms is acceptable.
- Next engineering step is CPU profiling / phase attribution of the exact isolated scheduled path, then reduce synchronous JS work and unnecessary repeated parsing/serialization while preserving all required work. If Cloudflare's free 10 ms limit cannot support the full required workload after measured optimisation, stop and present the architecture/plan trade-off rather than silently degrading functionality or deploying it live.
- Current production/live Worker remains unchanged. The isolated candidate's 104 ms scheduled measurement was on version `de069389-a874-4cf7-bbe3-35d80a35e4e0`, with `publicWrites=0`.



## Latest candidate CI refresh — 2026-12-10 20:22 UTC

- Draft PR #1 remains open, draft and unmerged. Its current head at this check is `3f41c2bdde6ab88edffa89e0a06605ef80cbf588`.
- GitHub Actions run [48639045522](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48639045522) completed successfully on that exact head.
- Full offline suite: **706 passed, 0 failed, 0 skipped**.
- The test log includes individual safety regression cases for archived verification failure records RVF-001 through RVF-045. This demonstrates fail-closed handling coverage; it does not establish that the original redacted challenges can all be solved.
- Production Wrangler dry-run passed: 728.63 KiB / 177.23 KiB gzip.
- Isolated Wrangler dry-run passed: 743.15 KiB / 180.41 KiB gzip.
- These are test/build checks only. No deployment was triggered by this run.
- The previously measured isolated normal-mode scheduled invocation remains **104 ms CPU**, versus the documented Workers Free 10 ms per-Cron limit. No newer active-path CPU sample or CPU hotspot attribution has been verified.
- Keep the candidate unmerged and do not deploy live. The no-send classification fix is CI-verified in source but has not yet been confirmed on a newly deployed isolated version. Live Rusty remains untouched.



## Clarification: 24-hour replay evidence scope — 2026-12-10 20:23 UTC

The passing offline suite includes two different kinds of replay evidence, neither of which is a 24-hour production Cloudflare run:
- `integrated-24-hour-workload.test.js` simulates 96 scheduled wakes and all workload lanes, with fake AI usage and outbound/public actions blocked. Its scheduled-step implementation is a test harness, not the deployed Cloudflare Worker runtime.
- `actual-runtime-24-hour.test.js` exercises the D1-backed Rusty runtime across 96 simulated wake times and recreates the runtime object at each wake, but uses offline/fake AI, platform, notification and research adapters; it does not contact Moltbook or execute on Cloudflare.
- These tests provide useful offline workflow, persistence, restart, budget and recovery evidence. They do not establish live API behaviour, account-wide AI usage, or Cloudflare CPU compliance.
- The full 24-hour integrated replay on actual deployed Cloudflare infrastructure remains an open release gate. Do not describe the offline replay as a completed live 24-hour run.



## Candidate CI failure diagnosis and correction — 2026-12-10 20:27 UTC

- Candidate head `1ff6f6eb9f2ada9b8aac51498a185739dafe678c` failed full CI because `tests/worker/runtime-factory.test.js` contained invalid escaped double quotes in Unicode-mode regular expressions (`SyntaxError: Invalid regular expression`). The runtime source itself was not implicated by this failure.
- The test assertions were corrected to use literal string inclusion for escaped JSON inside the prompt. First correction removed the syntax error but exposed that the test was checking unescaped JSON; the second correction now checks the exact escaped JSON representation with `String.raw`.
- Latest candidate head: `e41f4e08096c78a7d57d7f439d5e4f8343bdf7a1`.
- GitHub Actions run [48640101319](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48640101319) completed successfully: **706 passed, 0 failed**; production dry-run passed (728.63 KiB / 177.23 KiB gzip); isolated dry-run passed (743.17 KiB / 180.42 KiB gzip).
- The isolated deployment workflow attempt [48638833494](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48638833494) stopped at its full test suite and skipped build/deploy because it ran before the test correction. Therefore it did **not** deploy the newer CPU optimisation.
- No deployment was performed by CI run 48640101319; it contains dry runs only. The latest isolated Worker remains the previously verified deployment until a separately approved isolated deployment is completed.
- PR #1 remains draft and unmerged. Live Rusty remains untouched.
- Release gates remain: active-path CPU evidence (prior 104 ms vs 10 ms Workers Free Cron limit), fresh isolated deployment and no-send verification, live/account-wide AI usage audit, and deployed-runtime 24-hour testing. Do not promote live.


## CPU static review follow-up — 2026-12-10 20:35 UTC

- Rechecked draft PR #1 metadata: still open, draft and unmerged; GitHub currently reports `mergeable=true`. This is repository mergeability only, not release approval. The release gates below remain in force.
- Reviewed the exact scheduled execution path in `src/worker/scheduled-handler.js`, `src/worker/isolated-test-entry.js`, `src/application/heartbeat-scheduler.js`, `src/persistence/d1-heartbeat-runtime.js`, `src/application/heartbeat-engine.js`, and `src/persistence/d1-heartbeat-repository.js`.
- The isolated active-path harness deliberately substitutes local profile, notification and research adapters and blocks outbound network. Its normal step still performs persistent operation-mode/heartbeat work, daily post-slot/job reconciliation, open and recoverable-held job loading, progress/event persistence, heartbeat state/lease work, and final resource snapshots.
- Static inefficiency candidates identified for measurement (not proven CPU hotspots):
  1. `listPostSlots(localDate)` currently loads up to 2,000 post-slot payloads and filters by local date in JavaScript; this is repeated by daily slot reconciliation.
  2. `getBudgetSnapshots(at)` groups D1 usage rows once, then scans the grouped rows separately for every configured budget bucket.
  3. `getAiUsageReport(at)` separately reads and iterates AI reservation rows for its purpose breakdown.
  4. Heartbeat execution includes multiple JSON payload parse/clone/serialize operations and state/report/event readbacks; D1 network/database waiting is not itself CPU time.
- These findings justify targeted profiling and bounded SQL-query review, but do not establish which item caused the measured 104 ms. No speculative source change was made and no required department/work lane was disabled.
- The isolated deployment workflow remains manual-only (`workflow_dispatch` with exact confirmation `DEPLOY-ISOLATED`) and deploys only `wrangler.isolated-test.jsonc`. No dispatch capability was available through the connected GitHub actions in this session, so no deployment was triggered or bypassed.
- Live Worker, live D1/KV, schedule, secrets and Moltbook activity remain untouched. The 104 ms active-path CPU sample remains the release blocker; next change must be supported by CPU evidence or a controlled, benchmarked optimisation followed by a fresh isolated deployment and real Cron measurement.


## Date-scoped post-slot query optimisation — 2026-12-10 20:37 UTC

- Candidate branch `rusty-source-integrated-20261210` now replaces `listPostSlots(localDate)`'s previous behaviour (load up to 2,000 post-slot payloads, parse them, then filter in JavaScript) with a date-scoped D1 query using the existing `day_utc` column and stable scheduled ordering.
- Added migration `0005_post_slot_day_index.sql` with a partial index on `(day_utc, scheduled_at, record_id)` for `record_type='post_slot'`.
- Added cross-date repository assertions, migration-index assertion, and updated both explicit SQLite migration fixtures to apply migration 0005.
- This is a bounded, semantics-preserving query optimisation based on observed code; it has not yet passed CI or been measured on Cloudflare. No CPU reduction is claimed until verified.
- Latest candidate branch head at this note: `811e19839f6b725b3d5af89ca44892ee1bdee759`. Full CI run [48641407454](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48641407454) was queued/pending at the time of this update.
- PR #1 remains draft and unmerged. GitHub now reports `mergeable=false`; branch comparison shows it has diverged from main (157 commits ahead / 49 behind). Do not merge or force-update; reconcile against current main only after the candidate checks complete and review the resulting diff.
- Clarification of CPU evidence: PR body records five real Cron samples on isolated Worker version 88 (9, 7, 5, 7, 6 ms), but all five were `stay-off`, `ran=false`, `publicWrites=0` with isolated D1 paused. These prove only the guarded off-mode path. Separately, the later normal-mode active-path sample on isolated version `de069389-a874-4cf7-bbe3-35d80a35e4e0` measured 104 ms CPU. The samples are not contradictory: they exercise different paths/versions. Active-path CPU remains unproven against the 10 ms Free Cron limit.
- No isolated deployment was triggered for migration 0005. No live Worker, live D1/KV, live schedule, secrets, or Moltbook actions were changed.


## Post-slot query optimisation CI result — 2026-12-10 20:39 UTC

- Latest candidate head `811e19839f6b725b3d5af89ca44892ee1bdee759`.
- GitHub Actions run [48641419336](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48641419336) passed on that exact head:
  - 706 tests passed, 0 failed.
  - Production Wrangler dry-run passed: 728.74 KiB / 177.23 KiB gzip.
  - Isolated Wrangler dry-run passed: 743.28 KiB / 180.43 KiB gzip.
- Run [48641407454](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48641407454) is a duplicate queued run and does not supersede the successful exact-head run.
- These results validate the new SQL query, index migration, date-isolation assertions and migration fixtures offline. They do not measure Cloudflare CPU and do not deploy anything.
- PR #1 remains draft, unmerged and currently reports mergeable=false; comparison to main is diverged (157 commits ahead / 49 behind). Reconciliation is required before merge review. No force merge/rebase performed.
- No deployment was triggered. Active-path Cloudflare CPU and fresh isolated no-send verification remain release gates; live Rusty remains untouched.


## Automated isolated deployment and migration verification — 2026-12-10 20:53 UTC

- The owner was rightly frustrated by the previous manual-only deployment process. The isolated deployment workflow now automatically runs on relevant pushes to `rusty-source-integrated-20261210`; no user-operated GitHub Actions dispatch is needed for routine isolated candidate updates.
- Workflow: [Rusty isolated validation and deploy](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48645006546), push event, commit `842c94d8ddf4b8db4c696473cbc1acdc46028ecd`.
- Result: **success**. Full offline test suite passed (706/706); isolated Wrangler dry-run passed; isolated D1 migration apply passed; explicit index verification passed; isolated Worker deployment passed.
- The first automated follow-up attempt exposed a workflow-only issue: the D1 verification step did not receive the Cloudflare API token, so deployment was skipped. The migration itself had applied successfully. The token was added to the verification step, and the subsequent workflow completed successfully. No manual action was required from the owner.
- The isolated D1 migration ledger now confirms all five migrations are recorded: `0001_research_history.sql` through `0005_post_slot_day_index.sql`. A read-only `sqlite_master` query independently confirms `idx_rusty_post_slots_day_schedule` exists.
- Latest isolated Worker: `rusty-isolated-test-worker-20261209`, version **105**, ID `492a4b43-0314-4652-8579-7621085e6414`, deployed 2026-12-10 20:53:31 UTC. Cloudflare deployment `f7b5b752-c450-407e-b9a8-6964b1931155` assigns 100% of traffic to this version.
- The deployed settings were re-read after deployment: D1 points to isolated database `beef045c-1d5a-416d-b76b-0468a1065167`; test KV points to `f5d978ef948d4d09a92e8ef26c6a4c34`; zero-UUID test identity remains configured; `RUSTY_PUBLIC_ACTIONS_ENABLED=false`; `RUSTY_ISOLATED_NO_NETWORK=true`; observability/logs/traces remain enabled with query-string redaction.
- The new D1 index is now deployed and active alongside the date-scoped query. This is a CPU optimisation hypothesis with the required database index present; **no CPU reduction is claimed yet**.
- Next measurement: the next natural Cron after deployment is the 21:15 UTC scheduled boundary. Capture exact version-105 CPU, outcome, phase timings and public-write count. The previous active normal-mode sample was 104 ms CPU versus the documented Workers Free 10 ms Cron limit; the CPU gate remains open.
- The public-write/no-send regression fix is included in the deployed candidate source. Reconfirm its safe diagnostic accounting and zero actual outbound/public writes.
- This deployment and migration affected only the isolated candidate resources. Live Rusty, live D1/KV, production schedule, production secrets and Moltbook public activity remain unchanged.
- PR #1 remains draft and unmerged. No promotion to live is authorised until the remaining CPU, AI-usage, replay, department and safety gates pass and the owner explicitly approves.



## Automated post-deployment isolation guard — 2026-12-10 20:55 UTC

- Added a post-deploy GitHub Actions verification step to the isolated-only workflow. After each candidate deployment it reads the Worker settings from Cloudflare and fails unless the D1 ID, test KV namespace, zero-UUID identity, `RUSTY_PUBLIC_ACTIONS_ENABLED=false`, and `RUSTY_ISOLATED_NO_NETWORK=true` all match the expected isolated configuration.
- The guard deliberately checks only the isolated Worker settings endpoint. It does not modify production resources.
- New automatic run [48645514351](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48645514351), commit `3bdd3910ea64db6d2fd210006935ff752b79e68a`, was queued at 20:55:41 UTC and is currently progressing through dependency installation. Await its final result before considering this additional guard proven.
- Existing verified isolated deployment remains version 105 with 100% traffic; the D1 index and migration 0005 are present.
- Next scheduled Worker Cron is 21:15 UTC. Active-path CPU measurement remains outstanding; no reduction from the 104 ms baseline is claimed.


## Version 105 isolated diagnostics and controlled normal-mode resume — 2026-12-10 20:55 UTC

- The deployed workers.dev health route returned `ok=true` and identified the isolated candidate runtime.
- The safe isolated `/self-test` passed: D1 repository read, isolated KV read, notifications/research/writing ports present, writing draft accepted and fake usage verified, public submit explicitly blocked, `publicWritesEnabled=false`, and zero injected outbound fetch calls. This is a fixture-backed candidate diagnostic, not proof of live Moltbook behaviour.
- The safe `/network-self-test` passed: public writes false, community actions unavailable, network guard enabled, 17 outbound attempts rejected before the injected fetch, zero injected fetch calls, and no errors. Profile and inbox reads were unavailable as intended under the no-network isolation flag; research reported safe source warnings.
- The `/d1-replay` route reported that today's replay marker already exists. No second replay was forced and no duplicate test records were created.
- D1 query-plan checks show:
  - The date-scoped post-slot query uses `idx_rusty_post_slots_day_schedule`.
  - The budget snapshot query uses `idx_rusty_usage_day_status`, with a temporary B-tree for grouping.
  - The AI usage report query uses `idx_rusty_usage_day_status`, with a temporary B-tree for ordering.
- Isolated operation mode was found paused after the earlier controlled 20:15 CPU run, with no active heartbeat lock and a completed-with-holds report for the prior logical heartbeat. To permit the next natural CPU measurement, that completed stale logical-heartbeat pointer was closed in the isolated D1 state using a version-checked update; operation mode is now `normal`, version 18, with no active logical heartbeat or pause marker.
- This resume affects only the isolated candidate. The deployed Worker still has `RUSTY_PUBLIC_ACTIONS_ENABLED=false` and `RUSTY_ISOLATED_NO_NETWORK=true`; no Moltbook write or outbound network is possible through the candidate's guarded runtime.
- The next natural isolated Cron boundary after version 105 deployment is 21:15 UTC. Capture exact version-105 CPU, outcome, phase timings and public-write count. Do not treat the diagnostic HTTP request timings as Cron CPU.
- The 104 ms active-path CPU result from the older version remains the previous measured reference. The CPU gate is still open until version-105 active-path telemetry is collected and repeated samples demonstrate acceptable operation.


## Automated CPU follow-up scheduled — 2026-12-10 20:56 UTC

- A one-time read-only follow-up is scheduled for 21:20 Europe/London to inspect the natural 21:15 Cron event for isolated Worker version 105.
- The task is restricted to the exact version ID `492a4b43-0314-4652-8579-7621085e6414`; it must report CPU ms, wall time, outcome, phase timings where available, and public-write count.
- The task must not trigger a Worker, write to Cloudflare, alter D1/KV, inspect or alter live Rusty, perform Moltbook actions, or retry the previously declined protected trace-access path.
- If no exact-version Cron record is available, the task must report that no measurement is available rather than infer a result.


## Automated isolated deployment guard — completed (2026-12-10 20:56 UTC)

- Workflow run [48645514351](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48645514351) completed successfully. All 10 steps passed: dependency install, full offline tests, isolated Wrangler dry-run, D1 migrations, CPU index verification, isolated deployment, and post-deployment isolation guard.
- Full offline test suite passed: **706 passed, 0 failed**.
- Cloudflare confirms isolated Worker version **106**, ID `6d68b410-89dc-4b6b-807b-7cb1c82f0def`, deployed at 2026-12-10 20:56:04 UTC. Deployment `ec8d3d91-9862-487d-8d97-19d588f79de9` assigns 100% of isolated Worker traffic to version 106.
- Read-back of deployed settings confirms isolated D1 `beef045c-1d5a-416d-b76b-0468a1065167`, isolated KV `f5d978ef948d4d09a92e8ef26c6a4c34`, zero-UUID identity, `RUSTY_PUBLIC_ACTIONS_ENABLED=false`, and `RUSTY_ISOLATED_NO_NETWORK=true`. Observability, logs and traces remain enabled with query-string redaction.
- Routine validation/deployment does **not** need to wait for the 15-minute Cron schedule. Candidate pushes trigger the isolated CI/deploy workflow immediately. Cron is only the scheduled Worker runtime heartbeat; an actual scheduled-workload CPU sample still requires either the next Cron or an explicitly safe on-demand invocation that exercises the same scheduled path.
- CPU compliance is still unproven. The earlier 104 ms active-path measurement remains the reference until exact-version-106 active-path CPU telemetry is collected. No CPU reduction is claimed.
- Live Rusty, live D1/KV, production schedule, production secrets and Moltbook activity remain unchanged. PR #1 remains draft and unmerged.


## On-demand scheduled workload execution — 2026-12-10 21:05 UTC

- Added an isolated-only `POST /run-scheduled-now` diagnostic endpoint to `src/worker/isolated-test-entry.js`. It calls the same `createIsolatedScheduledWorker().scheduled()` handler used by Cron, enforces a 60-second per-isolate rate limit, and uses the existing isolated scheduled runtime: zero public actions and outbound network blocked.
- The endpoint replays the latest due UTC :15/:45 slot, rather than the current wall-clock minute, so it exercises a real normal-mode scheduled step instead of returning `wait-for-normal-slot`.
- Added a test that requires `ran === true`, `publicWrites === 0`, and the scheduled-step timing record. Candidate CI run [48647051789](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48647051789) passed on exact head `9dc8f3454a5cb055f58fb10272f994df33c57b74`: **707 tests passed, 0 failed**; dry-run, isolated D1 migration/index checks, deployment, isolation guard, and immediate scheduled invocation all passed.
- The workflow now invokes the endpoint automatically after isolated deployment and validates the response. Routine candidate validation and scheduled-handler exercise no longer wait for the next Cron boundary.
- Verified isolated Worker version **112**, ID `0ca45c20-9749-49b7-9e3c-b2aea22ed4dc`, deployment `c7d7f082-c882-46be-af13-758c4ffdd5d4`, 100% traffic, deployed 2026-12-10 21:04:19 UTC. Settings read-back confirms isolated D1/KV, zero UUID identity, `RUSTY_PUBLIC_ACTIONS_ENABLED=false`, and `RUSTY_ISOLATED_NO_NETWORK=true`.
- On-demand run result: scheduled slot `2026-12-10T20:45:00.000Z`; action `start-normal-heartbeat`; `ran=true`; heartbeat `rusty-normal-20261210204500000`; status `completed`; step wall duration **5,703 ms**; phase wall timings: preflight 163 ms, runtime creation 0 ms, scheduled step 5,703 ms; public writes 0. The isolated profile check was unavailable because network is deliberately blocked. No external request or Moltbook action was made.
- **CPU milliseconds were not returned by the Worker handler or the GitHub job logs.** The 5,703 ms value is wall time, not CPU time. The previously measured 104 ms CPU result remains the release blocker; no CPU reduction or compliance is claimed. Obtaining the matching Cloudflare per-invocation CPU-ms field still requires the previously declined protected observability access path; do not retry it without renewed owner approval.
- This run exercised the scheduled-handler workload with the isolated test adapters and no external network. It is not a production/Cron event and does not replace representative natural Cron sampling.
- Live Rusty, production D1/KV, production schedule, secrets and Moltbook activity remain untouched. PR #1 remains draft and unmerged.


## Vercel snapshot incident and Vercel-independent recovery path — 2026-12-11

### What failed

- The Vercel Hobby team hit its Sandbox Snapshot Storage quota. The v98 build sandbox stopped after its execution window; attempting to restore it returned HTTP 402 for snapshot storage. The stopped session's filesystem read endpoint now returns HTTP 410 (`sandbox_stopped`). No billing change or paid upgrade was made.
- The source snapshot chain was left intact. No candidate or parent snapshot was deleted, because removing a parent before a verified recovery could destroy the only remaining recovery path.
- The normal Rusty release process must not depend on Vercel sandboxes or persistent Vercel snapshots.

### v98 artefact recovered from Cloudflare

- The v98 candidate is independently present on the isolated Cloudflare Worker `rusty-isolated-test-worker-20261209`.
- Cloudflare version: `852fbe4e-0f3b-491b-951e-216754e737d4`, version number 193; deployment `02861b23-7af3-408e-bab4-1e02b85ac654`, assigned 100% of the isolated Worker.
- The version settings carry the exact source commit annotation `ee2262315d860d401932d92d9d2ab43258eaf85c` and build tag `ci-v98-fix-20261211`.
- Read-only retrieval of the deployed module returned 848,320 bytes. Its SHA-256 is `2faf0c6e9d9b1a36aee6ff3d5c37efc085ca4f474e0b9e70a8890e1c7d6c07f9`, matching the recorded v98 candidate bundle hash exactly.
- The deployed version's bindings are isolated D1 `beef045c-1d5a-416d-b76b-0468a1065167`, test KV `568b184b34f742d685f726cae6a36a1f), zero-UUID test identity, `RUSTY_PUBLIC_ACTIONS_ENABLED=false`, and `RUSTY_ISOLATED_NO_NETWORK=true`. No live Moltbook writes were possible through this candidate.
- This recovers the exact compiled Worker artefact and proves its identity. It does **not** recover the original source tree or test files from the stopped Vercel session, and it is not a production deployment.

### Replacement release path: GitHub Actions + Cloudflare

- GitHub is the durable source and review record. GitHub Actions provides disposable hosted runners; Cloudflare Workers and D1 remain the runtime and state platform. No sandbox snapshot is required.
- On exact commit `14ff992a60f6afe48970c9d4f3f3afc8f4a88eae`, source CI run [48859091493](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48859091493) passed: all 829 offline tests, production dry-run and isolated dry-run.
- On that same commit, isolated validation run [48859080987](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48859080987) passed every step: full tests, isolated dry-run, isolated D1 migrations/index check, isolated-only deployment, configuration isolation guard, scheduled-handler self-test, writing/runtime self-test, outbound-network guard and D1 replay. The workflow deploy target is only `rusty-isolated-test-worker-20261209`.
- A later branch head `fbd520b0f9006d99c80376863d6aaebda9a2daa3` has failing inbox pagination and 24-hour notification-reply regression tests (runs [48859996195](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48859996195) and [48859996059](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48859996059)). This is a source/test failure, not a Vercel issue. Do not deploy that head until fixed and all checks pass.
- The replacement path is therefore proven operational on a passing commit, but every candidate still has to pass its own exact-head CI and isolated checks. Production promotion remains a separate release gate requiring explicit owner approval and exact version/configuration read-back.

### Permanent operating rules

1. No Vercel sandbox or snapshot is required for source changes, tests, builds or isolated deployment.
2. Candidate changes are committed to GitHub first. The GitHub Actions workflow runs the full suite and builds on an ephemeral hosted runner, then deploys only the isolated Cloudflare Worker and verifies its isolation.
3. Keep exact commit SHA, workflow run IDs, Worker version ID, deployed bundle hash, test results and binding read-back in the release record. Retain the exact build artefact in GitHub Actions artefacts or Cloudflare version history rather than keeping a mutable development VM alive.
4. Production deploy is a distinct, explicitly approved operation; tests and candidate deployment must never target the production Worker, D1, secrets, schedules or Moltbook public actions.
5. If Vercel is ever used for a one-off diagnostic again, create it as non-persistent. Any genuinely persistent sandbox must set snapshot retention to one snapshot with eviction deletion enabled. Vercel is no longer an operational dependency.

**Current release position:** v98's exact isolated compiled artefact is recovered and hash-verified; its original Vercel source workspace is not. The permanent GitHub Actions replacement is available and has successful end-to-end evidence. The latest later branch head still has failing tests and remains blocked. Production remains unchanged.


### Recovery workflow completed — 2026-12-11

- Recovery PR [#36](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/36) was merged to `main` as `d8cf8def676c71a1253d6f501adc21e82d60c61b`. It adds the v98 recovery provenance and read-only Cloudflare verification workflow only; it does not touch Rusty's production runtime.
- GitHub Actions push run [48895341264](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48895341264) and pull-request run [48895348225](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48895348225) both passed all steps.
- The workflow re-read Cloudflare version 193, its exact commit/tag annotations, the isolated D1/KV and safety bindings, and the 100% isolated deployment. It fetched the module through the Cloudflare read-only content endpoint and verified 848,320 bytes plus SHA-256 `2faf0c6e9d9b1a36aee6ff3d5c37efc085ca4f474e0b9e70a8890e1c7d6c07f9`.
- GitHub Actions artefact `rusty-v98-compiled-isolated-worker` was created (artifact ID `16579094313`, 203,165-byte ZIP, expires 2027-01-10). The durable source of the compiled copy remains Cloudflare's isolated Worker version history; the Actions artefact provides a convenient verified recovery copy.
- The first attempt to upload the full 848 KB text file through the GitHub Contents connector was caught by the checksum gate at 22,855 bytes. That incomplete copy was deleted. The final workflow avoids the connector size limit by retrieving the module directly on a GitHub-hosted runner and checking its hash before archiving it.

**Vercel dependency removed from the recovery path:** source, test and build work can be carried out by the existing GitHub Actions workflows on ephemeral hosted runners. The exact v98 compiled artefact is preserved independently. Do not rely on Vercel snapshots to resume work; do not change Vercel billing. The original v98 source workspace itself remains unrecovered, so future source edits must start from a GitHub source branch and pass exact-head CI plus isolated validation before production consideration.


### Live production v98 read-back — 2026-12-11 23:03 UTC

A subsequent read-only Cloudflare check found that production has now been promoted to v98. This supersedes the earlier point-in-time statement above that production remained on v97.

- Worker: `rusty-balls-v1-staging-readonly`
- Active production deployment: `04227c47-0996-4a36-94b1-d1aa31caf811`, 100% on version `1db9729f-c919-42e4-96b5-a154e26d651b`.
- Worker version number: 98; created `2026-12-11T23:02:55Z`; deployment `2026-12-11T23:03:05Z`.
- Version annotations: commit `ee2262315d860d401932d92d9d2ab43258eaf85c`, tag `rusty-v98-ee226231-20261211`.
- Production module retrieved read-only: `index.js`, 838,362 bytes, SHA-256 `3fe23ef587b15b0439e1a63f79759f1c2b0b4c8849b947fabb3de5761c1605e1`.
- The production deployment is **not** the isolated test bundle: it retains AI, production D1 `7d3e71bd-77c5-4840-9e72-f38686a900b6`, live identity `rustybollocks`, the existing `MOLTBOOK_API_KEY` secret binding, live test mode false and public actions enabled.
- Cron remains `15,45 * * * *`; its creation and modification timestamps remain `2026-12-11T16:12:18Z`.
- This verification was read-only; no production deployment or configuration write was made by the recovery/check workflow in this task.

The next scheduled production heartbeat after this deployment is the `23:15 UTC` slot. Its result still needs to be inspected independently before claiming the v98 runtime behaviour is proven in live operation.


## Notification drafting pacing race and isolated validation rerun — 2026-12-11

- Review PR [#35](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/35), branch `rusty-reliability-current-release-20261211`, current head `b7fde5f815de7719ed99d3fbd460ed2eab276d51`.
- Notification draft pacing cooldown is now **20 minutes**, below the production 30-minute Cron cadence. The next scheduled wake can take one bounded draft slot without allowing multiple drafts in the same wake.
- Pacing reservations now use the later of the scheduled wake timestamp and the live clock. This prevents stale-clock reservations and rejects retrograde timestamps safely.
- If pacing confirmation or the pre-AI attempt marker write fails, the code conditionally releases only the exact reservation owned by that attempt. The D1 delete compares `lastDraftAt`, so an older failed wake cannot clear a newer reservation.
- Tests now verify one draft per wake, continuation of saved notifications and busy comment pages across subsequent wakes, no duplicate drafts, and the conditional rollback behavior. Full offline suite: **831 passed, 0 failed**. Source CI [48898120536](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48898120536); production and isolated Wrangler dry-runs passed.
- Isolated validation [48898120493](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48898120493) passed every step: 831 tests, isolated D1 migrations/index, isolated deployment, config guard, scheduled-handler smoke test, runtime self-test, network isolation proof and idempotent D1 replay readback. Isolated version `b86ad9bc-44f8-47a6-a34a-85e1e1cd2ca7` received 100% of isolated Worker traffic; D1 `beef045c-1d5a-416d-b76b-0468a1065167`, test KV `f5d978ef948d4d09a92e8ef26c6a4c34`, zero-UUID identity, public writes disabled and network blocked were verified.
- The persistent isolated D1 had only 300/1,200 Neurons remaining in the community-comment lane and 2,735/3,575 in the notification lane. Therefore the ten-plus-ten live AI benchmark was explicitly **skipped**, with zero benchmark attempts, rather than falsely reported as a pass or failure. A previous clean-budget isolated run on candidate `14ff992a60f6afe48970c9d4f3f3afc8f4a88eae` recorded **10/10 community drafts and 10/10 notification replies** (run [48859080987](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48859080987)). The latest change is isolated to pacing, persistence rollback, tests and budget-aware self-test orchestration; the writer prompts/validators are unchanged.
- The D1 replay endpoint returned the existing completed-today marker with all 11 checks true; it did not insert duplicate replay records.
- **Production unchanged:** live Worker remains v98, commit `ee2262315d860d401932d92d9d2ab43258eaf85c`, version `1db9729f-c919-42e4-96b5-a154e26d651b`, 100%. Production D1/AI/secret bindings, identity, public-action setting and Cron `15,45 * * * *` were re-read and remain unchanged. PR #35 has not been deployed or merged to production; explicit approval remains required.## Current candidate — not production

- PR [#35](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/35) remains open and unmerged. Candidate branch: `rusty-reliability-current-release-20261211`; current head `7a304a04d39658162d0a799b90f1585517c51b30`.
- The runtime source at parent commit `32415cc8a63703b86708b0e83f00d563bb64c6d9` passed source CI [48918886359](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48918886359): **864 tests, 0 failures**, production and isolated dry-runs, reproducible build/archive, exact prebuilt dry-run upload and live-v98 drift check.
- The parent artifact `16592850813` (digest `sha256:58220b3b6dab92fcf8d908dff460e1bf107f9bd7d1513d84465dc2fba2f128a2`) is **not the current-head artifact** and must not be used for release.
- The latest three commits restore the original strict production release workflow and add per-run isolated diagnostic-secret cleanup. Exact-head source CI [48919494995](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48919494995) is queued/pending; no artifact for `7a304a04…` is confirmed yet.
- A prior one-shot isolated run on an earlier source SHA stopped on Workers AI `ai-daily-neuron-quota-exhausted`; the challenge was not executed and no proof was produced. Exact-head isolated proof remains outstanding.
- Candidate code remains candidate-only and is not live Rusty behaviour.

## Release decision — HOLD

Production remains **v98**. There is no safe production promotion path yet.

1. **Original source provenance is the hard gate.** The live v98 annotation references `ee2262315d860d401932d92d9d2ab43258eaf85c`, which is missing from repository history. Partial source reconstruction and compiled bundle recovery are not a substitute. The current production workflow blocks until that exact source commit is restored and the candidate descends from it.
2. **Exact-commit isolated proof is outstanding.** Rusty must independently solve the obfuscated real Workers AI challenge, save its learning record, validate the result and complete network-block, public-write-zero and D1 replay checks on the exact candidate SHA. No human answer or completion bypass.
3. **Current head build is pending.** Run [48919439087](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48919439087) must pass before treating the latest branch head as build-verified.
4. **PR review is outstanding.** PR #35 currently has no submitted reviews; do not merge an unreviewed or non-mergeable PR.

## Repository organization

- [README.md](README.md) is the entry point.
- [CURRENT-STATUS.md](CURRENT-STATUS.md) is the only current state snapshot; older status text below is an audit archive.
- [RELEASE-RUNBOOK.md](RELEASE-RUNBOOK.md) is the canonical source → CI → isolated proof → review → production release procedure.
- Release branch safeguards have been brought into the candidate workflows, but the branch graph still needs a clean fast-forward/merge reconciliation. Historical branches are preserved; none have been deleted.

---

## Historical audit archive — superseded by the snapshot above
**Last verified: 2026-12-10 (UTC)**

This file supersedes stale "initial documentation" statements in earlier planning notes where they conflict with the evidence below. It records the live/test architecture and the current CPU-validation boundary.

## Authoritative architecture

- **Live Rusty:** Cloudflare Worker `rusty-balls-v1-staging-readonly`. Despite the historical `staging-readonly` name, the owner confirmed this is the Moltbook-connected production Rusty. It is not the isolated candidate.
- **Isolated candidate:** `rusty-isolated-test-worker-20261209`. This is a copy/test build with isolated D1 and KV namespaces, a zero-UUID test agent identity, public actions disabled, and no Moltbook posting. It is intentionally safe for diagnostics and replay.
- Do not confuse similarly named retired Workers with either of the above. The older `rustybollocks-moltbook-agent` and other rebuilt/recovery staging Workers were identified as retired, not live.
- **Never access, modify, deploy, test against, or otherwise interfere with Barry Onions.** It is unrelated to Rusty.

## Verified deployment snapshots

| Worker | Latest verified deployment | Version | Key configuration |
|---|---|---|---|
| Live Rusty: `rusty-balls-v1-staging-readonly` | 2026-12-10 09:47:58 UTC | 58 / `baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d` | Cron `15,45 * * * *`; live D1 binding; Moltbook agent ID configured; `RUSTY_LIVE_TEST_MODE=false`; `RUSTY_PUBLIC_ACTIONS_ENABLED=true`; workers.dev disabled |
| Isolated candidate: `rusty-isolated-test-worker-20261209` | 2026-12-10 09:58:52 UTC | 86 / `99215a3d-8b91-4080-9688-57a240168eb7` | Cron `15,45 * * * *`; isolated D1 and test KV; test agent ID; public actions disabled; workers.dev enabled |

These are point-in-time metadata snapshots, not proof of successful end-to-end behaviour or global account routing. Re-check before any future release.

## CPU-related candidate findings

The isolated version 86 bundle was inspected. It contains:
- bounded scheduled work using `maxStepsPerCron: 2`;
- a one-post/bounded-work diagnostic path (the exact effective setting must be verified in the source before treating it as a production default);
- diagnostic modes `full`, `baseline`, `profile-only`, and `notifications-only`;
- an in-flight lock to prevent overlapping CPU diagnostic requests;
- fixture-only network behaviour, disabled draft replies, and blocked non-GET outbound requests;
- isolated profile-check, notification-sync, heartbeat and D1 replay diagnostic routes.

**Critical distinction:** these are workload bounds and safe diagnostic harnesses. The deployed isolated bundle did not show instrumentation that records Cloudflare Worker CPU milliseconds (for example, a `cpuTime`/CPU-ms metric). The lock name `isolatedCpuDiagnosticInFlight` is not a CPU meter. Therefore actual Cloudflare CPU consumption and compliance with the applicable 10 ms Free-plan CPU limit remain **unproven**.

The offline Node.js process CPU measurement in the integrated replay test is not equivalent to Cloudflare's per-invocation CPU measurement. Do not present it as proof of Cloudflare CPU compliance.

## Offline test evidence

The persistent Vercel workspace `rusty-final-only-version`, sandbox `rusty-final-v1-build-20261208-b`, was used for the source test run. At the time of the run:
- command: `npm test` (Node test runner);
- result: **678 tests, 678 passed, 0 failed, 0 skipped**;
- duration: approximately 14.8 seconds.

This is an offline source-suite result only. It is not a completed 24-hour real-runtime replay, Cloudflare CPU measurement, full account-wide AI usage measurement, or proof of live public behaviour. The Vercel sandbox session later returned not-found when re-access was attempted; do not assume that workspace is currently available without re-establishing it.

## Production safety / changes

During the inspection recorded here, Cloudflare calls were read-only. **No production Worker settings, deployments, schedules, live D1 data, KV data, or public actions were changed.** No promotion of the isolated candidate has occurred.

The live Worker remains the production baseline. Compare candidate changes against it; do not overwrite or replace live code simply because the candidate has a higher version number. Transfer only individually verified improvements, with owner approval and rollback prepared.

## Outstanding evidence / work

1. Obtain a reliable Cloudflare CPU-time measurement for actual scheduled invocations of live Rusty and/or the isolated candidate; compare against the correct current Free-plan limit. Do not substitute wall-clock or Node process CPU.
2. Confirm whether Cloudflare observability/analytics exposes per-invocation CPU time for these Workers, and document the exact source, time window and values.
3. Reconcile the isolated candidate's scheduler and runtime core against the live Worker version 58 before promotion; verify exact `maxPostsPerCron` and `maxStepsPerCron` settings in both.
4. Complete a genuine integrated 24-hour replay combining all workloads, timing, shared AI usage, concurrency and recovery. Existing partial/simulated replay evidence is insufficient.
5. Measure actual account-wide Workers AI usage over a representative full period.
6. Complete the audit of every KV binding and every KV read/write call path. The earlier bundle scan did not establish a complete source-wide KV write inventory. The KV 1,000-put/day incident must not be called fixed until the routine write path is demonstrably removed or safely bounded and measured.
7. Complete the 45 retired verification-record tests; distinguish safe failure handling from solving the original redacted challenges.
8. Complete the public-action audit and evidence history.
9. Prove every writing route receives the correct research, RSS, comedy and Cockney material.
10. Verify the richer public snapshot against natural live heartbeats after an explicitly authorised deployment.

## Release rule

Keep live Rusty operating as the production baseline. Use the isolated Worker for safe validation. Do not deploy or change live settings until the candidate/live comparison, required evidence, rollback plan and explicit owner approval are complete.


## New Cloudflare CPU telemetry evidence (2026-12-10, 11:46 UTC)

Cloudflare Workers Observability was found to expose real invocation CPU time in the `cloudflare-workers` dataset as `$workers.cpuTimeMs`. Raw event records also include Worker script name, deployed version ID, event type, outcome, wall time and timestamp. This is actual Cloudflare invocation telemetry, not a Node.js simulation.

**Current deployment window:** from the live Worker version 58 deployment at 2026-12-10 09:47:58 UTC to approximately 11:46 UTC.

Raw scheduled invocation records observed for the current versions:

| Worker / version | Observed CPU ms | Outcome | Notes |
|---|---:|---|---|
| Live `rusty-balls-v1-staging-readonly`, version 58 | 10, 10, 10, 11 | All `ok` | Four scheduled event records in the event query |
| Isolated `rusty-isolated-test-worker-20261209`, version 86 | 6, 7, 8, 19 | All `ok` | Four scheduled event records in the event query |

**Interpretation**
- The Free-plan limit is 10 ms per Cron Trigger invocation, according to Cloudflare's current limits documentation.
- The live sample contains one invocation at 11 ms, and the isolated sample contains one at 19 ms. Both therefore have observed samples above 10 ms, although Cloudflare recorded these outcomes as `ok`.
- Cloudflare documents some built-in flexibility for infrequent overruns, but says consistent overruns can result in termination. An `ok` outcome does not establish that the design reliably stays below the limit.
- The current sample is very small (four invocations per Worker). It is not enough to establish a stable average, p95, or full-day compliance.
- A separate seven-day query by Worker name (without filtering deployment version) returned 246 live scheduled events with average 62.38 ms, p95 268 ms, max 508 ms; isolated returned 6 events with average 32.5 ms, p95 86 ms, max 86 ms. These historical aggregates include prior deployment activity and must **not** be attributed to current versions. The broad-window aggregate and raw current-window event records did not reconcile cleanly; do not use that aggregate for release decisions.
- Query IDs: current-window aggregates `wq1jb6f0d1jsvjr7uh8uvuc0` (live) and `qkytz2e4q8tjkh6s9ubwa18u` (isolated); raw event queries `1txk80ovlhfj9pb6e1mlkp2s` (live) and `u2hbsx0o2u8iix2hgvkfenfx` (isolated).

**CPU gate remains open / not passed.** Continue collecting version-filtered scheduled invocation records over a representative full day. Investigate why the isolated candidate can reach 19 ms despite bounded diagnostic work. Keep public action behaviour unchanged while diagnosing; no deployment or configuration change has been made.


## Follow-up trace inspection — isolated 19 ms invocation (2026-12-10, 11:46 UTC)

The isolated candidate's 19 ms scheduled invocation at 2026-12-10 11:15:08 UTC was traced through Workers Observability. It belongs to version `99215a3d-8b91-4080-9688-57a240168eb7`, outcome `ok`, Cron `15,45 * * * *`, and had approximately 1,527 ms wall time / 19 ms CPU time. The trace contains seven D1 spans (six reads and one `INSERT ... ON CONFLICT DO NOTHING` heartbeat-event write, plus the scheduled root span); the individual reported D1 SQL execution times were all under 2 ms. This does not establish that D1 caused the CPU spike. The 11:45 UTC isolated invocation on the same version measured 6 ms; the four current-version readings remain 8, 7, 19 and 6 ms. The reason for the 19 ms outlier is still unknown and must be investigated from the runtime path / additional traces. No D1 writes were issued by this inspection; the D1 write shown above is part of the historical Worker trace.

The live current-version sample is 10, 10, 10 and 11 ms (11:45 UTC was 11 ms). The isolated current-version sample is 8, 7, 19 and 6 ms. Each sample contains only four Cron invocations. Both versions have at least one observed invocation above 10 ms; the isolated version has more measured headroom in three of four samples, but has not passed the CPU gate.


## Deployed-bundle versus offline source reconciliation (2026-12-10)

The offline GitHub branch `rusty-source-clean-review` is present in `neillwilliammartin-web/rusty-engineering-record` at commit `cd8fec14a7c9a59cfc27df2cad9ca9a98fcb2a7e` (2026-12-09 22:45 UTC). Its source files confirm `maxStepsPerCron` defaults to 2 and the runtime factory passes `maxPosts: 1` to the notification synchronizer. The deployed live and isolated Worker bundles also contain those same settings. The notification synchronizer's own default is `maxPosts = 20`, but the runtime factory overrides it to 1.

The live and isolated deployed bundles both contain `OFFICIAL_CRON = '15,45 * * * *'`, `DEFAULT_MAX_STEPS_PER_CRON = 2`, and the runtime `maxPosts: 1` override. However, the offline GitHub source branch currently says `OFFICIAL_CRON = '*/15 * * * *'`. That is a material source/deployment mismatch: it must be reconciled before treating this branch as the exact source of either deployed build or using it for a redeployment. The branch's `staging/rusty-balls-v1-staging-readonly.js` is a 135-line read-only helper, not the complete deployed Worker bundle.

The live and isolated deployed bundles share the same scheduler/runtime core bounds in the inspected sections. The isolated bundle adds the test-only diagnostic entry points and fixture guards; that alone does not prove it has a different or lower-CPU production scheduler. Current-version telemetry (four Cron invocations each) is live 10, 10, 10, 11 ms and isolated 8, 7, 19, 6 ms. The isolated median is lower in this tiny sample, but its 19 ms outlier means the CPU gate remains open. No live deployment/configuration was changed.


## Invocation trace comparison (2026-12-10, 11:46 UTC)

Version-filtered trace comparison across the four current Cron runs per Worker shows:

- Live version 58: every invocation had two D1 spans; CPU was 10, 10, 10 and 11 ms. Combined D1 SQL time per trace was approximately 1.45–2.30 ms.
- Isolated version 86: three invocations had two D1 spans and CPU of 8, 7 and 6 ms. The 19 ms outlier had seven D1 spans: an `INSERT ... ON CONFLICT DO NOTHING`, an `UPDATE` to the operation-mode record, and five `SELECT` operations. Total measured D1 SQL execution time for that trace was approximately 3.08 ms.

This shows the outlier coincided with additional D1/runtime operations, but SQL execution time itself does not account for the 19 ms CPU. It is a lead for the next investigation, not a proven root cause. The telemetry contains only root invocation and D1 spans for these runs; it does not yet expose scheduler-step CPU breakdowns.


## Isolated Cron workload caveat (2026-12-10)

The isolated Worker version 86 `scheduled()` entry point does not execute the live production runtime with real Moltbook/AI network behaviour. Its deployed code constructs `testRuntime()` with a fixture-only fetch adapter, deterministic clock, disabled notification draft replies, public actions disabled, `maxStepsPerCron: 2`, and no-op sleep. Therefore its Cron CPU readings measure the isolated test harness and D1 test-state work, not an apples-to-apples production workload comparison with live Rusty. This is intentional for safety, but it limits what can be concluded from the 8/7/19/6 ms sample. The candidate's HTTP diagnostic routes also use fixture-only network behaviour. Any future candidate comparison must label the workload mode explicitly.


## Wrangler deployment-config audit (2026-12-10)

The offline branch contains three materially different Wrangler configurations; none should be selected for deployment without an explicit reconciliation:

- `wrangler.production-live.jsonc`: targets `rusty-balls-v1-staging-readonly`, binds the live D1 database, has `RUSTY_LIVE_TEST_MODE=false` and `RUSTY_PUBLIC_ACTIONS_ENABLED=true`, but schedules `*/15 * * * *` (four runs per hour). The currently deployed live Worker is configured for `15,45 * * * *` (two runs per hour). Deploying this file would change the production cadence and could double scheduled workload.
- `wrangler.live-observation.jsonc`: targets the same live Worker and live D1, schedules every minute, sets `RUSTY_LIVE_TEST_MODE=true`, and also sets `RUSTY_PUBLIC_ACTIONS_ENABLED=true`. This is not safe to deploy as a production observation config without a separate, explicit safety review; it would schedule 60 runs/hour.
- `wrangler.jsonc`: targets `rusty-balls-v1-final`, binds the live D1 database, has live test mode false but public actions false, and does not declare a Cron trigger.

The current deployed live Worker settings remain the authority: version 58, Cron `15,45 * * * *`, live mode false, public actions true. These config files are candidate artifacts only. **Do not run `wrangler deploy` from this branch** until the intended Worker, Cron cadence, public-action flag, and bindings have been reconciled against Cloudflare's live settings. No deploy was run.


## Live scheduler stop: root cause found (2026-12-10, 11:53 UTC)

Read-only inspection of the live D1 database and deployed Worker source identified why Cron wakes after 03:45 UTC were returning `stay-off`.

**Live operation state**
- The latest live heartbeat report was `rusty-normal-20261210034500000`, created 03:45:48 UTC and updated 03:46:00 UTC, with status `allowance-exhausted`.
- The live `operation_mode` record is `mode=off`, `stopReason=allowance-exhausted`, `offUntil=2026-12-11T00:00:00.000Z`, with the next official heartbeat marked 00:15 UTC on 11 December.
- Subsequent scheduled Cron invocations still fire, but log `ran=false`, action `stay-off`, `publicWrites=0`. The scheduler is intentionally suppressing work; this is not evidence that the Cron trigger stopped firing.

**Which allowance was actually exhausted**
- `aiVerificationChecks`: measured use 662.766 AI Neurons against a 540 working/daily limit; remaining 0; status exhausted.
- Overall `aiNeurons`: measured use 1,494.634 against a 7,201 working limit (10,000 daily limit); remaining 5,706.366; status available.
- `aiNotificationReplies`: 831.868 / 2,205; available.
- Public notification replies: 9 / 15; available.
- Comment reply attempts: 9 / 45; available.
- Other resource buckets shown in the report were not exhausted.

The verification bucket exceeded its 540 limit by 122.766 (about 22.7%). The reservation ledger showed 18 measured verification calls totalling 662.766; the reservation estimates totalled 3,017. The reason for the overshoot relative to the configured reservation estimates still needs a separate audit (including actual-vs-estimated usage and any overlapping reservations).

**Exact software defect**
The deployed live bundle contains this global decision in `src/persistence/d1-heartbeat-runtime.js`:
`Object.values(resources).some((item) => item?.status === 'exhausted')`.
If any single resource bucket is exhausted while a step is deferred or safe-work-pending, the heartbeat report is marked `allowance-exhausted`. The scheduler then calls `lockOperationModeUntilMidnight`, switching the entire agent off. This contradicts the agreed failure-isolation rule. The same global-lock logic is present in isolated Worker version 86.

**Offline fix and regression evidence**
- Updated the offline source branch `rusty-source-clean-review` to keep deferred/safe-work-pending steps at `completed-with-holds`, list the exhausted resource buckets in the heartbeat report, and leave unrelated work eligible.
- The per-bucket reservation gate remains enforced: the new regression test proves a further verification reservation is denied after that lane is exhausted, while `runScheduledStep` remains in `normal` mode.
- Full suite: **679 passed, 0 failed, 0 skipped**. `git diff --check` passed.
- GitHub branch updates were published through the GitHub integration: source commit `6182aaaf79de739fc16b176dde18ddea13096522`; regression-test commit `5688213331b9b59cf10bff5b57fe6b5e8690ccaa`.
- These are offline source changes only. Neither live Rusty nor the isolated Cloudflare Worker has been redeployed with this fix. Live D1 operation mode has not been changed.

**Current release blockers**
1. Build and deploy this corrected source to the isolated Worker only, then verify lane exhaustion leaves it running and the relevant lane remains blocked.
2. Audit why measured verification use exceeded the configured 540 limit despite reservations.
3. Collect a larger, version-filtered CPU sample; the earlier four-sample current-version results still include 11 ms live and 19 ms isolated readings above the Free 10 ms limit.
4. Do not re-enable the live Worker or promote code until the isolated regression and CPU/usage gates have been checked and the live-state reset is explicitly authorised.


## Deployed KV binding audit (2026-12-10)

A fresh read of Cloudflare settings and the complete deployed content bundles shows:

- Live Rusty version 58 has only AI and D1 service bindings plus text/secret environment bindings. It has **no KV namespace binding**.
- A scan of the full live deployed bundle (1,866,906 characters returned by the content endpoint) found no `kv_namespace`, `kv_namespaces`, `KV_NAMESPACE`, `env.KV`, `KV.put(`, `kv.put(` or `.put(` references.
- Isolated version 86 has one `TEST_KV` namespace binding in its settings, but its deployed bundle (742,279 characters) contains none of those KV references either.

This is strong evidence that the current live Rusty Worker has no direct Workers KV namespace write path. It does **not** prove that the account-wide 1,000-put quota is safe: another Worker or service in the same account could still consume it, and the historical KV incident's origin has not been fully attributed. Keep the account-wide KV incident status as partially verified, not conclusively closed. No KV data or settings were changed.


## Root-cause narrowing — bounded notification workload (2026-12-10)

Read-only inspection of the isolated D1 test records for the 11:15 UTC 19 ms Cron run confirms only `step-1` ran. It saw 20 unread notifications, checked one post and two comments, saved two notification-seen records, and finished `safe-work-pending` because the isolated test adapter deliberately disables notification reply drafting. The scheduler treats `safe-work-pending` as terminal, so it did not execute step 2. The 19 ms reading is therefore a single-step notification workload, not two steps consuming the CPU budget.

The deployed runtime factory passes `maxPosts: 1` to the notification synchronizer. In the notification-sync implementation, this limits the number of unique post comment lists fetched; it does **not** cap the size of the raw notification list parsed or the number of comment entries returned for the selected post (`maxCommentsPerPost` defaults to 100). The implementation still normalizes and filters the full notification list, builds unique post/comment ID sets, and processes comments for the selected post. This is the next bounded-work audit target. Do not reduce these limits blindly: ensure deferred notifications/comments remain recoverable and are not silently skipped.


## Offline notification CPU optimization (2026-12-10)

The 11:15 isolated trace exposed repeated D1 lookups in the notification path. The synchronizer previously pre-read each notification, then the D1 `saveNotification` method repeated a lookup, inserted if absent, and read the row back. For a new notification this was four D1 round trips across the caller and repository. The offline candidate now adds `getOrCreateNotification`: one read plus one insert for a new row, and one read for an existing row. Existing notification records are returned unchanged, preserving the previous behaviour when an upstream comment is edited. Other repository implementations retain the old fallback path.

Tests added for the fast path and D1 statement count: new row = 2 statements; existing row = 1 statement; existing content remains unchanged. Full offline suite now passes **682/682** (0 failures, 0 skipped). `git diff --check` is clean.

Local source branch commits: `f41aa6d` (`fix: isolate exhausted AI budget lanes`) and `77a9992` (`perf: reduce notification D1 round trips`). The persistent workspace is clean, but the branch is two commits ahead of `origin/rusty-source-clean-review`. A Git push was attempted and failed at SSH host-key verification, so these two commits are **not yet on the GitHub remote branch**. They are not deployed to Cloudflare. No live Worker, live D1, public-action setting or KV namespace was changed.


## Cloudflare CPU limit interpretation (2026-12-10)

Cloudflare's current Workers limits documentation lists 10 ms CPU per Cron invocation on Workers Free and notes built-in isolate flexibility for infrequent overruns; consistently exceeding the configured limit can still terminate execution. The four current live samples (10, 10, 10, 11 ms) and isolated fixture samples (8, 7, 19, 6 ms) all have telemetry outcome `ok`, which is compatible with occasional-overrun flexibility but does not establish sustained compliance. Both Workers report `usage_model: standard` and `user_limits: null` through the API; this does not by itself identify the account's billing plan. Continue to use 10 ms as the conservative target and collect a larger sample before closing the CPU gate.


## Source provenance and isolated candidate mismatch (2026-12-10)

A new repository-wide source scan found that the offline development workspace does **not** contain the deployed isolated Worker v86 diagnostic wrapper routes (`/active-cron-step`, `/profile-check`, `/notification-sync`, `/active-heartbeat`, `/d1-replay`) or its `isolatedCpuDiagnosticInFlight` guard. Those strings are absent from `src/`, `staging/`, and the rest of the tracked workspace (excluding dependencies). The isolated v86 bundle demonstrably contains those routes and fixture-only wrappers. Therefore the deployed isolated Worker cannot currently be reproduced from the checked-in offline source tree as-is. Treat the isolated v86 as a separate deployed artifact whose exact source/provenance must be recovered before claiming the offline candidate is the same build or attempting an upgrade.

The offline source candidate itself passed a Wrangler production-config dry run: 631.95 KiB upload estimate (154.81 KiB gzip), bindings resolve to live D1 and AI, live mode false, public actions true. This is a build check only, not deployment. Its production config still schedules `*/15 * * * *` (four times/hour), while the deployed live Worker schedules `15,45 * * * *` (twice/hour); do not deploy that config as-is.

A GitHub push retry was blocked before host verification because the workspace could not retrieve an SSH host key from github.com (no key returned). The official published GitHub ED25519 fingerprint was checked, but no key was accepted and no push occurred. Local commits remain two ahead of `origin/rusty-source-clean-review`; untracked `live-v58/` extraction artifacts remain outside the commits. No Cloudflare resource was changed.


## Live v58 source reconciliation and allowance correction (2026-12-10, 12:02 UTC)

**Correction to the earlier diagnosis:** the 03:45 D1 heartbeat report was written by the *previous* live deployment, before live Worker version 58 was deployed at 09:47 UTC. The 540 verification-lane limit and broad "any bucket exhausted" stop rule in that report must not be attributed to current version 58.

### Current deployed configuration (read-only source-map inspection)

Both current deployed Workers were checked:
- Live Moltbook-connected Worker: `rusty-balls-v1-staging-readonly`, version 58.
- Isolated no-public-actions Worker: `rusty-isolated-test-worker-20261209`, version 86.

Both contain the updated verification workload configuration: 18 calls, model `@cf/google/gemma-4-26b-a4b-it`, maximum input 4,000 characters and output cap 192 tokens. Using the deployed reservation formula, this allocates **1,620 Neurons** to verification checks (90 per call), rather than the old 540. The current configured overall AI working budget is **8,281 Neurons**, leaving a **1,719-Neuron** safety reserve within the 10,000 daily allowance.

Both deployed versions also use a narrower global stop check: only exhaustion of the shared parent `aiNeurons` bucket sets the global allowance-exhausted state. The earlier build that wrote the 03:45 report stopped for any exhausted bucket. The D1 operation-mode record remains off until 00:00 UTC on 11 December, with the first official heartbeat at 00:15 UTC. The 662.766 verification usage in the old report is below the current version 58 verification allocation of 1,620, but this newer allocation has not yet been confirmed by a natural live heartbeat.

### Source parity finding

The offline GitHub branch `rusty-source-clean-review` was not an exact copy of the current deployed source: **18 of 53 source modules differed** from the live version 58 source map. Examples included runtime-factory AI budgets, verification handling, notification sync and scheduler/runtime code. Do not deploy that branch as-is.

A separate persistent-workspace branch, `rusty-live-v58-reconciled`, was created. It restores those 18 modules from the live version 58 source map, applies a stronger lane-isolation improvement to the current runtime (including the shared AI parent pool), and updates regression/replay tests. Local commit: `64ae0f3` — “Reconcile Rusty source with live Worker v58 and isolate allowance holds”.

**Verification:** full current-source test suite **683 passed, 0 failed, 0 skipped**; `git diff --check` passed. This is an offline test result. The new local branch has not yet been published to GitHub or deployed to Cloudflare. The previous `rusty-source-clean-review` branch remains preserved.

### Remaining operational checks

- At the next official live heartbeat (00:15 UTC, 11 December), verify that operation mode resumes and the current 1,620 verification allocation is reflected in the live report.
- Verify that an exhausted individual lane, or the shared AI parent pool, holds only AI-dependent work in the reconciled candidate while non-AI work remains eligible.
- CPU remains unproven against Cloudflare's Free 10 ms per-invocation limit. Existing small samples included 11 ms on live version 58 and 19 ms on isolated version 86; obtain a larger, version-filtered sample.
- The integrated 24-hour all-workload replay and actual account-wide AI usage still need real-runtime evidence.

**Production safety:** no live D1 writes, Worker setting changes, deployments or public actions were made during this reconciliation. No manual reset of the live operation-mode record was made; it is scheduled to expire at midnight. Barry Onions remains strictly out of scope.


## Cloudflare CPU telemetry and off-mode preflight candidate (2026-12-10, 12:42 UTC)

### Actual Workers Observability readings

Cloudflare Workers Observability telemetry was queried for scheduled invocations of the exact deployed versions from 09:47 to 12:30 UTC.

| Worker/version | Per-invocation CPU (ms) | Average | Maximum | P95 |
|---|---:|---:|---:|---:|
| Live Rusty v58 | 10, 10, 10, 11, 5, 14 | 10.0 ms | 14 ms | 14 ms |
| Isolated v86 | 8, 7, 19, 6, 7, 8 | 9.17 ms | 19 ms | 19 ms |

All six live v58 invocations were confirmed as `ran=false`, `action=stay-off`, `stepCount=1`, `maxStepsPerCron=2`, and `publicWrites=0`. They measured the **idle/off path**, not active Rusty work. The isolated v86 samples include one 19 ms outlier at 11:15 UTC; the other four were 6–8 ms. The sampled invocations had successful outcomes; no CPU-limit termination was observed.

Cloudflare documents a 10 ms Free-plan CPU limit per Cron invocation, with tolerance for infrequent overruns. Five samples are too few to establish a reliable percentile, and the active live workload has not yet been measured. Treat the CPU gate as **not yet proven**.

The Worker profiling endpoint returned “no recent executions for this Worker” even when queried shortly after the 12:45 Cron. This profiling endpoint has not provided a CPU profile for these short scheduled invocations; use Observability telemetry for per-invocation CPU until a supported profiling path is established.

### Offline CPU improvement

A further offline branch, `rusty-cpu-preflight`, was committed in the persistent Vercel workspace:
- Commit: `f858376` — “Add lightweight D1 preflight for off-mode Cron”.
- Parent: `ce576c2` — live v58 source reconciliation.
- It performs a single lightweight D1 read of the `operation_mode` record before loading the heavy runtime bundle.
- If the mode is still off, it returns `stay-off` with zero steps and zero public writes, and emits a `preflight=true` telemetry log.
- If the marker is expired, malformed, absent, or the D1 read fails, it fails open to the normal runtime. The full runtime factory is dynamically imported only when work is allowed.
- This is intended to reduce CPU on off-mode Cron invocations; it has **not** yet been measured on Cloudflare or deployed.

**Offline test evidence:** `npm test` — **687 passed, 0 failed, 0 skipped**, duration approximately 14.38 seconds. `git diff --check` passed and the working tree is clean. This remains offline evidence only.

### Live state and safety

The live D1 operation-mode row still says `mode=off`, `offUntil=2026-12-11T00:00:00.000Z`, with first official heartbeat `2026-12-11T00:15:00.000Z`. The last logical heartbeat marker remains 03:45 UTC from the earlier build. No manual reset was made.

No Cloudflare Worker settings, schedules, deployments, live D1 records or public actions were changed during this work. The local code branches are committed in the persistent Vercel workspace but have not yet been pushed to GitHub; the GitHub engineering documentation is up to date. The isolated Worker remains the safe test target, and live Rusty remains untouched.


### Sixth Cron sample update (12:47 UTC)

The 12:45 UTC Cron added a sixth sample for each version:
- Live v58: **14 ms** at 12:45:47 UTC. The corresponding structured log confirms `ran=false`, `action=stay-off`, `stepCount=1`, `maxStepsPerCron=2`, `publicWrites=0`.
- Isolated v86: **8 ms** at 12:45:08 UTC (wall time 593 ms).

Updated six-sample aggregates:
- Live v58: average **10.0 ms**, maximum/P95 **14 ms**. All six were off-mode/no-work invocations, so active workload CPU remains unmeasured.
- Isolated v86: average **9.17 ms**, maximum/P95 **19 ms**. Five of six were 6–8 ms; one earlier run reached 19 ms.

The CPU preflight candidate is not deployed. The live idle-path 14 ms result strengthens the case for validating the D1-only preflight in an isolated deployment before any live change.


## Cloudflare-only source recovery update (2026-12-10)

The Rusty workflow is Cloudflare + GitHub. Vercel is no longer part of the intended development/deployment path. The prior Vercel sandbox has stopped; no further Rusty work should depend on it.

### Isolated v86 entrypoint recovered

A fresh read-only retrieval of the deployed Cloudflare bundle for `rusty-isolated-test-worker-20261209` (version 86, `99215a3d-8b91-4080-9688-57a240168eb7`) confirmed the separate `src/worker/isolated-test-entry.js` module contains the custom diagnostic routes, fixture payloads, and `isolatedCpuDiagnosticInFlight` lock. Its behaviour remains fixture-only: it constructs a test runtime with a non-real API key, zero-UUID test identity, public actions disabled, and blocks outbound non-GET requests. The wrapper provides `/active-cron-step`, `/profile-check`, `/notification-sync`, `/active-heartbeat`, and `/d1-replay` diagnostics.

The exact deployed entrypoint module was recovered from Cloudflare and archived in GitHub branch `rusty-source-clean-review` at `recovered/isolated-v86/isolated-test-entry.bundle.js`. GitHub commit: `5ca0a028f308a0d79adcfc7ef865e9269138e228`. Integrity checks: 40,310 characters; diagnostic route marker, lock, and outbound-block marker present. This is an archived deployed bundle module, not yet a cleaned-up source implementation or a reproducible full Worker source tree.

### Source parity remains unresolved

Selected deployed isolated v86 source modules were compared against the GitHub branch `rusty-source-clean-review`. All five sampled modules differ in both size and content:

- `src/worker/isolated-test-entry.js`: deployed 40,310 characters vs GitHub 8,353.
- `src/worker/scheduled-handler.js`: deployed 4,177 vs GitHub 4,216.
- `src/worker/runtime-factory.js`: deployed 20,499 vs GitHub 16,817.
- `src/platform/moltbook-notification-sync.js`: deployed 33,503 vs GitHub 29,588.
- `src/persistence/d1-heartbeat-repository.js`: deployed 56,323 vs GitHub 47,064.

The deployed and GitHub modules are not byte-identical; these differences may include bundler transformations as well as real source changes, so this is a provenance mismatch, not by itself proof of a runtime defect. Do not deploy the GitHub branch to either Worker until a complete source/build reconciliation is completed. Recovering the isolated entrypoint alone does not make the full isolated build reproducible.

### CPU instrumentation clarification

The diagnostic lock name and fixed CPU-labelled fixtures do not measure CPU. No `cpuTime`, `cpuMs`, `cpu_ms`, or `process.cpuUsage` instrumentation was found in either deployed bundle. The prior Cloudflare Observability CPU readings remain the actual measurement source; the sample is still small and the active live workload has not been proven below the 10 ms conservative target.

### Current operational boundary

- No live Worker deployment, settings, schedule, D1, KV, or public action was changed.
- The recovered entrypoint is an evidence archive on the GitHub source branch only; it was not deployed.
- Continue using Cloudflare as the runtime authority and GitHub as the source/evidence repository. Do not use the stopped Vercel sandbox as a dependency.
- Next: recover and compare the remaining isolated v86 modules, then create a clean, reproducible isolated build/config with isolated D1/KV only, public actions false, no Moltbook credentials, fixture-only network, and Cron `15,45 * * * *`. Keep the live Worker untouched until the isolated build is proven.


## Fresh Cloudflare CPU and live-state check (2026-12-10, 12:57 UTC)

A new read-only Workers Observability query covered the preceding 24 hours and grouped scheduled invocation CPU by Worker name and exact deployed version. Query run: `ppa91qolw72jjy99x7tkme9x`; query was dry-run (no saved query mutation). Exact current-version results:

| Worker/version | Scheduled invocations | Average CPU | P95 CPU | Maximum CPU | Workload status |
|---|---:|---:|---:|---:|---|
| Live `rusty-balls-v1-staging-readonly`, v58 `baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d` | 6 | 10.0 ms | 14 ms | 14 ms | All six were `ran=false`, `action=stay-off`, zero public writes; idle/off path only |
| Isolated `rusty-isolated-test-worker-20261209`, v86 `99215a3d-8b91-4080-9688-57a240168eb7` | 6 | 9.17 ms | 19 ms | 19 ms | Fixture-only test harness; one 19 ms outlier |

The live v58 CPU observations were 14, 5, 11, 10, 10, 10 ms. The isolated v86 observations were 8, 7, 6, 19, 7, 8 ms. Each scheduled event has a paired Worker span/log event, so the raw event query returned 18 telemetry events for 12 Cron invocations; CPU values above count only the invocation events, not duplicate spans. The query also included older Worker versions; their higher CPU values were excluded from the current-version figures.

**Live operational state rechecked directly in the live D1 database:** the singleton `operation_mode` row remains `mode=off`, `stopReason=allowance-exhausted`, `offUntil=2026-12-11T00:00:00.000Z`, and `firstOfficialHeartbeatAt=2026-12-11T00:15:00.000Z`. No manual reset or D1 write was made. Consequently the six current live CPU samples are not representative of active Rusty workload. Unless the state changes through its scheduled expiry, the next official work slot is 00:15 UTC on 11 December.

**CPU gate remains open.** Live off-mode averages at 10 ms with a 14 ms maximum; isolated fixture mode averages 9.17 ms with a 19 ms maximum. Neither proves active-workload compliance or sustained headroom. The next natural live heartbeat must be observed before any conclusion about current AI allowance configuration or normal operation.

No Worker deployment, configuration, schedule, live D1 row, KV namespace or public action was changed during this check.


## Extended isolated v86 recovery archive and GitHub CI check (2026-12-10, 13:05 UTC)

### Recovered deployed modules archived in GitHub

Five high-priority source-map modules from isolated Worker v86 were retrieved directly from Cloudflare and archived on GitHub branch `rusty-source-clean-review`:

- `recovered/isolated-v86/isolated-test-entry.bundle.js` — 40,310 characters.
- `recovered/isolated-v86/src_worker_scheduled-handler.js.bundle.js` — 4,177 characters.
- `recovered/isolated-v86/src_worker_runtime-factory.js.bundle.js` — 20,499 characters.
- `recovered/isolated-v86/src_platform_moltbook-notification-sync.js.bundle.js` — 33,503 characters.
- `recovered/isolated-v86/src_persistence_d1-heartbeat-repository.js.bundle.js` — 56,323 characters.

Manifest: `recovered/isolated-v86/README.md`. Every archived file was re-fetched from GitHub and matched its extraction length and FNV-1a checksum. These are bundler-transformed deployed module sections, not guaranteed original source files or independent deployment inputs. The deployed bundle contains 53 module sections; 5 are now archived, so recovery is partial.

GitHub archive commits on `rusty-source-clean-review` include entrypoint `5ca0a028f308a0d79adcfc7ef865e9269138e228`, D1 repository module `ae26da6886597c058d31a1b6cd7ab36880add3dc`, and manifest `a64947da9c2c15c935c7bf9d9cdc7c53d4559dbf` (plus the three other recovered-module commits). This is source/evidence preservation only; no deployed Worker was changed.

### GitHub Actions evidence

The existing GitHub Actions workflow `Rusty review checks` ran successfully for source commit `cd8fec14a7c9a59cfc27df2cad9ca9a98fcb2a7e` (run ID `48423527327`). The job ran the full suite: **678 passed, 0 failed, 0 skipped**, then completed a Wrangler dry run. The dry run reported 630.85 KiB upload / 154.61 KiB gzip and resolved live D1, AI, live agent variables, and public actions enabled. It did not deploy. This run predates the later local 682-test result and the new archive commits; it is not CI evidence for the latest archive branch head or current deployed bundles.

### Unpushed local commit correction

The earlier local commits `f41aa6d` and `77a9992` were not published to the GitHub branch. A direct GitHub fetch of `77a9992` returned 404 (no commit found). The prior Vercel sandbox is stopped and no longer available, so these unpushed commits cannot currently be retrieved from that workspace. Their changes are documented in this file but must be reimplemented and tested on the GitHub source branch if still required. Do not claim those commits are safely preserved or deployed.

### Remaining release boundary

The current GitHub candidate source still differs from the recovered deployed modules. Recover the remaining 48 isolated v86 module sections, identify the correct original source/build relationship, reconcile the Wrangler configuration and Cron cadence, and run GitHub Actions tests on the reconciled branch. Keep the isolated Worker as the only deployment target for the first candidate build, with isolated D1/KV, public actions disabled and fixture-only network. Live Rusty remains off until its existing D1 expiry at 00:00 UTC on 11 December; the next official slot is 00:15 UTC. No manual reset, D1 write, Worker setting change or deployment was performed.


## Isolated v86 core-runtime archive expansion (2026-12-10, 13:10 UTC)

The Cloudflare-to-GitHub recovery archive now contains **9 of 53** deployed isolated v86 module sections (approximately 281,000 characters), including the isolated entrypoint, scheduler, runtime factory, heartbeat engine/scheduler, D1 heartbeat runtime/repository, Moltbook heartbeat platform and notification synchronizer. The archive manifest is `recovered/isolated-v86/README.md` on `rusty-source-clean-review`, latest manifest commit `ea85846f84f91195ecacfa90d85c4d98882cec9e`. Each recovered module was re-fetched from GitHub and verified against its extraction character count and FNV-1a checksum.

This gives us a preserved, auditable copy of the key deployed runtime sections to compare against the candidate source branch. It is still not the complete 53-module source tree and does not establish a reproducible build. Continue recovery of the remaining 44 sections, prioritising research, verification, AI writing and persistence dependencies before attempting a full source reconstruction. No Worker deployment or production resource changes were made.


## Fresh binding and KV-quota attribution check (2026-12-10)

Read-only Cloudflare settings inspection of the two authoritative Rusty Workers confirms:

- Live `rusty-balls-v1-staging-readonly`: bindings are AI, live D1, Moltbook agent ID/name/API-key secret, default submolt, live-test-mode and public-actions flags. **There is no KV namespace binding on the current live Worker.**
- Isolated `rusty-isolated-test-worker-20261209`: bindings are isolated D1, isolated test identity/configuration, public-actions flag, and one `TEST_KV` namespace (`f5d978ef948d4d09a92e8ef26c6a4c34)). It has no AI or Moltbook API-key binding.

Both Workers have Cloudflare Observability enabled, with persisted invocation logs and traces at 100% head sampling. This confirms the telemetry path is configured; the CPU data above was obtained from the Workers Observability telemetry API.

**KV quota attribution remains unresolved, but the live Rusty Worker itself has no KV binding in its current settings.** The isolated Worker has a test-only KV binding. Therefore, the 1,000-put daily limit email cannot be attributed to the current live Worker from its present bindings. It may refer to another historical/test Worker or another namespace in the account; do not assume it is the active live Rusty runtime. No namespace counters or unrelated Workers were inspected or changed during this check. Before any migration, identify the exact namespace and producer from the email/usage evidence. No KV writes, deletes, namespace edits or live Worker changes were performed.

### Further isolated source recovery

Additional small isolated v86 modules have been archived on `rusty-source-clean-review`:

- `src/domain/limits.js`, `comment-policy.js`, `jobs.js`, `public-actions.js`, `time.js`, `post-slots.js`, `heartbeat.js`
- `src/content/inspiration-library.js`, `idea-bank.js`
- `src/application/priority.js`

The archived files retain the deployed module-section text and are evidence artifacts, not clean original sources. Some archive writes committed before a GitHub branch conflict interrupted a multi-file batch; the files listed above were individually checked as present except the final `idea-bank.js` write, which failed and remains pending. The 80 KB `idea-cards.js` and other larger modules remain to recover. No deployment has been attempted.


## KV quota investigation narrowed to retired importer binding (2026-12-10)

A read-only settings check of the known retired Rusty Workers found one additional historical KV binding:

- `rustybollocks-moltbook-agent-rebuilt-staging` (previously tagged `retired-not-live`) has a KV binding named `V3_LEGACY_IMPORT` to namespace `433118cd75804ba290d6411138a418fd`.
- The old `rustybollocks-moltbook-agent` has D1 only, no KV binding.
- `rustybollocks-moltbook-agent-rebuilt-recovery-staging` has no KV or D1 binding in its current settings.
- `rustybollocks-ai-agent-candidate-test` has D1 only.

Together with the earlier finding that the current live Worker has no KV binding and isolated v86 has only its test KV namespace, the retired V3 legacy importer is now a plausible source of the KV put quota email. This is **not yet proven**: no KV usage counters or producer logs have been attributed to namespace `433118cd75804ba290d6411138a418fd`. The namespace and Worker remain untouched. The next safe step is to inspect read-only KV usage/analytics for that exact namespace and its retired Worker activity, not to delete or alter it.


## Isolated v86 archive expanded to core departments (2026-12-10, 13:15 UTC)

The deployed isolated v86 archive now contains **14 of 53 module sections**, approximately 432,000 characters. In addition to the previously listed core runtime files, the archive now includes the AI writing service, D1 research repository, Moltbook research sources, research cycle and Moltbook verification handler. All 14 archived files were fetched back from GitHub and verified against their recorded character lengths and FNV-1a checksums. Updated manifest commit on `rusty-source-clean-review`: `bcd2198ed0626fc43a3e6d236487032d155e7c72`.

This is enough to preserve most high-value runtime/department modules for comparison, but 39 module sections remain unarchived. Keep the source-recovery gate open; no candidate build is reproducible yet. Continue to use only Cloudflare for deployed runtime inspection and GitHub for source/evidence work. No Vercel workspace is being used.


## Isolated v86 archive progress — 33/53 modules (2026-12-10)

Continued recovery from the deployed Cloudflare v86 bundle added three research modules to the GitHub archive branch `rusty-source-clean-review`:

- `src/research/d1-community-action-budget.js` (7,409 characters; commit `ba67fe168ae69f6217408d3ea33ce802f0ec854d`)
- `src/research/d1-research-repository.js` (6,881 characters; committed and confirmed present after the GitHub API returned an ambiguous 422 response)
- `src/research/rss-reader.js` (7,193 characters; commit `08d680857f026ab05a28b156be47367eaccd555e`)

The archive manifest now records 33 of 53 module sections. The attempted extraction of `src/content/moltbook-comment-draft.js` did not return a usable response and was not committed. The complete archive remains incomplete and cannot yet be used to reproduce or deploy v86.

The KV investigation now points to the retired `rustybollocks-moltbook-agent-rebuilt-staging` legacy importer as one plausible source because it alone among the sampled retired Rusty Workers has the `V3_LEGACY_IMPORT` KV namespace binding. This is still unproven without namespace-level usage attribution. Current live Rusty has no KV binding. Do not change or delete the legacy namespace until usage evidence is confirmed.


## Isolated v86 source recovery extended to 38/53 (2026-12-10)

Five further deployed bundle modules were recovered directly from Cloudflare and committed to `rusty-source-clean-review`: `src/content/idea-bank.js`, `src/content/moltbook-comment-draft.js`, `src/domain/resource-ledger.js`, `src/content/inspiration-context.js`, and `src/content/moltbook-performance-guidance.js`. The archive README lists exact file paths, lengths and commit references. This raises the recovered total to 38 of 53 modules. The remaining 15 modules include the largest runtime and content components, so source/build reconciliation is not complete.

The recovered files are deployed bundler module sections. They preserve the code currently in Cloudflare but may differ from original authored source due to bundling/transforms. They are not yet a buildable source tree. Do not deploy them or assume that the candidate branch is equivalent to deployed v86.


## KV quota investigation: current live Rusty ruled out; retired test runners are candidates (2026-12-10)

A read-only inventory of all 52 Workers whose names begin with Rusty found KV bindings on 15 Workers total. The current live Worker has **no KV binding**. The isolated test Worker has only `TEST_KV`. The remaining 13 KV-bound Workers are tagged `retired-not-live` and have no Cron triggers in their current settings. This is a much stronger explanation for the quota email being associated with historical test infrastructure rather than the active Moltbook-connected Rusty, although it does not by itself prove which namespace exhausted the daily quota.

The strongest code-level write candidates among those retired test Workers are:

- `rusty-readback-real-do-test`: `READBACK_KV` namespace `9af3cd59529b40dba407e5fab52e8dac`; deployed bundle contains 15 explicit `READBACK_KV.put` call sites and 26 `READBACK_KV.get` call sites.
- `rusty-ai-recovery-real-do-test`: shared `RESULTS` namespace `4fa324e302644d85951ca60da3a4ea52` and `MEMORY` namespace `3cf238dba90a4552a7ac352b1dadd5b5`; deployed bundle contains 2 `RESULTS.put` and 6 `MEMORY.put` call sites.
- `rusty-ai-caller-regression-runner-20261127`, `rusty-ai-failure-orchestrator-20261127`, `rusty-ai-recovery-missing-record-runner-20261127`, `rusty-ai-recovery-review-check-20261127`, `rusty-ai-test-caller-a-20261127`, `rusty-v126-isolation-runner-20261128`, and `rusty-v133-full-suite-runner-20261128` also contain explicit `RESULTS.put` call sites against shared namespace `4fa324e302644d85951ca60da3a4ea52`.
- `rusty-regression-harness-20261123`, `rusty-rollback-compat-test-20261128`, and `rusty-rollback-lab-20261128` contain `MEMORY.put` call sites in retired test code.
- The retired `rustybollocks-moltbook-agent-rebuilt-staging` V3 legacy importer has the `V3_LEGACY_IMPORT` KV binding but its deployed bundle has no `put` call sites; it uses `V3_LEGACY_IMPORT.get` only. It has no Cron trigger. It is therefore not the strongest put-quota candidate.

A seven-day Workers Observability query for five of the larger retired test workers showed historical request activity on 3–6 December and no aggregated events in the later 7–10 December intervals. The raw events included read-only audit requests to `rusty-ai-recovery-real-do-test`, which returned safe refusal/500 responses when live read-only bindings were unavailable; this confirms that at least some old test endpoints were publicly reachable and being requested during that earlier period. It does not prove KV puts were executed or that those requests caused the quota email.

**Conclusion:** stop treating the current live Rusty Worker as the KV writer; its binding inventory rules that out. The likely origin is one or more historical test runners using shared KV result/memory namespaces, with `rusty-readback-real-do-test` and the AI regression/recovery runners the first candidates to attribute. No Worker was disabled, no KV namespace was altered, and no data was deleted. Next safe action is namespace-specific usage attribution from Cloudflare billing/analytics or the exact quota email's namespace reference; then, if confirmed, disable or retire the offending test writer through a controlled change. Do not touch the live Worker as a supposed KV fix.


## Live v58 production-baseline archive (2026-12-10, 13:20 UTC)

The production live Worker bundle is now being recovered separately from the isolated test build. Thirteen key modules from live Worker `rusty-balls-v1-staging-readonly`, version 58 (`baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d`), have been archived in GitHub branch `rusty-source-clean-review` under `recovered/live-v58/`. The manifest is `recovered/live-v58/README.md`; it records exact deployed version, deployment ID, Cron cadence, module lengths and FNV-1a checksums. All 13 archived files were re-fetched from GitHub and verified against the extraction manifest.

The recovered live set covers the Worker entrypoint, scheduled handler, runtime factory, heartbeat engine/scheduler, D1 heartbeat runtime/repository, notification synchronizer, AI writing service, verification handler, D1 research repository, Moltbook research sources and research cycle. The remaining 40 of 53 module sections still need recovery.

Six selected source files on the GitHub candidate branch were compared with the corresponding live-v58 archived bundle sections. None are byte-identical. This is expected to include bundler transformation differences, so byte mismatch alone is not evidence of a functional mismatch; semantic comparisons must use the recovered code and known configuration values. The earlier source-to-source comparison still identifies 18 of 53 modules needing reconciliation in the offline candidate. Do not deploy the candidate based on byte hashes or test results alone.

The live-v58 archive is the current production baseline evidence. The isolated-v86 archive remains a separate test artifact with its fixture-only entrypoint. Keep the two recovery trees distinct and do not deploy either archive file directly. No live Worker or D1 changes were made.


### Archive inventory correction (2026-12-10)

The two previously pending deployed modules `src/content/idea-bank.js` and `src/content/moltbook-comment-draft.js` were recovered successfully after retrying with smaller extraction chunks. The isolated v86 GitHub evidence archive is now **40 of 53 modules**, not 38. The README on `rusty-source-clean-review` has been corrected. The 13 remaining module sections still include several large runtime and content files, so this remains a partial archive, not a deployable build.


## Live v58 deployed-module recovery complete (2026-12-10, 13:30 UTC)

**The complete 53-module section set from live production Worker v58 is now archived in GitHub.** The production Worker is `rusty-balls-v1-staging-readonly`, version `baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d`. All 53 module sections were extracted from Cloudflare's read-only content endpoint and saved under `recovered/live-v58/` on branch `rusty-source-clean-review`. Total extracted module text: 719,931 characters.

Manifest: `recovered/live-v58/MODULE-MANIFEST.json`; overview: `recovered/live-v58/README.md`. The archive was then re-fetched file-by-file from GitHub in three batches: **53/53 files passed length and FNV-1a checksum checks; zero mismatches**. This preserves every module section from the deployed bundle. The archive remains bundler-transformed output, not original source files, complete deployment payload, or a reproducible build. Do not deploy archive files directly.

This is the production baseline recovery milestone. The remaining engineering work is semantic reconciliation of these 53 deployed modules against the GitHub candidate source, restoring missing changes and preserving intentional improvements, then validating with GitHub Actions. The isolated v86 archive remains separate and currently contains 14/53 modules; no need to confuse its fixture-only wrapper with live production entrypoint.

No Cloudflare Worker, Cron schedule, live D1, KV, secret, or public-action setting was modified. Live operation mode remains `off` until its existing expiry at 00:00 UTC on 11 December; next official slot remains 00:15 UTC.


## Version-filtered CPU telemetry refresh (2026-12-10, 13:30 UTC)

A fresh Cloudflare Workers Observability query was run over the preceding 24 hours against the cloudflare-workers dataset, then filtered by exact Worker service name and exact deployed script-version ID. This corrects the earlier broad-window aggregate, which mixed older deployments with the current versions and must not be used as the current-version CPU summary.

**Live Rusty — version 58** (baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d): seven scheduled invocations since deployment, CPU **10, 14, 5, 11, 10, 10, 10 ms**. Mean **10.0 ms**, median **10 ms**, maximum **14 ms**. All seven corresponding scheduler logs show action=stay-off, ran=false, and zero public writes. This is still idle/off-path evidence, not active-workload CPU.

**Isolated Rusty — version 86** (99215a3d-8b91-4080-9688-57a240168eb7): seven scheduled invocations, CPU **5, 8, 7, 6, 19, 7, 8 ms**. Mean **8.57 ms**, median **7 ms**, maximum **19 ms**. The 19 ms outlier occurred at 11:15:09 UTC; the six other samples were 5–8 ms. This is the isolated fixture/test runtime, not a production-equivalent Moltbook workload.

**Important correction to prior telemetry:** an earlier aggregate grouped all events for the Worker name over 24 hours and reported averages/maxima in the 100–500 ms range. The raw event inspection shows those rows came from older deployed versions (including versions before the current v58/v86), and the same query also mixed an earlier */15 * * * * schedule. Those historical aggregate values are not attributable to current versions. Use exact version-filtered raw scheduled events for current CPU decisions.

**CPU gate:** not passed. Current live v58 has two of seven idle invocations above 10 ms (11 and 14 ms); isolated v86 has one of seven above 10 ms (19 ms). No active live-workload CPU sample exists because the live operation-mode marker is still off and every current v58 scheduled run reports stay-off. No configuration, D1 state, deployment or public action was changed during this telemetry refresh.

**Next:** inspect the exact trace for the isolated 19 ms v86 run; continue version-filtered sampling; verify live natural heartbeat after the scheduled off-marker expiry; only then measure active live CPU. Keep the CPU preflight candidate offline until its source and deployed-wrapper provenance are reconciled.


## Isolated v86 19 ms trace re-check (2026-12-10, 13:32 UTC)

The exact 11:15:07 UTC scheduled invocation was re-queried by trace ID c3eeffeafeb81b27c1516c91b5093de8. It is confirmed as version 86, outcome ok, CPU 19 ms, wall time 1,527 ms, with eight spans total (one scheduled root plus seven D1 spans). The D1 spans comprise five SELECTs, one UPDATE to the operation_mode singleton, and one INSERT ... ON CONFLICT DO NOTHING for a heartbeat_event. Individual D1 SQL durations were approximately 0.12–1.64 ms; the combined SQL execution time is far below the 19 ms CPU total. Therefore D1 SQL duration alone does not explain the CPU outlier. The trace does not expose scheduler-step JS CPU attribution, so the precise cause remains unknown. No test DB write was initiated by this inspection; the INSERT/UPDATE were recorded historical operations within the already completed invocation.

Next diagnostic: compare a new isolated scheduled trace with the same v86 code and no state transition against a trace with operation-mode transition, and instrument step boundaries in a future isolated-only build once source provenance is reconciled. Do not change live production or promote the current candidate based on this trace alone.


## Live D1 state re-check and offline workspace recovery blocker (2026-12-10, 13:35 UTC)

A read-only query of the live D1 database confirms the latest saved live heartbeat is `rusty-normal-20261210034500000`, started 03:45:48 UTC and stopped 03:46:00 UTC with status `allowance-exhausted`. Its report shows `aiVerificationChecks` used 662.766 against workingLimit 540, status exhausted; other major AI buckets remained available, including aiNeurons with 5,706.37 remaining and notification replies with 1,373.13 remaining. The report therefore directly supports the resource-specific exhaustion issue: verification exhausted while other budgets were available. At 03:46 Rusty checked notifications and saw 19 items, but the report confirms zero public actions confirmed and zero posts/comments/replies/follows confirmed. Do not describe this as the live Worker being stopped by a manually-set off marker; the saved heartbeat evidence identifies allowance-exhausted as the stop reason. No heartbeat report newer than 03:45 is present in the queried report set at this check; five post slots remain queued for later local-time slots. No D1 writes were performed.

Offline workspace recovery: the original Vercel sandbox session `sbx_G716KPnAkbOGMUTp8hLqjRj3KIC1` timed out. Its latest automatic snapshot exists (`snap_h18q7tARW0rtSuhAoTihFTDlnMVy`), but restoring it failed with HTTP 402 because the Vercel Hobby plan exceeded snapshot storage quota. File reads from the stopped session return HTTP 410. No snapshots were deleted and no billing/plan settings changed. GitHub `rusty-engineering-record` is documentation-only and does not contain the executable offline source. Offline candidate source and the 679-test run therefore remain un-recoverable from this session until the owner resolves snapshot storage or supplies/reconnects the source repository. Do not claim the offline CPU-preflight code is currently available to edit or deploy.


## Source recovery and GitHub migration — 2026-12-10 (supersedes earlier recovery blocker)

The persistent Vercel Drive `rusty-final-v1-source-20261207-a` was located and mounted read-only. It contains the complete source workspace; the earlier assumption that the source was unavailable because the sandbox snapshot omitted `/workspace` was incorrect. The complete tree is on local branch `rusty-cpu-preflight`, commit `f858376`, with 57 source files and 67 test files. The working tree was clean.

A fresh `npm test` run against that complete tree passed **687 tests, 0 failures, 0 skipped**. This is the authoritative current offline source-suite result. The earlier 647/669 result came from an incomplete reconstruction that combined the current bundle source map with an older archive-check test tree; it is superseded and must not be used as the current status.

The two previously local-only commits were published to GitHub. The verified branch is [`rusty-cpu-preflight-20261210`](https://github.com/neillwilliammartin-web/rusty-engineering-record/tree/rusty-cpu-preflight-20261210), head `f85837601b12dba7974d06efb38a649e7a0c837c`. It includes the current source, tests, and the two commits: `ce576c2` (live v58 reconciliation / allowance-hold isolation) and `f858376` (D1 preflight for off-mode Cron). The branch is for review; it has not been merged into main or deployed.

Two Wrangler dry-run builds succeeded:
- Production config: 725.48 KiB upload (176.03 KiB gzip), with live D1 and AI bindings, live agent identity, live mode false, and public actions true. This was a dry-run only. It is not deployment approval; the live Cron/config reconciliation remains a release gate.
- Isolated test config: 708.27 KiB upload (172.42 KiB gzip), with isolated D1 and TEST_KV bindings, zero-UUID test identity, and public actions false. This was a dry-run only.

No Cloudflare Worker, D1 database, KV namespace, secret, route, schedule, or public Moltbook action was changed. The live operation-mode state was not reset. The 687 offline tests do not close the outstanding real CPU, full-day AI-usage, 24-hour integrated-runtime, retired-verification, public-action, or writing-route evidence gates.

**Hosting direction:** GitHub is now the source-control/review home; Cloudflare Workers and D1 remain the runtime/state platform. Vercel was used temporarily to recover and publish the existing source. Retire Vercel only after the GitHub branch and Cloudflare deployment workflow are independently verified end to end.


## Wrangler schedule reconciliation follow-up — 2026-12-10

The candidate config mismatch identified earlier has now been corrected on the GitHub review branch `rusty-cpu-preflight-20261210`:

- `wrangler.production-live.jsonc` now declares the deployed live cadence `15,45 * * * *` instead of `*/15 * * * *`.
- `wrangler.isolated-test.jsonc` now explicitly declares the same two-per-hour Cron cadence, while retaining isolated D1, TEST_KV, the zero-UUID test identity, and `RUSTY_PUBLIC_ACTIONS_ENABLED=false`.
- `tests/worker/deployment-config.test.js` now checks the live cadence and asserts the isolated config remains isolated and public actions stay disabled.
- Updated full suite: **688 passed, 0 failed, 0 skipped**; `git diff --check` passed.
- Both production and isolated Wrangler dry-run builds succeeded again after the change.

This closes the Cron-expression mismatch in the candidate configs only. The production config still points to the live D1 and has public actions enabled; it is not a safe isolated deployment target. No deployment was run and no live Cloudflare setting changed. The isolated config remains the only candidate target for safe validation, subject to source/wrapper review and the CPU/allowance gates.


## GitHub Actions migration path — 2026-12-10

A Vercel-independent isolated deployment workflow has been added to the review branch at `.github/workflows/deploy-isolated.yml`. It is manual-only, restricted to branch `rusty-cpu-preflight-20261210`, requires the exact confirmation input `DEPLOY-ISOLATED`, runs `npm ci`, all tests and a Wrangler dry-run, and then deploys only `wrangler.isolated-test.jsonc`. It cannot deploy the live Worker.

The workflow requires the GitHub Actions secret `CLOUDFLARE_API_TOKEN`. No token has been generated or stored by ChatGPT, and the workflow has not been triggered. The owner must add a suitably scoped Cloudflare token before the workflow can run. No live deployment or Cloudflare setting change has occurred.

The workflow file is also present on `main` because GitHub requires a `workflow_dispatch` workflow to exist on the default branch. Its job guard still restricts execution to the source review branch and the exact confirmation input; there are no automatic push/PR deployment triggers. It remains blocked until the owner adds the `CLOUDFLARE_API_TOKEN` Actions secret.


## Final migration checkpoint — 2026-12-10

Final GitHub review branch pointer: `rusty-cpu-preflight-20261210` at `e5c13a302a9d43ff9811d48a387d45262af0930a` (source/config code commit `809c432`, plus recovery and workflow documentation). The branch contains the current source, tests, corrected Wrangler configs, recovery evidence, and the manual isolated-only workflow. The workflow is also on `main` so GitHub exposes its manual trigger; it remains guarded to the review branch and exact confirmation string.

The temporary Vercel recovery sandboxes have been stopped to release compute. The persistent source drive and recovery snapshots were preserved; none were deleted. Vercel is no longer needed for ordinary Rusty source editing or future deployment orchestration. GitHub Actions + Cloudflare is the intended path, pending the owner adding `CLOUDFLARE_API_TOKEN` and a successful isolated workflow run.


## GitHub CI proof — 2026-12-10 14:44 UTC

The recovered source has now been integrated onto a normal mainline-based draft PR: [PR #1 — Integrate recovered Rusty source for review](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1). This avoids the unrelated Git histories between the original source branch and engineering-record `main`. The PR is **draft and unmerged**; no production release is implied.

A GitHub Actions CI run completed successfully on the PR merge ref:
- Run: [48571447552](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48571447552)
- `npm ci`: passed; 0 npm audit vulnerabilities reported.
- Full test suite: **688 passed, 0 failed, 0 skipped**.
- Production Wrangler dry-run: passed; 725.48 KiB upload (176.03 KiB gzip); bindings shown include the live D1 and AI and `RUSTY_PUBLIC_ACTIONS_ENABLED=true`. Dry-run exited without deploying.
- Isolated Wrangler dry-run: passed; 708.27 KiB upload (172.42 KiB gzip); bindings shown include isolated D1, TEST_KV, zero-UUID test identity and `RUSTY_PUBLIC_ACTIONS_ENABLED=false`. Dry-run exited without deploying.
- GitHub Actions job completed with conclusion `success`.

The isolated deployment workflow remains manual-only and has now been updated to require branch `rusty-source-integrated-20261210` plus the exact `DEPLOY-ISOLATED` input. It deploys only `wrangler.isolated-test.jsonc`; no automatic deployment trigger exists. It still requires the owner to add the `CLOUDFLARE_API_TOKEN` Actions secret.

No Cloudflare Worker deployment, D1/KV write, secret change, or Moltbook public action occurred. The live Worker remains untouched. The 688 CI tests and dry-runs do not close the real CPU, full-day AI usage, integrated 24-hour runtime, retired verification, public-action or writing-route evidence gates.


## Isolated scheduled-handler fix and latest CI — 2026-12-10 14:49 UTC

The isolated candidate initially lacked a scheduled export despite declaring a Cron trigger. This was corrected before deployment: `src/worker/isolated-test-entry.js` now exports `scheduled`, delegates to the shared scheduled handler, and applies the D1-only off-mode preflight before creating the isolated runtime. Its runtime uses the fake AI adapter, outbound-fetch blocker, isolated D1/TEST_KV and public-actions=false.

A new regression test executes the isolated scheduled entrypoint against a future off-mode D1 marker and verifies `stay-off`, zero runtime steps and zero public writes.

Latest CI: [run 48572339753](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48572339753) completed successfully:
- **689 tests passed, 0 failed, 0 skipped**.
- Production dry-run passed (725.48 KiB / 176.03 KiB gzip).
- Isolated dry-run passed (733.62 KiB / 178.09 KiB gzip), showing isolated D1, TEST_KV and public-actions=false.
- No Worker deployment or live D1/KV mutation occurred.

Draft PR [#1](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1) is now mergeable but remains intentionally unmerged. The isolated deployment workflow is manual-only, restricted to `rusty-source-integrated-20261210` and `DEPLOY-ISOLATED`; it requires the owner to add `CLOUDFLARE_API_TOKEN`. Actual scheduled CPU performance remains unproven until the isolated candidate is deployed and measured.


## Isolated scheduled preflight correction and latest CI — 2026-12-10 14:50 UTC

Code review found the isolated test entrypoint did not previously export a scheduled handler. This is now corrected on `rusty-source-integrated-20261210`: it wires `createWorker({ createRuntime: testRuntime, preflight: readOperationModePreflight })` and exports `scheduled` to the isolated Worker. The runtime factory retains a blocked outbound-fetch adapter and test-only identity; the isolated Wrangler config retains isolated D1 + TEST_KV and `RUSTY_PUBLIC_ACTIONS_ENABLED=false`.

A regression test calls the scheduled entrypoint with a D1 fixture containing an unexpired off-mode marker and proves the preflight returns `stay-off`, `preflight=true`, zero runtime steps and zero public writes. It also verifies the exact D1-only SELECT. This is a deterministic unit proof, not a Cloudflare CPU measurement.

Latest GitHub CI run [48572357202](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48572357202) passed on commit `3a0b440e3bec3693c47186e774c64bd7bcc179db`: **689 tests passed, 0 failed, 0 skipped**, `npm ci` reported zero vulnerabilities, production dry-run succeeded (725.48 KiB / 176.03 KiB gzip), and isolated dry-run succeeded (733.62 KiB / 178.09 KiB gzip). Logs confirm production config binds live D1 and public actions true, while isolated config binds isolated D1 + TEST_KV and public actions false. Both builds exited in dry-run mode; no deploy.

Read-only Cloudflare checks at approximately 14:50 UTC confirm no new Worker deployments: live remains version `baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d` (deployment 09:47:58Z), isolated remains version `99215a3d-8b91-4080-9688-57a240168eb7` (deployment 09:58:52Z). Exact-version observability query found no scheduled invocation events for either version between 13:30 and 14:55 UTC. Live D1's latest heartbeat remains the 03:45 UTC `allowance-exhausted` record. Thus actual scheduled CPU and resumed live heartbeats remain unproven; do not infer that the preflight is deployed.

The isolated deployment is still blocked by the owner-supplied GitHub Actions secret `CLOUDFLARE_API_TOKEN` and manual `DEPLOY-ISOLATED` workflow dispatch. No secret was accessed, created or changed. No live Worker, D1/KV state or Moltbook public activity was changed.


## Isolated observability and final current-head CI — 2026-12-10 14:51 UTC

The isolated Wrangler config now enables full Cloudflare observability (logs, traces and issues; head sampling 100%, query strings redacted), matching the live monitoring configuration. A regression test asserts the isolated observability configuration so it cannot silently disappear from later releases. This is necessary to measure CPU on the first actual isolated scheduled invocations.

Current branch head: `7d0cc6c7ec679ac41134c8a4cf0f0b721a87cb01`. GitHub Actions run [48572736355](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48572736355) completed successfully on this exact head: **689 passed, 0 failed, 0 skipped**; production dry-run and isolated dry-run both passed. Logs confirm the production build is explicitly dry-run with live D1/public-actions=true, and isolated build is explicitly dry-run with isolated D1 + TEST_KV/public-actions=false. No deployment occurred.

The current draft PR remains open and unmerged. The isolated deployment workflow is manual-only, branch-guarded and deploys only the isolated config. The required owner-supplied `CLOUDFLARE_API_TOKEN` Actions secret is still a prerequisite. No production changes or public actions were performed.


## Exact deployed-version CPU telemetry refresh — 2026-12-10 14:55 UTC

Corrected the observability filter to use the actual schema field `$workers.scriptVersion.id` (not `$metadata.version`). Exact-version scheduled events are now confirmed for the deployed Worker versions over the latest 24-hour window ending 14:53:57 UTC.

**Isolated deployed Worker v86** — `rusty-isolated-test-worker-20261209`, version `99215a3d-8b91-4080-9688-57a240168eb7`:
- 10 scheduled invocations, all outcome `ok`.
- CPU ms: 7, 9, 6, 5, 8, 7, 6, 19, 7, 8.
- Mean 8.2 ms; median 7 ms; max 19 ms; one sample above 10 ms.
- Wall time range 147–1,527 ms.
- 19 ms outlier at 11:15:09 UTC; trace `c3eeffeafeb81b27c1516c91b5093de8`. Prior trace inspection showed seven D1 spans with each SQL operation 0.12–1.64 ms; D1 SQL duration does not account for 19 ms CPU. Exact JS/runtime cause remains unproven.

**Live deployed Worker v58** — `rusty-balls-v1-staging-readonly`, version `baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d`:
- 10 scheduled invocations, all outcome `ok`.
- CPU ms: 8, 6, 8, 10, 14, 5, 11, 10, 10, 10.
- Mean 9.2 ms; median 10 ms; max 14 ms; two samples above 10 ms and four exactly 10 ms.
- The 14:45 UTC scheduler log records `action=stay-off`, `ran=false`, zero public writes. This is not active workload evidence.

These are genuine Cloudflare scheduled-event CPU measurements for the deployed versions, but **neither CPU gate passes**: isolated has a 19 ms outlier; live has 11/14 ms overruns. Isolated v86 is the existing deployed test Worker, not the latest GitHub candidate commit. The new candidate branch has passed CI/dry-run but has not been deployed; its scheduled CPU remains unmeasured.

A read-only isolated-D1 query returned heartbeat-report rows with inconsistent/future timestamps (e.g. scheduled/created time later than payload update/finish time). Do not use those D1 rows as proof of new runtime heartbeat execution; use Cloudflare telemetry events as the authoritative invocation evidence.

Current GitHub source branch head `159bba96660578d82230dc21dd955cd17083ffc1` has two successful CI runs, including [48573474156](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48573474156): **690 passed, 0 failed, 0 skipped**, production dry-run and isolated dry-run passed. A second run on the same head also completed successfully. PR #1 remains draft and unmerged.

No Worker deployment, D1/KV write, secret change or Moltbook action was performed during this refresh.


## Cron replay ID and isolated observability fixes — 2026-12-10 14:54 UTC

Read-only inspection of isolated D1 showed its operation mode is `paused` after a recorded `heartbeat event ID conflict`. The scheduled handler previously derived worker-run IDs only from the Cron `scheduledTime`; a repeated delivery of the same scheduled event could reuse event IDs with changed event payloads. The candidate now adds a per-execution UUID to each worker-run ID while retaining scheduled time and step number. A regression test calls the same controller twice and verifies distinct IDs. This addresses the plausible collision mechanism; the exact historical conflicting payload is not proven.

The isolated Wrangler config now explicitly keeps observability, invocation logs, traces and issues enabled, and redacts query strings. The isolated scheduled entrypoint and D1 off-mode preflight are also wired.

Latest CI: [run 48573474156](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48573474156) passed:
- **690 tests passed, 0 failed, 0 skipped**.
- Production dry-run: 725.54 KiB / 176.05 KiB gzip.
- Isolated dry-run: 733.68 KiB / 178.11 KiB gzip.
- Isolated D1/TEST_KV and public-actions=false confirmed.

Draft PR #1 remains unmerged and mergeable. The isolated D1 paused state was not changed. No Worker deployment or live D1/KV write occurred. Actual scheduled CPU performance still requires the isolated deployment and version-filtered telemetry.


## Final branch and PR pointer — 2026-12-10 14:55 UTC

The source review branch is `rusty-source-integrated-20261210`, current head `72bd7d80edf4ddfadde8001a6523d3b5162cb84d`. Draft PR #1 is open, mergeable and unmerged. The latest code/test CI commit `159bba96660578d82230dc21dd955cd17083ffc1` passed run 48573474156 (690/690 tests plus both dry-runs); commits after that CI run only update review/status documentation.

The manual isolated deployment workflow is available from the default branch and guarded to this source branch plus the exact `DEPLOY-ISOLATED` confirmation. The remaining owner action is to add the scoped `CLOUDFLARE_API_TOKEN` GitHub Actions secret. No deployment has been triggered.


## CPU phase instrumentation added; latest CI — 2026-12-10 14:57 UTC

Added isolated-only scheduled phase timing to the candidate entrypoint. Each invocation now emits one structured log with durations for:
- D1 operation-mode preflight;
- isolated runtime construction;
- each scheduled heartbeat step.

The timings are collected per scheduled invocation and emitted together through the existing scheduler completion log, avoiding a separate log write for every phase. A deterministic test injects a small fake runtime and proves all three timing phases are emitted in order with finite non-negative durations.

Current source branch head: `328070e8060555ec84acbdf9a8d2e4e71c73140b`. GitHub Actions run [48573953477](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48573953477) passed: **691 tests passed, 0 failed, 0 skipped**; production and isolated Wrangler dry-runs passed. The isolated build size is 735.39 KiB (178.43 KiB gzip). The dry-run output confirms isolated D1 + TEST_KV and public actions false. Production dry-run still shows live D1/public-actions=true, but exits in dry-run mode; it did not deploy.

Latest real Cloudflare scheduled CPU evidence remains:
- Existing deployed isolated v86: mean 8.2 ms, median 7 ms, max 19 ms, one of ten over 10 ms.
- Live v58: mean 9.2 ms, median 10 ms, max 14 ms, two of ten over 10 ms. Its scheduled logs are stay-off with zero public writes.
The instrumented source is not deployed yet, so it has no CPU measurements. The 19 ms cause remains unknown; next isolated deployment should make phase timings available.

No Cloudflare deployment, D1/KV write, secret change or Moltbook action was performed. PR #1 remains draft and unmerged.


## Isolated validation deployment and no-send reporting — 2026-12-10 20:09 UTC

**GitHub-to-Cloudflare deployment path**
- GitHub Actions run [48635598327](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48635598327) completed successfully. Its job steps confirm that the full test step, isolated Wrangler dry-run, and **Deploy isolated Worker only** step all completed successfully.
- Read-only Cloudflare deployment inventory confirms the isolated Worker now runs version `de069389-a874-4cf7-bbe3-35d80a35e4e0`, deployed at 20:04:48.910 UTC.
- The live Worker was not changed: it remains version `baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d`, with Cron `15,45 * * * *`, live D1 and public actions enabled. No live deployment or setting change occurred.

**Isolation readback**
- The isolated Worker is bound to its separate D1 database `beef045c-1d5a-416d-b76b-0468a1065167` and separate test KV namespace `f5d978ef948d4d09a92e8ef26c6a4c34`.
- It uses the zero-UUID test identity, `RUSTY_PUBLIC_ACTIONS_ENABLED=false`, `RUSTY_ISOLATED_NO_NETWORK=true`, and the two-per-hour Cron `15,45 * * * *`.
- Cloudflare observability, invocation logs and traces remain enabled with query-string redaction.
- These settings provide strong configuration evidence of isolation. They do not, by themselves, prove that every diagnostic counter is labelled correctly.

**Latest-version telemetry**
- A read-only exact-version query for isolated version `de069389-a874-4cf7-bbe3-35d80a35e4e0` from 19:00 to 20:09 UTC found two HTTP fetch events: `/self-test` at 16 ms CPU and `/health` at 1 ms CPU. Both returned successfully.
- No scheduled invocation of this new version was present in that query window. Therefore these HTTP measurements are not Cron CPU evidence. The first post-deployment scheduled invocation must be measured separately.
- The deployed bundle contains the no-send branch: when the public-action transport is disabled, it records `public-actions-disabled-before-network`, avoids public readback and classifies the action as not visible rather than uncertain.
- The isolated `/self-test` route also deliberately calls the platform submit adapter to prove that the disabled-action guard rejects it. That is a blocked test attempt, not evidence of a network request or public Moltbook write. The previous diagnostic's “one public write” counter may therefore have been counting an attempted/blocked call; the counter's corrected display still needs to be verified with a fresh, safe report. Do not label it a confirmed public write.
- The 137 ms CPU observation from the earlier 19:45 diagnostic remains a valid finding for that earlier candidate/version and is not superseded by the two HTTP measurements above. The new version's scheduled CPU remains unmeasured.

**Next checks**
1. Read the next natural isolated Cron event for version `de069389-a874-4cf7-bbe3-35d80a35e4e0`; capture exact CPU, phase timings, outcome and any D1 spans.
2. Verify the public-write counter after the no-send reporting fix using the existing safe diagnostics only; confirm outbound non-GET attempts remain blocked and no Moltbook write occurred.
3. Continue reducing CPU without weakening isolation or changing the live Worker.
4. Keep the live Worker, live D1, schedule, secrets and Moltbook activity untouched. No production promotion is authorised by this checkpoint.

**Status remains IN PROGRESS — NOT READY FOR LIVE DEPLOYMENT.**


## Public-write counter root-cause audit — 2026-12-10 20:15 UTC

A deeper inspection of the **deployed isolated Worker bundle** found the remaining counter defect. The main heartbeat engine already treats both `not-sent` and `disabled` as not attempted. However, the separate community-action executor still used:

```js
const attempted = transportOutcome !== 'not-sent' || resolution.state === 'visible';
```

That expression incorrectly treats `disabled` as an attempt, so a guarded submit call can still be reported as one public write even though the public-action adapter rejects it before network access. This explains the earlier one-write diagnostic without establishing that anything was posted to Moltbook.

**Fix staged on the draft source-review branch only**
- Updated `src/application/community-action-executor.js` so a known `disabled` transport skips public readback and is counted as zero attempted/public writes.
- Added `tests/application/community-action-executor-disabled.test.js`, asserting disabled submit is not sent, no readback is attempted, the reservation is released, and `publicWrites=0`.
- Source commit: `6c9e531924fe0aa07898cb9e4ad293cf41f9c12e`.
- Regression-test commit / current PR #1 head: `061f8a1ee00e9637b8a671a80166601aae227f60`.
- PR #1 remains draft and unmerged. No CI run for this new head was returned by GitHub Actions at the time of this note; the new test is **not yet verified as passing**.
- The fix has **not** been deployed to Cloudflare. The currently deployed isolated bundle still contains the old counter expression. Live Rusty remains untouched.

**Next gate:** obtain a successful full `npm test` run on PR #1's current head, rebuild and deploy only the isolated Worker, then verify the next natural Cron and the same safe diagnostic show `publicWrites=0`. Do not promote to live until this is proven and the other release gates are closed.


## Post-deployment Cron delivery check — 2026-12-10 20:15:36 UTC

A second exact-version Cloudflare telemetry query was run after the 20:15 UTC scheduled boundary. It still returns only the two earlier HTTP fetch events (`/health` 1 ms and `/self-test` 16 ms); **no scheduled event is yet recorded** for isolated version `de069389-a874-4cf7-bbe3-35d80a35e4e0`.

The Worker schedule API still reports Cron `15,45 * * * *`, so the configured schedule exists, but the expected 20:15 invocation is not evidenced in telemetry. This is a separate blocker: investigate Cron delivery/observability before interpreting any absence of CPU records as a pass. No manual heartbeat or synthetic scheduled event was triggered. The next natural boundary is 20:45 UTC.

The disabled-action counter fix remains staged on draft PR #1 only; it has not been validated by CI or deployed. Do not deploy it until the full test suite passes. Live Rusty remains unchanged.


## Corrected disabled-action handling passes CI; first active isolated CPU measurement — 2026-12-10 20:19 UTC

**Regression fix**
- The first new CI run exposed a mismatch: the isolated runtime's public-action guard throws `code=PUBLIC_ACTIONS_DISABLED` and `notSent=true`. The test initially omitted the real `notSent` marker, and the executor did not map the explicit disabled code to the domain's `disabled` transport state.
- Corrected the executor to classify `PUBLIC_ACTIONS_DISABLED` as `disabled`, retain the no-send classification, skip readback after that known no-send, and count zero attempted public writes.
- Corrected the regression test to model the actual runtime error contract.
- Current PR head: `c5ae9080b750135598d4ecc743a20cba3131d901`.
- GitHub Actions PR run [48638194811](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48638194811) passed: **706 tests, 0 failures**, production Wrangler dry-run passed (727.86 KiB / 176.57 KiB gzip), isolated Wrangler dry-run passed (742.38 KiB / 179.76 KiB gzip).
- No deployment of this fix yet. It remains on the draft review branch.

**Cron delivery and first normal-mode scheduled measurement**
- The apparent missing Cron was a timing issue: the query was made before the 20:15 Cron event had arrived in telemetry. A later all-version query confirmed the natural scheduled event at 20:16:01.888 UTC for the expected 20:15 schedule.
- Exact isolated version: `de069389-a874-4cf7-bbe3-35d80a35e4e0`.
- Cloudflare recorded scheduled outcome `ok`, CPU **104 ms**, wall time **9,062 ms**, one scheduled step, and **publicWrites=0**.
- Structured step report: operation mode `normal`, action `start-normal-heartbeat`, status `completed-with-holds`, one step; phase durations: operation-mode preflight 134 ms, runtime creation 0 ms, scheduled step 8,904 ms.
- Trace summary: 68 spans, 9,102 ms trace duration, no trace errors. The detailed span-level CPU breakdown has not yet been obtained.
- This is the first real normal-mode scheduled measurement for the isolated candidate, not an off-mode preflight measurement. It is not a representative production/public workload: isolated D1 and fake AI/network blockers remain in place, and public writes stayed at zero.
- The 104 ms result is materially above the earlier off-mode 5–9 ms readings and requires investigation. Do not declare CPU compliant or release-ready. Compare against the verified applicable Cloudflare Free CPU limit and find the dominant active-step work before making further code changes.

**Next gates**
1. Inspect the scheduled trace and instrumented step timings to isolate the 104 ms CPU cost without enabling outbound network or public writes.
2. Obtain the next natural Cron sample at 20:45 UTC and compare CPU/phase timing.
3. Verify the corrected no-send counter on a newly deployed isolated version only after the current CI-passing fix is deployed; confirm `publicWrites=0`.
4. Keep draft PR #1 unmerged and keep live Worker, production D1/KV, schedule, secrets and Moltbook activity unchanged.


## CPU-limit verification: active path is above Workers Free limit — 2026-12-10

- Verified the current official Cloudflare Workers limits documentation (updated 25 November 2026): Workers Free allows **10 ms CPU per Cron Trigger invocation**. Paid allows 5 minutes by default for intervals under one hour. Source: https://developers.cloudflare.com/workers/platform/limits/
- The isolated normal-mode scheduled invocation measured **104 ms CPU**, therefore it is approximately **10.4× the documented Free per-invocation CPU limit**. Cloudflare's occasional over-limit execution flexibility is not a compliant operating strategy and must not be relied on.
- The 9,062 ms wall time is not CPU time; network and database waiting are excluded from CPU measurement.
- The trace summary showed 68 spans and no errors, but the available telemetry query did not provide per-span CPU breakdown. The Cloudflare app's deeper read path was declined by the account owner; do not retry that same protected path without the user's renewed approval.
- Static source review shows a normal-mode step can perform: London-day post-slot seeding, open/recoverable job loading, heartbeat and operation-mode persistence, profile check, notification sync, research/RSS cycle, and final resource/report snapshots. These are candidate areas, not yet proven CPU hotspots.
- Do not blindly lower the number of jobs or disable required departments. Do not treat a successful invocation as evidence that 104 ms is acceptable.
- Next engineering step is CPU profiling / phase attribution of the exact isolated scheduled path, then reduce synchronous JS work and unnecessary repeated parsing/serialization while preserving all required work. If Cloudflare's free 10 ms limit cannot support the full required workload after measured optimisation, stop and present the architecture/plan trade-off rather than silently degrading functionality or deploying it live.
- Current production/live Worker remains unchanged. The isolated candidate's 104 ms scheduled measurement was on version `de069389-a874-4cf7-bbe3-35d80a35e4e0`, with `publicWrites=0`.



## Latest candidate CI refresh — 2026-12-10 20:22 UTC

- Draft PR #1 remains open, draft and unmerged. Its current head at this check is `3f41c2bdde6ab88edffa89e0a06605ef80cbf588`.
- GitHub Actions run [48639045522](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48639045522) completed successfully on that exact head.
- Full offline suite: **706 passed, 0 failed, 0 skipped**.
- The test log includes individual safety regression cases for archived verification failure records RVF-001 through RVF-045. This demonstrates fail-closed handling coverage; it does not establish that the original redacted challenges can all be solved.
- Production Wrangler dry-run passed: 728.63 KiB / 177.23 KiB gzip.
- Isolated Wrangler dry-run passed: 743.15 KiB / 180.41 KiB gzip.
- These are test/build checks only. No deployment was triggered by this run.
- The previously measured isolated normal-mode scheduled invocation remains **104 ms CPU**, versus the documented Workers Free 10 ms per-Cron limit. No newer active-path CPU sample or CPU hotspot attribution has been verified.
- Keep the candidate unmerged and do not deploy live. The no-send classification fix is CI-verified in source but has not yet been confirmed on a newly deployed isolated version. Live Rusty remains untouched.



## Clarification: 24-hour replay evidence scope — 2026-12-10 20:23 UTC

The passing offline suite includes two different kinds of replay evidence, neither of which is a 24-hour production Cloudflare run:
- `integrated-24-hour-workload.test.js` simulates 96 scheduled wakes and all workload lanes, with fake AI usage and outbound/public actions blocked. Its scheduled-step implementation is a test harness, not the deployed Cloudflare Worker runtime.
- `actual-runtime-24-hour.test.js` exercises the D1-backed Rusty runtime across 96 simulated wake times and recreates the runtime object at each wake, but uses offline/fake AI, platform, notification and research adapters; it does not contact Moltbook or execute on Cloudflare.
- These tests provide useful offline workflow, persistence, restart, budget and recovery evidence. They do not establish live API behaviour, account-wide AI usage, or Cloudflare CPU compliance.
- The full 24-hour integrated replay on actual deployed Cloudflare infrastructure remains an open release gate. Do not describe the offline replay as a completed live 24-hour run.



## Candidate CI failure diagnosis and correction — 2026-12-10 20:27 UTC

- Candidate head `1ff6f6eb9f2ada9b8aac51498a185739dafe678c` failed full CI because `tests/worker/runtime-factory.test.js` contained invalid escaped double quotes in Unicode-mode regular expressions (`SyntaxError: Invalid regular expression`). The runtime source itself was not implicated by this failure.
- The test assertions were corrected to use literal string inclusion for escaped JSON inside the prompt. First correction removed the syntax error but exposed that the test was checking unescaped JSON; the second correction now checks the exact escaped JSON representation with `String.raw`.
- Latest candidate head: `e41f4e08096c78a7d57d7f439d5e4f8343bdf7a1`.
- GitHub Actions run [48640101319](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48640101319) completed successfully: **706 passed, 0 failed**; production dry-run passed (728.63 KiB / 177.23 KiB gzip); isolated dry-run passed (743.17 KiB / 180.42 KiB gzip).
- The isolated deployment workflow attempt [48638833494](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48638833494) stopped at its full test suite and skipped build/deploy because it ran before the test correction. Therefore it did **not** deploy the newer CPU optimisation.
- No deployment was performed by CI run 48640101319; it contains dry runs only. The latest isolated Worker remains the previously verified deployment until a separately approved isolated deployment is completed.
- PR #1 remains draft and unmerged. Live Rusty remains untouched.
- Release gates remain: active-path CPU evidence (prior 104 ms vs 10 ms Workers Free Cron limit), fresh isolated deployment and no-send verification, live/account-wide AI usage audit, and deployed-runtime 24-hour testing. Do not promote live.


## CPU static review follow-up — 2026-12-10 20:35 UTC

- Rechecked draft PR #1 metadata: still open, draft and unmerged; GitHub currently reports `mergeable=true`. This is repository mergeability only, not release approval. The release gates below remain in force.
- Reviewed the exact scheduled execution path in `src/worker/scheduled-handler.js`, `src/worker/isolated-test-entry.js`, `src/application/heartbeat-scheduler.js`, `src/persistence/d1-heartbeat-runtime.js`, `src/application/heartbeat-engine.js`, and `src/persistence/d1-heartbeat-repository.js`.
- The isolated active-path harness deliberately substitutes local profile, notification and research adapters and blocks outbound network. Its normal step still performs persistent operation-mode/heartbeat work, daily post-slot/job reconciliation, open and recoverable-held job loading, progress/event persistence, heartbeat state/lease work, and final resource snapshots.
- Static inefficiency candidates identified for measurement (not proven CPU hotspots):
  1. `listPostSlots(localDate)` currently loads up to 2,000 post-slot payloads and filters by local date in JavaScript; this is repeated by daily slot reconciliation.
  2. `getBudgetSnapshots(at)` groups D1 usage rows once, then scans the grouped rows separately for every configured budget bucket.
  3. `getAiUsageReport(at)` separately reads and iterates AI reservation rows for its purpose breakdown.
  4. Heartbeat execution includes multiple JSON payload parse/clone/serialize operations and state/report/event readbacks; D1 network/database waiting is not itself CPU time.
- These findings justify targeted profiling and bounded SQL-query review, but do not establish which item caused the measured 104 ms. No speculative source change was made and no required department/work lane was disabled.
- The isolated deployment workflow remains manual-only (`workflow_dispatch` with exact confirmation `DEPLOY-ISOLATED`) and deploys only `wrangler.isolated-test.jsonc`. No dispatch capability was available through the connected GitHub actions in this session, so no deployment was triggered or bypassed.
- Live Worker, live D1/KV, schedule, secrets and Moltbook activity remain untouched. The 104 ms active-path CPU sample remains the release blocker; next change must be supported by CPU evidence or a controlled, benchmarked optimisation followed by a fresh isolated deployment and real Cron measurement.


## Date-scoped post-slot query optimisation — 2026-12-10 20:37 UTC

- Candidate branch `rusty-source-integrated-20261210` now replaces `listPostSlots(localDate)`'s previous behaviour (load up to 2,000 post-slot payloads, parse them, then filter in JavaScript) with a date-scoped D1 query using the existing `day_utc` column and stable scheduled ordering.
- Added migration `0005_post_slot_day_index.sql` with a partial index on `(day_utc, scheduled_at, record_id)` for `record_type='post_slot'`.
- Added cross-date repository assertions, migration-index assertion, and updated both explicit SQLite migration fixtures to apply migration 0005.
- This is a bounded, semantics-preserving query optimisation based on observed code; it has not yet passed CI or been measured on Cloudflare. No CPU reduction is claimed until verified.
- Latest candidate branch head at this note: `811e19839f6b725b3d5af89ca44892ee1bdee759`. Full CI run [48641407454](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48641407454) was queued/pending at the time of this update.
- PR #1 remains draft and unmerged. GitHub now reports `mergeable=false`; branch comparison shows it has diverged from main (157 commits ahead / 49 behind). Do not merge or force-update; reconcile against current main only after the candidate checks complete and review the resulting diff.
- Clarification of CPU evidence: PR body records five real Cron samples on isolated Worker version 88 (9, 7, 5, 7, 6 ms), but all five were `stay-off`, `ran=false`, `publicWrites=0` with isolated D1 paused. These prove only the guarded off-mode path. Separately, the later normal-mode active-path sample on isolated version `de069389-a874-4cf7-bbe3-35d80a35e4e0` measured 104 ms CPU. The samples are not contradictory: they exercise different paths/versions. Active-path CPU remains unproven against the 10 ms Free Cron limit.
- No isolated deployment was triggered for migration 0005. No live Worker, live D1/KV, live schedule, secrets, or Moltbook actions were changed.


## Post-slot query optimisation CI result — 2026-12-10 20:39 UTC

- Latest candidate head `811e19839f6b725b3d5af89ca44892ee1bdee759`.
- GitHub Actions run [48641419336](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48641419336) passed on that exact head:
  - 706 tests passed, 0 failed.
  - Production Wrangler dry-run passed: 728.74 KiB / 177.23 KiB gzip.
  - Isolated Wrangler dry-run passed: 743.28 KiB / 180.43 KiB gzip.
- Run [48641407454](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48641407454) is a duplicate queued run and does not supersede the successful exact-head run.
- These results validate the new SQL query, index migration, date-isolation assertions and migration fixtures offline. They do not measure Cloudflare CPU and do not deploy anything.
- PR #1 remains draft, unmerged and currently reports mergeable=false; comparison to main is diverged (157 commits ahead / 49 behind). Reconciliation is required before merge review. No force merge/rebase performed.
- No deployment was triggered. Active-path Cloudflare CPU and fresh isolated no-send verification remain release gates; live Rusty remains untouched.


## Automated isolated deployment and migration verification — 2026-12-10 20:53 UTC

- The owner was rightly frustrated by the previous manual-only deployment process. The isolated deployment workflow now automatically runs on relevant pushes to `rusty-source-integrated-20261210`; no user-operated GitHub Actions dispatch is needed for routine isolated candidate updates.
- Workflow: [Rusty isolated validation and deploy](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48645006546), push event, commit `842c94d8ddf4b8db4c696473cbc1acdc46028ecd`.
- Result: **success**. Full offline test suite passed (706/706); isolated Wrangler dry-run passed; isolated D1 migration apply passed; explicit index verification passed; isolated Worker deployment passed.
- The first automated follow-up attempt exposed a workflow-only issue: the D1 verification step did not receive the Cloudflare API token, so deployment was skipped. The migration itself had applied successfully. The token was added to the verification step, and the subsequent workflow completed successfully. No manual action was required from the owner.
- The isolated D1 migration ledger now confirms all five migrations are recorded: `0001_research_history.sql` through `0005_post_slot_day_index.sql`. A read-only `sqlite_master` query independently confirms `idx_rusty_post_slots_day_schedule` exists.
- Latest isolated Worker: `rusty-isolated-test-worker-20261209`, version **105**, ID `492a4b43-0314-4652-8579-7621085e6414`, deployed 2026-12-10 20:53:31 UTC. Cloudflare deployment `f7b5b752-c450-407e-b9a8-6964b1931155` assigns 100% of traffic to this version.
- The deployed settings were re-read after deployment: D1 points to isolated database `beef045c-1d5a-416d-b76b-0468a1065167`; test KV points to `f5d978ef948d4d09a92e8ef26c6a4c34`; zero-UUID test identity remains configured; `RUSTY_PUBLIC_ACTIONS_ENABLED=false`; `RUSTY_ISOLATED_NO_NETWORK=true`; observability/logs/traces remain enabled with query-string redaction.
- The new D1 index is now deployed and active alongside the date-scoped query. This is a CPU optimisation hypothesis with the required database index present; **no CPU reduction is claimed yet**.
- Next measurement: the next natural Cron after deployment is the 21:15 UTC scheduled boundary. Capture exact version-105 CPU, outcome, phase timings and public-write count. The previous active normal-mode sample was 104 ms CPU versus the documented Workers Free 10 ms Cron limit; the CPU gate remains open.
- The public-write/no-send regression fix is included in the deployed candidate source. Reconfirm its safe diagnostic accounting and zero actual outbound/public writes.
- This deployment and migration affected only the isolated candidate resources. Live Rusty, live D1/KV, production schedule, production secrets and Moltbook public activity remain unchanged.
- PR #1 remains draft and unmerged. No promotion to live is authorised until the remaining CPU, AI-usage, replay, department and safety gates pass and the owner explicitly approves.



## Automated post-deployment isolation guard — 2026-12-10 20:55 UTC

- Added a post-deploy GitHub Actions verification step to the isolated-only workflow. After each candidate deployment it reads the Worker settings from Cloudflare and fails unless the D1 ID, test KV namespace, zero-UUID identity, `RUSTY_PUBLIC_ACTIONS_ENABLED=false`, and `RUSTY_ISOLATED_NO_NETWORK=true` all match the expected isolated configuration.
- The guard deliberately checks only the isolated Worker settings endpoint. It does not modify production resources.
- New automatic run [48645514351](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48645514351), commit `3bdd3910ea64db6d2fd210006935ff752b79e68a`, was queued at 20:55:41 UTC and is currently progressing through dependency installation. Await its final result before considering this additional guard proven.
- Existing verified isolated deployment remains version 105 with 100% traffic; the D1 index and migration 0005 are present.
- Next scheduled Worker Cron is 21:15 UTC. Active-path CPU measurement remains outstanding; no reduction from the 104 ms baseline is claimed.


## Version 105 isolated diagnostics and controlled normal-mode resume — 2026-12-10 20:55 UTC

- The deployed workers.dev health route returned `ok=true` and identified the isolated candidate runtime.
- The safe isolated `/self-test` passed: D1 repository read, isolated KV read, notifications/research/writing ports present, writing draft accepted and fake usage verified, public submit explicitly blocked, `publicWritesEnabled=false`, and zero injected outbound fetch calls. This is a fixture-backed candidate diagnostic, not proof of live Moltbook behaviour.
- The safe `/network-self-test` passed: public writes false, community actions unavailable, network guard enabled, 17 outbound attempts rejected before the injected fetch, zero injected fetch calls, and no errors. Profile and inbox reads were unavailable as intended under the no-network isolation flag; research reported safe source warnings.
- The `/d1-replay` route reported that today's replay marker already exists. No second replay was forced and no duplicate test records were created.
- D1 query-plan checks show:
  - The date-scoped post-slot query uses `idx_rusty_post_slots_day_schedule`.
  - The budget snapshot query uses `idx_rusty_usage_day_status`, with a temporary B-tree for grouping.
  - The AI usage report query uses `idx_rusty_usage_day_status`, with a temporary B-tree for ordering.
- Isolated operation mode was found paused after the earlier controlled 20:15 CPU run, with no active heartbeat lock and a completed-with-holds report for the prior logical heartbeat. To permit the next natural CPU measurement, that completed stale logical-heartbeat pointer was closed in the isolated D1 state using a version-checked update; operation mode is now `normal`, version 18, with no active logical heartbeat or pause marker.
- This resume affects only the isolated candidate. The deployed Worker still has `RUSTY_PUBLIC_ACTIONS_ENABLED=false` and `RUSTY_ISOLATED_NO_NETWORK=true`; no Moltbook write or outbound network is possible through the candidate's guarded runtime.
- The next natural isolated Cron boundary after version 105 deployment is 21:15 UTC. Capture exact version-105 CPU, outcome, phase timings and public-write count. Do not treat the diagnostic HTTP request timings as Cron CPU.
- The 104 ms active-path CPU result from the older version remains the previous measured reference. The CPU gate is still open until version-105 active-path telemetry is collected and repeated samples demonstrate acceptable operation.


## Automated CPU follow-up scheduled — 2026-12-10 20:56 UTC

- A one-time read-only follow-up is scheduled for 21:20 Europe/London to inspect the natural 21:15 Cron event for isolated Worker version 105.
- The task is restricted to the exact version ID `492a4b43-0314-4652-8579-7621085e6414`; it must report CPU ms, wall time, outcome, phase timings where available, and public-write count.
- The task must not trigger a Worker, write to Cloudflare, alter D1/KV, inspect or alter live Rusty, perform Moltbook actions, or retry the previously declined protected trace-access path.
- If no exact-version Cron record is available, the task must report that no measurement is available rather than infer a result.


## Automated isolated deployment guard — completed (2026-12-10 20:56 UTC)

- Workflow run [48645514351](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48645514351) completed successfully. All 10 steps passed: dependency install, full offline tests, isolated Wrangler dry-run, D1 migrations, CPU index verification, isolated deployment, and post-deployment isolation guard.
- Full offline test suite passed: **706 passed, 0 failed**.
- Cloudflare confirms isolated Worker version **106**, ID `6d68b410-89dc-4b6b-807b-7cb1c82f0def`, deployed at 2026-12-10 20:56:04 UTC. Deployment `ec8d3d91-9862-487d-8d97-19d588f79de9` assigns 100% of isolated Worker traffic to version 106.
- Read-back of deployed settings confirms isolated D1 `beef045c-1d5a-416d-b76b-0468a1065167`, isolated KV `f5d978ef948d4d09a92e8ef26c6a4c34`, zero-UUID identity, `RUSTY_PUBLIC_ACTIONS_ENABLED=false`, and `RUSTY_ISOLATED_NO_NETWORK=true`. Observability, logs and traces remain enabled with query-string redaction.
- Routine validation/deployment does **not** need to wait for the 15-minute Cron schedule. Candidate pushes trigger the isolated CI/deploy workflow immediately. Cron is only the scheduled Worker runtime heartbeat; an actual scheduled-workload CPU sample still requires either the next Cron or an explicitly safe on-demand invocation that exercises the same scheduled path.
- CPU compliance is still unproven. The earlier 104 ms active-path measurement remains the reference until exact-version-106 active-path CPU telemetry is collected. No CPU reduction is claimed.
- Live Rusty, live D1/KV, production schedule, production secrets and Moltbook activity remain unchanged. PR #1 remains draft and unmerged.


## On-demand scheduled workload execution — 2026-12-10 21:05 UTC

- Added an isolated-only `POST /run-scheduled-now` diagnostic endpoint to `src/worker/isolated-test-entry.js`. It calls the same `createIsolatedScheduledWorker().scheduled()` handler used by Cron, enforces a 60-second per-isolate rate limit, and uses the existing isolated scheduled runtime: zero public actions and outbound network blocked.
- The endpoint replays the latest due UTC :15/:45 slot, rather than the current wall-clock minute, so it exercises a real normal-mode scheduled step instead of returning `wait-for-normal-slot`.
- Added a test that requires `ran === true`, `publicWrites === 0`, and the scheduled-step timing record. Candidate CI run [48647051789](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48647051789) passed on exact head `9dc8f3454a5cb055f58fb10272f994df33c57b74`: **707 tests passed, 0 failed**; dry-run, isolated D1 migration/index checks, deployment, isolation guard, and immediate scheduled invocation all passed.
- The workflow now invokes the endpoint automatically after isolated deployment and validates the response. Routine candidate validation and scheduled-handler exercise no longer wait for the next Cron boundary.
- Verified isolated Worker version **112**, ID `0ca45c20-9749-49b7-9e3c-b2aea22ed4dc`, deployment `c7d7f082-c882-46be-af13-758c4ffdd5d4`, 100% traffic, deployed 2026-12-10 21:04:19 UTC. Settings read-back confirms isolated D1/KV, zero UUID identity, `RUSTY_PUBLIC_ACTIONS_ENABLED=false`, and `RUSTY_ISOLATED_NO_NETWORK=true`.
- On-demand run result: scheduled slot `2026-12-10T20:45:00.000Z`; action `start-normal-heartbeat`; `ran=true`; heartbeat `rusty-normal-20261210204500000`; status `completed`; step wall duration **5,703 ms**; phase wall timings: preflight 163 ms, runtime creation 0 ms, scheduled step 5,703 ms; public writes 0. The isolated profile check was unavailable because network is deliberately blocked. No external request or Moltbook action was made.
- **CPU milliseconds were not returned by the Worker handler or the GitHub job logs.** The 5,703 ms value is wall time, not CPU time. The previously measured 104 ms CPU result remains the release blocker; no CPU reduction or compliance is claimed. Obtaining the matching Cloudflare per-invocation CPU-ms field still requires the previously declined protected observability access path; do not retry it without renewed owner approval.
- This run exercised the scheduled-handler workload with the isolated test adapters and no external network. It is not a production/Cron event and does not replace representative natural Cron sampling.
- Live Rusty, production D1/KV, production schedule, secrets and Moltbook activity remain untouched. PR #1 remains draft and unmerged.


## Vercel snapshot incident and Vercel-independent recovery path — 2026-12-11

### What failed

- The Vercel Hobby team hit its Sandbox Snapshot Storage quota. The v98 build sandbox stopped after its execution window; attempting to restore it returned HTTP 402 for snapshot storage. The stopped session's filesystem read endpoint now returns HTTP 410 (`sandbox_stopped`). No billing change or paid upgrade was made.
- The source snapshot chain was left intact. No candidate or parent snapshot was deleted, because removing a parent before a verified recovery could destroy the only remaining recovery path.
- The normal Rusty release process must not depend on Vercel sandboxes or persistent Vercel snapshots.

### v98 artefact recovered from Cloudflare

- The v98 candidate is independently present on the isolated Cloudflare Worker `rusty-isolated-test-worker-20261209`.
- Cloudflare version: `852fbe4e-0f3b-491b-951e-216754e737d4`, version number 193; deployment `02861b23-7af3-408e-bab4-1e02b85ac654`, assigned 100% of the isolated Worker.
- The version settings carry the exact source commit annotation `ee2262315d860d401932d92d9d2ab43258eaf85c` and build tag `ci-v98-fix-20261211`.
- Read-only retrieval of the deployed module returned 848,320 bytes. Its SHA-256 is `2faf0c6e9d9b1a36aee6ff3d5c37efc085ca4f474e0b9e70a8890e1c7d6c07f9`, matching the recorded v98 candidate bundle hash exactly.
- The deployed version's bindings are isolated D1 `beef045c-1d5a-416d-b76b-0468a1065167`, test KV `568b184b34f742d685f726cae6a36a1f), zero-UUID test identity, `RUSTY_PUBLIC_ACTIONS_ENABLED=false`, and `RUSTY_ISOLATED_NO_NETWORK=true`. No live Moltbook writes were possible through this candidate.
- This recovers the exact compiled Worker artefact and proves its identity. It does **not** recover the original source tree or test files from the stopped Vercel session, and it is not a production deployment.

### Replacement release path: GitHub Actions + Cloudflare

- GitHub is the durable source and review record. GitHub Actions provides disposable hosted runners; Cloudflare Workers and D1 remain the runtime and state platform. No sandbox snapshot is required.
- On exact commit `14ff992a60f6afe48970c9d4f3f3afc8f4a88eae`, source CI run [48859091493](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48859091493) passed: all 829 offline tests, production dry-run and isolated dry-run.
- On that same commit, isolated validation run [48859080987](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48859080987) passed every step: full tests, isolated dry-run, isolated D1 migrations/index check, isolated-only deployment, configuration isolation guard, scheduled-handler self-test, writing/runtime self-test, outbound-network guard and D1 replay. The workflow deploy target is only `rusty-isolated-test-worker-20261209`.
- A later branch head `fbd520b0f9006d99c80376863d6aaebda9a2daa3` has failing inbox pagination and 24-hour notification-reply regression tests (runs [48859996195](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48859996195) and [48859996059](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48859996059)). This is a source/test failure, not a Vercel issue. Do not deploy that head until fixed and all checks pass.
- The replacement path is therefore proven operational on a passing commit, but every candidate still has to pass its own exact-head CI and isolated checks. Production promotion remains a separate release gate requiring explicit owner approval and exact version/configuration read-back.

### Permanent operating rules

1. No Vercel sandbox or snapshot is required for source changes, tests, builds or isolated deployment.
2. Candidate changes are committed to GitHub first. The GitHub Actions workflow runs the full suite and builds on an ephemeral hosted runner, then deploys only the isolated Cloudflare Worker and verifies its isolation.
3. Keep exact commit SHA, workflow run IDs, Worker version ID, deployed bundle hash, test results and binding read-back in the release record. Retain the exact build artefact in GitHub Actions artefacts or Cloudflare version history rather than keeping a mutable development VM alive.
4. Production deploy is a distinct, explicitly approved operation; tests and candidate deployment must never target the production Worker, D1, secrets, schedules or Moltbook public actions.
5. If Vercel is ever used for a one-off diagnostic again, create it as non-persistent. Any genuinely persistent sandbox must set snapshot retention to one snapshot with eviction deletion enabled. Vercel is no longer an operational dependency.

**Current release position:** v98's exact isolated compiled artefact is recovered and hash-verified; its original Vercel source workspace is not. The permanent GitHub Actions replacement is available and has successful end-to-end evidence. The latest later branch head still has failing tests and remains blocked. Production remains unchanged.


### Recovery workflow completed — 2026-12-11

- Recovery PR [#36](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/36) was merged to `main` as `d8cf8def676c71a1253d6f501adc21e82d60c61b`. It adds the v98 recovery provenance and read-only Cloudflare verification workflow only; it does not touch Rusty's production runtime.
- GitHub Actions push run [48895341264](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48895341264) and pull-request run [48895348225](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48895348225) both passed all steps.
- The workflow re-read Cloudflare version 193, its exact commit/tag annotations, the isolated D1/KV and safety bindings, and the 100% isolated deployment. It fetched the module through the Cloudflare read-only content endpoint and verified 848,320 bytes plus SHA-256 `2faf0c6e9d9b1a36aee6ff3d5c37efc085ca4f474e0b9e70a8890e1c7d6c07f9`.
- GitHub Actions artefact `rusty-v98-compiled-isolated-worker` was created (artifact ID `16579094313`, 203,165-byte ZIP, expires 2027-01-10). The durable source of the compiled copy remains Cloudflare's isolated Worker version history; the Actions artefact provides a convenient verified recovery copy.
- The first attempt to upload the full 848 KB text file through the GitHub Contents connector was caught by the checksum gate at 22,855 bytes. That incomplete copy was deleted. The final workflow avoids the connector size limit by retrieving the module directly on a GitHub-hosted runner and checking its hash before archiving it.

**Vercel dependency removed from the recovery path:** source, test and build work can be carried out by the existing GitHub Actions workflows on ephemeral hosted runners. The exact v98 compiled artefact is preserved independently. Do not rely on Vercel snapshots to resume work; do not change Vercel billing. The original v98 source workspace itself remains unrecovered, so future source edits must start from a GitHub source branch and pass exact-head CI plus isolated validation before production consideration.


### Live production v98 read-back — 2026-12-11 23:03 UTC

A subsequent read-only Cloudflare check found that production has now been promoted to v98. This supersedes the earlier point-in-time statement above that production remained on v97.

- Worker: `rusty-balls-v1-staging-readonly`
- Active production deployment: `04227c47-0996-4a36-94b1-d1aa31caf811`, 100% on version `1db9729f-c919-42e4-96b5-a154e26d651b`.
- Worker version number: 98; created `2026-12-11T23:02:55Z`; deployment `2026-12-11T23:03:05Z`.
- Version annotations: commit `ee2262315d860d401932d92d9d2ab43258eaf85c`, tag `rusty-v98-ee226231-20261211`.
- Production module retrieved read-only: `index.js`, 838,362 bytes, SHA-256 `3fe23ef587b15b0439e1a63f79759f1c2b0b4c8849b947fabb3de5761c1605e1`.
- The production deployment is **not** the isolated test bundle: it retains AI, production D1 `7d3e71bd-77c5-4840-9e72-f38686a900b6`, live identity `rustybollocks`, the existing `MOLTBOOK_API_KEY` secret binding, live test mode false and public actions enabled.
- Cron remains `15,45 * * * *`; its creation and modification timestamps remain `2026-12-11T16:12:18Z`.
- This verification was read-only; no production deployment or configuration write was made by the recovery/check workflow in this task.

The next scheduled production heartbeat after this deployment is the `23:15 UTC` slot. Its result still needs to be inspected independently before claiming the v98 runtime behaviour is proven in live operation.


## Notification drafting pacing race and isolated validation rerun — 2026-12-11

- Review PR [#35](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/35), branch `rusty-reliability-current-release-20261211`, current head `b7fde5f815de7719ed99d3fbd460ed2eab276d51`.
- Notification draft pacing cooldown is now **20 minutes**, below the production 30-minute Cron cadence. The next scheduled wake can take one bounded draft slot without allowing multiple drafts in the same wake.
- Pacing reservations now use the later of the scheduled wake timestamp and the live clock. This prevents stale-clock reservations and rejects retrograde timestamps safely.
- If pacing confirmation or the pre-AI attempt marker write fails, the code conditionally releases only the exact reservation owned by that attempt. The D1 delete compares `lastDraftAt`, so an older failed wake cannot clear a newer reservation.
- Tests now verify one draft per wake, continuation of saved notifications and busy comment pages across subsequent wakes, no duplicate drafts, and the conditional rollback behavior. Full offline suite: **831 passed, 0 failed**. Source CI [48898120536](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48898120536); production and isolated Wrangler dry-runs passed.
- Isolated validation [48898120493](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48898120493) passed every step: 831 tests, isolated D1 migrations/index, isolated deployment, config guard, scheduled-handler smoke test, runtime self-test, network isolation proof and idempotent D1 replay readback. Isolated version `b86ad9bc-44f8-47a6-a34a-85e1e1cd2ca7` received 100% of isolated Worker traffic; D1 `beef045c-1d5a-416d-b76b-0468a1065167`, test KV `f5d978ef948d4d09a92e8ef26c6a4c34`, zero-UUID identity, public writes disabled and network blocked were verified.
- The persistent isolated D1 had only 300/1,200 Neurons remaining in the community-comment lane and 2,735/3,575 in the notification lane. Therefore the ten-plus-ten live AI benchmark was explicitly **skipped**, with zero benchmark attempts, rather than falsely reported as a pass or failure. A previous clean-budget isolated run on candidate `14ff992a60f6afe48970c9d4f3f3afc8f4a88eae` recorded **10/10 community drafts and 10/10 notification replies** (run [48859080987](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48859080987)). The latest change is isolated to pacing, persistence rollback, tests and budget-aware self-test orchestration; the writer prompts/validators are unchanged.
- The D1 replay endpoint returned the existing completed-today marker with all 11 checks true; it did not insert duplicate replay records.
- **Production unchanged:** live Worker remains v98, commit `ee2262315d860d401932d92d9d2ab43258eaf85c`, version `1db9729f-c919-42e4-96b5-a154e26d651b`, 100%. Production D1/AI/secret bindings, identity, public-action setting and Cron `15,45 * * * *` were re-read and remain unchanged. PR #35 has not been deployed or merged to production; explicit approval remains required.


## Notification recovery and current operational lock — 2026-12-12 19:54 UTC

- Latest deployed Worker is v111, version ID `5cf1d9f8-f249-4c4f-8ff9-afdb6f9694de`, deployment `ba38d430-935b-42b3-a9af-bdfdeecd925c`, 100% traffic. Deployed source `c291c7ea2ff7d6ae1faed1fd498359c282a51588`; bundle SHA-256 `a663f33aba86678876babae030a7143d7d54e520473427ab82cc6017ea2dca3d`.
- PR #124 merged and released. Exact source CI 922/922, offline proof successful, production release run 49018760150 successful. The release did not call Workers AI or perform public writes; no D1 migration.
- Current production D1 operation mode: paused; stopReason allowance-exhausted; separate pause reason is unresolved public verification/drafting; operation version 622. The lock is not cleared by deployment or by midnight.
- At the release readback, the AI quota refresh was due at 00:00 UTC; next Cron remains 00:15 UTC. Check telemetry without inference after reset, reconcile uncertain public outcomes, and only resume through a version-checked update after the independent safety gate clears.


## Current live state — 14 December 2026 19:17 UTC

- Production release PR #333 merged as `4ebf556b76e91ce2c26458cbe407d4b8f42abc35`.
- Live Worker `rusty-moltbook-live`: version 179 (`5f541d4d-2cd0-425c-866a-b4f419646b08`), 100% traffic; exact bundle hash, production bindings and unchanged Cron `15,45 * * * *` verified.
- Full offline suite, fast PR feedback, verification regression suite, reproducible build/provenance checks, isolated runtime proofs and cross-isolate persistence all passed on the release candidate/merge commit.
- The genuine 19:15 heartbeat completed-with-holds: no public actions were attempted or confirmed; two were safely held because Moltbook returned 403 `geo_blocked` on public profile/notification/comment reads.
- Shared allowance is correct: 31 joined-discussion actions + 1 notification reply = 32/45 combined, 13 remaining. Ordinary comments 0/45; notification lane 1/15.
- AI resources were available. No eligible draft or verification challenge ran, so 99% SLO remains unproven; do not claim it is achieved.
- Next blocker: investigate Moltbook's `geo_blocked` response without bypassing its geographic restriction or weakening public readback. Continue only on natural :15/:45 heartbeats; no manual triggers or replay.


## 2026-12-15T06:32Z — First-pass writing and verification-efficiency release (v191)

- **PR #421:** https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/421 — merged to `rusty-production-release-20261211` as `847d64a994ece1aab0e9b43ffc3b1ce463b711a0`.
- **Release workflow:** source CI [49479635757](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49479635757), isolated runtime [49479635816](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49479635816), and controlled production release [49479959168](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49479959168) all completed successfully.
- **Tests/build:** full offline suite **1,193/1,193 passed**, zero failures or skips; exact-SHA proof generated; production build reproduced byte-for-byte; immutable candidate artifact verified. Offline proof: 100/100 comment drafts, 100/100 notification replies, 10/10 original posts and 10/10 arithmetic challenges. Proof generation used zero Workers AI calls, Cloudflare API calls, D1/KV operations, public writes or external fetches. These are offline benchmarks, not live SLO evidence.
- **Changes:** first-pass discussion/comment instructions now more clearly call for a natural British voice, a clear reason or useful consequence, and (where appropriate) a fresh thread-specific dry turn with a fair contrast. The 8/10 editorial gate and every category minimum are unchanged. Verification still uses two independent parses and the same local grounding/safety checks; a second internal retry is now allowed only when one first-pass parse is already locally valid and the other has a transient provider error. If both first-pass calls fail, Rusty stops after those two calls instead of spending two more calls without independent valid evidence. No public submission is retried.
- **Live Worker:** `rusty-moltbook-live`, **v191**, version ID `1af9c2ec-f313-4c78-a9ed-b32fe84ca65c`, deployment ID `1ba8fe5b-abf0-45a3-bc3d-8335998f9f1e`, **100% traffic**. Exact deployed `index.js` SHA-256 `955c8974bd5fd803f6421a3a2ebf5d6dc91bdf321302a482ff4ca808fea55ef2` matches the approved candidate. Candidate bundle archive SHA-256 `87c9f510eddc5fecced758e4d81fdaa9e119aab8a95f6a1622e0a8a7353a6d5b`.
- **Production settings:** DB and AI bindings, MOLTBOOK_API_KEY secret binding, Rusty agent identity, public actions enabled, live-test mode false, 100% allocation and Cron `15,45 * * * *` independently verified. Isolated D1/network/scheduled-handler checks and fresh-isolate persistence passed; temporary hostname and diagnostic token were removed. No D1 migration was applied.
- **Live SLO — still outstanding:** through the last pre-v191 natural sample, first-pass drafts are **23/50 (46.0%)** and verification first-pair success is **0/15 (0%)**. The 06:15 heartbeat ran on v190; there is no post-v191 natural sample yet. Do not claim the 99% targets have been met. The two 06:17 technical output-limit failures were excluded from the eligible draft denominator; one eligible quality rejection and one eligible first-pass success were added to the 48-outcome baseline.
- **Next acceptance:** inspect the next natural **06:45 UTC** heartbeat and its public readbacks. Track first-pass drafts, repairs, challenge first-pair results, solver calls, task-level AI reservations, public visibility, forum spread and follow activity separately. No manual heartbeat, replay, public test write, quota increase, paid service or quality-gate weakening.



## 2026-12-21T00:33Z — PR #943 deployed: D1 queue-scan and scheduled-post recovery fix

- **Source:** PR [#943](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/943) merged by the repository owner to `rusty-production-release-20261211` as `22672e2fc52275fb99b8ae5c2bd2aba968ff7e9c`. Candidate head `4000d8c89711ed32df550c794af163e6d22f9131`.
- **Exact-head and merge validation:** all five PR-head workflows passed. On the merge SHA, source CI [50701503111](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50701503111) and first-pass writing [50701503004](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50701503004) passed. The controlled production release [50701503035](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50701503035) completed successfully.
- **Artifact:** source-CI artifact [17396297869](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50701503111/artifacts/17396297869). Candidate archive SHA-256 `e411e577b4cbd8163cead486c1e15de2db1daa433df237b121e6fd9460e400b4`; deployed `index.js` SHA-256 `3b56ea57fd4e6c43d14e5c6f82e6a687aefeaa7b622db1a9260e4c60c7c16d0f`. The release workflow independently verified the live deployed bundle hash against the immutable candidate.
- **Production:** Worker `rusty-moltbook-live` is now **v327**, version ID `1cbe0be0-393d-4d24-a938-f4d7a970c457`, deployment ID `e768316f-78c8-42fc-aa18-b11fc15d6108`, deployed at `2026-12-21T00:33:39Z`. Independent Cloudflare readback confirms this version receives 100% traffic. Production D1 and AI bindings, agent identity, public actions enabled and live-test mode false are intact. Cron remains `15,45 * * * *`. No D1 migration or production D1 mutation was performed.
- **D1 reserve gate:** passed using trustworthy account-wide Cloudflare Insights for `2026-12-21T00:00:00Z` through `00:33:35Z`. Account-wide totals: 20,492 rows read and 639 rows written. The release retained the protected 1,250,000-read and 25,000-write reserve. No release-time D1 queries, reads, writes or migrations were performed by the Worker deployment itself.
- **Monitoring:** Worker observability remains enabled with 100% head sampling; persisted invocation logs and traces enabled at 100%; real-time Issues enabled; query-string redaction enabled; Logpush disabled; no Tail Consumer configured. The independent Cron CPU watchdog remains scheduled at `0,30 * * * *` and checks the four most recent natural Cron slots with a 15-minute grace period. Next scheduled watchdog check is 01:00 UTC, covering the post-release 00:15 and 00:45 natural wakes.
- **CPU baseline and follow-up:** before this release, four consecutive natural wakes were recorded above the Free Cron CPU allowance: 402.217 ms, 854.438 ms, 991.030 ms and 497.073 ms. The watchdog report [50697908799](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50697908799) classified these as successful invocations with repeated CPU overruns, not missing wakes. This release reduces broad D1 queue scans but does not itself prove CPU is now within the 10 ms allowance. Do not infer improvement until Cloudflare records the next natural post-release wakes. Compare each new CPU value with this baseline and investigate the largest remaining measured cost using offline profiling; do not replay heartbeats, generate traffic, run production profiling without explicit approval, or consume live resources for tests.
- **Release policy:** followed the canonical runbook. The isolated Cloudflare runtime remains disabled by policy; no test Worker was deployed. Production CPU attribution is tracked as post-release natural monitoring per the owner's 2026-12-21 direction. Free-tier reserve checks and exact artifact/deployment readbacks remain mandatory.


## 2026-12-25T15:32:02.767833Z — PR #1363 controlled production release completed

- PR #1363 was merged by the authorised owner at 15:30:03Z. Tested PR head `d91049e2e38b4b4852284ad4ae1cdf39abd63cea`; exact production merge/release commit `d79666029c637dccac22a75292409deb990910f0`.
- Controlled production release workflow [#51807358047](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51807358047) completed SUCCESS at 15:32:08Z. Its merged-SHA source CI #51807358015, first-pass writing #51807358120, offline CPU profile and all release gates passed. The five exact PR-head gates had also passed before merge.
- Production Worker `rusty-moltbook-live` is now **v417**, version `d131cf49-bc7f-4933-9cda-db17798b427f`, deployment `525b38a5-4838-44bf-8017-784676d83ec0`, created `2026-12-25T15:32:02.767833Z`, with **100% traffic**. Exact deployed `index.js` SHA-256: `2b1653d9f1484c1e9900537cced339d43323a2a8aae82f4669f0d092172603c1`; release workflow independently read back the same hash from Cloudflare.
- The production `RUSTY_RESEARCH_WORKFLOW` binding/resource, DB and AI bindings, intended agent identity, public-actions setting and live-test=false setting were verified. Cron remains exactly `15,45 * * * *`. Existing Workflow resource was already present; no new resource was created. Cloudflare Worker usage model remained `standard`; account-wide Cloudflare Free/D1 reserve gates passed.
- Release process used the controlled workflow's legacy-safe staging and idle guards. No D1 write or migration, manual Worker restart/pause, manual heartbeat, synthetic activity, challenge replay, public Moltbook action, paid service, model/secret/quota/plan/Cron change occurred.
- **Operational acceptance remains pending.** The release is not proof that the next natural heartbeat succeeds, comments publish, or Moltbook's rendered green Verified badges appear. Monitor only genuine scheduled heartbeats and read-only public readbacks. The next natural heartbeat is 15:45 UTC (Profile B); review at 16:00 UTC. No rollback or redeploy is indicated by this successful release.
- Policy in the merged source: one shared maximum of 50 published comments/replies per API key per UTC day across both profiles, no separate notification-reply publishing sub-cap, 25/25 pacing curve with spillover (not hard caps), maximum three public actions per heartbeat, 21-second spacing, bounded first draft plus up to two repairs. Draft attempts do not consume the public allowance.

**event_at:** `2026-12-25T15:32:02.767833Z`; controlled workflow completed `2026-12-25T15:32:08Z`; independent architecture/readback fetched `2026-12-25T15:32:24.374Z`.
