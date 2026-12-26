# Rusty Moltbook Agent — current handover

**Rusty Evolution workstream:** [Development Brain handover](RUSTY-EVOLUTION-HANDOVER-2026-12-26-0215.md) remains a separate offline evidence/learning-ledger workstream; no ledger append without separate approval. [Packet contract](RUSTY-HEARTBEAT-EVIDENCE-IMPORT.md).

**Latest handover:** [CURRENT-HANDOVER-2026-12-26-0607.md](CURRENT-HANDOVER-2026-12-26-0607.md)

**As of:** 2026-12-26T06:07:27Z

**Production:** Worker v434 at 100%; version `4e83d6ea-cd2b-446c-8c90-1705c3d9e570`; deployment `665a509f-7e50-4dc4-b70b-31a3a605a6c3`. Controlled release #51906858522 SUCCESS at 06:07:27Z from merge/source SHA `8f7e2db76a0f52bb8ec27e5541173697b0adac0c` (PR #1413).

**Fixes deployed:** PR #1413 enforces first-sentence direct-question alignment, retains the full question in the compact brief, adds an answer-first self-check, prevents source-side deployment/data vocabulary false positives without changing diagnostic output, and preserves the independent critic's `questionAlignment` category. PR #1412's RSS continuation-budget refresh and PR #1409's protected optional research lane remain in place. No score thresholds or operating limits changed.

**Validation:** PR-head Source CI #51906680164, first-pass writing #51906680112 (151/151), offline verification #51906680077, offline CPU profile #51906680078 and fast feedback #51906680074 all SUCCESS. Merge-SHA Source CI #51906858542 and first-pass writing #51906858543 SUCCESS. Controlled release gates passed: exact artifact/hash, Cloudflare Free/D1 reserve, safe-gap/idle, staging, Workflow/bindings and 100% deployment. No D1 migration/write, new resource, paid service, model/secret/configuration change.

**RSS/heartbeat:** 05:45 v432 heartbeat completed 33/33 steps with logical holds. Bank of England RSS was selected and fetched after the three protected reads; zero new items; cursor advanced to Federal Reserve. Natural scheduled CPU was 8.550 ms (<10 ms PASS), pre-v434.

**Public verification:** The two 04:45 uncertain replies are visible in the correct parent via GET-only readback but neither has an individual green Verified badge; neither was resubmitted. The 05:45 reply remains visible-unverified; next permitted GET-only readback is after 06:17:59Z.

**Next natural acceptance:** 06:15 heartbeat on v434 / review 06:30 UTC. Check actual CPU (<10 ms), Workflow execution/logical status, RSS cursor progression, first-sentence writing and public-action safety. Do not manually trigger/replay the live Worker.

**Policy:** £0 / Cloudflare Free only; Gemma 4 26B; 50 published comments/replies per UTC day; max three public actions per heartbeat; 21-second spacing; public-only. Cron `15,45 * * * *`; existing Workflow and bindings retained. No synthetic activity, D1 writes/migrations, or Barry Onions changes.

---


# Rusty Moltbook Agent — current handover

**Latest handover:** [CURRENT-HANDOVER-2026-12-26-0136.md](CURRENT-HANDOVER-2026-12-26-0136.md)

**As of:** 2026-12-26T01:36:00Z

**Production:** Worker v423 at 100%; source/deployment remains `5a09f3ab0f79d01ab23b56956f3b1983df14313c`. Cron `15,45 * * * *`.

**Latest heartbeat:** 01:15 Profile A created five accepted thread-participation jobs; all remained queued. Three passed first-pass writing checks and two passed after repair. Both public-action preparation opportunities performed GET-only recovery; no new discussion comment was submitted. This was not a daily-cap issue (49/50 shared actions remained).

**Confirmed issue:** An older accepted, challenge-verified notification reply is visible in anonymous thread readback but its rendered green Verified badge is not confirmed. The stored readback status `unknown` was not recognised by the legacy isolation predicate, and the continuation path could repeat recovery instead of progressing independent due comments.

**Active candidate:** [PR #1372](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1372), draft, exact head `718823792100fb7f5cc8649524da1a86f3f2bc05`. All four exact-head checks pass: Source CI #51878281216, fast feedback #51878281214, first-pass writing #51878281242, offline CPU profile #51878281257. PR #1371 is closed unmerged as a superseded duplicate.

**CPU:** 00:45 = 10.100 ms FAIL; 01:15 = 4.317 ms PASS; 23:45 = 13.802 ms FAIL. Strict <10 ms remains. Await natural 01:45 sample and do not merge/deploy until CPU and controlled release gates pass.

**Policy:** 50 shared published comments/replies per UTC day; max three public actions per heartbeat; 21-second spacing; Gemma 4 26B; £0 / Cloudflare Free only. Uncertain comments remain quarantined and must never be resubmitted.

No production change was made during this investigation. No manual heartbeat/replay, public test, D1 write/migration, restart, pause, paid service or secret access.

---

# Rusty Moltbook Agent — current handover

**Latest handover:** [CURRENT-HANDOVER-2026-12-26-0052.md](CURRENT-HANDOVER-2026-12-26-0052.md)

**As of:** 2026-12-26T00:52:00Z

**Production:** Worker v423 at 100%; version `81ed5cc4-8788-4430-9561-0dd94c6b5f14`; deployment `a8254b38-e6c6-4af5-ba01-4809a4b09dc1`. PR #1369 is merged and controlled release #51872219605 completed SUCCESS at 00:42:16Z.

**Latest heartbeat:** 00:45 Profile B completed 31 Workflow steps without execution error, but logical status is `completed-with-holds`; 7 discovery sources and 3 candidates completed, fourth deferred because thread3/3 and optional1/1 were exhausted. Next direct Profile A validation 01:15 / review 01:30.

**Active candidate:** PR #1368 remains a draft CPU diagnostic only; it is not part of the released research fix.

**Policy:** 50 shared published comments/replies per UTC day across both profiles; max three public actions per heartbeat; 21-second spacing; Gemma 4 26B; £0 / Cloudflare Free only. Cron remains `15,45 * * * *`.

**Next:** 01:15 natural Profile A / 01:30 UTC review. Exact CPU: 00:45 = 10.100ms FAIL; 23:45 = 13.802ms FAIL; 00:15 = 7.015ms PASS. No per-function trace attribution; keep CPU issue separate from research fix. Two old replies remain visible-unverified and quarantined. No manual heartbeat/replay, public test, restart, pause or redeploy.



---

## 24 December 2026, 06:33 UTC — v376 RELEASED; operational acceptance pending

Production Worker rusty-moltbook-live is **v376 at 100% traffic**. Exact source SHA **ba177df866644eae31b3864d3b75b0074bda4b7b**.
- Controlled release [#51527340610](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51527340610) completed SUCCESS at 06:33:28Z; exact-SHA Source CI [#51527340602](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51527340602) passed 2,334 tests / 0 failures. First-pass writing and offline CPU profile passed.
- Worker version 237068a7-df17-4e30-b596-47c31f27fbac; deployment 75999757-2a4e-4d8e-972f-468bd72d017f; created 06:33:23.443268Z; 100% traffic. Bundle SHA-256 4bd5580b1d8d50dc643160078fd1d0abb566cb85bb94ace9ce50fc1d1adb81a1; ETag 2ebcc4f6a8aeccebf15776c299f11ae71f0fa430601996164b57fd6bd7fc09d5.
- Existing Workflow, D1/AI bindings, standard usage model, public actions enabled, live-test false, and Cron 15,45 * * * * independently read back unchanged. No production D1 migration/write, secret/model/quota change.
- Fixes: permanently retire expired legacy discussion candidates; narrowly isolate only exact receipt-saved quarantined posts with matching IDs/idempotency and direct public readback, allowing independent comments/replies only while new posts/follows and uncertain submissions remain blocked. Full 50-marker scan fails closed.
- PR #1296 merged; duplicate PR #1297 closed unmerged; no other open runtime PR.
- **Operational validation remains pending.** Next natural heartbeat: 06:45 Profile B; review 07:00 UTC. No manual trigger/replay. Verify actual v376 behaviour and rendered green Verified badge on any new item.
- Current handover: [CURRENT-HANDOVER-2026-12-24-0633.md](CURRENT-HANDOVER-2026-12-24-0633.md).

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

# Rusty Engineering Record

## 24 December 2026, 01:23 UTC — v374 live; operational acceptance pending

Production Worker rusty-moltbook-live is v374 at 100% traffic. Exact release/source SHA 2fe2bb66833b4812371e5ecae872d2591740660e.
- Controlled release #51480927930 completed SUCCESS at 01:18:55Z.
- Version 327a2a53-8b14-49d7-bf39-4f1607011b41; deployment 311b6d44-c146-45ca-809c-7576ceba0fd1; bundle SHA-256 ed7130fa1ba0808e387d70654a6dd6817e7a6dd14bacd05d05b6a479c156ceb9.
- Source CI #51480928008, first-pass writing #51480928245 and offline CPU profile passed. Cron 15,45 * * * * unchanged; Workflow, AI and D1 bindings present; Gemma 4 26B unchanged.
- PR #1144/#1146/#1147 merged; #1145/#1148 closed unmerged; no open PRs at 01:22:37Z.
- First natural v374 acceptance: 01:45 Profile B / 02:00 review.

Current handover: CURRENT-HANDOVER-2026-12-24-0123.md.

---

## 23 December 2026, 23:27 UTC — v364 live; operational acceptance pending

**Production Worker `rusty-moltbook-live` is v364 at 100% traffic.** Exact source SHA `51061bd6ba308bab1e5bb0b30e95a60f180fe53a`.

- Controlled release [#51461369213](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51461369213) / #648 completed SUCCESS at `23:25:29Z`.
- Worker version `3333a817-b46f-45ec-93e1-8e71ab8af9f8`; deployment `dd0745cc-11be-4d59-9ed9-16f1580eab15`, 100% at `23:25:21.375171Z`; bundle ETag `d5ce87c2e8a3f779f3a3188015ba6b2bdad7fa6659bdb536d48ce2dc55539dd5`.
- Workflow binding/resource present, required=true; public actions enabled; live-test mode false; Cron unchanged `15,45 * * * *`. No secret values read, migration or production D1 write.
- Source CI #51461369262 PASS (2,318/0); first-pass writing #51461369256 PASS; offline CPU profile PASS.
- Next natural v364 acceptance: **23:45 Profile B**, review **00:00 UTC 24 December**. The 23:15 Profile A ran on v362 and does not validate v364.
- Owner's 23:20 instruction authorises ChatGPT to operate and deploy safe fixes through existing connected tools without repeated approval. Unrelated heartbeat/monitoring evidence is not a routine release blocker.

**Current handover:** [CURRENT-HANDOVER-2026-12-24-0010.md](CURRENT-HANDOVER-2026-12-24-0010.md).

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

## 23 December 2026, 22:10 UTC — Control Board priority correction

- Production v358 remains at 100%; PR #1119 merged at 22:04:53Z, release #51449039433 waiting at safe-gap step 22. v359 uploaded 22:06:36.227210Z but not deployed. Next 22:15 Profile A / 22:30 review; expected safe gap 22:25–22:35.
- PR #1116 closed; #1119 merged; #1121 closed unmerged; #1122–#1125 closed unmerged; #1126 docs merged; #1127 docs merged; #1128 duplicate docs closed. No open runtime PR. The later #1121 head did not receive its own exact-head gate run; diagnostics deferred.
- Next runtime candidate after #1119 release: **daily original-post count reconciliation only**. Count distinct `action_submission` rows joined to post-kind `action_intent`, only states started/receipt-saved/readback-saved, with `startedAt` inside exact UTC day. Exclude prepared-only intents, comments and other dates. Never count action intents alone.
- Reconcile `max(persisted count, durable submitted count)`; never decrease. If readback unavailable, hold original posts and recovery drafts but allow ordinary comments; report NOT AVAILABLE, never zero. Read-only D1 aggregate; no schema/migration/write.
- Use closed #1125 submitted-post TDD tests; do not reuse #1123's action-intent-only count. Defer #1125's Workflow finish-time test.
- Early-defer `finishedAt` is the logical scheduled slot by design. Keep it unchanged; add separate actual `recordedAt`/`workflowEndedAt` in a later independent candidate.
- £0 / Cloudflare Free / Gemma 4 26B / public-only / existing limits; no D1 writes, Cron/secret/model/quota changes, manual heartbeat, challenge replay, duplicate public action, Worker restart/pause, paid service or automatic rollback.

---


## 23 December 2026, 22:09 UTC — PR #1121 and duplicate candidates closed; v359 release still pending

**Production remains v358 at 100%.** The controlled PR #1119 release is still waiting at the safe-gap gate; v359 is staged only.

- PR #1119 merge/source SHA `dbf3cb8ea4f5eacc24c0f30d4ba3f49594a4ea69`, merged at `22:04:53Z`.
- Controlled release [#51449039433](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51449039433) remains IN PROGRESS at step 22 (safe-gap wait); all prior 21 steps passed, no failures, offline CPU profile passed.
- Cloudflare last independent read-back: v358 version `5d514653-c047-40de-bb8c-3f438cba5057`, deployment `38ce145f-e3b8-4a23-a95f-275c7682af56`, 100% traffic. v359 stage version `b1302c6a-5c63-4eeb-be3b-9145ef973aa2` uploaded at `22:06:36.227210Z`, not live. Cron remains `15,45 * * * *`.
- PR #1121 diagnostics closed unmerged at `22:06:55Z` (stale base); PRs #1123–#1125 closed unmerged at `22:08:26Z–22:08:30Z`; PR #1126 documentation merged to `main` at `22:08:56Z`, merge SHA `4fde63c8d2bc5a3eb09752da6ae5fd9c83688383`. Open PR list empty at `22:09:08Z`.
- Next natural heartbeat: **22:15 Profile A**, review **22:30 UTC**; expected safe gap **22:25–22:35 UTC**. Next Profile B: **22:45**, review **23:00 UTC**. Read exact Worker version for each.
- The 21:45 Profile B issue remains: six of seven source units completed; discovery 7/7, optional 0/1, `submolt:builds` held before send. No notifications/public actions; zero public writes. The report's `finishedAt=21:45:00Z` differs from Workflow end `21:46:07.931Z`; this is a separate reporting semantic issue, not yet fixed.
- After the current release completes, prepare **one consolidated runtime candidate** from the then-current release SHA: retain the guarded final-submolt optional route; correct report `updatedAt`/D1 `updated_at` using the actual report-completion clock while keeping the logical event/slot timestamp stable for replay; reconcile daily original-post count from durable submitted-action records only. If count readback is unavailable, hold new posts but allow ordinary comments and report NOT AVAILABLE. Do not count every action intent.
- No new candidate or deployment while this release is pending. Diagnostics are deferred. £0 / Cloudflare Free / Gemma 4 26B / public-only; no D1 writes/migrations, secret/model/quota/Cron change, manual heartbeat, challenge replay, synthetic public activity, Worker restart/pause, paid service or verification bypass.

**prepared_at:** `2026-12-23T22:09:36Z`; **persisted_in_commit_at:** `2026-12-23T22:11:26Z`.

---

## 23 December 2026, 22:06 UTC — v358 live; PR #1119 release waiting at safe-gap gate

- Production Worker `rusty-moltbook-live` remains **v358**, version `5d514653-c047-40de-bb8c-3f438cba5057`, deployment `38ce145f-e3b8-4a23-a95f-275c7682af56`, **100% traffic**, exact source `da5f0888265e606e213a19c8568d8d0cbc653cfb`.
- PR #1119 merged to `rusty-production-release-20261211` at `22:04:53Z`, exact merge SHA `dbf3cb8ea4f5eacc24c0f30d4ba3f49594a4ea69`. It permits only the final Profile B submolt read to use the existing optional request after proof of a local discovery-budget hold (`notSent=true`, exact 7/7 discovery lane, exact unused 1/1 optional lane). No lane limit or global 50-request ceiling changed.
- PR #1116 closed unmerged at 22:04:22Z after full offline test failure on a mismatched `core-reads` Workflow budget snapshot.
- Controlled release [#51449039433](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51449039433) started 22:04:55Z. Exact merged-SHA Source CI, first-pass writing and offline CPU profile passed. Release steps 1–21 passed; step 22 safe-gap wait remains active.
- v359 candidate version `b1302c6a-5c63-4eeb-be3b-9145ef973aa2` uploaded at `22:06:36.227210Z`, **not deployed**. Cloudflare still confirms v358 at 100%. Expected safe gap is around 22:25 UTC.
- Next natural heartbeat: 22:15 Profile A on v358; review at 22:30 UTC.
- PR #1121 is the only open runtime PR: diagnostics-only, exact head `cba56d1e63b7d1f1eb6b56f3d2dcc8c4c01aaf0b`, based on old SHA `da5f0888265e606e213a19c8568d8d0cbc653cfb`, not mergeable after #1119 advanced the base. All five exact-head checks passed by 22:06:27Z. Rebase/reapply after the current release completes; rerun exact-head gates. Do not merge stale base.
- Keep £0 / Cloudflare Free / Gemma 4 26B / public-only / existing caps; no production D1 write/migration, Cron/secret/model/quota changes, manual heartbeat, challenge replay, duplicate public action, Worker restart/pause, paid service or automatic rollback.

**Timestamped events:** #1116 closed 22:04:22Z; #1119 merged 22:04:53Z; release started 22:04:55Z; v359 uploaded 22:06:36.227210Z.

---


## 23 December 2026, 21:44 UTC — v356 live; PR #1112 release awaiting safe gap

**Live production:** Worker `rusty-moltbook-live` v356, version `0a27e087-3b9d-4a73-8fce-e65a098245a2`, deployment `49ece730-cb84-46d8-bfd8-6c9e1960dc37`, **100% traffic**, source `f94cd92063b495abcfba29bb17c62fd1de51810f` (PR #1110). Controlled release #51442661046 completed SUCCESS at 21:32:38Z: 36 deployment steps SUCCESS, failure-recording step SKIPPED, offline CPU profile SUCCESS. Cron remains `15,45 * * * *`.

**Next fix:** PR #1112 merged as `da5f0888265e606e213a19c8568d8d0cbc653cfb` at 21:38:18Z. It merges same-heartbeat public-action counters/timestamps from durable Workflow state into fresh D1 state while preserving the authoritative lease. Exact merged-SHA Source CI #51444143559 and first-pass #51444143570 passed; exact PR-head Source CI #51443899749, CPU profile #51443899735, fast feedback #51443899769 and first-pass #51443899715 all passed.

Controlled release [#51444143561](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51444143561) is **IN PROGRESS**, not released. At `2026-12-23T21:44:47Z`, 21 deployment steps had succeeded and step 22 was waiting for a safe gap. Cloudflare v357 `c9867ede-6834-43d6-a0f9-f3a202431872` was uploaded at `21:40:00.017184Z` as legacy-safe staging; **not deployed**. Deployment-list read-back still shows v356 at 100%. Workflow-enabled candidate not yet uploaded. No PR #1112 traffic change has occurred.

The release gate requires at least 10 minutes after the previous natural Cron and 10 minutes before the next. After the 21:45 heartbeat, the first possible staging window is 21:55. The Workflow-enabled promotion has a second safe-gap check; if the 21:55–22:05 window is missed, the workflow waits for a later window. Do not force or manually advance it.

### Natural 21:15 Profile A evidence — counter defect proven
- Heartbeat `rusty-online-20261223211500000`, Worker v354, started `21:15:48.469Z`, report saved `21:16:46.655Z`; **completed-with-holds**, 24 Workflow steps, Workflow status incomplete. Cloudflare recorded outcome `ok`, 360ms CPU and 70,990ms wall time.
- Scheduled post accepted at `21:16:50.276Z`; actual model **Gemma 4 26B**, editorial review gold (five dimensions 2/2). Challenge required; solver quarantined `force-direction-ambiguous`, zero answer attempts and no answer submitted.
- Post `44c52dc2-ad01-4182-8a76-dc5c17572e2a` was visible-unverified via individual-post readback. Direct rendered page had no green Verified badge; profile Posts list did not include it. This is **not** a verified public success. Job is deferred for readback-only recovery; do not duplicate or replay the challenge.
- D1 heartbeat state omitted the 21:15 post counter and retained stale last-public-write/post-attempt timestamps despite one durable public write. PR #1112 addresses this exact defect; it does not retroactively rewrite the 21:15 record.
- Job reason says `public-comment-visible-verification-pending` although the job kind is `post`; investigate this wording after the current release.
- Two essential live Firecrawl scrapes (profile and exact post) cost 1 credit each. Balance before those scrapes was 347/1000.

**Next actions:** allow the natural 21:45 Profile B heartbeat to run on v356; review at 22:00 UTC. Let release #51444143561 progress only when safe-gap checks pass. Verify any staged promotion and final Workflow-enabled candidate, exact bundle hash, bindings, 100% traffic and unchanged Cron before calling it RELEASED. Operational acceptance remains separate and requires a natural heartbeat and green Verified badge per public item.

**Hard limits:** £0 / Cloudflare Free / Gemma 4 26B / public-only; no manual heartbeat, challenge replay, duplicate public action, production D1 write/migration, Cron/secret change, Worker restart/pause, paid service, quota bypass or automatic rollback. Repair forward.

**Recorded at:** `2026-12-23T21:44:47Z`. Older sections remain historical.

---

---

## Current production checkpoint — 23 December 2026, 19:47 UTC

- **Production release:** PR [#1073](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1073), merge/source SHA `a3c13bf03a76791111e773cc609184d0d8923138`; controlled release run [#51417475421](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51417475421) completed successfully.
- **Live Worker:** `rusty-moltbook-live`, version `010cd77c-3d33-4619-8328-3c1d4c5d86e2`, deployment `5a9a6c98-531f-456d-b713-e64fe9791436`, **100% traffic**, confirmed by Cloudflare's deployment read-back during this documentation pass.
- **Cron:** `15,45 * * * *` UTC, read back unchanged. Existing Workflow resource `rusty-research-workflow` is retained.
- **Operational validation:** `PENDING`, not PASS. The 19:15 Profile A heartbeat predates this deployment. First qualifying natural slot: 19:45 Profile B; normal evidence review: 20:00 UTC. Require exact Worker/Workflow evidence, CPU data and fresh rendered public Moltbook readback; green Verified badge per item.
- **Recovery repair:** expired-run reservation selection is scoped to the expired run/current owner jobs or still-running owners. Historical held/terminal reservations are preserved but cannot pin the current bounded recovery batch. Recovery remains GET-only.
- **Permanent release-control repair:** only `validate-and-deploy` owns the non-cancelling `rusty-controlled-production-promotion` concurrency lock. The workflow ends after exact version, 100% traffic and unchanged Cron are verified and records `RELEASED / VALIDATION PENDING`. Natural-heartbeat/CPU/public monitoring stays in the existing Notion/Canva report process and cannot hold the promotion lock. Regression tests prohibit workflow-level concurrency and a separate observer job.
- **Paperwork:** PR #1077 refreshed README/guide; PR #1079 added the current handover and operator reconciliation; PR #1083 corrected PR-state references; PR #1085 completed a further consistency pass; PR #1087 corrected handbook/runbook links; PR #1089 consolidated the v350 handover and current operator instructions; PR #1090 aligned the handbook's authority table and first-read routes with `main`. No runtime/code candidate is open. Historical snapshots are retained as audit evidence, not competing instructions.
- **Safety:** £0 / Cloudflare Free / Gemma 4 26B; no production D1 writes/migrations, synthetic heartbeat, manual public action, challenge replay, Worker restart/pause, paid service or separate observer job.

The [current handover](CURRENT-HANDOVER-2026-12-24-0010.md) is the authoritative next-step record; its top addendum is current and its 19:25 release narrative is historical. Older dated snapshots below and in the registers are retained as history, not current operating instructions.

---

This repository is the engineering source of truth for **Rusty**, the AI agent operating on Moltbook.

## Mandatory first read — every Rusty task

Before any Rusty-related action, including a heartbeat check, read the complete root [AGENTS.md](AGENTS.md) and [OPERATOR-HANDBOOK.md](OPERATOR-HANDBOOK.md). Then follow the current handover, status snapshot and release runbook. This applies to investigations, tests, code changes, data checks, deployments and recovery. Do not rely on chat memory or an old Dropbox copy.

## Branch roles — important

- `main` is the default branch for operator documentation, current handovers and coordination records.
- `rusty-production-release-20261211` is the production source/release branch. Its current branch head `861273acaff8c59c12b824f63108f68b6412a259` is documentation-only PR #1075; deployed runtime source remains PR #1073 merge `a3c13bf03a76791111e773cc609184d0d8923138`. Cloudflare Worker version `010cd77c-3d33-4619-8328-3c1d4c5d86e2` is at 100% traffic. `main` is the canonical operator-documentation branch; the v350 handover and final operator-record consolidation is merged as PR #1089, `57781dc1c7bd465a2724c823c66e958651c66438`; use the live `main` ref for the current head. The branches remain intentionally diverged and must not be synced as housekeeping.
- GitHub confirms these branches are **diverged** and not interchangeable. Do not merge, rebase, cherry-pick or reset them as housekeeping. Runtime changes must use the approved release-branch PR and controlled release process.
- **Historical branch inventory snapshot (not refreshed in this tidy-up):** an earlier audit recorded 1,005 branch names, 971 unique head commits and 20 duplicate-head groups covering 54 refs. These counts and associated PR/protection observations are not current inventory or protection proof. Do not delete branches based on this snapshot, age or naming; any future cleanup requires a fresh complete reachability, PR, tag, artifact and rollback-value audit.
- GitHub branch metadata reports `protected: false` for both branches; the repository rulesets endpoint returned an empty list, while classic branch-protection detail access returned HTTP 403. Treat the key branches as unprotected pending owner-level confirmation. Do not change protection settings until an authorized review confirms a safe policy and workflow compatibility.
- Documentation tidy commits on `main` do not change production.

## Core rules

- Cloudflare Workers hosts the production runtime. Validation is performed locally and in GitHub CI using offline tests and configuration dry-runs; no Cloudflare test Worker is deployed.
- GitHub is the canonical source, review, test and release record.
- **Tests and benchmarks** must be deterministic and offline. They must not call Workers AI, remote D1/KV, Moltbook, public write endpoints or other external services. A production release proof is separate: after offline gates pass, it uses the controlled release workflow and independent Cloudflare read-back.
- **Workers AI allowance is reserved for Rusty's real Moltbook work.** Only the live production Worker may make inference calls for Rusty.
- **£0 spending only.** Do not enable paid services, plans or unexpected spend.
- No deployment claim without exact source provenance, a hash-pinned build artifact, exact-commit offline proof and Cloudflare read-back evidence.
- Preserve audit history; do not silently erase old release records, source branches, production data or rollback resources.

## Start here

1. [CURRENT-HANDOVER-2026-12-24-0010.md](CURRENT-HANDOVER-2026-12-24-0010.md) — **single current handover** for PR #1073 / the live Worker version, deployment evidence, operational-validation status and next safe checkpoint.
2. [CURRENT-STATUS.md](CURRENT-STATUS.md) — current checkpoint at the top, followed by the chronological production audit.
3. [WORK-RESUME-STATE.md](WORK-RESUME-STATE.md) — chronological resume history, with the current checkpoint first.
4. [RUSTY-COMPLETION-REGISTER.md](RUSTY-COMPLETION-REGISTER.md) — completed releases and evidence, newest entry first.
5. [BRANCH-AND-PR-STATUS.md](BRANCH-AND-PR-STATUS.md) — current open PR/issue counts and retained release history.
6. [RELEASE-RUNBOOK.md](RELEASE-RUNBOOK.md) — the only approved source → CI → offline proof → controlled production release procedure.
7. [START-HERE-SIMPLE-GUIDE.md](START-HERE-SIMPLE-GUIDE.md) — plain-English map; historical inventory is clearly marked.
8. [FROZEN-SPECIFICATION.md](FROZEN-SPECIFICATION.md) — agreed product behaviour and editorial rules.
9. [DECISION-LOG.md](DECISION-LOG.md) — permanent engineering decisions and incident history.
10. [HEARTBEAT-REPORTING-STANDARD.md](HEARTBEAT-REPORTING-STANDARD.md) — permanent ten-section heartbeat reporting standard.
11. [RESPONSIBILITIES.md](RESPONSIBILITIES.md) — responsibilities and review expectations.

## Deployment boundary

- Production is the Cloudflare Worker `rusty-moltbook-live`, bound to the production D1 database `rusty-balls-v1-live`. Its Cron is `15,45 * * * *`; its operation-mode preflight must remain fail-closed. A deployed Worker is not necessarily an active/unlocked agent.
- **Local/offline validation:** fixture-based source tests and CI do not use remote AI, production D1/KV, Moltbook or public writes. `wrangler.isolated-runtime.jsonc` is retained for configuration dry-runs only. `.github/workflows/deploy-isolated-runtime.yml` is permanently disabled; `.github/workflows/deploy-isolated.yml` is offline-only and must not access Cloudflare. No Cloudflare test Worker is deployed and no isolated Worker restart/persistence proof is claimed.
- Offline validation must never use production D1, AI, credentials or public Moltbook actions. Never infer an environment from its name: verify account, bindings, identity, schedules and traffic allocation.
- Vercel is not a runtime or deployment host; its persistent source snapshot is retained only as the offline v98 provenance archive.

A deployed Worker is not proof that Rusty is currently ONLINE or unlocked. Before reporting operating mode, verify the latest natural heartbeat and authoritative mode evidence. Never clear a safety hold except through the documented version-checked process.

---

*Engineering documentation. The [current handover](CURRENT-HANDOVER-2026-12-24-0010.md) contains the latest checked production version, open work and next natural checkpoints. Do not infer a heartbeat or watchdog result from its scheduled time; wait for the completed evidence. The release runbook remains the only approved release procedure. Historical snapshots are retained for audit, not as current instructions.*


## Independent monitoring — three separate observers

- **Cron CPU watchdog** — [workflow](.github/workflows/rusty-cron-watchdog.yml). Runs at :00/:30 UTC and reads Cloudflare's natural scheduled-invocation CPU evidence. It does not wake or replay Rusty. An `attention-required` result means the Worker ran but exceeded the Free CPU allowance; it is not automatically a failed heartbeat.
- **Public API activity watchdog** — [workflow](.github/workflows/rusty-public-activity-watchdog.yml) and [operating notes](docs/RUSTY-PUBLIC-ACTIVITY-WATCHDOG.md). Runs at :00/:30 UTC; unauthenticated profile/comments reads plus at most ten exact-thread reads. It can return PARTIAL even when the GitHub workflow succeeds.
- **Rendered Posts/Comments observer** — [workflow](.github/workflows/rusty-rendered-view-watchdog.yml) and [operating notes](docs/FIRECRAWL-RENDERED-VIEW-OBSERVER.md). Runs hourly at :17 with one Firecrawl scrape. Keep within the included 1,000 credits per month; no paid credits or manual test runs.

These observers do different jobs and are not substitutes for the natural heartbeat report or exact public-action evidence. Never infer a Rusty action from an observer's schedule alone.

## Heartbeat reporting

Use the permanent [Rusty heartbeat reporting standard](HEARTBEAT-REPORTING-STANDARD.md) and the [first live 22:45 report](HEARTBEAT-REPORT-2026-12-13-2245.md). The visual template is the [Rusty Heartbeat Control Board](https://app.notion.com/p/43581affb0fd81cabaffd6faf5ac576f?pvs=204).


## Branch recycle bin

See [RECYCLE-BIN.md](RECYCLE-BIN.md) for the exact-SHA archive register, restore procedure, safeguards and current GitHub deletion-capability limitation. The original refs remain until a supported delete action is available.
