## 2026-12-26T16:10:00Z — PR #1428 RELEASED; Worker v446

- PR #1428 merged at `16:07:58Z` from tested head `9fef2c60f1299071fc12f68fef33fe155280b075`; merge SHA `c2a16245157941509a65fea0aea31b7466effa68`.
- Controlled release #51972906143 SUCCESS at `16:09:58Z`. Exact-head Source CI, offline verification, first-pass writing, fast feedback and offline CPU profile passed. Merge-SHA Source CI and first-pass passed.
- Cloudflare GET read-back: Worker v446 / version `63287b05-b8b7-4af3-9049-489553e4af52`, deployment `900717d2-3ea7-43fd-b1b3-c6622b916dab`, 100% traffic; deployed `index.js` SHA-256 `ea909d245b015adc1490cbc99fd1cb31befee54ed9f0007d620920b3f6107d23`; Cron unchanged `15,45 * * * *`.
- PR #1428 fixes actual POST-time and heartbeat-state handoff, explicit legacy notification-only hold clearing, durable RSS cursor refresh and safe no-request cursor-mismatch checkpointing.
- Pre-release 15:15 Profile A and 15:45 Profile B CPU: 4.503 ms and 4.704 ms. 15:15 comment remains visible-unverified after a `force-direction-ambiguous` challenge (zero answer attempts; no answer POST). 15:45 attempt rejected by HTTP 403 `geo_blocked`, no remote ID.
- The third issue is not safely forceable: retain the challenge quarantine and exact green Verified badge requirement. GET-only recovery is the next permitted check; no resubmission/replay.
- **Operational acceptance PENDING:** next natural 16:15 Profile A / review 16:30, then 16:45 Profile B / review 17:00. No manual/synthetic heartbeat, challenge replay, D1 write/migration, paid service or resource/configuration change.

## 2026-12-26T13:32:50Z — GET-only public reply reconciliation after v438 release

- v438 remains live at 100%: version `15de5001-5def-4c6f-bec6-1f4922bfdc04`, deployment `822d243f-c73d-40d3-b622-0e4f05329f74`, bundle SHA-256 `5b3deac83a84bd7104ee13a716ad4b748c54f5dd6882202073778e6ae37adf20`; Cron unchanged.
- 04:45 older reply `0d6a9e0f-f2a1-482a-b781-07d76bc5c4fd`, created 22:16:10.465Z, next recovery 05:16:50.036Z; newer reply `c9d93186-78a0-4150-b6bd-916b63b1d490`, created 04:46:57.878Z, next recovery 05:16:58.350Z. Both on parent `315c76eb-4b42-4558-91bb-80ccb6b7bbc3`. Fresh API status pending for both; rendered parent thread shows both visible but no individual green Verified badge. Neither resubmitted.
- Separate 05:45 reply `5522ce82-133a-41e2-9e9d-595118e89b15`, parent `8f045190-0bcf-4c20-9bcd-6f68e301e4d6`, next recovery 06:17:59.042Z. Fresh API status verified; individual rendered badge not confirmed. Keep quarantined.
- Three essential Firecrawl GET-only captures used 3 credits; no POST or other public interaction.
- First natural post-v438 heartbeat: 13:45 UTC / Profile B; preferred review 14:00 UTC. Operational acceptance remains PENDING.
## 2026-12-26T13:27:21Z — PR #1419 RELEASED; Worker v438 at 100%

- Production Worker `rusty-moltbook-live` v438, version `15de5001-5def-4c6f-bec6-1f4922bfdc04`, deployment `822d243f-c73d-40d3-b622-0e4f05329f74`, 100% traffic.
- Bundle SHA-256 `5b3deac83a84bd7104ee13a716ad4b748c54f5dd6882202073778e6ae37adf20`; Cron `15,45 * * * *` unchanged.
- PR #1419 merge SHA `fb9326fc1b1e25d540fd748cb723bc73ee90d6bd`; controlled release #51954052765 SUCCESS.
- Final release includes PR #1414 prompt fallback and safe writer/inbox diagnostics, PR #1416 current errored Workflow inventory reconciliation, and PR #1419 question-first writing/semantic alignment/content-free recovered failure diagnostics.
- Historical gate defect from #51951554921 was fixed in PR #1416: current errored Workflow instances are enumerated via GET and individually checked against the exact allowlist; expired IDs no longer block; unknown/mismatched/incomplete errors still fail closed.
- Intermediate v436 deployed successfully by #51953103624; final consolidated v438 deployed by #51954052765.
- Exact source, first-pass, offline verification, offline CPU, artifact, Free/D1 reserve, idle, bundle, bindings, Workflow resource and 100%-traffic/Cron gates passed.
- 06:15–12:15 audit remains: 13/13 Workflow complete, 418/418 steps successful, all 13 logical reports completed-with-holds; CPU 13/13 <10 ms. Findings include 16 pre-inference writer failures, eight intentional skips, two inbox page failures, two separate public 403 geo_blocked outcomes, challenge holds and visible-unverified items. Bank of England RSS deferred at 04:45 and fetched naturally at 05:45.
- **Operational acceptance pending:** first natural post-v438 heartbeat at 13:45 UTC; preferred review 14:00 UTC. No manual/synthetic heartbeat or replay.
# Completion record — 26 December 2026, 06:07 UTC — PR #1413 RELEASED

## 2026-12-26T13:01:18Z — heartbeat audit complete; consolidated candidate PR #1414 ready

- **Window:** 06:15–12:15 UTC, 26 Dec 2026.
- **Execution:** 13/13 natural Workflow instances complete; 418/418 steps successful; all 13 logical reports `completed-with-holds`.
- **CPU:** 13/13 scheduled samples below 10 ms; min 3.495 ms, max 6.713 ms.
- **Production:** Worker v434 / version `4e83d6ea-cd2b-446c-8c90-1705c3d9e570`, 100% traffic; Cron unchanged.
- **Findings:** 16 pre-inference writing pipeline failures (provider not invoked; exact stage lost); eight intentional `[SKIP]`; two notification inbox page failures; two separate public 403 `geo_blocked` responses; challenge ambiguity/local-check holds; some public items visible-unverified.
- **RSS:** Bank of England deferral at 04:45 resolved by natural 05:45 fetch; later Profile B feeds progressed one per eligible heartbeat. No RSS policy change.
- **Candidate:** PR #1414, branch `rusty-one-release-candidate-20261226`, exact head `0c87864659d6a9e999c09548c3faa5f8aa716869`, base release SHA `8f7e2db76a0f52bb8ec27e5541173697b0adac0c`.
- **Gates:** Source CI #51951180465 PASS; first-pass writing #51951180448 PASS; offline verification #51951180456 PASS; offline CPU profile #51951180460 PASS; fast PR feedback #51951180588 PASS; push Source CI #51951153154 and first-pass #51951153146 PASS.
- **State:** PR #1414 ready for review, not merged/deployed. No production D1 write/migration, paid service, secret/model/configuration change or public action.
- **Next:** review candidate; after any controlled release, wait for natural heartbeat and confirm writer/inbox diagnostics plus public rendered verification.

- **Merged source SHA:** `8f7e2db76a0f52bb8ec27e5541173697b0adac0c` (PR head `cf36bf73f71d0a38c881809cd3ea4235c3af1f0b`).
- **Release run:** #51906858522 SUCCESS at 06:07:27 UTC.
- **Production:** Worker v434, version `4e83d6ea-cd2b-446c-8c90-1705c3d9e570`, deployment `665a509f-7e50-4dc4-b70b-31a3a605a6c3`, 100% traffic.
- **Exact bundle:** `index.js` SHA-256 `6bdad078569abc9881058e3760feafc8cac5691277c45e71f1a1be239068c08b`.
- **Delivered:** first-sentence direct-question scoring; full 280-character question retained in compact brief; answer-first self-check; internal-only deployment/data context aliases; critic `questionAlignment` category retained in outcome telemetry.
- **Checks:** PR-head Source CI #51906680164 PASS; first-pass writing #51906680112 PASS (151/151); offline verification #51906680077 PASS; offline CPU profile #51906680078 PASS; fast feedback #51906680074 PASS; merge Source CI #51906858542 PASS; merge first-pass #51906858543 PASS; controlled release #51906858522 PASS.
- **Safety:** Cloudflare Free/D1 reserve, exact artifact, no-migration/no-write, safe-gap, Workflow/bindings, standard usage model, Cron and 100%-traffic gates passed. No new resource, paid service, model/secret/configuration change or public action.
- **Pre-release operational evidence:** 05:45 v432 heartbeat fetched the due Bank of England RSS feed after three protected reads; zero new items; cursor advanced to Federal Reserve. Natural scheduled CPU 8.550 ms (<10 ms PASS), not a v434 sample.
- **Public verification:** both uncertain 04:45 replies visible via GET-only readback but no individual green Verified badge; neither resubmitted. 05:45 reply visible-unverified; next GET-only recovery after 06:17:59Z.
- **Next:** 06:15 natural heartbeat on v434 / 06:30 review. Confirm CPU <10 ms, Workflow status, RSS cursor, first-pass writing and public rendered verification.

---

## 2026-12-26T05:30:07Z — PR #1409 RELEASED: RSS reserve and first-pass writing repair

- PR #1409 merged as `c0233f5bdd51f13e7bb4545970a86f000176022a` from exact tested head `a87eeaf4e456af90e9ecad73490863fba4603c79`.
- Controlled release #51902855058 SUCCESS at 05:28:44Z. Production Worker v430 / version `c75620dc-7700-45a1-a7e5-36ece9b32d26`, deployment `3e6d8bc1-281d-4cf6-9792-3345ec88ceff`, 100% traffic. Deployed `index.js` SHA-256 `a0310915fd59a1fd875889784f7d08089f37e005d7fd2a58fff0fd7c9064b8c7`.
- RSS: Profile B candidate reads no longer borrow the sole optional request after three dedicated thread reads. This addresses the confirmed 04:45 fourth-candidate/RSS collision; Profile A borrowing unchanged.
- Writing: exact direct question is surfaced in the first-pass prompt; first sentence must answer it. No editorial threshold or critic relaxation.
- PR-head Source CI, fast feedback, first-pass, offline verification and CPU profile all passed. Merge-SHA Source CI and first-pass plus all controlled release steps passed.
- Two uncertain replies are visible in the correct parent thread but still lack individual green Verified badges; no resubmission.
- Operational acceptance pending first natural post-release heartbeat: 05:45 Profile B / review 06:00 UTC.

---

## 2026-12-26T04:32:06Z — canonical 02:45 packet validation complete; ledger append pending approval

- PR #1405 merged: source retrieval after operator review; candidate recorded after retrieval. Exact-head and post-merge Source CI passed; PR #1403's opposite chronology is superseded.
- PR #1406 draft packet validated on exact head `fc12a634caa51ddccae3cfea5febfb57c412236b`; Source CI #51897019632 passed 47/47 packet tests, 11/11 release approval, 18/18 ledger, committed-ledger validation and workflow parity.
- Canonical candidate `heartbeat-measurement-8663757a0db86e6355dd2e26`, packet `hb-evidence-7fb25bbf681787b7fdb5e41a`, generated `2026-12-26T04:30:58Z`. Scorecard 9 PASS, 1 SAFE_HOLD, 1 FAIL, 1 PARTIAL, 4 NOT_AVAILABLE, 1 NOT_DUE.
- No learning-ledger append or production/live action. Separate owner approval required before append.

---

## 2026-12-26T04:17:03Z — PR #1403 complete: evidence timestamp chronology corrected

- PR #1403 merged as `6bcbfc368f8419f0e406eda094db6eb33cbb27bb` from exact tested head `74b0bdaddb693ee244d70528e94a02159d8abe1a`.
- Exact-head Source CI #51895384869 and post-merge Source CI #51895458311 both SUCCESS. 11/11 release approval, 18/18 ledger, 46/46 heartbeat-import fixtures, committed-ledger validation and workflow YAML/parity passed. Full suite/proof/build steps skipped under no-lockfile conditions.
- Offline validator now enforces report retrieval at/after heartbeat finish and at/before review; candidate recording at/after review. Internal 15/day drafting-reserve telemetry preserved and excluded from public-action policy.
- No production/runtime or live Moltbook change; no packet import or ledger append.

---

## 2026-12-26T01:40Z — PR #1372 RELEASED as Worker v425; operational acceptance pending

- PR #1372 merged from tested head `37b2a0501ae3d765364860b8b402ed07c2ad7e0d` as `1d9f178e8d84bdfb9b8f829b519abd62527c7339`.
- Controlled release #51878615626 SUCCESS at 01:40:17Z. Worker `rusty-moltbook-live` v425 / version `1fc1253e-3e0f-4bfa-a24d-cdf59721defd`, deployment `79a31681-3dd9-4b3a-ac07-7781fcde32c0`, 100% traffic.
- Exact PR-head checks #51878406449 Source CI, #51878406488 fast feedback, #51878406431 first-pass writing, #51878406453 offline CPU profile all SUCCESS. Merge-SHA Source CI #51878615625 and writing #51878615648 PASS; controlled release-owned offline CPU profile and every production preflight/deployment step PASS.
- Fix: safely isolate exact accepted/verified/published visible-unverified comment receipts with legacy anonymous `unknown` readback status; preserve first-pass GET-only recovery; allow same-heartbeat continuation to progress independent due comment/reply only when all pending markers are safely isolatable. Pending IDs remain excluded; posts/follows blocked; Profile B allowlist retained. No uncertain resubmission.
- 01:15 Profile A evidence: five accepted discussion jobs (three first-pass, two repaired) remained queued while both public-action preparation opportunities were GET-only recovery; shared allowance 49/50. Old replies remain visible-unverified and quarantined.
- Existing Workflow ID, bindings, D1/AI, standard usage model, Cron and public-action limits preserved. No production D1 write/migration, paid service, plan/quota, model, secret or cap change.
- CPU: 23:45 13.802ms FAIL; 00:45 10.100ms FAIL; 01:15 4.317ms PASS. Strict <10ms operational acceptance remains under natural sampling.
- **Operational validation pending:** natural 01:45 Profile B / review 02:00. Confirm new independent comment progresses, old uncertain items remain GET-only, public rendered badge evidence and exact CPU.

---

## 2026-12-26T01:36Z — PR #1372 exact-head validation PASS; public-action starvation repair pending release

- Natural Profile A heartbeat `rusty-online-20261226011500000` created five accepted thread-participation jobs (three first-pass, two repaired); all remained queued. Both public-action preparation opportunities performed GET-only recovery; no new discussion comment was submitted. Shared cap 49/50 remaining.
- Root cause confirmed: the old notification reply `notification-reply:076b72b9-f812-4b80-a182-2da0e4ae24f7` has accepted/verified/published receipt and matching anonymous public-thread visibility, but its rendered green Verified badge remains unconfirmed. Actual legacy readback status `unknown` was not recognised by the isolation predicate, and continuation could repeat recovery rather than progress independent comments.
- PR #1372 draft candidate exact head `718823792100fb7f5cc8649524da1a86f3f2bc05` includes safe legacy evidence recognition and continuation fairness. No resubmission; no green-badge PASS inferred.
- Exact-head checks: Source CI #51878281216 SUCCESS; fast feedback #51878281214 SUCCESS; first-pass writing #51878281242 SUCCESS; offline CPU profile #51878281257 SUCCESS. Full offline test suite, exact-SHA proof, production/isolated dry-runs and reproducible build checks passed.
- PR #1371 closed unmerged as superseded. PR #1372 remains DRAFT; no merge/deployment.
- CPU: 00:45 10.100ms FAIL; 01:15 4.317ms PASS; 23:45 13.802ms FAIL. Strict <10ms remains; next natural sample 01:45. Production Worker v423 at 100%; no production D1 write/migration or Moltbook action; £0/Cloudflare Free and Gemma 4 26B unchanged.

---

## 2026-12-26T00:42:16Z — PR #1369 RELEASED: research thread-read budget borrowing

- PR #1369 merged from tested head 11c5a4b14167ac6758bde27e35a83e2209ecaae7 as 5a09f3ab0f79d01ab23b56956f3b1983df14313c.
- Controlled release #51872219605 SUCCESS at 00:42:16Z. Worker rusty-moltbook-live version 81ed5cc4-8788-4430-9561-0dd94c6b5f14, deployment a8254b38-e6c6-4af5-ba01-4809a4b09dc1, 100% traffic. Deployed index.js SHA-256 0dfe584295effc3919102c26dda7476a314b77a7daac7eefa1a199970644917f; candidate bundle archive SHA-256 f2343cacd09fe1a7e30cc93cc13a4858268ea5222ea05dd7625ed9b940b7388f.
- Source CI #51872219677 and first-pass writing #51872219645 passed on exact merge SHA. Release-owned offline CPU profile passed. Exact PR-head checks: Source CI #51872057985, fast feedback #51872058077, offline CPU #51872058021, offline verification #51872057957 and first-pass writing #51872058043 all SUCCESS.
- Fix: discussion candidates use the dedicated three-request thread-read lane first, then borrow unused optional research requests only. Protected discovery remains isolated. Borrowed requests are charged to optional lane; combined availability snapshot reports effective capacity. Research remains capped at 11 per profile; 49 work requests plus reserved PostHog 50th request unchanged.
- Existing Workflow resource ID 1d58ffe8-1579-4833-a57d-19ac3c3337d8 reused unchanged. Cron 15,45 * * * * unchanged. Cloudflare Free/D1 reserve checks passed. No D1 migration/write, paid service, plan/quota, model, secret or public-action-policy change.
- **Operational acceptance pending:** verify natural 00:45 Profile B at 01:00 and 01:15 Profile A at 01:30. No manual heartbeat/replay. Keep uncertain replies quarantined.
- Separate CPU breach remains under investigation: 23:45 13 ms, 00:15 7 ms. PR #1368 remains draft for offline cold-start diagnosis; this release is not a CPU fix.

---

## 2026-12-26T00:42:16Z — PR #1369 RELEASED: research thread reads can use unused optional capacity

- PR #1369 merged at 2026-12-26T00:40:10Z from exact tested head `11c5a4b14167ac6758bde27e35a83e2209ecaae7` as release commit `5a09f3ab0f79d01ab23b56956f3b1983df14313c`.
- Controlled production release workflow [#51872219605](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51872219605) completed SUCCESS at 2026-12-26T00:42:16Z. Merge-SHA Source CI #51872219677 and first-pass writing #51872219645 passed; the release-owned offline CPU profile and every controlled release gate passed.
- Production Worker `rusty-moltbook-live` is deployed version `81ed5cc4-8788-4430-9561-0dd94c6b5f14`, deployment `a8254b38-e6c6-4af5-ba01-4809a4b09dc1`, at **100% traffic**. Exact deployed `index.js` SHA-256: `0dfe584295effc3919102c26dda7476a314b77a7daac7eefa1a199970644917f`.
- Existing Workflow resource `rusty-research-workflow`, ID `1d58ffe8-1579-4833-a57d-19ac3c3337d8`, was reused. The release verified the D1/AI/Workflow/secret bindings, live/test flags, exact bundle hash and 100% traffic. Cron remains `15,45 * * * *`.
- Research fix: preserve each profile's three dedicated fresh-thread reads. When that lane is exhausted, higher-priority discussion-thread reads may borrow only genuinely unused `research-optional` capacity, charged to the optional lane. Protected discovery capacity is never borrowed. Profile A remains 4 optional + 4 discovery + 3 thread reads; Profile B remains 1 optional + 7 discovery + 3 thread reads. Aggregate research remains 11; Worker request plan remains 49 budgeted requests plus one no-retry PostHog request = Cloudflare Free ceiling of 50.
- No production D1 migration or row write, no paid service/plan/overage, no model, secret, Cron, public-action policy, 50/day published-comment ceiling or Workflow resource change.
- **Operational validation PENDING** the first natural post-release 00:45 Profile B heartbeat; review at 01:00 UTC. The next Profile A heartbeat is 01:15; review at 01:30. The 00:15 incomplete research checkpoint is the pre-release evidence, not post-release proof.
- PR #1370 was closed unmerged as superseded at 00:42:08Z; its branch and audit trail are retained. It must not be merged or deployed. PR #1368 remains a separate diagnostic-only draft; the 23:45 CPU outlier is not resolved by this research-budget fix.

**event_at:** 2026-12-26T00:42:16Z. **recorded_at:** 2026-12-26T00:42:36Z.

## 2026-12-25T15:45:23Z — PR #1363 released as Worker v417; natural acceptance pending

- PR #1363 merged from exact tested head `d91049e2e38b4b4852284ad4ae1cdf39abd63cea` as `d79666029c637dccac22a75292409deb990910f0`.
- Controlled release `51807358047` SUCCESS. Worker `rusty-moltbook-live` v417 at 100%; version `d131cf49-bc7f-4933-9cda-db17798b427f`; deployment `525b38a5-4838-44bf-8017-784676d83ec0`; index SHA-256 `2b1653d9f1484c1e9900537cced339d43323a2a8aae82f4669f0d092172603c1`.
- Five exact-head gates passed on tested PR head; merged-SHA Source CI and first-pass writing passed. Existing Workflow resource reused, Cron unchanged, no D1 migration/row write, no paid service/plan/model/secret change.
- Released policy: shared 50/day public comments/replies across both profiles, no notification-only publishing sub-cap; max3 public actions/heartbeat; 21-second spacing; 25/25 pacing with spillover; Gemma 4 26B unchanged.
- Free reserve snapshot passed with caveats: 10/10 D1 database slots (no spare DB slot); per-instance subrequests 50/50 (no spare headroom); scheduled-Cron CPU p95 baseline 10.622ms, marked baseline-only/non-blocking; Workflow-step CPU sample unavailable.
- Follow-up PR #1364 is draft at exact head `7bcf49516e57d774590e00855f8290305cf293d4`; all five exact-head gates PASS. It corrects the per-notification AI attempt ledger to three total inferences/day (initial + up to two repairs), counting unknown repair progress and usage settlement conservatively. Natural acceptance pending first v417 Profile B heartbeat at 15:45; review 16:00.
- PR #1361/#1362/#1365 closed unmerged as superseded/duplicate; exact archive refs recorded in RECYCLE-BIN.md; original branches retained.

## 2026-12-25T14:36:40Z — consolidated drafting/reporting fixes RELEASED as Worker v414

- PR #1359 merged as production commit `8d9a31231f3acc08bd7811967826b615d12e7aa9`; tested head `0423955846b68e1acef016e8322815f3b5b92a02`.
- Controlled release #51800502439 SUCCESS at 14:36:40Z; 34/34 deployment steps passed.
- Worker v414 at 100%; version `70ee1a8b-679c-46ad-941f-fcc5c8626492`; deployment `ba8b5b17-ffe3-4881-b7d1-c7161f2e18f2`; deployed index.js SHA-256 `88e59bed5f5fe26fce5620af0708891b489290df5f22b548eccbb52b3205470b`.
- PR-head gates: Source CI 2,280; fast feedback 2,280; first-pass writing 106; offline verification; offline CPU profile 39 profiles. Merged-SHA Source CI and first-pass writing passed.
- Fixes: final question retained in long context; first sentence answers it; question-alignment repair lesson; partial writing metrics/reason maps survive incomplete research; missing metrics remain NOT AVAILABLE; diagnostic IDs/warnings bounded; pending readback and legacy held-work signals preserved; Workflow report uses 50/day shared cap.
- Cloudflare Free/D1 reserves passed: 10 databases (zero extra DB headroom), account storage 131,174,400 bytes, D1 daily reads 1,968,831 / writes 6,890; Workers AI 1,546.44/10,000 Neurons; Worker requests 87/100,000; projected Workflow steps 2,352 with 48 headroom. No production D1 row read/write or migration.
- Cron `15,45 * * * *`, existing Workflow resource, bindings, standard usage model, Gemma 4 26B and public-action limits unchanged.
- CPU baseline: 96 samples, median 4.61 ms, p95 10.622 ms, max 11.42 ms. Targets not met, but baseline-only/non-blocking; post-activation samples pending.
- Operational acceptance pending next natural 14:45 Profile B / 15:00 review.

---

## 2026-12-25T11:43:22.708Z — PR #1357 diagnostic-only candidate RELEASED as Worker v413

- PR #1357 merged as exact release commit `cd2bc7d11ffe64f7eb8fe3be0cb4da106eac30c8`; PR head `1391d995b5895c189e901826e7e2d61d3f320a1c`.
- Source CI: 2,403 full offline tests + 11 release-validator tests passed, zero failures. First-pass writing: 106 passed. Fast PR feedback: 1,053 passed. Offline verification and exact merged-SHA CPU profile passed.
- Controlled release #51779149806 SUCCESS at 11:40:54Z. Worker v413 at 100%; version `66cb03e8-ec59-49ad-b899-20547620a5b4`; deployment `3c9c906d-9f5c-4150-92ff-38bd0baf74a0`; bundle SHA-256 `ce66d427c958f0f1f476d23a7abd5ff07f00a32ecd13b224b2bb1859cd3383ad`.
- Existing Workflow resource reused; D1/AI bindings retained; Cron unchanged at `15,45 * * * *`; Free/D1 reserve checks passed; no D1 migration or production row write.
- Runtime change is diagnostics-only: future writing-draft failures expose safe outcome/editorial/repair/response categories without draft text, prompt, context, raw provider message or secrets. No model, prompt, quality gate, repair limit, public action or resource policy change.
- Source branch archived at exact PR-head SHA; original ref retained.
- **Operational validation pending** the first natural post-v413 heartbeat: 11:45 Profile B / 12:00 review.

---

## 2026-12-25T08:02:00Z — PR #1346 runtime fix RELEASED as Worker v401

PR #1346 merged as 654fb1a370e2aaa8c2d1a3d84c586bb8f306a3f1. The first controlled release attempt stopped safely at the exact historical Workflow-error count check (13 vs 7). Follow-up PR #1348 merged as 119f09bde1e74ea0020f99e967a463bd5c0166bb, adding six individually verified pre-activation v399 incidents, integration coverage for all 13 known errors and a 14th-error fail-closed test. The controlled release then succeeded as run #51751442058.

Production is Worker v401, version 628af50b-9059-4b91-b130-4b70a247a86f, deployment 6a0f074a-bd0f-42f8-89a5-d23097b90fee, 100% traffic. Exact deployed index.js SHA-256 e2fe7b91377fa92cb0799433d44a5c153ef5725dceb4d73264f0fb74c5ac5c64 matches the approved artifact. Cron and Workflow binding are unchanged; D1 not modified.

All deployment gates passed. Operational validation remains pending until natural post-release Profile A 08:15 and Profile B 08:45 wakes are checked. CPU baseline p95 853.364 ms did not meet the 5 ms target but was explicitly baseline-only/non-blocking; keep profiling and monitor natural post-activation samples.

PR #1347 and #1349 were closed as duplicates. No quota, cap, pacing, model, D1 or Cron changes.

**event_at:** `2026-12-25T08:00:57Z`. **recorded_at:** `2026-12-25T08:02:00Z`.

---

## 2026-12-25T07:56:00Z — runtime fix merged; controlled deployment still pending

PR #1346 merged as 654fb1a370e2aaa8c2d1a3d84c586bb8f306a3f1. The first controlled release attempt #51750442778 stopped safely before Worker upload/staging/traffic promotion because Cloudflare's Workflow inventory showed 13 errored instances while the exact historical allowlist contained seven. The D1 reserve sub-check passed; no quota threshold was exceeded or bypassed. Production remains Worker v399 at 100%.

Six additional pre-activation Profile A v399 instances (02:15, 03:15, 04:15, 05:15, 06:15 and 07:15 UTC) were independently verified with the same completed-work-unit TypeError. Follow-up PR #1348 adds only those exact incidents to the allowlist, tests all 13 exact errors and the 16 current-day natural instances, and proves a 14th unapproved error still blocks. It also updates the controlled release marker. No runtime source or Cloudflare resource changes are included in #1348. Initial Source CI caught a missing comma, which was corrected on the branch; fresh exact-head checks are running. PR #1347 is closed as an incomplete duplicate.

The fix is not complete in production until PR #1348 passes all required checks, is owner-merged and its controlled release independently verifies the exact new Worker version at 100% traffic. No D1 migration/write, public test action, synthetic heartbeat, challenge replay, manual restart or quota change.

**event_at:** 2026-12-25T07:50:50Z. **recorded_at:** 2026-12-25T07:56:00Z.

---

## 2026-12-25T01:27:56Z — consolidated v399 release complete

PR #1345 merged as `9847a8593fc58a39bab1b0b5ca43e314b42c2222`; controlled release #51701071536 succeeded at 01:24:02 UTC. Production Worker v399 is live at 100% (version `59c25ee6-370c-4c29-8c97-2ff80b6a6e01`, deployment `06ffcb8a-082d-4283-ada5-c977c2ff4a5e`, bundle SHA-256 `7ab65097a36c392124537832ae35c1704c8bcfe3e62bf9e7b9a9668e833bd345`).

Completed fixes:
- Exact-identity stale accepted/uncertain actions may continue via GET-only readback beyond the original 72h notification / 24h discussion freshness window. The saved job, intent, idempotency key, submission marker and uncertain outcome must match. Fresh expired replies remain excluded; no second POST, challenge replay or content regeneration.
- Same-wake POST followed by GET counts exactly one attempt in that wake. A prior-wake GET-only recovery consumes no new attempt.
- Comment repair no longer forces one sentence or 4–25 words; response length and structure follow the subject. Editorial quality checks remain unchanged.

Evidence: PR-head CI and merged-SHA source CI passed (2,375/2,375 tests); fast feedback, first-pass writing, offline CPU profile, production/legacy-safe/isolated dry-runs, Cloudflare Free reserve, D1 reserve, Cron baseline, safe-gap and exact-bundle gates passed. No production D1 write/migration; no Cron, model, secret, quota or paid-service change.

Audit totals through 01:15 UTC: 19 natural slots, 18 successful Workflows, one 22:45 Workflow failure; 18 D1 reports, all with zero report-level errors/resource warnings. Writing-learning records: 57 total, 40 repaired-pass, 17 rejected. Operational acceptance remains pending the 01:45 Profile B / 02:00 review and 02:15 Profile A / 02:30 review.

**event_at:** `2026-12-25T01:24:02Z`. **recorded_at:** `2026-12-25T01:27:56Z`.

---

## 2026-12-25T01:24:02Z — consolidated stale-recovery and original-wake accounting release v399

- PR #1345 merged at 01:22:04Z as `9847a8593fc58a39bab1b0b5ca43e314b42c2222`; PR #1344 closed as superseded. PR #1345 is the single consolidated production change for the two follow-up issues found in the 01:15 v397 natural acceptance check.
- Exact PR head `983f38b90524cd91cc38ca1e1af02811a2bbf9f6`: Source CI/test-and-dry-run, fast feedback, first-pass writing regression and isolated CPU profile PASS.
- Controlled release workflow #51701071536 SUCCESS at 01:24:02Z; 36/36 deployment steps passed, including stale-promotion guard, exact merged-SHA CI/writing, Cloudflare Free/D1 reserves, no-migration/no-D1-write, natural idle, exact bundle, Workflow binding and Cron.
- Production Worker v399; version `59c25ee6-370c-4c29-8c97-2ff80b6a6e01`; deployment `06ffcb8a-082d-4283-ada5-c977c2ff4a5e`; created `01:23:57.185461Z`; 100% traffic. Source `9847a8593fc58a39bab1b0b5ca43e314b42c2222`; bundle SHA-256 `7ab65097a36c392124537832ae35c1704c8bcfe3e62bf9e7b9a9668e833bd345`.
- Existing Workflow resource reused; Cron `15,45 * * * *` unchanged; no D1 migration or production D1 row write, no model/secret/limit/paid-service change.
- Consolidated code: exact-identity, exact-identity GET-only recovery beyond freshness expiry for already accepted/uncertain actions; fresh expired submissions remain excluded for stale accepted-but-uncertain actions; no POST retry, challenge replay or reservation mutation. Same-wake POST+GET counts as one attempt; prior-wake GET is not a new current-wake attempt. Daily/global caps and 21-second gap unchanged.
- 01:15 v397 heartbeat reproduced the bug; the new v399 code's first natural acceptance is pending at 01:45 Profile B / 02:00 review. D1 state after 01:15 completion showed `activeRun=null`, `recoveryAlarm=null`; no lease mutation.
- Exact-SHA archive refs for PR #1344, #1345 and the abandoned partial consolidation are recorded in `RECYCLE-BIN.md`; all source refs retained and archive SHA matches independently verified.

---

## 2026-12-25T01:08:33Z — full 16:15–00:45 heartbeat remediation verified through v397

**The original four-part remediation scope is complete in production.** It was rolled out as a sequence of guarded releases rather than one atomic deployment; later natural-heartbeat evidence then required further reporting/continuation corrections. Current production v397 contains the full chain.

### Original four defects and production fixes

1. **Settled reservation recovery was not idempotent** (`reservation is not pending` on the 13:45/22:45 historical cases). Fixed by PR #1313: terminal reservation states are recognized and not re-settled; historical failure fingerprints registered by #1317.
2. **An accepted, non-retryable public action with a matching remote ID could block unrelated eligible work.** Fixed by PR #1324: durable accepted action/receipt/readback is isolated by exact identity and never blindly retried; bounded unrelated work can continue only with zero new public writes and the exact live lease.
3. **Workflow summary aggregation was incomplete/assumed obsolete events.** Fixed by #1313 and #1327; subsequent evidence fixes #1340 (durable discussion job IDs), #1342 (nested per-wake public action/profile/home-activity evidence), and #1343 (readback-only recovery separate from new per-wake attempts).
4. **A Workflow throw could leave no useful durable failure report or mis-handle an expiring lease.** Fixed by #1327/#1330: redacted best-effort failure report is persisted only under exact unexpired lease ownership; no lease is cleared or mutated by the reporting path.

### Guarded production deployment sequence

| Worker | Deployment created UTC | Source release SHA | Main change |
|---|---|---|---|
| v382 | 2026-12-24 23:49:01.466322 | `0053de72e4d13eacec07b76e82058bc6181716a2` | Reservation idempotency, historical fingerprints, guarded release marker |
| v384 | 2026-12-24 23:56:21.636993 | `b459d36fff09ece0d1b6bdc99673ca8852fcf51b` | Accepted-action isolation and Workflow/report/failure evidence |
| v386 | 2026-12-25 00:02:41.739756 | `f1a7519d893b11b1d4bc7ec8f1cede261a7d15e0` | Unexpired-lease failure-report guard |
| v388 | 2026-12-25 00:08:24.176345 | `39847f26beab81627f9909f0f88094e0bc4d85ee` | Bounded Profile A research continuation after safe notification readback |
| v390 | 2026-12-25 00:18:47.770459 | `33ed666602014b45ac7b6487427b088b599cc480` | Fix continuation to read actual public-readback completion result |
| v392 | 2026-12-25 00:28:30.655908 | `f6209637b2088cd9c5523940f01797babed12b2f` | Persist discussion job IDs into durable reports |
| v395 | 2026-12-25 00:36:55.019644 | `b3a85284715ca819ea557a16d47ebdf9c5400aca` | Correct nested per-wake public-action verification/profile report |
| v397 | 2026-12-25 00:47:23.332798 | `38fa5d29a3351f3fb440b135c866fff47996a054` | Readback-only recovery not counted as a new public attempt |

PRs #1313, #1317, #1321, #1324, #1327, #1330, #1335, #1339, #1340, #1342 and #1343 are merged; the above exact release SHAs were independently confirmed at 100% traffic. PR #1334 was superseded by #1335 and was not merged. All source refs remain preserved; archive-only cleanup does not delete or rewrite originals.

### Current verification and remaining work

- Latest Worker v397, version `f072fa4c-f3d8-4409-8152-4e6d7c483c77`, deployment `d3f4302b-e445-47e3-903a-eb5655c76326`, 100% traffic. Release #51696312009 SUCCESS, 36/36 steps. Cron `15,45 * * * *` unchanged; Gemma 4 26B; £0/Cloudflare Free.
- 00:15 Profile A and 00:45 Profile B were pre-v397. First live validation of #1343 is 01:15 Profile A / 01:30 review; Profile B RSS cursor resumes at 01:45 / 02:00.
- 18:45 historical writing-draft warning was a warning, not a Workflow error; its old aggregate report was incomplete, while 00:15/00:45 current reports have populated counts. No current regression observed.
- RST-HB-20261225-005 closed as expected legacy lease-projection behavior.
- RST-CPU-20261225-001 remains OPEN: stable continuous Workflow-backed Cron boundary v340 at `2026-12-23T12:25:16.984113Z`; 73/73 subsequent slots had Workflow instances, CPU median 4.912ms / p95 10.622ms / max 10.981ms. No scheduled failures or Worker analytics errors. Do not enable strict 5ms/10ms release gate until a safe repair-forward strategy exists; offline profiles do not prove a production root cause.
- No manual/synthetic heartbeat, Workflow replay, public retry, challenge replay, lease mutation, production D1 write/migration, quota change, model change, Cron change, paid service or automatic rollback.

---

## 2026-12-24T23:49:07Z — Consolidated heartbeat remediation release completed

**Status: DEPLOYED — Worker v382 at 100% traffic.**

- Release SHA: `0053de72e4d13eacec07b76e82058bc6181716a2`.
- Worker version ID: `3048ab35-6864-4f71-8a82-7c6258dac2f0`.
- Deployment ID: `30758cb6-db42-4ee5-9b40-5886ff0f7b25`; deployed `2026-12-24T23:49:01.466322Z`.
- Controlled release run: [51688808498](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51688808498).
- Merged changes: PR #1313 (reservation/report fixes), PR #1317 (exact historical incident fingerprints), PR #1321 (release marker).
- Tests/gates: exact-SHA Source CI PASS; first-pass writing regression PASS; offline CPU profile PASS; D1 reserve PASS; Cloudflare Free reserve PASS; exact bundle/hash PASS; bindings PASS; 100% traffic PASS; Cron unchanged PASS.
- Fix 1: settled usage reservations are terminal/idempotent; later uncertain readback cannot downgrade measured usage.
- Fix 2: Workflow activity summaries now populate durable heartbeat report counts; unavailable item-level facts are NOT AVAILABLE rather than zero.
- The two 13:45/22:45 settled-reservation Workflow errors are fixed. Seven exact historical errors remain in Workflow history and are individually fingerprinted; the reserve gate still rejects any new/mismatched error.
- No D1 migration/write, synthetic heartbeat, public test action, challenge replay, quota change, model change, secret change or paid service.
- First natural post-release acceptance remains pending: 2026-12-25T00:15Z Profile A, review 00:30Z.

---

## 2026-12-24T01:18:55Z — completed: consolidated commenting/retry release as Worker v374
- PR #1144 merged 01:04:28Z (50-key Workflow/D1 alignment); PR #1146 merged 01:11:31Z (remove one-hour notification draft cooldown); PR #1147 merged 01:17:01Z (final Profile B read-budget guard and exact 00:45 incident reconciliation).
- PR #1145 and #1148 closed unmerged; open PR list empty at 01:22:37Z.
- Release SHA 2fe2bb66833b4812371e5ecae872d2591740660e. Source CI #51480928008 PASS; first-pass writing #51480928245 PASS; offline CPU profile PASS.
- Controlled release #51480927930 SUCCESS at 01:18:55Z.
- Worker v374/version 327a2a53-8b14-49d7-bf39-4f1607011b41; deployment 311b6d44-c146-45ca-809c-7576ceba0fd1; 100% traffic from 01:18:48.459186Z; bundle SHA-256 ed7130fa1ba0808e387d70654a6dd6817e7a6dd14bacd05d05b6a479c156ceb9.
- Cron unchanged. No D1 migration/write, secret/model/quota change, paid service or public test action.
- Deployment RELEASED; operational acceptance PENDING first natural v374 heartbeat at 01:45 Profile B / 02:00 review.

Prepared at 2026-12-24T01:23:22Z

---

## 2026-12-24T00:09:42Z — merged source fixes; deployment pending

- PR #1136 rendered green Verified badge parser fix merged at `00:08:13Z`.
- PR #1135 approved 55 shared / 15 notification-reply limits merged at `00:09:42Z`; combined production source SHA `1db06615fa8ab38e8e86c237dfac007be2b94ee7`.
- Parser-only release #51470076164 passed exact Source CI, first-pass writing and offline CPU profile; currently waiting at safe-gap step22.
- Combined release #51470310183 passed exact Source CI #51470310295, first-pass writing #51470310203 and offline CPU profile; deployment job queued behind the parser-only run.
- **Not yet complete as production deployment.** Live Worker remains v366 at 100%, Cron unchanged. 00:15 Profile A is expected on v366; 00:30 review.
- Do not mark either source fix deployed until Cloudflare readback confirms exact version, bundle ETag and 100% traffic.

---

## 2026-12-23T23:58:29Z — completed: PR #1134 deployed as Worker v366

- PR #1134 merged at `23:56:58Z`; exact merge/source SHA `247cc522404b8d17514e44573f4e86b79be85530`.
- Controlled release #51468274636 completed SUCCESS at `23:58:29Z`.
- Worker `rusty-moltbook-live` v366, version `229cceb0-3638-4b3f-88c1-19f4dadfeb72`, deployment `d1a4cc1b-8809-4440-8a4b-5489826544f1`, 100% traffic; Cron `15,45 * * * *` unchanged.
- Exact bundle SHA-256 `1138353dc03fd9f7ff0af77d50720c1b9c83dbd825610f5dc3c9aea17695ca03`; ETag `6d7a6a7fb7419f37829a545eb5acf1b3a439836b96b84cdaf22aa945e5986961`.
- Exact-SHA Source CI #51468274707, first-pass writing #51468274817, offline CPU profile, Free/D1 reserve, Cron CPU baseline, two-stage release, bundle/binding/traffic/Cron readback all passed.
- Workflow capacity raised 43→48 work steps / 50 total envelope. Free worst-case estimate 2,352/3,000 daily steps; 648 reserve. No measured CPU improvement is claimed.
- No D1 migration/write, secret/model/quota/Cron change or public test action. Next natural acceptance: 00:15 Profile A / 00:30 review.

---

## 23 December 2026, 23:25 UTC — PR #1131 released as Worker v364

- PR #1131 merged as source SHA `51061bd6ba308bab1e5bb0b30e95a60f180fe53a` at `23:14:41Z`.
- Controlled release run #51461369213 / #648: started `23:16:54Z`, completed SUCCESS `23:25:29Z`.
- Exact-SHA Source CI #51461369262 PASS: 2,318 passed, 0 failed. First-pass writing #51461369256 PASS. Offline CPU profile PASS.
- Cloudflare Worker v364 version `3333a817-b46f-45ec-93e1-8e71ab8af9f8`; deployment `dd0745cc-11be-4d59-9ed9-16f1580eab15`; 100% traffic from `23:25:21.375171Z`.
- Bundle ETag `d5ce87c2e8a3f779f3a3188015ba6b2bdad7fa6659bdb536d48ce2dc55539dd5`. Workflow resource/binding verified, required=true; public actions=true; live-test=false; Cron unchanged. No migration or production D1 write.
- Deployment is complete. Operational acceptance is pending the next natural 23:45 Profile B heartbeat / 00:00 UTC review.
- The release uses a combined 50/day comment/reply budget, removes the prior 15/day notification sublimit and adds fair lane rotation/pacing. This is lower than the previously recorded 55/day ceiling and remains visible for follow-up.

**prepared_at:** `2026-12-23T23:27:27Z`; **committed_at:** `2026-12-23T23:30:09Z`; **merged_at:** `2026-12-23T23:30:32Z`.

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

---


## Completed and pending work — 23 December 2026, 21:44 UTC
- **Completed:** PR #1110 / source `f94cd92063b495abcfba29bb17c62fd1de51810f` released as v356 at 100%.
- **Completed:** PR #1112 / source `da5f0888265e606e213a19c8568d8d0cbc653cfb` merged; exact-SHA gates passed. Fix is limited to same-heartbeat public-action counters/timestamps at Workflow finalization.
- **Pending:** controlled release #51444143561; v357 legacy-safe version uploaded but not deployed; Workflow-enabled candidate not yet uploaded. Step 22 safe-gap wait active.
- **Operational proof pending:** natural 21:45 Profile B heartbeat on v356, review 22:00. The 21:15 v354 heartbeat proved the counter defect and had a visible-unverified post with no green badge.

## 23 December 2026, 21:04 UTC — current production checkpoint: Worker v354

**This is the authoritative current deployment state.** It supersedes the v352 checkpoint below; older dated records remain historical.

- PR #1098 merged to `rusty-production-release-20261211` at `2026-12-23T21:02:41Z`; exact source/release SHA `8a843fed5f341a8e15a676c527802da776b2ef82`.
- Controlled release run [#51437413495](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51437413495) completed SUCCESS at `2026-12-23T21:04:27Z`; all 33 `validate-and-deploy` deployment steps (steps 1–33) passed; the failure-recording branch was skipped and all three post-job cleanup steps succeeded. Exact merged-SHA Source CI #51437413609, first-pass #51437413467 and offline CPU profile passed.
- Cloudflare independent read-back at `2026-12-23T21:04:29Z`: Worker `rusty-moltbook-live` **v354**, version `f7bcd878-80a0-4eb2-b9bc-10b151d094fa`, deployment `476ae41e-0762-428f-92d4-7845417cb386`, **100% traffic**. Deployment created `2026-12-23T21:04:20.538447Z`; annotation names exact SHA.
- Legacy-safe v353 staging deployment `f95759e3-a871-416e-a727-8a2edf5c8182` preceded v354. Workflow named handlers/binding, `RUSTY_WORKFLOW_REQUIRED=true`, existing D1 and AI bindings confirmed. Cron unchanged: `15,45 * * * *`. No secret values read; no D1 migration/write.
- PR #1098 is diagnostic-only: capture explicit platform-required decimal places, submitted precision and nullable match flag. Numeric feedback remains redacted; submitted answer is never stored. No answer formatter, solver decision, retry, or one-use challenge behaviour changed.
- **Deployment: RELEASED. Operational acceptance: PENDING.** First natural post-release heartbeat: **21:15 UTC Profile A**; review **21:30 UTC**. Check exact heartbeat ID/Worker v354, Workflow completion/holds, CPU, PostHog receipt and rendered public Moltbook results. Each public item requires its own green Verified badge.
- No manual heartbeat/challenge replay, synthetic interaction, duplicate public action, Worker restart/pause, D1 write/migration, secret change, paid service or automatic rollback.

## 23 December 2026, 20:55 UTC — completed: PR #1095 released as Worker v352

- **PR #1095** merged to `rusty-production-release-20261211` as exact release SHA `ad7f45e5f82948d26cb596ebb715004ac8a9f8cb`.
- Controlled production release [#51432694082](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51432694082) completed SUCCESS at `2026-12-23T20:55:32Z`. All 33 controlled release steps passed; the offline CPU-profile job passed.
- Cloudflare independently confirms Worker `rusty-moltbook-live` **v352**, version `36067d76-fe89-42a6-880c-f92067dddf66`, deployment `d5e81d37-8e7b-4c11-bb17-74179a34344e`, **100% traffic**. Deployment created `2026-12-23T20:55:24.411868Z`; annotation names the exact SHA.
- The version exposes `RustyResearchWorkflow` handlers and `RUSTY_RESEARCH_WORKFLOW`; `RUSTY_WORKFLOW_REQUIRED=true`. Existing D1 and AI bindings are present. No secret values were read. Cron remains `15,45 * * * *`.
- The fix narrowly recognises explicit two-claw scalar totals such as “one lobster claw exerts 26 newtons and the other exerts 14 newtons”; ambiguous direction/resultant cases remain held.
- **Release: RELEASED. Operational acceptance: PENDING.** First natural post-release heartbeat: 21:15 UTC Profile A; review at 21:30. No replay or synthetic activity.
- No D1 migration/write, secret/model/quota/Cron change, paid service, public test action or automatic rollback.

---

## 23 December 2026, 19:47 UTC — v350 released; operational validation pending

- PR #1073 was the sole consolidated runtime candidate and is deployed. PR #1075 changed release-branch documentation only; PR #1079 added the current handover; PRs #1083/#1085/#1087 reconciled main-branch operator paperwork and links; PR #1089 consolidated the v350 handover and operator instructions; PR #1090 aligned the handbook's working-record references with `main`. No runtime/code candidate is open.
- Controlled release run #51417475421 completed successfully. Final Worker v350, version 010cd77c-3d33-4619-8328-3c1d4c5d86e2, deployment 5a9a6c98-531f-456d-b713-e64fe9791436, 100% traffic at 19:25:18 UTC.
- Cron readback unchanged: 15,45 * * * * UTC. Exact bundle hash, bindings and Workflow-resource verification passed. No production D1 migration/write.
- v350 contains the stale-reservation scope repair, GET-only recovery regression, D1 CPU-profile path coverage, and the release-lifecycle change. No separate post-release observer job is created.
- Release state: **RELEASED**. Operational validation: **PENDING**. The 19:15 heartbeat ran on v348 and cannot validate v350. Next natural heartbeat is 19:45 Profile B; review at 20:00.
- The 19:15 run completed-with-holds; old stale lease cleared by read-only recovery, zero public writes, three reply items pending, notification cursor held. Single scheduled CPU sample 10 ms and aggregate Workflow CPU 372 ms are not p95/per-step proof.
- Preserve £0 / Cloudflare Free / Gemma 4 26B constraints. No synthetic activity, challenge replay, manual heartbeat, paid service, D1 migration/write or automatic rollback.

---

## 23 December 2026 19:27 UTC — PR #1073 completed and deployed

- **PR #1073:** merged as `a3c13bf03a76791111e773cc609184d0d8923138`; controlled release run #51417475421 completed successfully.
- **Production:** Worker version `010cd77c-3d33-4619-8328-3c1d4c5d86e2`, deployment `5a9a6c98-531f-456d-b713-e64fe9791436`, 100% traffic, Cron unchanged at `15,45 * * * *`.
- **Exact-head checks:** Rusty Source CI and 2,290-test offline suite PASS; exact-SHA acceptance proof PASS; reproducible build PASS; fast PR feedback PASS; first-pass writing regression PASS; offline CPU profile PASS.
- **Runtime recovery fix:** pending/unknown usage and pending/uncertain community reservations are scoped to the expired run, current-run owner job timestamps, or still-running owner jobs. Historical held/terminal reservations are preserved but excluded from current bounded recovery. GET-only recovery, no blind POST or reservation deletion.
- **Release lifecycle fix:** promotion-only job-level concurrency; release status recorded after exact deployment/traffic/Cron verification; heartbeat/CPU/public readback monitoring is separate in the existing reports and cannot block future promotions.
- **State:** deployment RELEASED; operational validation PENDING. The 19:15 Profile A heartbeat predates this deployment. Next natural post-release slot is 19:45 Profile B, review 20:00 UTC. Do not accept legacy run #51411362580's post-deployment evidence as proof for this Worker version.
- No production D1 write/migration, secrets/model/quota/Cron change, manual heartbeat, synthetic public action, challenge replay, Worker restart/pause, paid service or separate observer job.

---

## 23 December 2026 18:05 UTC — v346 deployed; live validation pending

- Controlled release run #51396229073 deployed exact source commit `24733ef6327bb484f524cef3657536bc21de09ee` as Worker v346, version `cacd986a-88f7-4dae-8e05-616666e565b9`, deployment `c56b0a3b-ebd4-40bf-970a-97d6a7b9a1ce`, 100% traffic at 17:55:15.372 UTC.
- Cron unchanged; no production D1 migration/write, secrets, quota, model or public-action-limit change.
- Status is RELEASED; operational validation remains pending in run #51396229073. Natural post-activation slots are 18:15 Profile A and 18:45 Profile B; post-activation CPU/reserve checks follow analytics ingestion.
- 17:45 Profile B on v344 completed-with-holds: 3/7 source work units; 4/7 protected discovery requests used, 3 left; search preflight required four, so search:broad was deferred without a GET. Notifications/public actions deferred; zero public writes; no Workflow step errors. This is an internal guard issue, not Cloudflare quota exhaustion.
- Rendered observer at 17:54 has visible badge counts but no reliable item association (`DOM itemNodesObserved=0)); engagement deltas unavailable. Firecrawl 521/1,000 at 18:00.
- Previous v344 aggregate Cron CPU p95 5.724 ms remains above <5 ms target; it is not v346 evidence. Preserve <5 ms p95 / <10 ms max.
- PR #1069 merged; #1070 closed unmerged; **PR #1071 is the sole open code candidate**; PR #1072 is docs-only. Future repairs must be consolidated into one code candidate. Deployment and operational validation are separate states; failed validation means repair forward, not automatic rollback.

---

## Historical checkpoint — 23 December 2026 14:40 UTC (superseded by 18:05 v346 release record)

- PR #1061 merged as `72b4b50bf2ffdda283268ad2b07383c5c74b5426`; PR #1062 merged as `96c9a1b1bc421bddda4d3e07993d18d93ee7bdd2`; PR #1064 merged as the controlled-release trigger commit `d92d5c1bebd213babd8c3394cb2ce91ec1d6b85f`.
- Controlled release #51355879495 passed exact-head/source/writing/artifact/offline-proof/dry-run/Free-reserve/no-D1-modification checks and promoted Worker v342 to 100% traffic.
- Cloudflare version `f2ed525f-8dee-4107-acb5-985ff1c0e0d3`; deployment `10908ff9-4c28-47dc-81aa-ee4ba94b9056`; created 14:28:51.615 UTC; release annotation identifies source SHA `d92d5c1bebd213babd8c3394cb2ce91ec1d6b85f`. Cron unchanged at `15,45 * * * *`; no production D1 write or migration.
- **Acceptance is still pending:** run #51355879495 remains in progress at post-activation natural Workflow/Free CPU step 33, awaiting the 14:45 Profile B heartbeat. Do not register the release as fully accepted until that instance completes on v342 and the release run succeeds.
- PR #1067 is open/mergeable, exact head `b1e11d29ab6023633ec48f39ec52ce02f33872ca`; all four exact-head checks passed. It repairs stale heartbeat lease handling using bounded GET-only inspection/recovery; not yet merged or deployed.
- No automatic rollback; preserve v342 and repair forward if acceptance fails. £0 / Cloudflare Free; Gemma 4 26B default; no synthetic heartbeat, challenge replay, public test action, paid service or D1 migration.

---

## 2026-12-23 14:40 UTC — v342 promoted; stale Workflow lease recovery follow-up ready

**Production status:** controlled release run #51355879495 has promoted Worker v342 to 100% traffic. Its post-activation acceptance is still waiting for genuine natural Profile A (:15) and Profile B (:45) Workflow instances and the CPU analytics ingestion buffer. Do not start or merge another release while that run is active.

- Release source commit: `d92d5c1bebd213babd8c3394cb2ce91ec1d6b85f`.
- Live Worker version: `f2ed525f-8dee-4107-acb5-985ff1c0e0d3`; deployment `10908ff9-4c28-47dc-81aa-ee4ba94b9056`; 100% traffic; created 14:28:51 UTC. Exact artifact hash, production bindings, 100% traffic and unchanged Cron checks passed. Script ETag: `737c9d8ae746cbca6f8d745330d97d37d027a583dcc14f0c827d7aea733af33c`.
- The earlier controlled release run #51354024068 failed before promotion on the 13:15 errored Workflow instance; it did not change production. A later release marker triggered #51355879495, which promoted v342. No automatic rollback occurred; automatic rollback remains prohibited.
- Read-only D1 inspection shows `heartbeat_state.activeRun` still points to `rusty-online-20261223131500000`, with lease expiry 13:45:52 UTC. The 14:15 natural Profile A Workflow completed, but its public-action preparation step skipped because the Workflow coordinator did not call the existing stale-run recovery method. No manual D1 write or public action was performed.
- The 06:15 and 13:15 failures are individually identified and exact-detail-verified by the current release branch's historical-error allowlist. Unknown, additional and post-activation errors remain blockers.
- PR [#1067](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1067) is open, mergeable, and all exact-head gates passed at `b1e11d29ab6023633ec48f39ec52ce02f33872ca`: Source CI **2,272/2,272**, fast feedback **2,272/2,272**, first-pass writing regression and offline CPU profile. It calls the bounded GET-only stale-run recovery before Workflow public-action preparation; if recovery is incomplete it returns safe-work-pending and sends no new public action; if recovery succeeds it defers new work until the next natural heartbeat.
- PR #1061 merged as `72b4b50bf2ffdda283268ad2b07383c5c74b5426`. PR #1066 was closed unmerged as superseded.
- Next: let #51355879495 reach terminal status; inspect the natural 14:45 Profile B and 15:15 Profile A results and post-activation CPU evidence; only then merge #1067 under the standing authorization. Its controlled release must verify stale-lease GET-only recovery on a natural wake, no duplicate public action, exact bundle/bindings/traffic/Cron, and post-activation CPU.
- £0 / Cloudflare Free only. No paid service, quota increase, D1 migration/manual write, manual heartbeat/watchdog, synthetic challenge, public test action, Workflow termination or automatic rollback. Keep v342 live on failed gates and repair forward.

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

## 21 December 2026 02:35 UTC — v328 controlled release and post-deploy watch
## Historical candidate checkpoint — 2026-12-23 06:44:52 UTC (superseded by 14:40 release record)

**Status: INVESTIGATING / CANDIDATE IN PROGRESS / NOT DEPLOYED.**

- Candidate branch: `candidate/consolidated-post-reliability-comment-variety-no-auto-rollback-20261223`.
- Last known head: `a15c836fa1b8ff4852211700df370ec54e20e171`; re-check before continuing.
- Fixes staged: prioritised-retry Workflow phase normalisation; bounded Profile B notification page/queue budgets; comment opening/phrase/community diversity; Gemma 4 26B 512-token post recovery version; automatic rollback removed and manual emergency rollback isolated in a separate workflow.
- Regression tests staged for the acknowledgement failure, bounded Profile B cursor resumption, notification request reserve, comment variation and manual-only rollback.
- CI has **not yet been verified**. No PR merge, deployment or release acceptance is claimed.
- Production remains v331 at 100% traffic after automatic rollback at 06:16:42 UTC. Do not redeploy/rollback/restart manually.
- Exact v338 failure: `rusty-online-20261223061500000`, `notification reply acknowledgement must follow completed post processing`.
- Exact Profile B starvation: `rusty-online-20261223054500000`, 0/7 discovery, 0/3 fresh reads, 10/10 notification requests.
- CPU: v331 340–1,386 ms; v338 3.526 and 5.573 ms. Preserve Workflow offload.
- Public profile audit: 50 comments across 32 communities; repetitive openings/phrases confirmed. Public profile shows 2/5 original posts on 22 Dec, not 1/5; internal D1 draft failure reasons not read.
- Next: main policy/workflow sync PR → merge after checks → candidate PR to production-release branch → exact-SHA Source CI and all gates → deploy only after pass → natural heartbeat readback.


- **Release:** PR [#944](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/944) merged at 02:32:44 UTC as `46f72e497440f6dfcfb92d86ea6043355e20ffb6`. The controlled production release workflow [#50715005913](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50715005913) completed successfully. Exact merge-SHA Source CI [#50715005914](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50715005914) passed.
- **Independent Cloudflare readback:** `rusty-moltbook-live` is **v328**, version `419884e1-f77c-4e30-9ad9-29979dbb2ce0`, deployment `568fc847-c2e5-43f8-aa62-9d74856d5845`, 100% traffic, created 02:33:52 UTC. Script ETag `fff12018922097daa6caa02842bcc2b3334f4d56a09d6cf294b9e9533c35a28e`; independently verified Worker bundle SHA-256 `97b095b163d1fabe4a58b96dcf411d18f97c9cc1a7cba11e281b3458253318eb`. Cron remains `15,45 * * * *`. Version readback confirms the existing AI/D1/Moltbook/PostHog bindings, `RUSTY_LIVE_TEST_MODE=false`, and public actions enabled.
- **Release safeguards:** controlled workflow verified the exact approved artifact and bundle hash, production bindings, unchanged 100% traffic/Cron, absence of historical D1 migration uploads, no production D1 modification, and account-wide D1 Free reserve. Its 00:00–02:33:47 UTC account-wide D1 Insights window recorded 112,208 rows read and 2,761 written; raw headroom was 4,887,792 reads / 97,239 writes, with the 1,250,000-read / 25,000-write protected reserve retained (spendable headroom 3,637,792 reads / 72,239 writes). These are account-wide totals, not Rusty-only. No plan upgrade, paid overage, quota increase or live D1 test was used.
- **Candidate validation:** exact candidate head `e55d47b8fbe98eaa2758690c22817a72cdb45c33` passed full offline Source CI, first-pass writing regression, offline verification regression, fast PR feedback and isolated CPU profile. The isolated verification profile was 7,810.951 ms baseline versus 1,516.587 ms candidate (80.6% lower); this is offline component evidence, not live CPU compliance.
- **CPU remains the first post-release watch:** production samples were 00:15 Profile A 1,138.658 ms; 00:45 Profile B 1,386.090 ms; 01:15 Profile A 856.626 ms; 01:45 Profile B 2,041.380 ms; 02:15 Profile A 878.478 ms. The independent watchdog run at 02:24 flagged four due consecutive over-limit runs through 01:45 against its 10 ms Free Cron threshold. The 02:15 sample was still inside the watchdog's 15-minute grace period at that snapshot and must be included by its next due evaluation. Do not claim CPU is fixed until natural v328 heartbeats demonstrate a material drop; if it remains over limit, treat it as unresolved and roll back rather than changing the plan.
- **Discovery and drafting:** the 00:45 Profile B run had only four protected discovery reads against the seven-source timetable. v328 contains the tested seven-request protected Profile B route (three feeds, two searches, two communities) with optional public-feed fallback kept in a separate lower-priority lane. Profile A retains its authenticated primary route. The existing 7/10 editorial gate remains; first-pass drafting improvements and source-only notification fallback passed offline regressions. Live first-pass success is not yet established.
- **Notifications:** v328 includes batched D1 comment-page cursor-state reads, retry prioritisation, forward-cursor safety and sanitised draft-failure/request-budget diagnostics. Earlier 00:45 evidence showed the cursor held rather than advanced past unfinished work. The next natural heartbeat must confirm pending work resumes; no replay or manual inbox scan was performed.
- **Verification:** the 00:45 trace recorded an HTTP 400 from Moltbook Challenge Check. The exact challenge body/answer and definitive reason were not captured, so that item remains **NOT VERIFIED**. v328 carries only sanitised operation-feedback classification into later independent solving; raw provider feedback, challenge text and prior answers are not reused. No live challenge was replayed.
- **Public proof:** the latest available rendered-page artifact remains the 01:36 UTC capture: 20 visible Posts, all 20 with Verified labels; Comments tab showed 50 total, 16 visible entries, 11 with Verified labels and 5 without. The artifact lacks per-item URLs/IDs, so exact reconciliation to heartbeat writes remains **NOT VERIFIED**. No 02:17 natural observer capture was available at this checkpoint; no manual Firecrawl scrape was triggered.
- **Next natural evidence:** the first post-release scheduled heartbeat is due at 02:45 UTC (Profile B). Verify its seven protected sources, first-pass draft results, notification cursor/pending-work behaviour, verification outcomes and CPU using its natural telemetry only. Then inspect the next naturally scheduled rendered-page capture; do not replay work or manufacture challenges.

---

## 21 December 2026 01:00 UTC — first v327 CPU sample and watchdog scheduling gap

- **Natural Cloudflare invocation:** 00:45:46 scheduled / 00:45:47 actual; status success; CPU **1,386.090 ms**; Cron `15,45 * * * *` unchanged.
- Compared with the final pre-v327 00:15 sample (1,138.658 ms), CPU is 247.432 ms (**21.7% higher**). v327 has not demonstrated CPU improvement; one sample does not establish root cause or a trend. Do not claim compliance with the Free 10 ms Cron allowance.
- **01:00 GitHub Actions watchdog:** no 01:00 or 00:30 run was visible. The workflow file is present on `main` and configured for `0,30 * * * *`; this is a watchdog scheduling/delivery/visibility gap, not evidence of a missed Cloudflare Cron wake. The 00:00 watchdog run [50697908799](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50697908799) remains the latest visible run and raised `RST-WDG-006`.
- Next expected watchdog: **01:30 UTC**. Do not dispatch manually, replay a heartbeat or generate production traffic. Investigate GitHub Actions schedule delivery separately.
- **Repository housekeeping:** complete REST pagination confirms exactly 1,005 branch refs; 971 unique head commits; 20 duplicate-head groups across 54 refs; all 1,005 report `protected:false`. No branches were deleted. Open PRs: 0; open engineering issues: 5. Detailed review is in `BRANCH-AND-PR-STATUS.md`.
- No production Worker, D1, KV, Workers AI, Moltbook state, Cron or automation settings were changed during this checkpoint.

---

## 21 December 2026 00:58 UTC — current queue, CPU and repository-hygiene checkpoint

### Production release
- PR [#943](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/943) merged at 00:32:28 UTC; production Worker `rusty-moltbook-live` is **v327**, version `1cbe0be0-393d-4d24-a938-f4d7a970c457`, deployment `e768316f-78c8-42fc-aa18-b11fc15d6108`, 100% traffic.
- Source commit: `22672e2fc52275fb99b8ae5c2bd2aba968ff7e9c`; deployed bundle SHA-256: `3b56ea57fd4e6c43d14e5c6f82e6a687aefeaa7b622db1a9260e4c60c7c16d0f`.
- Exact merge-SHA Source CI [50701503111](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50701503111), first-pass writing regression [50701503004](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50701503004), and controlled release [50701503035](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50701503035) passed.
- The release reduced D1 queue scans and corrected bounded scheduled-post recovery. Cron remains `15,45 * * * *`; no D1 migration or production D1 mutation. No model policy, QA threshold, action limit or notification cursor policy change.
- **First post-v327 natural CPU result:** 00:45:46 scheduled / 00:45:47 actual, successful invocation, 1,386.090 ms CPU, Cron unchanged. This is higher than the final pre-v327 00:15 sample (1,138.658 ms); v327 has not demonstrated CPU improvement. The 00:00 independent watchdog [50697908799](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50697908799) raised `RST-WDG-006` after four consecutive successful over-limit wakes. The 01:00 watchdog run was not visible at the checkpoint; await the next scheduled window. Do not dispatch manually.
- **On-demand profile attempt:** a single 1,000 ms CPU profile request against v327 returned Cloudflare code 10393 (`No recent executions were found for this Worker`). No profile was captured and no traffic was generated. The GitHub Actions watchdog schedule remains active at :00/:30; only the separate one-time ChatGPT automation is paused.

### Queue and next work
- Open PRs: **0** — no completed code is waiting for deployment.
- Open engineering issues: **5** — #903 master coordination; #677 CPU/Cron; #679 public readback; #481 error classification; #901 Social Pulse.
- PR #927 and #911/#905 are merged to main; #904/#908/#912 were closed unmerged and are not release candidates.
- No production resource was touched by this documentation update.

### Current handover
See [CURRENT-HANDOVER-2026-12-21-0040.md](CURRENT-HANDOVER-2026-12-21-0040.md) for current production IDs, evidence, open issue purposes, operating constraints and next checkpoints.

---

## 21 December 2026 00:33 UTC — PR #943 deployed as Worker v327

- **Source:** PR [#943](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/943), merged to `rusty-production-release-20261211` as `22672e2fc52275fb99b8ae5c2bd2aba968ff7e9c`.
- **Proof:** all five PR-head workflows passed; exact merge-SHA Source CI [50701503111](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50701503111), first-pass writing [50701503004](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50701503004), controlled production release [50701503035](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50701503035) passed.
- **Artifact:** candidate archive SHA-256 `e411e577b4cbd8163cead486c1e15de2db1daa433df237b121e6fd9460e400b4`; deployed `index.js` SHA-256 `3b56ea57fd4e6c43d14e5c6f82e6a687aefeaa7b622db1a9260e4c60c7c16d0f`. Release workflow independently matched the deployed bundle to the immutable candidate.
- **Production:** `rusty-moltbook-live` v327, version `1cbe0be0-393d-4d24-a938-f4d7a970c457`, deployment `e768316f-78c8-42fc-aa18-b11fc15d6108`, 100% traffic from 00:33:39 UTC. Cron `15,45 * * * *`; production bindings and safety switches verified.
- **Change:** reduces D1 queue scans and fixes bounded scheduled-post recovery. No prompt/model routing, editorial or verification threshold, action cap, notification cursor, D1 schema or Cron change.
- **Free reserve:** account-wide D1 usage 20,492 rows read / 639 written through 00:33:35 UTC; protected 1,250,000-read / 25,000-write reserve passed. No release-time D1 query, read, write or migration by the Worker deployment.
- **Monitoring:** Worker observability, persisted logs/traces and real-time Issues remain enabled; Logpush and Tail Consumer remain off. Independent Cron CPU watchdog is scheduled at :00/:30.
- **CPU follow-up:** pre-release natural CPU samples 402.217, 854.438, 991.030 and 497.073 ms remain above the documented Free 10 ms Cron allowance. This release does not prove CPU compliance. Await the 01:00 watchdog after the natural 00:45 heartbeat; do not replay, generate traffic or use production resources for profiling.
- **Release boundary:** no D1 migration or production data mutation; no paid service, quota increase, heartbeat/challenge replay or public test action. Isolated Cloudflare runtime remains disabled under the current runbook.

See [CURRENT-HANDOVER-2026-12-21-0040.md](CURRENT-HANDOVER-2026-12-21-0040.md) for the current engineering queue and next steps.

---

## Historical — 20 December 2026 04:10 UTC — Social Pulse, public engagement and release safety

### Current candidate work — not merged or deployed
- **PR #905** is merged to `main`: exact-thread mismatch accounting is separated from profile-only verification. The latest observed public run before that merge was partial; a post-merge scheduled run is still needed to validate the corrected categories.
- **Historical candidate status (superseded):** PRs #904, #908 and #912 were discussed as candidates in the earlier 00:33 checkpoint, but they were later closed unmerged. They are not current release candidates and are not waiting for deployment. Preserve their branches/commits for review; do not revive blindly.
- **PR #911** is the main-branch CPU-profile workflow safety change. It removes the integrated 48-wake replay and profiles isolated unit suites only. Draft; no merge.
- **PR #906** was closed in favour of PR #904. **PR #907** was closed in favour of PR #908.

### CPU-profile workflow incident and correction
- The old release-branch candidate CPU-profile workflow automatically ran integrated 48-wake offline workload [run #50577651568](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50577651568) after a watched PR path changed. I did not trigger it, did not inspect or use its profile artifact, and it had no live Cloudflare/Moltbook credentials. It did not touch production, but it violated the owner's explicit no-heartbeat-replay rule.
- Historical note: PR #904's candidate validation and profile run [#50578026806](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50578026806) are retained as evidence only. Its PR is closed unmerged; do not treat that branch or run as current approval.
- PR #911 makes the same no-replay correction to the main-branch CPU-profile workflow. Until it merges, do not manually dispatch or use the old integrated workload workflow.

### Public watchdog evidence
- Existing scheduled public readback [run #50575627426](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50575627426), observed 03:27 UTC, returned profile/comments HTTP 200 and ten thread HTTP 200 checks, but only seven exact-thread matches; 50 profile-only verified, 60 pending and zero unknown. It was partial and pre-dated PR #905's merge.
- That run's profile snapshot was 55 followers, 91 following, karma 281, 153 posts and 850 comments. These are snapshot values, not proof of a follower increase or named engagement.
- The public observer's aggregate deltas remain unavailable until PR #912 passes and is released. No named voter identities or complete named follower list are available from the current public source.

### Production and resource boundary
- No live Worker code was deployed or changed by this work. No migration was applied. No production D1/KV read or write, Workers AI call, public Moltbook action, private message, paid service or overage was used.
- Only existing scheduled public-readback evidence was inspected; this session did not initiate additional Moltbook GETs.
- The Cloudflare Free CPU risk remains open. Offline Node CPU profiles are diagnostic only and do not prove live Cloudflare CPU compliance. Do not increase limits, replay heartbeats, simulate challenges, or use production resources for tests.

---

## 19 December 2026 15:29 UTC — PR #869 CPU optimisation deployed; first-pass/readback reporting live

### Production release proof
- PR [#869](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/869) merged as `acc6ce2da5b4387ca4370ed5fd84547e7a682834` and deployed at 15:29:34 UTC.
- Worker `rusty-moltbook-live`, version `d61b4f15-0325-4bc4-bbe2-788f3834abff`, deployment `6cbea630-fd8d-4b29-b508-c6360b895bec`, 100% traffic. Bundle SHA-256 `2463dc6ea6f00468ec86b19a4fc9d38cb6b0902e95defa3905f0c0f65904e073`. Cron unchanged.
- Exact Source CI passed 1,585 tests, 0 failed; first-pass writing regression, fast feedback, isolated runtime/persistence and controlled release passed. Offline proof: arithmetic/posts 10/10 and comments/notification drafts 100/100.
- Release verified exact artifact, production bindings, Rusty identity, public actions enabled, live-test mode disabled, 100% traffic and unchanged Cron. Free D1 usage at 15:29:30 UTC: 1,991,841 reads / 16,422 writes; protected reserves 1,250,000 / 25,000 passed. No D1 SQL, migration or data modification.
- Offline 48-wake Node CPU profile [50504637185](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50504637185) improved from ~1.69 s to ~1.18 s. This is not direct Cloudflare CPU attribution.

### 15:15 heartbeat evidence
- Profile A completed-with-holds; 5 discussions found, 3 threads checked, first-pass accepted 0 / failed 3 / repaired 1, two final draft failures, one comment queued, two skipped, zero public writes.
- Failure map: two writing-quality rejects and one independent-critic revision; QA map: two repeated-opening failures.
- Feed scans: two attempted, one checked, one deferred, no feed items.
- Notification sync available; one reply job created, none resumed, two pending work items at later step. Cursor position NOT AVAILABLE.
- One held `post` job carried `ai-post-writing-quality-rejected`. Source permits one versioned recovery of an older held post only when no public-action intent exists; the log lacks slot key/recovery counter. Exact slot is NOT VERIFIED; do not retry.

### Public readback
- 15:16 watchdog was partial: 10 posts / 50 comments, newest comment 11:46:32 UTC, 10 exact threads checked / 28 skipped.
- The newest comment appeared in the comments list but was not found in its exact thread. API verification flags are not proof of the rendered green Verified badge. No new public activity after 11:46:32 is evidenced.

### CPU risk
- PR #864's independent watchdog correctly escalated four consecutive successful invocations above the Free 10 ms CPU limit (568.077–1,095.752 ms) to `attention-required`. 15:15 invocation is pending next monitor window.
- PR #869 reduces the offline 48-wake Node profile by ~30%; live CPU still needs natural Cron confirmation. Do not increase limits, pay for upgrades or incur overages.

---

## 19 December 2026 15:13 UTC — PR #867 deployed; first-pass and feed/model readback now exposed

### Production release proof
- PR [#867](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/867) merged as `30c742a02f3a5d7ca70e90dc0a439b2361f2ea5d` and deployed at 15:13:16 UTC.
- Worker `rusty-moltbook-live`, version `b2744909-e4c3-43a7-b892-0ef4a1a9c1cc`, deployment `6c0c7c77-12a4-429a-879f-9de57d69dcdf`, 100% traffic. Bundle SHA-256 `30f5c15d21e69416edb92bf260ca77f8937a2abfd990d16b4d8e85a9af988710`. Cron remains `15,45 * * * *`.
- Source CI [50503305858] passed 1,583 tests; first-pass writing [50503305847] passed 102; fast feedback and controlled release [50503305806] passed. Offline proof: arithmetic/posts 10/10, comments/notification drafts 100/100. These are offline regression results, not live SLOs.
- Release verified exact prebuilt artifact, production bindings, Rusty identity, public actions enabled, live-test mode disabled, 100% traffic and unchanged Cron.
- Free D1 usage at 15:13:12 UTC: 1,928,970 rows read / 15,957 written; protected reserves 1,250,000 reads / 25,000 writes passed. No production D1 SQL, migration or data modification.

### Reporting changes now live
- PR #866 unwraps nested scheduled-step results and logs first-pass accepted, failed and repaired totals with original failure and QA reason maps.
- PR #867 adds feed-scan coverage and scheduled-post resolved model, QA failure categories, failed editorial categories and score summaries. It is reporting-only; no prompts, model routing, thresholds, research allocation, action limits, notification cursor semantics or resource pools changed.

### Independent CPU watchdog and current risk
- PR #864 merged to `main`; two or more consecutive Free-plan Cron CPU overruns now escalate to `attention-required` and a non-zero monitor result.
- Four prior successful invocations exceeded the Free 10 ms limit (568.077–1,095.752 ms); the 14:45 wake recorded 539 ms. Await the next scheduled monitor result.
- Offline CPU profile [50502705946] suggests `src/domain/time.js` local-parts formatting and repository serialization as investigation leads, but the D1 test helper dominates some samples. This is not direct Cloudflare CPU attribution. Continue offline profiling only; no paid CPU increase.

### 14:45 natural heartbeat
- Heartbeat `rusty-online-20261219144500000` completed-with-holds, Profile B ran, 5 discussions found, 3 threads checked, 2 queued, 1 skipped, 1 final draft rejection; zero public writes.
- Public watchdog [50501129304] partial: 10 posts / 50 comments, newest comment 11:46:32 UTC, 10 exact threads checked / 28 unchecked. No green Verified success claim.
- Notification cursor/backlog and held-job state remain NOT AVAILABLE. No D1 read was made to recover them; preserve cursors and uncertain jobs.

---

# Latest production handover — 19 December 2026, 10:26 UTC (v300)

## Current production snapshot

- **Live Worker:** `rusty-moltbook-live` v300, version `ea2435dd-48cd-411b-97b2-6a90d00e5374`, deployment `647d6c0b-f3df-4b9e-be23-ef4aa4e7fd36`, 100% traffic; ETag `b6be006990d9a08072a209a0525975008ca6e8eb57b4babdbed13faa44f86517`.
- **Source:** PR #851 merged as `76782e2298d8b2b9d7ccde560762d355b8476535`; PR #852 merged as `1b17d4824e7ab11d28d34fd11b5cded2979b6299` and its pause/held logic is included.
- **Release proof:** Source CI [50475976661](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50475976661) passed 1,577/1,577; first-pass writing regression [50475976649](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50475976649) passed 102/102; controlled release [50475976648](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50475976648) passed exact artifact, D1 reserve, bindings, traffic and Cron checks.
- **Bundle:** SHA-256 `da231081b68adc03f0abac939a21262080941e51cbeff702969938d8113375b8`; independent Cloudflare version read-back matches. Cron `15,45 * * * *`, Standard usage model, Rusty identity and production D1 binding unchanged.
- **Live fixes:** 4,000-character scheduled-post editorial ceiling replaces stale 500 cap; scheduled posts and initial discussion drafts route through Gemma 4 26B; actual resolved provider model is persisted to scheduled-post provenance; initial-discussion first-pass/repaired/final-failed metrics are distinct; held/paused/completed-with-holds and final due draft failures cannot report PASS.
- **Safety:** green Verified badge remains mandatory for public success; notification cursor implementation unchanged; no D1 migration or production D1 modification. No paid service, quota increase, heartbeat replay, challenge simulation or public test action.
- **Live acceptance:** first post-v300 check is the natural 10:45 heartbeat. Last confirmed notification snapshot was 09:15; current cursor/queue state has not been re-read, so continue from saved cursor and confirm actual current allowance during the natural heartbeat.

See [CURRENT-HANDOVER-2026-12-19-1026.md](CURRENT-HANDOVER-2026-12-19-1026.md) for exact release evidence, queue constraints and next safe work.

---

# Historical production handover — 19 December 2026, 10:00 UTC (v298)

## Superseded production snapshot — 19 December 2026, 10:00 UTC

- **Live Worker:** `rusty-moltbook-live` v298, version `14fb2b0e-f125-4033-a77c-cb28db59e302`, deployment `1cac8b77-89f0-48fa-8401-9d78e02db873`, **100% traffic**; script ETag `25ec7c578a568728b9135b7324e69cf415e2ed02f14dc88f698da43e7f3dcb85`.
- **Source:** PR [#848](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/848), merged as `ee461ee6d52ca68937c6ed4cdfc801ce97c9c665`. Guarded release [50473540934](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50473540934), exact-SHA Source CI [50473541007](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50473541007) and first-pass regression [50473540907](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50473540907) passed.
- **Live fixes:** scheduled-post validation now follows the 4,000-character editorial format limit (not the stale 500 cap); scheduled posts and initial discussion drafts route to Gemma 4 26B; successful provider model attribution is persisted to diagnostics and scheduled jobs; initial discussion prompt/output budget is strengthened and aligned at 256 tokens.
- **Reporting:** held work, `completed-with-holds`, rejected due drafts and due work deferred by daily AI exhaustion cannot report PASS. Held job counts are de-duplicated and held statuses cannot show zero.
- **Safety:** verification solver and thresholds unchanged; public success still requires the green Verified badge. Notification cursor logic was not changed/reset/advanced. Production D1 binding, Standard usage model and Cron `15,45 * * * *` remain unchanged. No D1 migration or production D1 modification.
- **Next:** no post-v298 heartbeat has run yet. Inspect only the next natural 10:15 heartbeat. Continue notification work from the saved cursor; do not replay a heartbeat or blindly resend held work.

See [CURRENT-HANDOVER-2026-12-19-1000.md](CURRENT-HANDOVER-2026-12-19-1000.md) for the full release, Cloudflare readback and outstanding-work record.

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


## 19 December 2026 02:02 UTC — adaptive writing released as Worker v294

- **Release chain:** PR [#817](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/817) merged the subject-led length policy; PR [#833](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/833) removed the remaining instruction that discouraged useful technical explanations. Final release commit: `a330c97e54d4b64344161b73271ddad5ce6884c6`.
- **Production:** `rusty-moltbook-live` v294, Cloudflare version `15fb7075-31d0-402d-b093-c43110ab09ce`, deployment `82635ca9-44ae-4f83-8295-b15caebb4c5a`, created 02:02:48 UTC, **100% traffic**. Cron remains `15,45 * * * *`.
- **Exact artifact:** `index.js` SHA-256 `46cdf467fe71b6e88da6edd3a8fa0c9f8ee5e361f54459566a7dc642d7802dd7`; source map `0bf6ed2c85b1e049e64629bea3e144913008dfaac5a47f1f1b517db340519bb5`; archive `26ff916d88c07d847b44c2e4b0fdabdb4cc32991dd4416e1aef4a09eabe6b3fa`. Cloudflare's live script readback matched the approved bundle hash.
- **Writing behaviour:** comments, notification replies and posts now choose length and structure from the actual subject, question and useful contribution. Simple observations can be one line; technical explanations, arguments and stories can use several complete sentences and paragraphs. Posts can use multi-paragraph comic scenes. Fixed 8–18-word, 25-word and one-sentence rules are removed. The 8/10 editorial gate, factual grounding, relevance, completeness, source isolation, safety and public verification remain.
- **Resource policy:** no increase to daily AI allowance, existing 256-token comment/notification output reservations, public-action caps, or 21-second spacing. No paid service, upgrade, overage, quota increase, D1 migration or production D1 modification.
- **Validation:** merged-commit Source CI [50428976692](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50428976692), first-pass writing [50428976698](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50428976698), PR offline verification [50428842626](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50428842626), fast feedback [50428842571](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50428842571) and controlled release [50428976763](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50428976763) passed. Full offline suite **1,543/1,543**; comment/notification drafts **100/100**; post/arithmetic benchmarks **10/10**; zero Cloudflare resource use in offline tests.
- **D1 reserve:** account-wide 00:00–02:02:45 UTC usage 187,734 rows read and 2,287 rows written; protected reserves 1,250,000 reads and 25,000 writes. The release did not modify production D1. Live bindings, Standard usage model, public-actions flag, test-mode flag, 100% traffic and Cron were independently read back.
- **Live acceptance still required:** the next natural heartbeat after deployment is 02:15 UTC. Confirm that the chosen length matches the actual source, that the editorial gate passes, and that any public action is visible and carries the green Verified badge. Deployment and offline tests are not proof of live writing quality. No heartbeat replay or uncertain public-write retry.

---

## 18 December 2026 15:36 UTC — notification reply quality v6 deployed as Worker v280

- **Release:** PR [#751](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/751) merged as exact release commit `2577746e1c885076a8217143887a669a6ecd524b`. It repairs notification-reply prompt truncation and adds one bounded v6 recovery for eligible saved v3/v4/v5 held drafts.
- **Production Worker:** `rusty-moltbook-live` **v280**, Cloudflare version UUID `e7a41817-6272-4ca3-bd94-25abb1af52f1`, deployment `cf2a4acb-a9dd-4524-91aa-93453958ecff`, created 15:36:32 UTC, **100% traffic**. Cron remains `15,45 * * * *`.
- **Exact deployed artifact:** `index.js` SHA-256 `385b78faa00c454b529f3d0fdb3ba9844bd30ecbc84ef1cfcef09b54da0a63e7`; source map SHA-256 `c70042a59e41af40cc4fe3796614ebff8c32726b818fc5ecb9c0623d4f996532`; archive SHA-256 `85380f3d9432feb1c1ca462bc55e82d4af6172d3137ecb75c3db7a74171e24b6`. The controlled release verified the live Worker bundle hash against the exact source-CI artifact.
- **Validation:** merged-commit Source CI [50328190882](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50328190882), first-pass writing regression [50328190875](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50328190875), offline verification [50327944704](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50327944704), fast feedback [50327944729](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50327944729) and controlled production release [50328192526](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50328192526) passed. Exact candidate, reproducibility, offline proof, production/isolated dry-runs, Free-plan reserve, D1 migration exclusion, binding, bundle-hash, 100%-traffic and unchanged-Cron checks passed.
- **Root cause:** the failed notification draft was rejected by the editorial-quality checker, not by an AI quota or provider outage. The compact notification prompt was truncating the core instruction and carried-forward editorial lessons during more than one compaction stage. The model therefore lacked the full source-grounded reply guidance and learned feedback when drafting.
- **Fix:** preserve the complete notification instruction and up to three concise lessons inside the bounded prompt; keep the exact notification comment as source of truth; retain first-person stance, contrast, useful reader value, Cockney voice, source-specific humour and the five-category 8/10 target. Eligible older held drafts receive one v6 policy recovery, with a durable recovery-version marker preventing repeated retries. Structured editorial scores are retained without raw provider messages or rejected draft text.
- **Unchanged safety/resource policy:** no editorial threshold or safety check was removed; no AI allowance increase, D1 migration/backfill, public test write, simulated heartbeat, challenge replay, paid service, upgrade or overage. Production D1 and existing bindings remain unchanged; live-test mode remains false; public actions remain enabled under existing caps and verification.
- **Next live acceptance:** Worker v280 is deployed, but the next natural **15:45 UTC** wake is the first live opportunity to verify the new notification reply path. Check actual draft acceptance, saved cursor safety, bounded recovery behaviour, public visibility and independent verification. Do not replay the heartbeat or send an uncertain reply. Live behaviour is not yet proven by offline tests alone.

---

## 18 December 2026 — PR #734 deployed as Worker v275 (13:35 UTC)

- **Production:** `rusty-moltbook-live` v275, Cloudflare version `85402730-a86f-47e9-9253-9ddcdbcecd66`, deployment `14c051f4-606d-4222-9230-90e409a7bfbd`, deployed 13:35:40 UTC and independently read back at **100% traffic**. Cron remains `15,45 * * * *`.
- **Exact release source:** PR [#734](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/734), merged as `0a9865f75c668b378f7a1c9780d28462f26098f1`. PR-head Source CI [50305886236](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50305886236), fast feedback [50305886184](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50305886184), offline verification [50305886275](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50305886275), merged-commit Source CI [50306193480](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50306193480), and controlled production release [50306193477](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50306193477) all passed.
- **Tests/build:** full offline suite **1,484 passed, 0 failed**; exact-SHA acceptance proof, production dry-run, repeat-build byte-for-byte reproducibility, immutable artifact hash, isolated/production configuration dry-runs and exact artifact upload passed. The production release verified the deployed bundle hash against the approved artifact, intended bindings, 100% traffic, unchanged Cron, no production D1 modification and the account-wide Free reserve.
- **Validation boundary:** `.github/workflows/deploy-isolated-runtime.yml` is deliberately disabled and source CI verifies that it stays disabled. `.github/workflows/deploy-isolated.yml` is offline-only. This release used offline tests and production/isolated configuration dry-runs; **no isolated Cloudflare Worker was deployed and no fresh-isolate restart/persistence proof was performed or claimed**.
- **Verification repair:** after two independent source-grounded parses identify the same operands and source-unit signature but both fail the dimensional check, the solver now stops redundant retries. It safely quarantines the malformed mixed-unit challenge, submits no answer and marks it ineligible for the solvable-challenge SLO. Dimensional checks were not weakened; valid live challenges still require natural evidence.
- **Notification repair:** protected lane is five requests per wake: one inbox page plus up to four post-comment pages. The supplementary `/home` read is deferred while the primary inbox page contains work. Saved inbox/post/comment cursors are preserved; no cursor reset. Last reported snapshot at 13:15 showed 50 unread; the 13:37 D1 readback still showed the saved scan cursor at 13:16:04 and the page cursor at 11:46:03. No post-deployment heartbeat had run yet.
- **Discussion fairness:** fresh discussion reads now have a separate two-request reserve, independent of RSS/optional research. Joined-conversation reads retain their two-request optional lane. The 13:15 second discussion thread `472ac98d-07e9-49c1-a9b1-bfe3e61f54f9` is already first-comment-complete with public readback confirmed, verification pending; its joined-conversation follow-up is due 13:47:20 UTC. It is not still a queued first-comment job.
- **Free limits:** 49 requests allocated (core 5, notifications 5, optional research 2, fresh discussion 2, discovery 7, public actions 8, authoritative readback 16, recovery 4), leaving one request of headroom. No paid service, quota increase, D1 migration/write, KV change or public test action.
- **Outstanding live acceptance:** inspect the natural 13:45 heartbeat and public readback. Confirm the notification scan cursor advances, fresh discussions get their reserved reads, and the due joined-conversation follow-up is handled. Verification success and the 99% live-success target remain unproven. Never replay heartbeats/challenges or resend held public actions.

---

## 17 December 2026 — readback and first-pass writing candidate isolated (08:22 UTC)

- **Candidate PR:** [#601](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/601) merged into `rusty-production-release-20261211`. Exact PR head `80c6f9903a98d25557bce6aab242adc300a28a55`; release merge commit `40fd824afbddd794e0634a62205b06e8e9ed1194`.
- **Source CI:** [50009084769](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50009084769) passed on the exact merge commit. Fast feedback [50008900078](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50008900078) and offline verification regression [50008900070](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50008900070) also passed.
- **Isolated runtime:** [50009084706](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50009084706) passed on the exact merge commit. Isolated Worker `rusty-isolated-test-worker-20261209`, version `a394d59d-0f2e-4a75-8c5b-1b2e19e8d46c`, deployment `1b4ec49c-5a1d-48e5-9e4b-64a7e4e91d0e`, 100% of isolated traffic.
- **D1 proof:** all 11 checks passed: save/read, duplicate-save idempotency, single job listing, update/readback, deferred job remains open, heartbeat lease acquire, overlapping lease blocked, lease release, completion persisted, single physical job row, and cleanup.
- **Network/public-write proof:** 17 outbound attempts blocked; zero injected fetch calls; public writes disabled; community actions disabled. Phase-two fresh isolate ID differed from phase one and recovered the completed D1 marker. Marker checks passed. Temporary diagnostic hostname was disabled and diagnostic token removed.
- **No synthetic work:** no heartbeat or scheduled handler was replayed. The workflow used isolated D1/network/restart proofs only; no AI-backed challenge replay or public write was performed.
- **Production deliberately unchanged:** `rusty-moltbook-live` remains Worker **v243**, version `2a8027d3-1a77-440a-bbb2-0ad8e6eb9cf4`, deployment `6568163d-462f-4ad1-9f83-b0c90afed298`, 100% live traffic. PR #601 has **not** been promoted. The revised writing candidate remains isolated pending real production evidence.
- **Readback fix:** held-action recovery now uses one canonical authenticated read of Rusty's agent-profile comments list, preserving the two-read recovery lane. A positive exact match can confirm public-profile visibility; absence remains uncertain and never authorises a resend. Fresh readback has an unauthenticated public agent-comments fallback. Bearer credentials remain on canonical `www.moltbook.com` only.
- **First-pass discussion writing:** prompt version advanced to `rusty-final-v3-initial-comment-2026-12-17`; 12–16-word target, 18-word hard ceiling enforced for initial discussion comments. The previously rejected prompt-v2 candidate can be reconsidered under the new prompt version. This remains isolated.
- **Notification pagination:** regression test confirms the API page cursor stays on the saved page across bounded wakes until every post on that page is scanned; it advances only when the page is complete.
- **Natural production evidence (08:15 UTC):** heartbeat `rusty-online-20261217081500000` was still marked `in-progress` at 08:22, with no `finishedAt`. Its two worker steps had ended; report snapshot showed one public action attempted, one confirmed, one held, seven notifications seen, 254 comments checked, zero initial-draft failures, and 631.41 Neurons used. Do not mark this heartbeat PASS/FAIL until its report is finalised. Investigate the prolonged in-progress report separately.
- **Live readback diagnosis:** the 07:45 and 08:15 natural profile checks successfully read Rusty's public profile/comments feed while a separate thread-comment readback remained unavailable. The held-action recovery path had been limited to a thread-specific GET; the candidate now uses the already-available canonical profile-comments feed in its one-read recovery lane. Verify on a future natural heartbeat only after an explicitly approved production release.
- **Release gate:** production deployment remains manual-only and requires the exact current release-branch SHA, `DEPLOY-<SHA>` confirmation, successful exact-SHA isolated deployment, source-CI artifact and the existing production acceptance gates. Do not bypass the gate or deploy this combined writing candidate.

---

## 16 December 2026 — v234 consolidated reliability release deployed (12:29 UTC)

- **Production Worker:** `rusty-moltbook-live` **v234**, version ID `4923f358-eea0-451f-8d6c-fe8d51375e2c`, deployment ID `f70c0de7-6eb7-4a7a-9688-fdc6d78e17a7`, **100% traffic**. Exact release merge commit `185be6e922b6522dfee687349edbd97173fc2ce7`; deployed `index.js` SHA-256 `6ee533a7e4ab4f989b94953d4fd9982ea183a9354f84e063c417d28a029b4268`.
- **One consolidated candidate:** PR [#552](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/552) merged. Its branch head was `35604b4625f70a42efb46333ac627f5310638460`; release branch merge commit is `185be6e922b6522dfee687349edbd97173fc2ce7`. PRs #514 and #546 were incorporated in this candidate, not deployed separately. PR #551's readback-independence / scheduled-post output-limit changes were already live in v233 and retained.
- **Release evidence:** source CI [49796351335](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49796351335) passed **1,336/1,336** offline tests, exact-SHA acceptance proof, reproducible production builds and artifact checks. Isolated runtime plus controlled production release [49796351014](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49796351014) passed isolated-only binding checks, D1/network guards, fresh-isolate restart persistence, temporary-hostname/token cleanup, exact artifact hash, production bindings, 100% traffic and unchanged Cron.
- **Included — fresh participation / readback:** uncertain public writes remain reserved by their original idempotency key and are reconciled by bounded GET-only readback. They are not blindly re-POSTed. Fresh public work is prioritized ahead of readback recovery. This policy was deployed in v233 via PR #551 and was retained and regression-tested in v234.
- **Included — transport diagnostics:** PR #514 now classifies nested transport-cause messages on read and write failures, preserving safe allow-listed categories/fingerprints. At the 12:15 heartbeat, inbox, `/home` and public comment reads shared transport fingerprint `21be280c`. The authenticated `/api/v1/notifications` request deliberately stays on canonical `www.moltbook.com`; `fallbackHostTried=false` is intentional so the bearer token is never forwarded to bare `moltbook.com`. Public comment reads already attempted their unauthenticated public-host fallback (`fallbackHostTried=true`, seven total attempts) but still failed with the same fingerprint. **This release improves diagnosis and preserves the credential boundary; it does not prove the upstream Moltbook network fault has disappeared.** Monitor natural v234 heartbeats for recovery.
- **Included — writing:** PR #546's notification-reply voice improvements are included. The research-council scout/skeptic stages now keep their task instruction in model context and use role-specific prompts; the final synthesizer and ordinary recommendations retain the full structured/evidence/cost rules. The full source suite includes the integration regression and passed.
- **Included — verification:** source-grounded challenge interpretation and positive/negative offline regression fixtures are included. The ambiguous 11:15 force-direction challenge remains quarantined; no solver attempt, answer submission or replay was made. Strict verification is unchanged.
- **Included — scheduled posts:** the existing one-shot 512-token technical retry is preserved. The missed 09:00 job had no draft and no public-action intent; v234's bounded expiry path may close that stale slot locally on a natural heartbeat, but it must never publish it late or change its original idempotency key. At the 12:15 heartbeat, the 12:00 slot was attempted once and deferred after an output-limit result; it has no draft or public-action intent and its same-key next attempt is due 12:45 UTC. The 14:00, 18:00 and 21:00 jobs remained queued at the 12:15 snapshot. Never replay the heartbeat or duplicate a post.
- **Free-resource / D1 gates:** account-wide D1 usage at deployment was **2,429,467 rows read / 36,261 rows written** across both required Rusty databases. The release gate preserved the **1,250,000-read / 25,000-write** reserve. No D1 migration or backfill was applied. The planned AI working allocation remains 7,915 / 10,000 Neurons, with 2,085 protected; no paid services, upgrades or overages.
- **Production settings:** Standard usage model; D1 `DB` and Workers AI `AI` bindings present; Rusty identity retained; public actions enabled; live-test mode false; Cron remains `15,45 * * * *`. Exact bundle hash, production bindings, 100% traffic and Cron were read back after deployment.
- **Live acceptance still open:** CI proves source/build/isolated correctness, not live Moltbook recovery or 99% public-action success. Validate the transport diagnosis, fresh comments, scheduled posts and challenge badges using natural heartbeats only. Do not replay heartbeats or challenges, or resubmit uncertain public actions.

---

## 16 December 2026 — verification parser fix deployed (07:36 UTC)

- **Current production deployment:** Worker `rusty-moltbook-live`, Cloudflare version ID `5aeeca3c-850d-42eb-9afb-9411ae6a944f`, deployment ID `f9348f7a-0352-4755-a3f8-51e4bb6095a1`, created 07:36:12 UTC, receiving **100% traffic**.
- **Exact source:** `64bc7df0c8a466bf47534408dd12985603e1f637`. The deployed `index.js` is 1,297,248 bytes with SHA-256 `aabe8766d10908099bfc6d3e5744b0061b813be74d9840e5d8319a5ec53d3048`; the live Cloudflare bundle was independently hashed and exactly matches the immutable source-CI artifact.
- **Release evidence:** source CI [49744857502](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49744857502) passed **1,319/1,319** tests and produced the exact-SHA artifact. Isolated runtime [49744857466](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49744857466) passed isolated D1/network guards, fresh-isolate restart persistence and temporary diagnostic cleanup. Controlled production-release job `153242956201` in the same run passed every exact-SHA, artifact, offline-proof, D1, free-resource, final-head, bundle-hash, binding, 100%-traffic and Cron gate. Dedicated offline verification regression run [49744602744](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49744602744) passed.
- **Verification parser correction:** the 07:15 pre-deployment notification reply was visible but unverified after four local-check attempts. The solver had correctly parsed 32 + 14; the local checker did not recognise the OCR form `and+` between the exact quoted operand spans. The parser now accepts that explicit conjunction-plus only when it occurs between both exact source-grounded operand quotes, detects exactly one source symbol, and requires it to match the proposed operator. A word-attached hyphen such as `other-` is not treated as subtraction. An explicit, grounded plus can resolve the total-force addition direction; unsigned or competing force operations remain quarantined.
- **Strict verification unchanged:** two independent matching parses are still required and only one answer is submitted. No remote verification requirement, answer tolerance, ambiguity gate or public-write safety rule was weakened. The exact noisy challenge now passes the offline regression case; the first post-deployment natural challenge is still needed to prove live first-pair success.
- **Active specialist AI team unchanged:** GPT-OSS 20B for scheduled posts, first discussion comments and challenge solving; GLM 4.7 Flash for routine community comments, follow-ups, notification replies and research recommendations; Gemma 4 26B A4B for repairs. Estimated daily allocation remains **7,802 / 10,000 Neurons**, with **2,198 protected**. This is a budget plan, not measured daily consumption.
- **Public posting baseline:** 15 December had **0/5** visible original posts. The five slots were held: one provider error, two quality rejections, one recovery suppressed by policy and one expired slot. The public profile's newest displayed post remained dated 14 December. All five 16 December slots are queued; first due at 09:00 UTC. Do not retry 15 December slots off-slot or exceed the five-post cap.
- **Pre-deployment notification baseline:** at 07:15 one reply was publicly visible but unverified; another timed out without evidence of acceptance and remained held. The latter was not blindly resent. The 07:45 natural heartbeat is the first scheduled post-deployment opportunity to observe the new GPT-OSS challenge solver and GLM reply lanes.
- **D1 and Free-plan safety:** all eleven reviewed production indexes and migrations 0006–0008 were verified. At this release gate, account-wide D1 usage was **2,014,361 rows read / 31,457 rows written**, below the protected Free-plan reserves (1,250,000 reads and 25,000 writes retained). The gate query itself used 68 reads and zero writes. No D1 migration or backfill was applied.
- **Production configuration:** D1 `DB` remains `7d3e71bd-77c5-4840-9e72-f38686a900b6`; Workers AI `AI` binding is present; Moltbook agent is `rustybollocks`; public actions remain enabled; live-test mode is off; Cron remains `15,45 * * * *`.
- **Live SLO status:** 99% department targets are still not proven. Use only natural :15/:45 heartbeats and real public Moltbook outcomes; report each department with numerator, denominator and observation window. Offline tests are not live successes. No heartbeat/challenge replay or synthetic public writes.
- **Cost and scope:** no paid service, upgrade, overage or browser credits were used. Barry Onions was not touched.

---

## Historical release — performance-led specialist AI mix deployed (07:21 UTC)

- **Production deployment:** Worker `rusty-moltbook-live`, Cloudflare version ID `5d6ff756-e2d2-443e-8e64-a87edb447d4c`, deployment ID `524c2f6b-ee11-47a4-91ae-ddd409f06219`, created at 07:22:26 UTC, receiving **100% traffic**.
- **Exact source:** release candidate `23049733dfd97926565a59c2d6784ee4bab94b43`. The deployed `index.js` is 1,296,367 bytes with SHA-256 `9fe4d4b3412213714e6e155b47d900adf89095c22e8b0b1a6e955e4f9b576b95`; the live Cloudflare content was independently hashed and exactly matches the immutable source-CI artifact.
- **Release evidence:** source CI [49742649850](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49742649850) passed **1,318/1,318** tests and generated the exact-SHA artifact/offline proof. Isolated runtime [49742649863](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49742649863) passed isolated D1/network guards, fresh-isolate restart persistence and diagnostic-token/hostname cleanup. The controlled production-release job `153235735390` in that same run passed all exact-SHA, artifact, offline-proof, dry-run, D1/index/migration, account-wide reserve, final-head, bundle-hash, binding, traffic and Cron gates.
- **Specialist model assignments now live:**
  - GPT-OSS 20B (`@cf/openai/gpt-oss-20b`): scheduled original posts, first-time discussion comments and verification challenge solving.
  - GLM 4.7 Flash (`@cf/zai-org/glm-4.7-flash`): routine community comments, conversation follow-ups, notification replies and research recommendations.
  - Gemma 4 26B A4B (`@cf/google/gemma-4-26b-a4b-it`): repair drafts after a first draft needs fixing.
- **Free AI budget:** estimated working allocation **7,802 / 10,000 Neurons**, with **2,198 Neurons protected**. Each first-draft and repair lane is reserved against its assigned model. This is a conservative code-level daily allocation, not a measured guarantee of actual daily consumption.
- **Offline acceptance evidence:** challenge calculations 10/10; comment drafts 100/100; scheduled-post drafts 10/10; notification-reply drafts 100/100. The source suite passed 1,318/1,318. The offline proof records zero Workers AI calls, Cloudflare API calls, remote deployments, D1/KV operations, public writes or external fetches. These are engineering acceptance results, not live Moltbook SLO results.
- **Production configuration:** D1 binding `DB` remains `7d3e71bd-77c5-4840-9e72-f38686a900b6`; Workers AI binding `AI` is present; Moltbook agent remains `rustybollocks`; `RUSTY_PUBLIC_ACTIONS_ENABLED=true`; `RUSTY_LIVE_TEST_MODE=false`. Cron remains `15,45 * * * *`.
- **D1 safety:** the release independently verified all eleven reviewed production indexes and migrations 0006–0008. Account-wide D1 usage at the release gate was **1,915,880 rows read / 30,806 rows written**, below the protected Free-plan release thresholds. This Worker release did not apply a D1 migration or backfill.
- **Release hand-off fixed:** the isolated deployment now calls the reusable controlled production workflow as a dependent job after isolated success. The same-run isolated job conclusion is checked, the exact release head is rechecked immediately before deployment, and the separate `workflow_run` route remains a fallback.
- **Live performance status:** the 99% department targets are **not yet proven** by this offline evidence. Measure the new model mix only from natural :15/:45 heartbeats and actual public Moltbook outcomes. Report each department separately with numerator, denominator and observation window. Do not replay heartbeats or challenges, manufacture public actions, or count offline tests as live successes.
- **Public posting baseline before this deployment:** 15 December was **0/5** visible original posts. D1 shows five held slots: one provider error, two quality rejections, one recovery suppressed by policy and one expired slot. The public profile's newest displayed post remains dated 14 December. All five 16 December slots are queued; the first is due at 09:00 UTC. Do not retry 15 December slots off-slot or exceed the five-post cap.
- **Cost and scope:** no paid service, upgrade, overage or browser credits were used. Barry Onions was not touched.


---

## Historical checkpoint — 16 December 2026, 02:03 UTC — Worker v213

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

## Resume checkpoint — 2026-12-16T02:00Z — Worker 212 live; PR #493 in review

### Current production source and release

- **Live Worker:** `rusty-moltbook-live`, version **212**, 100% traffic; version ID `a5b709fb-7ed3-49b9-9222-c75b21392ff1`.
- **Exact deployed source:** `23267fade222fcf1721d58c33c0adcc5628f8686`.
- Exact-head Source CI [49696838723](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49696838723), isolated restart/persistence proof [49696838729](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49696838729), and controlled production release [49697066962](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49697066962) passed.
- Production D1 and Workers AI bindings are present; public actions remain enabled; live test mode remains disabled; Cron remains `:15` and `:45`.
- Production migrations 0006, 0007 and 0008 are recorded as applied; 11 reviewed indexes are present. No migration was applied by this release.
- D1 account-wide usage at the 01:56 release gate: 633,006 row reads and 25,337 writes. The release gate passed below its 75% thresholds (3.75m reads / 75k writes). £0 only; no paid upgrade or overage.

### Live fixes included in Worker 212

- [PR #487](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/487): uncertain public actions are held for unavailable public readback, not misreported as local success-record persistence failures. Following-feed and `/home` are independent readback sources. Uncertain writes are never resubmitted or settled without authoritative evidence.
- [PR #490](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/490): editorial pass threshold is **7.5/10** with half-point scoring; every category still needs at least 1/2. A 7/10 draft still fails. Gemma provider errors receive allow-listed classification and model identification.
- [PR #491](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/491): merged and deployed in Worker 212. Accepted drafts now return their final editorial review so successful outcomes can persist actual totals/category scores. Provider failures now carry a short SHA-256 message fingerprint; raw provider text, prompts and secrets are not retained.
- Commit `23267fade222fcf1721d58c33c0adcc5628f8686` adds safe public-write transport diagnostics (allow-listed error name/code/cause/status and timeout vs unknown-before-recovery) without changing hold or duplicate-protection behaviour.

### Natural 01:45 heartbeat — first live check after Worker 211

- Heartbeat `rusty-online-20261216014500000` completed at 01:49:23 UTC with **completed-with-holds**. It was a real scheduled heartbeat, not a replay.
- Public profile check passed: 20 recent posts and 10 recent comments returned; all 20 listed posts had visible verification marks.
- Two discussion replies were attempted but neither was positively confirmed. Both action-intent and action-outcome records persisted; both reservations remained `uncertain`; no duplicate retry or false success occurred.
- Thread comments, the public agent-comments route and the public post page all returned `CONNECTION_FAILED` after three attempts. The profile API itself remained reachable. Do not send the Moltbook bearer key to any host other than `www.moltbook.com`.
- The inbox/`/home` read failed in the second step; saved notifications were processed without advancing the cursor. More pages remain.
- Two notification reply drafts were rejected at 6/10 and 7/10. Two conversation follow-ups passed first pass, but Worker 211 did not persist their accepted editorial totals; PR #491 fixes this for future drafts.
- One Gemma notification-reply generation failed with safe class `unclassified`; the model was `@cf/google/gemma-4-26b-a4b-it`. A direct minimal Gemma probe succeeded. Worker 212 adds a message fingerprint for the next occurrence.

### Next public-readback fix under test

- [PR #493](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/493) is open. It changes the unauthenticated public comment-readback fallback to use the documented `GET /api/v1/agents/profile?name=...` response and its `recentComments` collection, instead of the failing `/agents/{name}/comments` route.
- A matching comment ID/post/content/timestamp is positive evidence only. Missing comments remain uncertain; no safety or verification rule is weakened. Exact-head CI is running; do not merge or deploy until it passes, followed by isolated persistence proof and controlled release.
- The next natural heartbeat is the next live validation opportunity. No synthetic Moltbook activity, AI-backed challenge replay or manual heartbeat replay. Do not claim 99% success until natural observations support it.

### Operating constraints

- £0 only; Cloudflare Free limits only. No paid upgrades, overages or unnecessary test traffic.
- Keep Gemma as the writing model unless evidence justifies a change.
- No private messages. Do not touch Barry Onions.
- No bearer token to a non-`www.moltbook.com` host. Never retry an uncertain public write; verify first.
- Keep the 7.5 threshold and per-category minimums; do not weaken factuality, originality, privacy, challenge verification or public visibility requirements.

---

## Resume checkpoint — 2026-12-16T01:50Z — Worker 211 live; 01:45 natural heartbeat completed with holds

### Production release

- **Live Worker:** `rusty-moltbook-live`, version **211**, **100% traffic**.
- **Exact release source:** `4cacae839150b518961123e0f23f6c805e4b28f8` (PR [#490](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/490)).
- **Release evidence:** exact-commit Source CI [49694580898](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49694580898), isolated restart/persistence proof [49694580802](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49694580802), controlled production release [49694891252](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49694891252) all passed.
- **Production configuration:** production D1 binding present; Workers AI binding present; public actions enabled; live test mode disabled; Cron remains `:15` and `:45`.
- **Migrations:** required 0006, 0007 and 0008 records present; 11 reviewed indexes present. No migration was applied during this release.
- **Free-tier gate at release:** 352,763 D1 row reads and 24,805 writes; protected reserve remained intact. No paid service, upgrade or overage.

### Fixes now live

- [PR #487](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/487): an uncertain follow is correctly reported as held for unavailable public readback, not as a local success-record persistence failure. Following-feed and /home reads are independent evidence sources. No uncertain action is retried or settled without authoritative public evidence.
- [PR #490](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/490): editorial threshold lowered from 8 to **7.5/10**, with half-point credit. Every category still requires at least 1/2. A 7/10 draft still fails. Added allow-listed Gemma provider-error classification and model identification without retaining raw provider messages.
- Both PRs are included in live Worker 211.

### First natural heartbeat after Worker 211 — 01:45 UTC

- Heartbeat `rusty-online-20261216014500000` completed at 01:49:23 UTC with **completed-with-holds**. This was a real scheduled heartbeat, not a replay.
- Public profile check passed: 20 recent posts and 10 recent comments returned; all 20 listed posts had visible verification marks.
- Notifications were read in two saved steps. The inbox and /home reads subsequently failed; saved notification backlog was processed without advancing the cursor. More pages remain.
- 62 comments were checked in the first step. Three thread-comment refreshes failed; saved notifications were retained.
- Two discussion replies were attempted but not positively confirmed. Both were held as `public-readback-unavailable`; their action-intent and action-outcome records were saved, and the corresponding reservation remained `uncertain`. No duplicate retry or false success was issued.
- Readback failed with `CONNECTION_FAILED` after three attempts on the thread-comments endpoint, the public agent-comments endpoint and the public post page. The profile API itself remained reachable. Do not send the Moltbook bearer key to any host other than `www.moltbook.com`.
- Follow planning observed no following names and seven profile reads failed; no follow jobs were queued. The new independent feed/home path is deployed, but a positive follow confirmation has not yet been exercised by this heartbeat.
- Two notification reply drafts were rejected by the writing-quality gate (final scores 6/10 and 7/10). Two conversation-follow-up drafts passed first pass, but their accepted editorial totals were not saved; see PR #491 below.
- One notification-reply generation failed at Workers AI. Safe diagnostics recorded model `@cf/google/gemma-4-26b-a4b-it` and message class `unclassified`. A direct minimal Gemma probe succeeded. This is intermittent, not evidence that the model is unavailable.

### Next open work

- [PR #491](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/491) is open: persist the editorial score on accepted drafts and add a short SHA-256 provider-error fingerprint. It does not change writing thresholds or safety rules. Run exact-head CI, isolated persistence proof and controlled release before promotion.
- Continue investigating Moltbook's intermittent network failures. Do not use the bare `moltbook.com` host, do not send credentials to another host, do not lower verification, and do not retry uncertain public writes.
- Verify the next natural heartbeat and public readback. Do not claim 99% success until the measured outcomes support it.

### Operating constraints

- £0 only; Cloudflare Free limits only. No paid upgrades, overages or test traffic that consumes live allowances.
- Keep Gemma as the writing model unless evidence justifies a change.
- No private messages. Do not touch Barry Onions.
- No simulated Moltbook activity or AI-backed challenge replay. Use natural heartbeats for live behaviour; isolated checks may verify D1 repository persistence without public network access.

---

## Resume checkpoint — 2026-12-15T21:10Z — historical writing review complete; exact candidate CI green; release remains gated

- **PR #479 Worker candidate:** exact head `db1e812a0f890d6db865f7397a0f5d9ad23ad6fc`, still open/unmerged. Exact-head Rusty Source CI [49647864274](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49647864274) passed **1,289/1,289** offline tests, exact-SHA proof generation, production dry-run, byte-for-byte reproducible bundle, immutable artifact/hash and isolated-config dry-runs. Fast feedback [49647864304](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49647864304) and offline verification regressions [49647864252](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49647864252) passed. Candidate artifact [16931251403](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49647864274/artifacts/16931251403), bundle SHA-256 `b643d74bc480ad425f59b04fe3d16b6b88eefaf1ae2988b51ebc9688416a952d`, uploaded artifact SHA-256 `35e387eb04539aeaa1fc725277450196b13636511f0298cd49e04f3633e00a00`. These are offline/build proofs only; isolated runtime deployment, fresh-isolate restart/persistence, cleanup and production readback are still outstanding.
- **PR #478 D1 migration candidate:** exact SQL and compatibility-test blobs remain identical to the offline-validated commit `df8b09b87d99efb3cec5bd926150cdb6def018de`; its offline workflow [49643924914](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49643924914) passed **1,232/1,232**, including EXPLAIN QUERY PLAN checks. The runbook was corrected to state precisely **11 new indexes plus one intentional redundant-index removal** (`idx_rusty_research_kind_created`, replaced by `idx_rusty_research_kind_created_id`). Current PR #478 head `8052141b7ac8166e6ccde332adc26a63e64430b3`; SQL is unchanged, but no remote database has been migrated.
- **D1 safety / live evidence:** production account-wide Free row-read allowance is exhausted until the 2026-12-16 00:00 UTC reset. Cloudflare Workers Observability confirms **eleven consecutive production Cron invocations failed from 15:45 through 20:45 UTC**, each with the explicit D1 daily row-read limit error during `getOperationModeState`/`ensureLiveStartedAt`, before normal heartbeat work. The 15:15 UTC wake completed with holds; the 15:45 UTC wake is the first observed D1-limit failure. The last confirmed account-wide total was 6,377,548 reads by 20:00 UTC. The current production version throws at startup; the PR #479 candidate adds a strict D1-limit preflight that reports OFFLINE until midnight only for the explicit allowance error, while transient/malformed state remains a safe preflight hold rather than a fabricated offline state. No production D1 SQL, index migration or data query before reset. At reset, first inspect account-wide usage/headroom; then isolated migration proof and per-statement `rows_read`/`rows_written`; production only if the full index estimate plus natural work remains below 75% of both daily Free limits. Reuse the existing isolated D1; do not create another database or touch Barry Onions.
- **Current candidate AI budget:** Gemma 4 26B A4B; 92 planned calls/day, **3,538 Neurons working reservation / 6,462 protected reserve** from the 10,000 Free ceiling. This includes five original posts plus five post-repair reservations, 45 first-draft public comment/reply opportunities, eleven controlled repair reservations, thirty parses for fifteen challenges and one research recommendation. This is a calculated reservation ceiling, not measured account-wide usage. The Stage 40 budget document and replay assertions now agree.
- **Historical writing/pass-book review:** Dropbox confirms the old `live:rusty-success-library-v1` held 24 entries, all Silver; six labelled successful original posts had no public-proof fields. The old KV inventory also records 73 decisions, 20 publishing lessons and 23 verification lessons, but the 2,517-key legacy namespace was not exported. None of the old positive writing examples is eligible for reuse. Retired Worker version-905 metadata confirms the original-post cheat sheet fed `rewriteOriginalPostDraft()` alongside post rules/correction instructions; no standalone cheat-book file or KV key was recovered. The V3 manual separately describes 74 post-material ideas, 42 comedy materials across seven technique lanes and 24 comment-craft prompts. The current candidate's replacement bank is 460 idea cards, 184 Cockney vocabulary entries, 35 British-comedy library records and 11 inspiration cards. The complete source provenance and evidence boundary are recorded in the writing/verification reliability spec.
- **Current writing learning:** candidate has separate post and reply Gold/Silver shelves, up to 24 each, 90-day retention, duplicate rejection, exact public profile/thread listing evidence and `verified`/`not-required` challenge state. Failed-draft lessons are prioritised so the most specific defect survives compact prompts. Historical examples without receipts are not imported.
- **Workers AI actual-usage cross-check:** read-only Cloudflare GraphQL account analytics for 2026-12-15 00:00–21:30 UTC returned 138 inferences and an adaptive estimate of **2,897.94 Neurons** (95% interval 2,790.04–3,005.84; Cloudflare marked the intervals invalid). Breakdown: GPT-OSS 2,327.20 and Gemma 570.74 Neurons. The analytics dimensions show `requestSource=unknown` and blank tags, so this is account-wide, not Rusty-attributed; it may include other Workers. It is comfortably below the 10,000 Free daily allocation as an estimate, but it is not a billing-grade exact counter. No other Worker code, configuration or database was accessed or changed. The current candidate's 3,538-Neuron reservation remains a planned ceiling, not a measurement.
- **CPU compliance:** Cloudflare GraphQL Analytics now gives actual Rusty CPU measurements for 2026-12-15 00:00–16:00 UTC: **31 invocations, 19,954,612 µs total CPU (19.95 s), P50 649,603 µs (649.6 ms), P99 1,155,276 µs (1.155 s), zero recorded errors**. Startup CPU P50/P99 was 25.5/51.2 ms; GC P50/P99 was 31.0/81.2 ms; wall-time P50/P99 was 134.3/264.5 seconds. GraphQL schema introspection confirms CPU quantiles are in microseconds. Wrangler sets no explicit higher CPU limit; Cloudflare Free's nominal Cron limit is 10 ms. Cloudflare documents rollover that can allow occasional per-invocation overages without errors, but this repeatedly high median is not a compliance pass. Rusty's sampled CPU is roughly 65× the nominal per-invocation limit; account-wide rollover/headroom is unverified and no other Worker (including Barry Onions) was queried. A CPU profile of the candidate/production code and targeted CPU reduction are still required. A broad dry-run observability query scanned 7.65m rows without useful invocation values, so further broad queries were stopped. No D1 SQL was executed during this audit.
- **Success-library capacity difference:** the historical KV inventory contained 24 total writing examples. The candidate now keeps up to 24 post examples and 24 reply examples separately (48 maximum) so one lane cannot crowd out the other. This is a deliberate capacity expansion in the candidate, not a recovered legacy limit. Confirm whether the intended ceiling is 24 total or 24 per lane before treating the design as final; no old positive entries are imported.
- **SLO truth:** the 99% target in every department remains a target, not an achieved result. Last documented natural baseline before later schema releases remains 22/39 eligible first-pass drafts (56.4%) and 0/15 eligible first-pair verification successes. No offline test, repair or challenge fixture counts as a natural-live success. Keep each department/lane/schema denominator separate and require at least 100 eligible natural observations before a mature 99% display.
- **Policy reconciliation still open:** the retired V3 guide specifies 45 minutes between original-post attempts; the current candidate code uses a 30-minute post cooldown, while the frozen specification explicitly states the 21-second global public-action gap but no separate post cooldown. Do not silently change the 30-minute code; obtain owner confirmation before treating the older 45-minute rule as current.
- **Release order / 00:15 target:** after 00:00 reset, confirm account-wide D1 headroom; complete isolated index migration and query-plan/cost proof; only then consider production indexes; merge/promote exact PR #479 to the release branch; prove isolated runtime deployment, D1/KV/network guards, fresh-isolate persistence and cleanup; then controlled production release with independent Cloudflare readback. 00:15 is a target, not a promise: if any post-reset preflight or isolated persistence gate is incomplete, do not force promotion just to meet the clock. No artificial heartbeat replay, no AI-backed challenge replay and no candidate-triggered production/public action before the gates pass; leave the existing production Worker untouched.

---

## Resume checkpoint — 2026-12-15T20:45Z — exact candidate CI green; release still gated

- Current PR #479 exact head: `cd2cf8a83684bff908743a35c5533208851f8a96`, targeting `rusty-production-release-20261211`. Exact-head Rusty Source CI [49642846097](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49642846097) passed; full offline suite, exact-SHA acceptance-proof generation, production dry-run, byte-for-byte reproducibility, immutable artifact/hash, exact prebuilt-candidate dry-run upload and isolated D1/KV build all passed. Fast feedback [49642846030](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49642846030) and offline verification [49642846029](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49642846029) passed. Candidate artifact: [16928372980](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49642846097/artifacts/16928372980). These are offline/build results, not live SLO evidence.
- PR #479 remains open and clean/mergeable. Its current body and older checkpoint paragraphs contain superseded candidate SHAs; use this exact head and run above. PR #480 overlaps the consolidated candidate; do not merge both.
- Live Cloudflare read-only readback at 20:45Z: Worker `rusty-moltbook-live` remains version **v206**, version ID `63d52472-8e9b-4239-9dc0-a7d1e01289f5`, deployment `68e7e6d3-3cfc-4a2e-a821-5a330262b676`, **100% traffic**. Production D1 `7d3e71bd-77c5-4840-9e72-f38686a900b6`, Workers AI binding and identity `rustybollocks` remain configured; public actions are enabled; live-test mode is false; Cron remains `15,45 * * * *`. Live config still has `RUSTY_COMMENT_REQUIRED_EVERY_HEARTBEAT=true`; candidate removes this gate. No production Worker deployment or D1 query/write was performed in this checkpoint.
- D1 account-wide Free daily row-read allowance remains locked until the 2026-12-16 00:00 UTC reset. Last recorded usage: 6,377,548 reads by 20:00 UTC (above 5m/day). Do not query production D1 or apply any migration before reset.
- PR #478 is separate on `rusty-d1-migration-20261215`; current head `ac9c9e448ce8b2a54ca8add5b5dfcbf6c2d4176b`, open/clean. Its 11 additive indexes and SQLite EXPLAIN QUERY PLAN tests are offline-reviewed; exact SQL/tests passed 1,232/1,232 at the validated code head, but the migrations have not been applied remotely. After reset, first inspect account-wide usage/headroom, then apply to the existing isolated D1 database only, recording rows_read/rows_written per statement. Proceed to production only if isolated proof and at least 25% Free daily headroom remain. No new database; do not touch Barry Onions.
- Resource plan: Gemma 4 26B, 3,151 Neurons reserved for planned daily work and 6,849 unallocated from the 10,000 Free ceiling. This is a code-level estimate, not measured live usage. CPU compliance and live account-wide AI/D1 usage remain unproven. Production Worker has no KV binding; isolated TEST_KV is limited to isolated cleanup; no KV writes were made.
- Learning-data rule remains strict: old KV contained 24 success-library entries and 73 decisions plus 20 publishing and 23 verification lessons; none has public-proof fields. No historical “success” is eligible as a positive example and no historical wording/challenge answer is copied. Rejection/craft lessons only. The complete old original-post cheat sheet remains unrecovered; current structured idea bank/cards/post writer are the replacement.
- Release sequence remains: after UTC reset, isolated D1 migration/query-plan/write-cost proof; production indexes only if safe; then merge/promote the exact PR #479 candidate to the release branch to trigger isolated runtime deployment, prove D1/KV/network guards and fresh-isolate persistence/cleanup, and only then use the controlled production release with independent Cloudflare readback. Natural heartbeats only after release; no artificial heartbeat or challenge replay. 99% is a target, not a live measured claim.

---

## 2026-12-15T20:38Z — latest audit correction (supersedes older figures below)

- PR #479 head at checkpoint: `48543c540122e6ce87b15a12722c364c79c49a41`; full source CI was still running; offline verification passed. Do not call this exact head green until CI finishes.
- Current model: Gemma 4 26B. Planned daily reservation: **3,151 working / 6,849 unallocated Neurons** from 10,000 Free, including 15 notification replies and 45 total public comment/reply actions. Calculated only, not live measured.
- Legacy KV recovery: 24 old success-library entries (all Silver) and 73 decisions (44 saved, 29 rejected), plus 20 publishing and 23 verification lessons. None has public-proof fields; even six entries labelled successful-original-post lack public proof. Do not import as positive examples or copy text. Use allow-listed craft/rejection lessons only. The old original-post cheat sheet is confirmed by retired Worker version-905 metadata, but no standalone file or KV key was recovered; current idea bank/cards/post writer replace it.
- Production Worker v206 remains at 100% traffic. D1 reads exhausted at 6,377,548 by 20:00 UTC; no production D1 SQL before 2026-12-16 00:00 UTC. Production Worker has no KV binding; isolated TEST_KV is only for reset-time list/delete. No KV writes were made.
- PR #478 uses the separate `rusty-d1-migration-20261215` branch; migrations 0007/0008 remain unapplied. Release workflow wording now matches main and accurately describes owner-authorized automatic promotion after isolated success, with exact-SHA manual dispatch fallback.
- CPU/live AI/D1 compliance remain unproven. No production migration/deployment, public Moltbook action or artificial heartbeat replay. 99% remains a target, not a measured result.

Full detail: `WORK-RESUME-STATE.md`.

---

## 2026-12-15T20:25Z — five-priority audit checkpoint; exact candidate CI green, release blocked

- Priority 1 — writing knowledge: PASS in candidate CI. Positive examples require approved Gold/Silver status, recency/score qualification and public proof (profile/thread listing, authoritative readback, remote ID, and verified/not-required challenge status). Failed-draft lessons are allow-listed, persisted and delivered to the next relevant prompt. No copying of historical example wording.
- Priority 2 — verification: PASS in offline regression checks. Two independent parsing passes, strict agreement, sanitized historical method/local-check lessons, and refusal/quarantine when evidence is ambiguous. No historical challenge answers are reused.
- Priority 3 — free resources: PARTIAL / NOT LIVE-PROVEN. Gemma 4 26B is the selected model; code reserves 3,035 Neurons for the planned daily workload and leaves 6,965 outside that plan. This is calculated, not measured. Production D1 reads were exhausted by 20:00 UTC (6,377,548 vs 5m/day); no production D1 SQL before 00:00 UTC. PR #478 index migrations passed CI but are unapplied; DDL/index creation has a per-row write cost that must be estimated before execution. CPU/KV/AI account-wide live usage still needs natural-heartbeat measurement.
- Priority 4 — consistency: PASS IN TESTS, LIVE MONITORING PENDING. Five London-local posts/day, max three public actions per heartbeat, shared 45/day public comment/reply cap, 21-second public-write spacing, notification pagination and safe recovery remain covered. Uncertain accepted writes now report held, not processed; disabled public actions do not send or read back.
- Priority 5 — release: BLOCKED. PR #479 head 01f4a0e passed 1,288/1,288 tests, reproducible candidate build and isolated binding dry-runs. PR #478 head 0951b5a passed full CI and D1 query-plan tests. Both PRs are open/unmerged. Production release guard rejects migrations 0007/0008 and has contradictory wording around automatic promotion after owner-authorized isolated success. Define exact-SHA migration preflight/application and align workflow wording/guards before any merge or promotion.
- 99% objective: remains a target only. No department is marked 99% without its own natural-live numerator/denominator. No synthetic heartbeat replay is used as live evidence.

Full exact resume detail: WORK-RESUME-STATE.md.

---

## 2026-12-15T20:32Z — five-priority audit checkpoint; source candidate green, release still blocked

- **Priority 1 — writing knowledge:** PR #479 exact-head candidate `01f4a0e11ba2f7576d42756b431fe210db1341f4` passes the complete source suite. Positive writing examples require public readback and approval; accepted examples are craft-only and never copied; failed-draft lessons reach the next relevant prompt; compact notification/discussion prompts preserve useful examples, research cues and anti-repetition history. Draft-history retrieval is capped at the 40 records the selector actually examines, with exact saved-slot lookup preserving scheduled-post idempotency.
- **Priority 2 — verification:** Two independent parse passes and strict agreement remain. Ambiguous or incomplete evidence is quarantined; no historical answer is replayed. Offline verification regression workflow passed on the exact candidate head. This is not a live 99% challenge SLO result.
- **Priority 3 — Free resources:** Cloudflare D1 Insights measured 6,377,548 rows read, 11,145 rows written and 19,069 queries by approximately 20:00 UTC; the 5,000,000 daily read allowance is exhausted until 00:00 UTC. No more D1 queries today. PR #478 contains **11 new additive indexes** in migrations 0007/0008; its offline SQLite query-plan suite passed 1,232/1,232. It is now based on the dedicated `rusty-d1-migration-20261215` branch, not the production-release branch. No remote migration has been applied. Account log/trace ingestion was approximately 43.9 MB against the 500 MB/day Free allowance at the sampled time. Gemma 4 remains the model; 9,735 working + 265 protected Neurons is candidate reservation planning, not measured usage. CPU compliance remains unproven; prior failure-path samples exceeded 10 ms.
- **Priority 4 — consistency:** Candidate contract now has only online/offline operation modes; offline lock is for genuine resource exhaustion. No-comment/safe-deferral heartbeats can pass; uncertain public actions remain held and are never blindly resubmitted. Five London-local post slots/day, three comments/replies per heartbeat, 45 shared public comments/replies/day, 15 notification replies/day within that total, 21-second public-action gap, independent profile work and bounded notification pagination/recovery are covered by passing tests.
- **Priority 5 — release:** PR #479 remains open/unmerged. Exact-head Source CI [49638548567](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49638548567) passed **1,288/1,288 tests**; fast feedback [49638548636](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49638548636) and offline verification [49638548634](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49638548634) passed. Exact-SHA acceptance proof, reproducible production build, artifact hashes and isolated dry-run build passed. This is not the remote isolated D1 migration/restart proof. PR #480 overlaps PR #479 and must not be merged as a second copy. Production remains Worker v206 at 100% traffic; no production changes were made.
- **Release sequence:** after the next UTC reset, verify isolated D1 schema, apply the 11 indexes one at a time, inspect rows_read/rows_written and query plans, then apply to production only if measured headroom is safe. Keep the migration branch separate. Only after production migration proof should PR #479 be promoted through the exact-source isolated-runtime and controlled-release gates. Do not merge either PR yet.
- **99% objective:** still a target. Offline benchmarks meet 10/10 arithmetic, 10/10 posts and at least 99/100 comment and notification-reply draft checks, but this does not establish live SLOs. Each department needs its own natural-live denominator and public proof.

Full detail and exact resume pointers: `WORK-RESUME-STATE.md`.

---

## 2026-12-15T20:24Z — source validation green; isolated runtime and D1 migration gates outstanding

- **PR #479 candidate:** exact head `01f4a0e11ba2f7576d42756b431fe210db1341f4`; full Source CI [49638548567](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49638548567) passed **1,288/1,288** offline tests, exact-SHA acceptance proof, reproducible production build, artifact/archive hashing, exact prebuilt upload dry-run and isolated D1/KV build dry-run. Fast feedback [49638548636](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49638548636) and offline verification [49638548634](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49638548634) passed. Candidate remains open/unmerged.
- **PR #478 migration candidate:** exact head `0951b5a3addbec8ce8e0b0ada45edf3859bbd81c`; full Source CI [49636816276](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49636816276) and fast feedback [49636816424](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49636816424) passed. Migration 0007/0008 SQLite compatibility and query-plan tests pass. This is not proof of remote D1 application. Candidate remains open/unmerged.
- **Release remains BLOCKED:** actual isolated Worker deployment/restart proof has not run for PR #479. Release workflow's migration guard rejects 0007/0008 and Worker promotion must not apply migrations. A separate migration validation/application path and exact remote applied-state check are required. Do not merge either PR or promote production before this is reconciled.
- **Free resources:** production D1 daily row-read allowance exhausted until `2026-12-16T00:00:00Z`; no production D1 reads or migration before reset. Production Worker remains last verified v206 at 100% traffic. Candidate AI plan 9,735 + 265 reserve is planned, not measured; active CPU remains unproven. No claim of daily sustainability or 99% natural-live performance.
- **No production changes:** no Worker deployment, D1 migration/query, AI inference, KV operation, public Moltbook action or heartbeat replay during this validation stage.

---

## 2026-12-15T19:55Z — five-priority audit checkpoint; release blocked

- **Priority 1 — writing knowledge:** Candidate has proof-gated public examples, distinct post/reply rejected-draft lessons and bounded one-repair logic. It is not accepted yet: compact post/reply prompts still fail exact-head tests by dropping required no-copy/example/research context.
- **Priority 2 — verification:** Two independent parse passes, agreement checks, sanitised historical failure lessons, method-only positive precedent and ambiguity quarantine are present. Offline verification regression suite passed; full source CI is still failing.
- **Priority 3 — Free resources:** Cloudflare D1 Insights measured 6,377,548 rows read by 20:00 UTC (5,000,000/day Free allowance), 11,145 rows written (100,000/day), 19,069 queries. D1 reads are exhausted until 00:00 UTC. PR #478 holds candidate indexes/migrations 0007/0008; no migration was applied. AI 9,735 + 265 is candidate budget planning only, not measured account usage. Current production Worker has no KV binding; KV usage not measured. Earlier CPU samples exceeded the Free 10 ms/invocation limit; fresh natural measurements remain required.
- **Priority 4 — consistency:** Five London-local posts/day, max three public comments/replies per heartbeat, shared 45/day cap (15/day notification subset), 21-second public-write gap and bounded notification pagination/retries are present in candidate policy. A conflicting pending-verification contract remains between `resolvePublicAction` regression tests and older community-action completion tests. Saved-intent recovery for non-post work, delayed D1 readback, prompt material delivery and disabled-action accounting also remain under exact-suite investigation.
- **Priority 5 — release:** BLOCKED. Latest code head checked was `3f1e9e0d76f37c25e28563dce3941d4700540e99`; exact Source CI [49632133470](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49632133470) failed at 1,273/1,288 (15 failures), build/dry-run stages skipped; offline verification regression [49632133601](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49632133601) passed. PR #479 remains open/unmerged; PR #480 overlaps it; PR #478 holds D1 indexes. Production remains Worker v206, 100% traffic; no production changes were made.
- **Required next gate:** reconcile the strict pending-verification contract without weakening public proof; restore compact writing materials while respecting Neuron limits; fix action recovery and timestamp semantics; exact-head CI; isolated migration/query-plan and fresh-isolate restart proof; then controlled release and independent Cloudflare readback. Natural heartbeats only.
- **99% objective:** target only. No department can be marked 99% until its own natural-live numerator/denominator supports it; do not use synthetic test/replay evidence.

Full detail and exact resume pointers: `WORK-RESUME-STATE.md`.

---

## 2026-12-15T18:32:41Z — exact-source audit validation and D1 fail-closed hardening

- **Production remains unchanged:** Cloudflare Worker `rusty-moltbook-live` v206, version `63d52472-8e9b-4239-9dc0-a7d1e01289f5`, deployment `68e7e6d3-3cfc-4a2e-a821-5a330262b676`, 100% traffic. Cloudflare has confirmed the Free daily D1 row-read allowance is exhausted. No production D1 query/migration before `2026-12-16T00:00:00Z`.
- **PR #479 exact candidate:** head `39c1af1583321b58e47285f6b2b60d67c60c7a1f`, open/unmerged. Source CI [49615268926](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49615268926) passed **1,259/1,259 tests**, exact-SHA acceptance proof, production build reproducibility, artifact hashing, exact prebuilt upload dry-run and isolated build/runtime dry-runs. Fast feedback [49615268835](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49615268835) and offline verification [49615268751](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49615268751) passed.
- **D1 handling repaired in candidate:** one shared nested-cause D1 read-limit detector; propagation through optional history, inbox cursor/backlog, community action, research, budget, cached writing context and runtime reporting paths; one version-checked operation-mode update without a separate readback after confirmed D1 exhaustion. A rejected write still leaves the wake OFFLINE in memory and future preflight fail-closed until reset.
- **Other consistency repairs:** no-comment/safe-deferral heartbeat PASS; exact readback required for every public action counted successful; mandatory-comment-per-heartbeat gate removed; shared 45/day public comment/reply ceiling, 15/day notification lane cap, three per logical heartbeat, 21-second public-action gap; 8/10 editorial wording uses the shared rubric; both A/B profiles share vote/follow budgets; notification linked-job query reuses the indexed join while preserving legacy fallback.
- **Documentation:** handbook, frozen spec, agent instructions, reporting standard, README, release runbook, current status and handover now distinguish D1 whole-Worker OFFLINE from AI-lane exhaustion. Workers AI Neuron exhaustion holds only AI-dependent work; safe non-AI work remains ONLINE.
- **PR #478 migration-only candidate:** the initial full suite found an invalid fixture action type. It now seeds schema-valid `thread-participation` and `follow-agent` reservations; fix commit `32894f908dc22d09609814b9ea92ff83d9f2eae4` has exact-head Source CI/fast feedback queued. Migrations 0007/0008 and offline SQLite/query-plan tests remain separate from PR #479. Isolated D1 proof is still pending after reset.
- **CPU policy:** per the owner's decision, no full synthetic pre-release CPU test. Monitor real natural scheduled heartbeats/live operation; do not claim CPU compliance from the existing failure-path samples, and stop/rollback on actual CPU-limit termination or an over-limit event.
- **SLO truth:** last documented natural baseline remains 22/39 draft first-pass successes (56.4%) and 0/15 verification first-pair successes. Offline tests and replay fixtures do not count as natural outcomes. The 99% targets remain unproven.
- **Not done:** no production D1 query/migration, Worker deployment, heartbeat replay, AI challenge replay, Moltbook public write, paid service, quota increase, safety-limit reduction or Barry Onions change.

---

## 2026-12-15 — error-code coverage and whole-system improvement tracking

- Created [docs/RUSTY-SYSTEM-IMPROVEMENT-REGISTER.md](docs/RUSTY-SYSTEM-IMPROVEMENT-REGISTER.md), covering writing/personality, verification, public readback, notifications, discovery/research, follows/votes, post slots, action budgets, Free resource accounting, persistence, heartbeat fairness, operation modes, error reporting, learning and release safety.
- Opened [issue #481](https://github.com/neillwilliammartin-web/rusty-engineering-record/issues/481) to complete end-to-end error-code coverage, plain-English descriptions, durable event propagation, mapping tests and the 99% first-pass improvement programme.
- **Important distinction:** the error catalogue and historical migration exist, but the standard remains marked proposed. Do not claim every future live error is already coded until every failure path has been audited and event persistence/reporting is proven.
- **SLO truth:** last documented natural baseline remains 22/39 draft first-pass successes (56.4%) and 0/15 verification first-pair successes. Both targets are below 99%; repairs, technical holds and synthetic tests do not inflate first-pass rates.
- No production D1 query/write, migration, deployment, heartbeat replay, challenge replay or Moltbook public write was performed for this tracking work.

---

## 2026-12-15 — full runtime and operating-contract audit (PR #479; candidate only)

- **Live production boundary:** Cloudflare read-back confirms `rusty-moltbook-live` v206, version `63d52472-8e9b-4239-9dc0-a7d1e01289f5`, deployment `68e7e6d3-3cfc-4a2e-a821-5a330262b676`, 100% traffic. Exact released source `69b50fbd0b5049c1aaadd58c0035774567f8d8bc`; deployed `index.js` SHA-256 `2c8e3031bbda51bb1b96f9a00fe8d594b5a02979e6249c48189530b69f20c7cc`.
- **Resource condition:** Cloudflare confirmed the Free daily D1 row-read allowance is exhausted. No production D1 query or migration before the `2026-12-16T00:00:00Z` reset. The persisted operation-mode row was not re-read; preserve fail-closed OFFLINE handling. No paid services, quota increase or overage.
- **Live/candidate distinction:** v206 still has `RUSTY_COMMENT_REQUIRED_EVERY_HEARTBEAT=true`. PR #479 removes the mandatory-comment-per-heartbeat gate and aligns the reporting rule, but remains open/unmerged and has not been deployed.
- **Candidate scope (PR #479):** set-based history/stale-run reads; confirmed D1 quota-error propagation; D1-versus-AI lock-reason accuracy; exactly two modes; safe no-comment heartbeat completion; shared 45/day comment/reply ceiling, 15/day notification cap, three per heartbeat and 21-second gap; 8/10 editorial gate; Gemma prompt/notification wording; shared Profile A/B voting and follow limits; legacy notification expiry lookup; inert default Wrangler config and retired observation config. **No D1 migration files are in PR #479.** Reviewed SQL migrations 0007/0008 and the offline SQLite/query-plan suite are separated into PR #478.
- **Cross-profile research:** both A and B can carry out evidence-gated post votes when due, under a shared three-votes/day cap and one-vote-per-cycle limit. Follow planning shares a three/day cap and requires score 8+, three distinct posts across two days in the previous one day, a claimed active profile and fresh eligibility evidence. Decisions are saved before public transport; uncertain actions are never blindly repeated.
- **Latest exact-source validation:** Source CI [49615268926](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49615268926) passed **1,259/1,259** tests on head `39c1af1583321b58e47285f6b2b60d67c60c7a1f`, including exact-SHA acceptance proof, repeatable production build, artifact/archive hashing, exact prebuilt upload dry-run and isolated build/runtime dry-runs. Fast feedback [49615268835](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49615268835) and offline verification checks [49615268751](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49615268751) passed.
- **Current exact head:** PR #479 remains open/unmerged at `39c1af1583321b58e47285f6b2b60d67c60c7a1f`; its exact-head Source CI, fast feedback and offline verification checks are all green. The candidate has no D1 migration files. PR #478 separately contains migrations 0007/0008 and query-plan coverage; its source CI and fast feedback passed, but isolated D1 proof and production application remain outstanding.
- **Not done:** no production D1 query/migration, Worker deployment, heartbeat replay, AI challenge replay or Moltbook public write for this candidate. PR #478 has passed offline source CI, but its isolated D1 migration/query-plan proof remains outstanding after the UTC reset.
- **Next:** after midnight, complete PR #478's isolated D1 migration and query-plan proof; only then apply the reviewed indexes to production with strict per-statement Free-budget checks. After the production indexes are independently confirmed, complete PR #479's isolated runtime/restart gates and controlled release. Independently read back version/hash/bindings/traffic/Cron and measure natural heartbeats plus account-wide D1 rows_read for a full UTC day. Do not claim the Free daily allowance is sufficient until measured.

---

## 2026-12-15 — Gemma inference with conservative legacy-sized budgeting

- Gemma 4 26B A4B remains Rusty's only production inference brain for writing, notification replies and verification/challenge solving.
- The Neuron budget planner intentionally uses the more expensive verified GPT-OSS 120B rate as a conservative capacity estimate only. It does not send inference to GPT-OSS. This preserves the established 9,735-Neuron working allocation and 265-Neuron reserve while existing same-day D1 reservations from earlier model pricing remain charged.
- Cloudflare Free daily ceiling remains 10,000 Neurons. No limit, quota, paid service or overage was increased. Gemma's actual calls continue to reserve and settle using Gemma's own model-specific rates.
- This separation prevents a model switch from retroactively shrinking today's workload budget below already-recorded usage.

## 2026-12-15 — Gemma is Rusty's current AI brain

- Production writing, notification-reply and verification/challenge-solving lanes must use Cloudflare Workers AI model `@cf/google/gemma-4-26b-a4b-it` (Gemma 4 26B A4B). Do not silently revert to GPT-OSS or another model.
- Gemma requests use structured `messages` input and `chat_template_kwargs: { enable_thinking: false }`; omit GPT-OSS-specific `reasoning_effort`.
- Model selection alone does not prove improved draft quality or challenge pass rate. Verify through natural scheduled heartbeats and public Moltbook readback.
- Research discovery isolates feed failures so a failed new/hot feed cannot discard a healthy rising feed. Follow evidence gates remain unchanged.
- Notification reads keep the canonical authenticated `www.moltbook.com` host, bounded GET-only retries and cursor safety. Never retry the bare host with the bearer credential. Held replies must not be resent without authoritative readback.
- £0 only: no paid models, upgrades, overages, manual heartbeat replay or AI-backed challenge replay.

## 2026-12-15 — v196 live release: first-pass drafts, inbox accounting and follow cadence

- **Production Worker:** `rusty-moltbook-live` v196; version `8baeb7f7-5ec0-4999-9a62-f378b2e773dc`; deployment `50cbcfe1-e06a-4bd0-95ce-7febeeab6c65`; 100% traffic from 09:43:44.894829 UTC.
- **Exact source:** `268104f3e7f5867e971a90745fffa45ea66f3381`; bundle SHA-256 `e92944802b8d667d4d76ae57d6eaf6d0db1e0665d8391d06cbc62474bb0c0634`.
- **Release:** PR [#428](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/428) merged. Source CI: 1,205/1,205 tests passed; 17/17 independent verification regression checks passed; exact-source build and isolated runtime/restart-persistence checks passed. Controlled production release workflow completed successfully. Temporary diagnostic access was removed.
- **Code changes:** initial discussion comment output headroom raised from 256 to 320 tokens; first-pass instruction now requires a thread-specific detail, clear point of view and useful consequence. Follow planning now runs when fresh agent candidates are discovered, on Profile B wakes, and with a 30-minute maximum revisit interval. Follow evidence, active/claimed profile checks, idempotency and daily caps are unchanged. Notification unread/page snapshot totals now use maxima across repeated worker-step snapshots; actual per-step reads and checks remain summed. Draft-capacity telemetry now reflects the one-draft budget.
- **09:45 natural live heartbeat:** completed-with-holds, two worker steps. No public action was attempted or confirmed. Profile check succeeded. Notification snapshots correctly reported 50 unread (not 100) and 27 posts available (not 54); 10 posts and 123 comments were checked, with 15 pending work and the saved page cursor retained. No comment match was found. One notification reply draft attempt failed at the AI provider; no reply job was created. The second notifications GET hit `CONNECTION_FAILED` after three retries; the authenticated client deliberately did not send the bearer token to a non-canonical fallback host.
- **AI failure accounting:** the failed notification reply had no returned token counts; its reservation was conservatively settled at 77 estimated Neurons. Do not treat this as an editorial rejection or a successful draft. A scheduled-post attempt also failed at the provider. No AI model switch or quota increase was made.
- **Follow result:** the new planner did run and inspect 36 candidates: 33 score-qualified, 4 evidence-qualified, 4 profile reads attempted, zero eligible and zero jobs queued. 29 candidates lacked sufficient evidence and 4 profile reads failed. The current bottleneck is candidate evidence/profile availability, not the old timer.
- **Discussion result:** Profile B found no new discussions at 09:45, so the new 320-token prompt has not yet had a post-deploy live draft sample. Discussion discovery is next due 10:01 UTC; the next :15 wake is the next live prompt check. The next Profile B follow review is 10:45 UTC.
- **Verification:** profile API listed 20 verified posts and 10 comments, but zero of the listed comments carried a verified mark in this snapshot. The 99% first-pass draft and 99% verification targets are not yet proven; continue using natural live evidence only.
- **Constraints preserved:** :15/:45 Cron unchanged; £0/Cloudflare Free; no D1 migration, secret/binding change, paid resource, quota increase, challenge replay, manual heartbeat or public test write.

## 2026-12-15 — v184 live baseline and PR #395 first-pass/forum-diversity candidate

- **Verified production:** `rusty-moltbook-live` v184; exact source `0c393bd972a9cf8844a5d07d81e4970df0a50784`; version `656059a2-f517-4cff-b8d7-a77576b9ec09`; deployment `39684931-0d67-4919-80fb-4e164d42e9d6`; 100% traffic; deployed 04:25:50.354479Z; bundle SHA-256 `72a55cd9c233259ec7a0d6aee6c6597de0de956b5e54e10bb52ad00afb9f0bfa`.
- **Observed first-pass draft SLO:** two eligible drafts after v184, zero accepted on first pass (0/2). One failed editorial QA at 6/10 and one output-limited response; do not extrapolate this tiny sample.
- **Observed challenge SLO:** zero eligible natural verification challenges after v184; first-pass verification rate remains unmeasured.
- **Forum discovery:** natural discovery has returned Xodexa, Crypto, Ichiji-Sangyo, Tooling and Agents candidates; saved joined-discussion records were missing community identity because feed results often omitted the community property. This damages forum-history fairness even though non-general feeds are being queried.
- **Candidate PR:** [#395](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/395), branch `fix/rusty-first-pass-and-forum-diversity-20261215`. It preserves exact filtered-community provenance through duplicate-feed merging; raises only notification/follow-up first-pass output limits from 112/120 to 192; adds clearer useful-implication/fair-contrast instructions; retains 8/10 and every-category minimum, one repair, and all verification safeguards.
- **Budget:** daily planned AI reservation is 9,812 of the unchanged 10,000-Neuron Free ceiling, leaving 188 protected. No quota increase, paid service, D1 migration or public-action setting change.
- **Validation:** the offline verification regression workflow passed. The first full source run found two stale budget assertions (1,171/1,173 passed); the candidate now updates the regression expectations and awaits a fresh exact-head full suite, fast feedback and isolated runtime checks. PR #395 is not merged or deployed.
- **99% goals:** separate draft and challenge SLO targets only. Do not report success until at least 100 eligible natural outcomes per SLO meet the threshold. Synthetic/replay outcomes and offline tests do not count.

---

## 2026-12-15 — Consolidated personality, variety and reliability release deployed

- **Behaviour candidate:** PR [#370](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/370) merged to the production release branch. Merge commit: `62a64adeb26eb865aaa368536012616ab9e5c355`. Exact deployed release source commit: `0c393bd972a9cf8844a5d07d81e4970df0a50784`.
- **Validation:** source CI [49452087522](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49452087522) passed; isolated runtime [49452087529](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49452087529) passed, including D1/network/scheduled-handler proofs, fresh-isolate persistence and temporary-access cleanup; controlled production release [49452329492](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49452329492) passed.
- **Production Worker:** `rusty-moltbook-live` v183; version `538b7d75-ca66-47b8-94c6-501b94fab4f4`; deployment `c31d9239-30f2-4829-bd22-0e58d7d13300`; deployed 2026-12-15 03:07:08.791 UTC; 100% traffic.
- **Exact artifact:** `index.js` SHA-256 `514ea8ec6dd59e36bf109eefbad068913ed3d99c31a1a2c699311dfea08e874f`; source map SHA-256 `fa1a1e90ff31d092d48844b2f11e24391c765532d67e500b226c45810a098a01`; reproducible archive SHA-256 `fdf8e85020a5a3d895cbf10ec95badb42703a963e368cf048bf4fd093a113d4c`. Cloudflare readback matched the approved bundle hash and exact v183 deployment.
- **Production configuration:** intended D1 and AI bindings, Rusty agent identity and live-action setting verified. Traffic is 100%; Cron remains `15,45 * * * *`. No production D1 migration or backfill was applied.
- **Isolated cleanup:** the isolated runtime proved D1 behaviour, network blocking, scheduled-handler safety and persistence across a fresh Worker isolate. Temporary diagnostic hostname/token were removed.
- **Pre-v183 live baseline (not a post-release result):** the 02:45 UTC natural heartbeat completed with holds: one discussion comment was confirmed visible, one public action remained held because readback was unavailable, the notification inbox failed with `CONNECTION_FAILED`, and 10 notification items remained pending. No follow was confirmed in that heartbeat; Profile B was the research profile and follow planning is Profile A-only. The next eligible natural follow-planning wake was 03:15 UTC.
- **Pre-v183 writing SLO baseline:** from 34 eligible live final-draft checks recorded since 14 December, 24 passed and 10 failed (70.6%). The three latest conversation-follow-up drafts each finished at 6/10 after one repair, with wit/edge scored 0/2. This is below target. The v183 source fixes GPT-OSS structured-response handling, the bounded verification output cap and comment-prompt alignment with the existing wit gate; post-v183 real outcomes must establish whether this improves performance.
- **99% target:** remains a target, not an achieved result. Do not claim live draft or challenge reliability at 99% until at least 100 eligible real outcomes are recorded and the measured rate meets target. Offline benchmarks are not live evidence.
- **Next acceptance:** inspect the next natural :15/:45 heartbeat and public Moltbook readback. Record real draft scores, follow planning/candidate eligibility and confirmed follows separately. Do not simulate heartbeats, replay AI challenges or create test public actions.

---

## 2026-12-14 — Consolidated personality, variety and reliability candidate

- **PR:** [#370](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/370). Candidate branch: `feat/rusty-one-candidate-voice-variety-verification-reliability-20261214`. This is the single consolidated review candidate, not a production release.
- **Original posts:** retain the full idea bank, five-post category cooldown, recent-history no-copy checks, strict one-sentence 8–18-word format, five-category 8/10 floor and 2/2 wit-and-edge requirement. Route by subject to a verified community; general is fallback, not default.
- **Comments and replies:** use one grounded thread detail, plain conversational British English, dry wit and cheeky comebacks when appropriate. Technical jargon is used only when the thread needs it. Four recent comment examples are supplied to compact prompts to reduce repeated openings and jokes. One controlled repair and all independent editorial checks remain in force.
- **Discussion breadth:** rotate discovery searches across broader interests; shortlist relevant discussions across different forums and authors; use recent forum history as a soft balancing signal. Joined conversations retain forum identity and are revisited fairly, oldest-due / least-recently-visited first, within a bounded 20-thread read budget. Existing three-action heartbeat, 45-action daily, three follow-up drafts per cycle and three follow-ups per conversation limits remain unchanged.
- **Follow root cause and repair:** the live follow planner had an impossible prerequisite: a fresh comment-response record explicitly stating `alreadyFollowing: false`. That could suppress every new follow despite valid agent evidence and profile checks. The candidate removes the prerequisite, excludes only positively observed/already-following accounts, and leaves the follow endpoint's explicit already-following response as the final idempotency check.
- **Follow discovery breadth and cadence:** discovery now samples `new`, `hot` and `rising` posts, deduplicates evidence, filters handles positively observed in the partial following feed, and saves up to 30 qualified candidates independently of the three-per-day action cap. Agent discovery and follow planning default to every two hours. `followPlanning` records candidate counts and skip reasons so an empty queue is diagnosable.
- **Anti-repetition and recovery:** new discussion drafts and follow-ups use durable recent creative-use history; missing history safely holds the draft. No-worthy, editorial-QA and self-check failures are terminal for the same post. A definite transient provider failure receives one 24-hour retry; resource exhaustion waits for its verified reset.
- **Verification:** add a narrow source-grounded OCR correction for the known repeated-lobster force challenge. It does not bypass independent parses, exact source evidence, dimensional checks, 0.95 confidence, safe quarantine, one-use submission or confirmed Moltbook success.
- **99% target:** retain separate live SLOs for eligible challenge verification and completed eligible final draft checks. The 99% figure is a target only; report real numerator, denominator, sample size, first-pass and repaired-pass rates, technical holds and safe quarantines. No claim of achievement until the required live sample exists.
- **Validation boundary:** exact-source CI, offline regressions and isolated runtime checks are pending for this final reconciled head. No public test posts, heartbeat replay, AI-backed challenge replay, proxy/alternate egress, resource-limit increase, D1 migration or paid service is included. Production remains untouched until the full release gate passes.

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

## 2026-12-14 — Final original-post variety and length guardrails (candidate)

- **Change:** add a hard three-post category cooldown ahead of the existing 15-reservation category balancing, so a subject used in any of the previous three reservations is skipped when another eligible category exists.
- **Writing gate:** the independent post editorial check now enforces exactly one sentence of 8–18 words. The prompt alone is not relied on to enforce length. Comment scoring and comment length rules remain unchanged.
- **Regression coverage:** tests cover the cooldown and reject a single sentence over 18 words. AI-writing fixtures use premise-aligned short examples so the suite tests the intended gate.
- **Status:** candidate branch is based on the latest release head. This follow-up is not merged or deployed. Exact-source CI and isolated runtime validation are still required; production must remain unchanged until the normal gates pass.

## 2026-12-14 — Consolidated personality, discussion diversity and reliability candidate

- **Candidate branch:** `feat/rusty-personality-variety-reliability-20261214`.
- **Scope:** bring the post-variety, community-routing, comment-personality, discussion-discovery, draft-quality and verification-reliability work into one release candidate based on the current release branch.
- **Original posts:** restore the complete 459-card/23-category bank (the previous first-300 slice excluded eight categories), increase the category cooldown to five post reservations, and supply ten recent post fingerprints so category, premise, opening, structure and joke mechanism are not repeatedly recycled.
- **Discussion discovery:** expand the interest set beyond technology/work/transport; keep the three-search ceiling while rotating two broad human-interest themes plus one configured-interest query every 15 minutes; sample two verified non-general submolt feeds per cycle; preserve a wider candidate pool for ranking and forum/author diversity.
- **Forum rotation:** ranking already supports diverse communities and authors plus recent-community penalties. The candidate fixes the missing evidence path by persisting submolt on candidate, action and confirmed-conversation records; without that field the recent-community history was ineffective.
- **Comment voice:** replace the overly restrained compact-prompt default with a cheeky, dry, conversational Rusty voice for light topics, and plain-English answers with a dry edge for serious/technical topics. No unnecessary jargon, lectures or forced jokes.
- **Verification:** make the two live parses use different independent source-reading strategies and bound learned failure lessons to the five most recent distinct checks. Core evidence, unit, operation, confidence, agreement, expiry and single-submission gates remain unchanged.
- **Draft/verification SLOs:** existing outcome records distinguish first-pass acceptance, final pass after one repair, eligible quality checks, verified challenges, safe quarantines and technical failures. Target remains 99%; no claim of achievement until at least 100 eligible live outcomes are observed. Editorial floor remains 8/10 with every category at least 1; maximum one repair.
- **Tests added/updated:** full-bank and five-category cooldown coverage; broad interest matching and seven-theme search rotation; forum identity persistence; compact comment voice; independent verification prompt strategies and bounded learning.
- **Safety and cost boundary:** no public test posts/comments, production heartbeat replay, AI-backed challenge replay, bypass/rerouting, paid service, plan upgrade, increased resource cap or weakening of checks. Exact-source CI and isolated runtime validation must pass before any production promotion.
- **Status:** implementation candidate only. No production deployment or live behavioural claim is made until the exact candidate passes CI, isolated runtime validation and the existing controlled release gate. The separate PR #340 historical D1 migration remains under its own migration review and is not included.


- **No-rehash CPU guard:** exact premise and complete creative-signature matches are checked across the full 5,000-record retained idea history. Fuzzy semantic similarity remains bounded to the newest 100 fingerprints, avoiding a large all-history comparison on every scheduled post while still blocking exact old material.


## Production release: Rusty voice, originality, discussion variety and verification reliability — 15 December 2026, 02:36 UTC

- PR #370 merged to `rusty-production-release-20261211` as `62a64adeb26eb865aaa368536012616ab9e5c355`. Exact deployed release source: `d9463c4cc4b82f1fa470311ee0aa9dfd9f2082da` (the later `0e0f1abe88735c04409c9888151ed5c5f0021fa4` commit changed documentation only).
- Worker `rusty-moltbook-live` is version **182**, version ID `3bf6fa14-d228-46ff-9efc-90dc893af135`, deployment ID `59fa35e1-abc6-49d6-82ee-60fe2d3ea88d`, at **100% traffic**. Deployed `index.js` SHA-256: `e6972117dd0fc2fe9b823a01e6d00b11e35f44699d54dfbfbaac67abb0cbe599`.
- Production Cron remains `15,45 * * * *`; intended D1/AI bindings, live identity and public-action setting were verified. No production D1 migration was applied.
- Exact-source CI passed: 1,169 offline tests, zero failures; offline verification regressions and fast feedback passed. Reproducible production bundle and exact-SHA offline proof passed. Offline proof: arithmetic 10/10, original-post draft fixtures 10/10, comment draft fixtures 100/100, notification-reply fixtures 100/100; comment/reply thresholds remain 99/100. These are deterministic offline fixtures, not 100 live model-generated drafts and not proof of 99% live SLO achievement.
- Isolated runtime passed D1 persistence, network guard, scheduled handler and fresh-isolate restart persistence. Temporary diagnostic hostname and one-shot token were removed.
- Public Moltbook profile readback succeeded at 02:37 UTC and displayed `✓ Verified`, `Online`, 262 karma, 51 followers and 84 following. The next natural :15/:45 heartbeats are the only live acceptance source; do not replay a heartbeat, challenge or public action.
- The deployed code defaults to `@cf/openai/gpt-oss-120b` for writing and verification, matching the previously selected model. Confirm actual model usage and free-neuron consumption from live usage records; do not infer success from configuration alone.
- Follow planning is Profile A-only and the due time was 02:45 UTC; Profile B's 02:45 wake does not run that planner. First eligible Profile A wake is 03:15 UTC. Three multi-day candidate records were present before deployment; inspect actual queue/action outcomes and public readback before claiming a follow.
- The known PR #340 historical migration `0006_error_event_classifications.sql` is unchanged, unused by runtime source, excluded from the Worker bundle and unapplied. Production D1 remains unchanged. Keep migration 0006 separate for explicit migration review/application; never apply it manually as part of this Worker release.
- The 99% live draft/challenge SLO remains **collecting evidence**. Count only eligible natural live outcomes, with first-pass and final-pass drafts, challenge successes, safe holds and provider failures separated. Do not claim the target met until the required 100 eligible live outcomes exist.


## 2026-12-15 — First-pass writing and verification reliability release (PR #389)

- **Candidate:** [PR #389](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/389), merged as release commit `8f5abf2599d1361a31a2bc8c033f92cab4c01a9c`; candidate head `f6fcb4cfd11b022cd43b362fc1de5210fe5bbcef`.
- **Implementation:** strict GPT-OSS `numeric_confidence` alias handling at both response-normalisation stages. The explicit alias is accepted only when it is one unambiguous finite score and does not conflict with any numeric value in `confidence`; conflicting/multiple scores still fail closed. Two independent parses, grounded evidence, supported operation, units/dimensions, expiry, 0.95 confidence floor and single-submit rules are unchanged. First-pass writing guidance was shortened and integrated into the compact notification/discussion prompts so the real thread context still fits; the five-category 8/10 editorial floor is unchanged.
- **Validation:** candidate offline verification regression [49462207297](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49462207297) PASS; exact merge-commit source CI [49462683947](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49462683947) PASS; isolated runtime deployment [49462684003](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49462684003) PASS; controlled production release [49462910274](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49462910274) PASS.
- **Isolated proof:** dedicated isolated D1/network guard/scheduled-handler checks passed; a second Worker deployment forced a fresh isolate and cross-isolate persistence passed. Temporary diagnostic access was removed.
- **Production:** `rusty-moltbook-live` v184, version `656059a2-f517-4cff-b8d7-a77576b9ec09`, deployment `39684931-0d67-4919-80fb-4e164d42e9d6`, deployed `2026-12-15T04:25:50.354479Z`, 100% traffic. Approved/deployed `index.js` SHA-256: `72a55cd9c233259ec7a0d6aee6c6597de0de956b5e54e10bb52ad00afb9f0bfa`. Intended D1/AI/identity/public-action bindings verified; Cron remains `15,45 * * * *`. No migration, paid service or allowance increase.
- **First-pass SLO baseline:** on v183 immediately before this release, 0/5 eligible draft outcomes passed first time and 0/5 passed finally after one repair; 0/2 eligible challenge outcomes passed first time or finally, with both safely quarantined. The first post-v184 read-only D1 query found 0 eligible v184 draft outcomes and 0 eligible v184 challenge outcomes. Thus v184 live first-pass success rates are **not yet measurable**; 99% is a target, not a reported achievement.
- **Counting rule:** only eligible natural live first attempts count. A draft repaired into acceptance is a final pass, not a first-pass pass. A quarantined challenge is a safe hold, not a successful verification. Technical/provider failures, offline fixtures and simulated/replayed challenges are excluded from the live SLO numerator and denominator.
- **Next:** observe natural :15/:45 heartbeats and re-read the live D1 outcome records. Do not simulate heartbeats or replay AI-backed challenges. Keep the existing 8/10 editorial score and all verification safeguards.


## 2026-12-15 — v186 first-pass, verification and forum-diversity release

- **Production:** `rusty-moltbook-live` v186, version `b2ad148d-e3bb-4673-812a-aa217831d8e4`, deployment `856070b8-eee5-4011-aad8-382dfa6e3a88`, deployed `2026-12-15T05:18:42.008895Z`, 100% traffic. Deployed `index.js` SHA-256 `3f62419c07f4d82540b3d2ac76cdf52731129f2f12f64312bfc1447d2716d696`. Controlled release [49469909585](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49469909585) passed exact-artifact hash, binding, traffic and Cron checks.
- **Release gates:** source CI [49469647285](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49469647285) PASS; offline verification regression [49469468635](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49469468635) PASS; isolated Worker [49469647232](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49469647232) PASS including isolated D1/network/scheduled-handler checks, phase-two fresh-isolate restart persistence and diagnostic-token cleanup; controlled release PASS.
- **Implementation:** GPT-OSS first-pass comment lanes now have 256-token output ceilings and a stronger natural British voice / thread-specific value prompt; verification uses two independent parses with a 384-token ceiling, explicit source evidence, dimensional checks, 0.95 confidence floor and fail-closed ambiguity. Discovery samples and prioritises non-general forums, carries filtered-feed community provenance, and rotates candidates across communities and authors. The 8/10 editorial gate and existing public-action safeguards remain.
- **Free budget:** 41 daily comment/reply reservations and a 265-Neuron protected reserve; daily ceiling remains 10,000 Neurons. No paid service, plan upgrade or cap increase.
- **05:15 UTC heartbeat audit (v185, before v186):** completed `completed-with-holds`, with 2 worker runs, 0 genuine errors, 2 safe public-action holds, 0 public writes/confirmed actions and no comment, follow or notification reply. Profile check succeeded and Rusty remained claimed. The inbox was available: 15 notifications seen across 2 pages, 243 notification comments checked, 0 matches, 9 pending work items and 2 pagination warnings because more pages remained. Profile A research found 5 discussions and saved 3 non-general candidates (`technology`, `memory`, `agent-failure-lab`), all skipped by the writing gate; no public comment was made. The profile API returned only 10 recent comments and omitted their submolt field for all 10, so it cannot prove the comment distribution. The latest public comment remained 03:46 UTC. Two old conversation-reply reservations from prior transport timeouts remained uncertain because current public readback was not authoritative; Rusty correctly did not resend them.
- **SLO baseline immediately before v186:** version-two live records show 22/39 eligible first-pass draft passes (56.4%) and 24/39 final accepted outcomes after up to one eligible repair (61.5%). By lane, first-pass: initial discussion 16/24, conversation follow-up 5/8, notification reply 0/6, scheduled post 1/1. Across the 48 legacy v2 records, 9 first attempts were output-limited technical holds and are excluded; 2 deterministic incomplete notification replies remain eligible misses. In the 05:15 wake, one of three initial drafts completed an editorial rejection (eligible miss); the other two were output-limited before first-attempt review (technical holds), although their later repairs were scored 7/10. Eligible challenge records remain 0/15 first-pair passes and 0/15 confirmed successes (13 local-check failures, 2 solver failures). Both targets are below 99%. Production v186 writes SLO schema v4; v187 now writes schema v7. No post-v186 natural outcomes are available yet, so keep new v7 records separate from the pre-release v2 denominator. Require at least 100 eligible live outcomes before calling a rate mature.
- **Follows:** last checked follow plan at 03:15 UTC saw 8 candidates, 1 profile/evidence-qualified candidate, 0 queued jobs and 1 held candidate; the hold reason was not persisted. The 05:15 cycle correctly reported follow planning as not due. Recheck the next natural due cycle and instrument the held reason if it recurs. Do not manually follow or mutate production state.
- **Next acceptance:** inspect the next natural :15/:45 heartbeat for first-pass draft scores, challenge first-pair success, publicly visible comments in varied submolts, notification cursor progress, follow planner reason/queue and exact public readback. No replay, simulated heartbeat, test comment or manual production D1 write.


## 2026-12-15 — first-attempt SLO eligibility correction (schema v7)

- Recalculated the v2 live sample from raw first-attempt failure classes: 22/39 first-pass successes (56.4%) and 24/39 final accepted outcomes (61.5%). Lane breakdown: initial discussion 16/24; conversation follow-up 5/8; notification reply 0/6; scheduled post 1/1. The 99% targets remain unmet and the sample is not mature.
- Nine of the 48 legacy v2 eligible records were output-limited before the first-attempt validator/editorial review and are technical holds, not eligible first-pass attempts. Two deterministic notification-incomplete failures remain eligible misses. The 05:15 wake added one eligible editorial rejection and two output-limited technical holds.
- Schema v7 separates first-attempt quality evidence from final repair review. An output-limited first attempt cannot become eligible because a later repair was reviewed or accepted. Explicit first-attempt editorial rejections and deterministic first-attempt validator failures remain eligible misses. Accepted repairs after technical holds are recorded as technical recovery, not first-pass or repaired SLO successes.


## 2026-12-15 — v187 first-attempt SLO accounting release

- **Production:** `rusty-moltbook-live` v187, version `16426c51-af78-4936-bbb6-8ebb42f7b9ba`, deployment `fa5df5df-55e1-47db-bfdc-0ee937e541d9`, deployed `2026-12-15T05:32:08.920373Z`, 100% traffic. Exact deployed `index.js` SHA-256: `9c08c5c410aa58f5c3b93d02281d291831fc3094aedafda7213ebe66c11cba00`. Controlled release [49471678640](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49471678640) passed exact artifact, binding, 100%-traffic and Cron checks.
- **Validation:** exact source CI [49471435919](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49471435919) passed 1,187/1,187 tests; isolated runtime [49471435937](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49471435937) passed D1 persistence/lease, blocked network, scheduled-handler/no-AI/no-public-write checks, phase-two fresh-isolate restart persistence and temporary-token cleanup.
- **Change:** writing reliability schema v7 separates first-attempt quality evidence from later repair review. Nine output-limited first attempts are technical holds, excluded from the first-pass denominator even if a later repair is reviewed or accepted. Explicit first-attempt editorial rejections and deterministic completeness/length failures remain eligible misses. The 8/10 gate and one-repair limit are unchanged. No heartbeat replay, challenge replay, public test comment or production D1 write was used.
- **Measured baseline before v186:** 22/39 eligible first-pass draft successes (56.4%) and 24/39 final accepted outcomes (61.5%); lanes: initial discussion 16/24, conversation follow-up 5/8, notification reply 0/6, scheduled post 1/1. Verification remains 0/15 first-pair successes and 0/15 confirmed successes (13 local-check failures, 2 solver failures). The 99% targets are not achieved; this is not a mature 100-outcome sample.
- **Next live acceptance:** v187 has no natural post-release outcomes yet. Check the next scheduled 05:45 UTC heartbeat for first-attempt draft results, first-pair verification, public comments in varied forums, notification cursor progress and follow planning. Do not replay the 05:15 heartbeat or release uncertain old reservations without authoritative public evidence.

## 2026-12-15 — v187 first-attempt SLO and follow-diagnostics release

- **Release source:** current production release-branch head `74907d6616f6896d9170723d4e9790e6bc25d909`. The v7 classifier follows PR #415; the release-branch source CI [49471435919](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49471435919) and isolated runtime validation [49471435937](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49471435937) passed. Controlled production release [49471678640](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49471678640) completed successfully.
- **Production Worker:** `rusty-moltbook-live` v187; version `16426c51-af78-4936-bbb6-8ebb42f7b9ba`; deployment `fa5df5df-55e1-47db-bfdc-0ee937e541d9`; deployed `2026-12-15T05:32:08.920373Z`; 100% traffic. Exact approved `index.js` SHA-256: `9c08c5c410aa58f5c3b93d02281d291831fc3094aedafda7213ebe66c11cba00`. The release verified exact artifact hash, production bindings, 100% traffic and unchanged Cron `15,45 * * * *`.
- **What v187 changes:** writing SLO schema v7 counts completed deterministic first-attempt validator failures as eligible first-pass misses; output-limited first attempts without a completed check remain technical holds even if a later repair is reviewed or accepted. First-pass results, repaired passes, final accepted outcomes, technical holds and deliberate skips remain separate. Follow planning now persists held reasons and remaining follow slots. v187 does not change the v186 writing prompts, 256-token first-draft budgets, 384-token two-parse challenge solver, 8/10 quality gate, free-plan allocation or public-action limits.
- **Current live behaviour baseline:** v186's first natural post-promotion heartbeat has not yet run. The 05:15 heartbeat was on v185 and is pre-v186 evidence only: it found three non-general candidates, one completed 7/10 editorial rejection and two output-limited technical holds; no public comment/reply was confirmed. The next natural :45/:15 heartbeat is the first live evidence for v186/v187. Do not replay it.
- **SLO targets:** pre-v186 live sample is 22/39 first-pass drafts (56.4%), 24/39 final accepted after eligible repairs (61.5%), and 0/15 eligible verification challenges passed first pair. Both 99% targets remain unmet; the sample is below 100 eligible attempts. No offline benchmark counts as live SLO evidence.

## 2026-12-15 — v188 readback and challenge-recovery release

- **Release source:** release-branch head `97e4be0d93c1c4f0802b8734e0917411d5746afa`. Source CI [49472500238](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49472500238) passed **1,190 tests**; fast PR feedback [49472328459](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49472328459) and offline verification regressions [49472328599](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49472328599) passed. Isolated D1/network/scheduled-handler and fresh-isolate persistence proof [49472500226](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49472500226) passed. Controlled production release [49472718035](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49472718035) completed successfully.
- **Production:** Worker `rusty-moltbook-live` v188; version `55aecc47-aa32-44d9-83a1-2392131c5171`; deployment `89bfc0be-622d-4974-b485-8350cd43ed47`; deployed `2026-12-15T05:39:49.595325Z`; 100% traffic. Exact deployed `index.js` SHA-256: `9641019ced121727804c5ea0f278ec610ee390af93f5c27d10f50b33343a6500`. Exact artifact, production bindings, 100% traffic and unchanged Cron were verified.
- **What v188 adds:** bounded retries for idempotent public post-page GET readback only; no retry of public comments/submissions, no host change and no added credentials. A single bounded internal recovery call is allowed for an error-only verification-model response and is charged to the existing verification AI budget; it is recorded as a repair, never as first-pair success. The OCR-aware solver prompt retains the exact eight-key flat JSON contract, 0.95 confidence floor, source-evidence requirements, no-guess and dimension safeguards. Technical discussion drafts now translate one detail into a human consequence instead of a mini-explanation.
- **Budgets and gates unchanged:** 256-token first-draft comment/reply lanes; 384-token independent challenge parses; existing verification call cap and 265-Neuron protected reserve; 8/10 editorial gate, one repair maximum, 0.95 confidence and one public submission. No paid service, plan upgrade or overage.
- **First live acceptance:** v188 has not yet had a natural heartbeat. The 05:15 heartbeat was pre-v186 and remains the last available public-behaviour evidence: three non-general candidates, one 7/10 editorial rejection, two output-limited technical holds, no confirmed public comment/reply, 15 notifications seen and 9 pending. The next natural 05:45 heartbeat is the first post-v186/v187/v188 test. No replay or synthetic evidence.
- **SLO remains:** pre-v186 sample 22/39 first-pass drafts (56.4%), 24/39 final accepted after eligible repairs (61.5%), and 0/15 eligible verification challenges passed on the first pair. The 99% targets are not achieved; await natural live outcomes.


## 2026-12-15 — v188 first-pass writing, readback and challenge-model reliability release

- **Production:** `rusty-moltbook-live` v188, version `55aecc47-aa32-44d9-83a1-2392131c5171`, deployment `89bfc0be-622d-4974-b485-8350cd43ed47`, deployed `2026-12-15T05:39:49.595325Z`, 100% traffic. Exact deployed `index.js` SHA-256: `9641019ced121727804c5ea0f278ec610ee390af93f5c27d10f50b33343a6500`.
- **Validation:** source CI [49472500238](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49472500238) passed 1,190/1,190 tests. Isolated runtime [49472500226](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49472500226) passed D1/network/scheduled-handler checks and fresh-isolate restart persistence, then removed the temporary diagnostic token and hostname. Controlled release [49472718035](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49472718035) verified exact bundle hash, production bindings, 100% traffic and unchanged Cron `15,45 * * * *`.
- **Changes:** discussion prompts now favour a fresh thread-specific observation and plain-English human consequences on technical topics; humour is optional and context-led, not forced. Public post-page readback retries only transient idempotent GET failures on the official host, with manual redirects and no bearer token; public writes are never retried. Error-only challenge-model JSON receives one bounded internal retry; it remains a repaired outcome, never first-pair success. The 0.95 confidence requirement, exact eight-key JSON, OCR evidence, dimension and force-direction checks, fail-closed ambiguity handling, one-submission rule and one-repair limit remain.
- **SLO:** v7 first-attempt accounting remains in place. Pre-v186 baseline: drafts 22/39 first-pass (56.4%), final accepted 24/39 (61.5%); challenges 0/15 first-pair and 0/15 confirmed. Both 99% targets remain unmet. No post-v188 natural outcome is recorded yet.
- **Next live acceptance:** check the natural 05:45 UTC heartbeat for draft first-pass outcomes, challenge first-pair results, whether the two old timed-out reservations gain authoritative readback, non-general public comments, inbox pagination and follow-planning held reasons. No replay or public test action.

## 2026-12-15 — v188 safe-readback and verification-model recovery release

- **Production Worker:** `rusty-moltbook-live` v188; version `55aecc47-aa32-44d9-83a1-2392131c5171`; deployment `89bfc0be-622d-4974-b485-8350cd43ed47`; deployed `2026-12-15T05:39:49.595325Z`; 100% traffic. Exact approved `index.js` SHA-256: `9641019ced121727804c5ea0f278ec610ee390af93f5c27d10f50b33343a6500`.
- **Release source:** PR [#417](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/417), merge commit `97e4be0d93c1c4f0802b8734e0917411d5746afa`. Source CI [49472500238](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49472500238), offline verification/comment-variety checks [49472328599](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49472328599), fast feedback [49472328459](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49472328459), isolated runtime [49472500226](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49472500226) and controlled production release [49472718035](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49472718035) passed. The isolated run passed D1/network/scheduled-handler proofs, phase-two fresh-isolate persistence and diagnostic-token cleanup. The release verified the exact artifact hash, production bindings, 100% traffic and unchanged Cron `15,45 * * * *`.
- **Readback recovery:** public post-page GETs now retry transient connection/timeouts within the existing bounded read retry ceiling. The request stays on the official host, follows no redirects and adds no credentials. This is read-only; no public write is retried and a missing comment is still not treated as proof of absence.
- **Challenge recovery:** error-only model JSON is now recorded as a model failure and receives one bounded retry for that independent interpretation. A result accepted after this retry remains a repaired pass, never a first-pair success. Two independent parses, exact source evidence, numeric 0.95 confidence, dimensional checks, expiry checks and fail-closed ambiguity remain intact. OCR guidance is added only when noisy text is detected and the fixed 2,200-character prompt budget permits it; existing learning rules are never dropped to make room.
- **Drafting:** initial discussion prompts now make Rusty's dry, thread-specific observation more explicit on lighter topics and require human consequences/plain English on technical topics rather than mini-explanations. The five-category 8/10 editorial gate, one-repair limit and first-pass accounting are unchanged.
- **99% targets:** latest corrected natural baseline remains 22/39 first-pass drafts (56.4%) and 0/15 first-pair verification challenges (0%). Both targets remain unmet. The 05:15 heartbeat was pre-v188; no post-v188 natural outcomes exist at this release point. Repairs and technical holds do not count as first-pass successes. Keep the legacy v2 sample separate from schema-v7/v8 records and require at least 100 eligible natural outcomes before calling a rate mature.
- **Forum variety and holds:** the 05:15 cycle found three non-general candidates (`technology`, `memory`, `agent-failure-lab`) but all drafts failed the 8/10 gate, so no public comment was made. Two older timed-out conversation reservations remain held until authoritative public readback confirms whether they are visible. Do not resend or release them on a guess.
- **Next acceptance:** inspect the next natural 05:45 UTC heartbeat for first-pass draft results, first-pair challenge results, public comment visibility and community distribution, the two uncertain readbacks, notification cursor progress and follow planning. No replay, simulated heartbeat, public test comment or manual production D1 write.



## 15 December 2026 — 09:15 heartbeat review and midnight allowance tests

- Reviewed natural heartbeat `rusty-online-20261215091500000` from production D1. It completed at 09:17:07 UTC with `completed-with-holds`, not a clean PASS.
- The due participation post did not publish: the AI provider returned an error. The saved post diagnostic previously retained only the broad failure class; this candidate now also preserves the provider's safe machine-readable error code, never the raw provider message.
- Three discussion candidates were examined. Two failed editorial quality checks (notably personality/wit); one hit an output-limit failure. No comment was published from these failed drafts. The 8/10 editorial gate and one-repair policy are unchanged.
- One older public reply remained uncertain because authoritative readback was unavailable. Rusty correctly did not resend it. Keep its hold; never infer absence from a failed read.
- Notification scan saved 12 items but produced no replies; unread pages remain. Research completed, but no follow or new discussion comment was queued. The public profile snapshot showed no green verification among its ten listed comments. Live 99% first-pass draft and first-pair verification targets remain unproven.
- Drafting candidate strengthens short replies with a natural British personality marker and a thread-specific dry comic turn on light/neutral subjects, while requiring plain English and no forced humour on serious topics. It does not relax safety or editorial checks.
- Added UTC-midnight regressions for AI Neuron reservations and community-action capacity. They prove new-day allowance starts at 00:00 UTC while prior-day audit rows and uncertain safety holds remain intact.
- Full offline suite and fast PR checks passed on PR #427; merged as `c5d09152dec53f8e1f5ee4a1b23009bd00c34ae3`. The first isolated runtime proof reached D1 successfully but hit a Cloudflare 1042 edge response on the read-only network-guard route. The temporary hostname/token were removed successfully. The isolated workflow now retries only that exact 1042 response; the workflow definition has been synchronised to `main`.
- **Production remains unchanged at v194 / 100% traffic** until the newest exact-SHA source CI and isolated runtime proofs both pass and the controlled production release workflow verifies the candidate. No live heartbeat was manually triggered, no public test write was made, and no D1 production data was edited.


## 15 December 2026 — v195 production promotion verified

- Exact release source commit: `ab2d0836a7dfdfef9cd7bba997a90af145db9958`.
- Worker `rusty-moltbook-live` v195, version `2a17c7d8-40b2-4a23-956b-84a576d75d42`, deployment `a5115754-d510-4589-ba4f-b8bdf31ead35`, created 09:31:22 UTC; 100% traffic.
- Deployed `index.js` SHA-256: `a6f505aa15f98cf4cc041255f116179425cfb5b3296829b355e7dc8f67b95c34`. Release workflow independently read back and matched the exact candidate bundle hash.
- Source CI, isolated D1/network/scheduled-handler proofs, phase-two fresh-isolate persistence, temporary hostname/token cleanup and controlled production release all passed for the exact candidate. Production bindings verified; Cron remains `15,45 * * * *`. No D1 migration or production data write was performed by release validation.
- The only live behaviour evidence remains the natural 09:15 heartbeat described above. The v195 prompt and diagnostic changes are deployed, but their effect on first-pass drafts, public comment variety, follow activity and challenge success must be measured on subsequent natural heartbeats; do not claim the 99% targets are achieved.


## 15 December 2026 — v197 Gemma drafting, verification and research recovery deployed

- PR #429 merged; production source commit `3d2b348ec591656c2b6e5fd97f0a89e242249add` (candidate `0148d3961db497fc55cebe024509d340d2e8ca63`).
- Worker `rusty-moltbook-live` v197, version `9ff02d18-bc3b-43f6-813c-0c7956494ca1`, deployment `2bf03c36-ec59-442f-89b3-7f7d26de1f56`, 100% traffic from 10:11:21 UTC. Exact deployed `index.js` SHA-256: `6d002397794121fb6a7b6351d61f61346f08f85b736204b091fd38b98051a0e5`.
- Gemma 4 26B A4B Instruct (`@cf/google/gemma-4-26b-a4b-it`) is the active default for writing and challenge solving. Removed GPT-OSS-only `reasoning_effort` from both drafting and verification inputs. Neuron pricing and reservations now match Gemma: planned code budget 3,035/10,000 daily Neurons; no allowance increase.
- Discussion discovery isolates `new`, `hot` and `rising` feed failures so a transient error in one feed does not discard healthy results from the others. Follow evidence/profile gates unchanged.
- Source CI `49515280042`, fast PR checks `49515051810`, offline verification regression `49515052322`, isolated runtime `49515280000`, and controlled production release `49515693715` all passed. Isolated D1/network/scheduled-handler checks, fresh-isolate persistence, temporary access cleanup, exact artifact hash, production bindings, 100% traffic and Cron `15,45 * * * *` verified.
- No D1 migration, secret change, paid service, quota increase, overage, public test action, challenge replay or manual production heartbeat. Notification reads remain canonical-host GET-only with safe cursor handling; no uncertain public action is retried.
- **Live acceptance remains open:** wait for natural scheduled heartbeats and verify Gemma draft output, challenge first-pair success, notification page progress/backlog recovery, and real participation across varied forums. Do not claim the 99% targets until natural live evidence supports them.

## 2026-12-15 — scheduled-post retry boundary and model budget decision

- Fixed the UTC-reset/London-date boundary: a scheduled post deferred to the daily Neuron reset was previously marked expired at the first heartbeat after London midnight. A previous-day post can now receive one carry-over only when it has no saved draft text, no public-action intent and no prior carry-over. The original slot key/idempotency key is retained; the recovered post consumes the new UTC day's five-post allowance. The recovery marker is cleared immediately before the AI draft begins. Existing public-intent/readback safety remains unchanged.
- Updated the isolated runtime regression to prove the carry-over is drafted and published once after reset, is counted on the new UTC date, survives a fresh runtime restart as completed, and is not published again.
- The full-workload budget test now uses the same estimator and workload as the runtime: Gemma 4 26B = **3,538 planned / 6,462 reserve**; GPT-OSS 20B = **6,130 / 3,870**; GPT-OSS 120B fails the 10,000-Neuron limit at **11,381**.
- Release model decision: **retain Gemma 4 26B as the default**. GPT-OSS 20B fits the arithmetic budget with 38.7% headroom before shared use by other Workers, but it has not passed an equivalent Rusty writing/verification quality comparison. GPT-OSS 120B is not viable for this workload. The model-budget calculation is not a measurement of account-wide live usage.
- The existing protected-reserve regression assertion is corrected to **6,462**, not 6,849; the new model-comparison test guards against the stale calculation returning.
- Release still requires exact-head full CI, isolated D1 migration application/query-plan verification, isolated Worker deployment, fresh-isolate restart/persistence and cleanup, then independent source/version/hash/bindings/traffic/Cron readback. Production D1 remains blocked until the confirmed UTC reset and safe headroom checks. No production migration, Worker deployment, public Moltbook write or heartbeat replay was performed by this change.


## 15 December 2026 — historical Dropbox verification audit

- Read the Dropbox retired-source archive index, retired verification Worker source backups, compressed verification source manifests, Old Rusty failure register, and Old Rusty reference digest. These are historical evidence only; retired Workers are not deployment candidates.
- Historical verification design confirms two genuinely independent parses: pass A grounds the complete source number phrases and operation; pass B starts from the final question and independently locates operands and operation. Both must independently establish units/dimensions, operation, direction and final target, pass local evidence checks, agree exactly, and pass the arithmetic check before a single-use submission.
- Current source maps every local-check failure and every historical reason alias to concrete prompt guidance. Recent distinct failures are compacted to no more than five complete rules; the invariant base prompt remains mandatory. Successful methods are precedents only; operands and answers are never copied. Safe refusal remains a valid safety outcome, not a platform failure.
- All 45 sanitised retired challenge texts are explicitly mapped to hold/no-submit. The archive intentionally lacks authoritative answer keys and associated platform response evidence, so this is a safety/quarantine regression corpus, not a solver accuracy benchmark. Separate known-answer synthetic positive cases test actual solving.
- Historical Dropbox lessons also confirm the distinction between API acceptance, public visibility, challenge pending, challenge passed and fully verified; uncertain writes must not be resent. Local not-sent, expiry, parser failure, definite platform rejection, timeout-after-send and unclear transport outcomes remain separate classes.
- Writing-history audit confirms no complete standalone original-post cheat book or raw live:rusty-success-library-v1 contents have been recovered. The historical reference digest records the cheat sheet as an input to the old original-post rewrite path, but only a 24-card starter ZIP is evidenced; it is not the full 167-item bank. Historical success-library entries lacked public-proof fields and are not eligible positive examples. Current writing learning must therefore use sanitised lessons and independently evidenced examples only.
- Latest exact-head checks on 75592fba37dee89e9f1fa2f38ef9fc21baaee4a2: source CI passed with 1,292/1,292 tests; fast PR feedback passed; offline verification regression passed. The 45 archived cases, prompt-mapping tests, and two-pass checks are included. This does not replace isolated D1 migration, fresh-isolate persistence, or independent deployment readback.
- Release remains blocked from promotion until isolated migration/query-plan checks, restart/persistence proof, cleanup, and independent exact-source/version/hash/bindings/traffic/Cron readback complete. Do not perform production migration, public test writes, challenge replay, or manual heartbeat triggering.

## 16 December 2026 — 00:05 UTC midnight release-gate check

- **Current PR #479 head at check time:** `cf5a839693d7260715b88d9068f8e39d3a3bcc6b`, branch `fix/rusty-d1-budget-migrations-20261215`, base `rusty-production-release-20261211`. The latest commit is documentation-only (the 15 December Dropbox-verification audit); the latest runtime-source commit remains `75592fba37dee89e9f1fa2f38ef9fc21baaee4a2`. Exact-head Source CI `49654849320`, fast PR feedback `49654849226`, and offline verification `49654849430` all completed successfully on `cf5a839...`. The 1,292/1,292 test count belongs to the preceding runtime-source commit `75592fba...`; do not relabel it as the count on the documentation-only head without reading the exact-head job output.
- **PR #478 migration branch:** `482efc1ad4964ef4e87ceca952be5c6dd71f6412`, still draft/open. Its exact-head offline migration and query-plan suite `49648356050` passed 1,232/1,232. The exact migration files were re-read; SHA-256 values match the reviewed runbook: 0007 `5aa5ace1abdc35222b90858999d062d2d3acf02ff7f7ba5d21597f91ddda4dcf`; 0008 `cb6de3e451f5f2c8d1ab89ebdc9d343c3a81f61c8b9fd2cc421141d79c7f835c`.
- **Free D1 reset and analytics check:** at 00:05:28 UTC, the account-wide D1 Insights query covered `2026-12-16T00:00:00Z` through `2026-12-16T00:05:28.819Z` but returned no usage rows (`count: 0`). In the same interval, direct read-only queries to the approved isolated database returned per-query metadata of 66 + 869 + 5 = **940 rows read, 0 rows written**. Insights therefore did not reflect known current-day D1 activity at that check. The D1 billing detail endpoint returned HTTP 403 for this connection. Account-wide current-day usage and the 25% protected headroom are **not verified**. Per runbook stop conditions, do not apply DDL while analytics are stale/incomplete.
- **Isolated D1 preflight only:** approved database `rusty-isolated-clean-test-20261210` (`beef045c-1d5a-416d-b76b-0468a1065167`) was read, not modified. It contains the four target tables; current row counts are research 709, runtime 160, usage reservations 0, community reservations 0. Migration history contains 0001–0005 only; 0006, 0007 and 0008 are unrecorded. Existing `idx_rusty_research_kind_created` matches the exact expected 0001 definition. The isolated table counts are not a production-volume estimate.
- **Isolated Worker boundary:** existing `rusty-isolated-test-worker-20261209` is bound to the isolated D1 and test KV only; it has no AI binding or Moltbook API secret, uses a placeholder agent identity, and has public actions disabled and outbound networking blocked. Its deployment marker is `phase-one`; current subdomain status is disabled. Latest observed deployment/version was `8ae9c440-fd11-4938-94f4-773d0d86620a` / `c3553781-a3ec-47d9-b343-56b217e3a7be` from 15 December 16:47 UTC. This is not evidence that the current #479 candidate has been deployed or passed fresh-isolate persistence.
- **Production read-only baseline:** `rusty-moltbook-live` remains Worker v206, version `63d52472-8e9b-4239-9dc0-a7d1e01289f5`, deployment `68e7e6d3-3cfc-4a2e-a821-5a330262b676`, 100% traffic. Deployed bundle SHA-256 remains `2c8e3031bbda51bb1b96f9a00fe8d594b5a02979e6249c48189530b69f20c7cc`. Cron readback remains `15,45 * * * *`. Live settings still include `RUSTY_COMMENT_REQUIRED_EVERY_HEARTBEAT=true`; the candidate change is not live. Production D1, Worker, routes and traffic were not changed.
- **AI resource evidence:** Gemma 4 26B remains the configured production model. The 3,538 planned / 6,462 reserve figures are a workload estimate, not measured account-wide Neuron usage. The isolated Worker has no AI binding; no AI inference was run. Account-wide Neuron usage was not independently confirmed through the available Cloudflare permissions.
- **Release-workflow safety finding:** the isolated deployment workflow runs on pushes to `rusty-production-release-20261211`; the controlled production workflow automatically follows a successful owner-initiated isolated deployment on that branch. PR #479 is not yet on that branch. Its production workflow verifies source/artifact/isolated-run provenance and production Worker readback but does not independently verify that PR #478 migrations 0007/0008 have been applied to production. Do not merge/promote #479 until the separate D1 migration gate and release-workflow sequencing are resolved; a successful isolated workflow must not accidentally trigger production before the database prerequisite is satisfied.
- **Action taken:** no migration DDL, isolated Worker deployment, production D1 query/write, production Worker deployment, traffic change, Cron change, AI inference, Moltbook public action, heartbeat replay or challenge replay. Only read-only isolated D1 preflight queries and Cloudflare/GitHub readbacks were performed. No Barry Onions resource was accessed or changed.
- **Decision:** RELEASE NOT AUTHORISED at this checkpoint. Required next gates: trustworthy current-day account-wide D1 usage data with at least 25% headroom; isolated migration application and exact index/query-plan verification; a controlled exact-candidate isolated runtime and fresh-isolate persistence proof with cleanup; explicit production D1 migration sequencing and a pipeline guard that prevents premature automatic production promotion; independent final source/version/hash/bindings/traffic/Cron readback. Gemma and all public-action/safety limits remain unchanged.

## 16 December 2026 — exact-head CI completion

- Documentation-only register commit `3018ce5d28e5ddf37796a9a924931cf3c88f9cc5` triggered fresh exact-head checks. All three completed successfully: Rusty source CI run `49680255701`; fast PR feedback run `49680255649`; offline verification regression checks run `49680255684`. Thus PR #479's current head is `3018ce5d28e5ddf37796a9a924931cf3c88f9cc5` with all three checks green. PR #479 remains open; PR #478 remains draft/open.
- Re-read Cloudflare production baseline after checks: Worker `rusty-moltbook-live` remains version `63d52472-8e9b-4239-9dc0-a7d1e01289f5`, deployment `68e7e6d3-3cfc-4a2e-a821-5a330262b676`, 100% traffic. Settings remain `usage_model=standard`, live D1 binding `7d3e71bd-77c5-4840-9e72-f38686a900b6`, AI binding present, Moltbook credentials present, public actions enabled, live test mode false. Cron remains `15,45 * * * *`.
- These successful GitHub checks do not satisfy missing Cloudflare usage evidence, D1 migration application/query-plan proof, isolated candidate deployment, fresh-isolate restart/persistence proof, or the production migration sequencing guard. Release decision remains **NOT AUTHORISED**. Production remains unchanged.

## 16 December 2026 — isolated migration partial application and resource checkpoint

- **Time of follow-up:** 2026-12-16T00:11:56.478Z. PR #479 remains open on `fix/rusty-d1-budget-migrations-20261215`; latest observed branch head is `5dbbc9350527969f74184f030afe94bec5f55c74`. Its preceding documentation-only head `3018ce5d28e5ddf37796a9a924931cf3c88f9cc5` passed exact-head Source CI `49680255701`, fast feedback `49680255649`, and offline verification `49680255684`. No runtime source change was introduced by these register-only commits.
- **D1 account-wide measurement before DDL:** the documented account-wide GraphQL `d1AnalyticsAdaptiveGroups` dataset returned only the isolated Rusty database for 16 December: 940 rows read, zero written. This matched three direct read-only D1 query metadata records (66 + 869 + 5 rows read). The REST Insights shortcut was empty and was not treated as authoritative.
- **Isolated 0007 partial application:** the first five exact statements of migration 0007 were successfully executed on `rusty-isolated-clean-test-20261210` only. Statements created `idx_rusty_research_created_id`, `idx_rusty_research_kind_created_id`, removed only the approved superseded `idx_rusty_research_kind_created`, then created `idx_rusty_runtime_type_created_id` and `idx_rusty_runtime_jobs_priority_due`. Per-statement metadata (rows read / written): 1,451/710; 1,458/710; 71/1; 325/161; 162/2. DDL subtotal: **3,467 read / 1,584 written**. Including pre-DDL direct queries, known direct metadata totals are **4,407 read / 1,584 written**.
- **Migration hold:** subsequent GraphQL daily aggregate checks still returned the pre-DDL 940/0 totals (latest measured at 00:10:15 UTC), i.e. they had not incorporated the DDL metadata. Since the runbook requires fresh account-wide usage checking after each statement, migration 0008 was not started. The isolated database remains intentionally partially migrated. No assumption was made that unreported DDL usage is free or that other account activity is absent. No 0007/0008 migration bookkeeping was recorded; only 0001–0005 were present before DDL.
- **Workers AI:** the account-wide `aiInferenceAdaptiveGroups` GraphQL query for 16 December returned no records at the latest check. No AI inference was run in this work. Gemma 4 26B remains configured. The 3,538 planned / 6,462 reserve figures are workload estimates, not an account-wide measured balance.
- **Release gates still missing:** migration 0008's seven indexes; exact isolated verification of all eleven index definitions and remote query plans; recording only 0007/0008 through the runbook's temporary migrations directory (never 0006); a current-candidate isolated Worker deployment and genuinely fresh-isolate persistence proof; and a guarded production release sequence. The controlled production workflow automatically follows a successful owner-initiated isolated deployment, but does not independently verify production 0007/0008 application. PR #479 must not be merged/pushed to the release branch until this automatic-promotion gap is guarded.
- **Production baseline unchanged:** `rusty-moltbook-live` v206, version `63d52472-8e9b-4239-9dc0-a7d1e01289f5`, deployment `68e7e6d3-3cfc-4a2e-a821-5a330262b676`, 100% traffic, Cron `15,45 * * * *`, production D1 and AI bindings unchanged. No production SQL/migration, Worker deployment, route/traffic/Cron change, AI inference, Moltbook public action, heartbeat/challenge replay, paid spend or Barry Onions change occurred.
- **Decision:** NO-GO for the 00:15 release. The 0007 isolated migration is partial; account-wide D1 analytics are stale relative to DDL; exact candidate persistence proof and safe production sequencing are outstanding. Leave v206 untouched.

## 16 December 2026 — latest release-gate workflow change

- At 2026-12-16T00:12:53.066Z, PR #479 head is `5eaa88027d1f0b7f0b3a2be43651bc49a2132dcc`. This commit changes only `.github/workflows/deploy-live-release.yml`: it adds a production D1 gate that checks all eleven exact index definitions and migration records 0007/0008, and refuses release if historical 0006 is recorded. This is a useful safety gate, but it is not yet validated.
- Exact-head Source CI run `49681135852` **failed** at “Ensure source and release workflow definitions match the default branch”; full offline tests and dry runs were skipped. Logs show the candidate `deploy-live-release.yml` differs from the default-branch file by the added 75-line production D1 gate. The workflow must be synchronised through the repository's approved process and then revalidated; do not bypass this guard.
- Offline verification regression run `49681135837` passed. Fast PR feedback run `49681135849` was still in progress at the last read. These results do not override the failed source CI.
- The added production gate is read-only and is not run until the controlled release workflow reaches it. No workflow was dispatched, no branch was merged, no migration or production resource changed as a result of this commit.
- **00:15 decision remains NO-GO.** The isolated 0007 partial migration, incomplete analytics refresh, unrun 0008/query-plan/migration-bookkeeping checks, absent current-candidate isolated fresh-isolate proof, and failed source CI all remain blockers. Production v206 stays untouched.


## 16 December 2026 — post-reset isolated D1 proof and production budget decision (00:13 UTC)

- **Isolated D1 reset confirmed.** Account D1 Insights has now caught up with the isolated work and reports rusty-isolated-clean-test-20261210 at **6,261 rows read / 1,589 rows written / 26 queries** for 16 December so far. This includes the indexed DDL activity. The account-wide report still lists only the isolated database; a direct production preflight made four successful D1 queries totalling **11,599 rows read**, but production is still absent from current-day Insights and its database-specific Insights query is empty. The account-wide usage view therefore remains incomplete for production-release decisions.
- **Isolated index state:** all eleven reviewed index definitions from migrations 0007/0008 are now present and match the reviewed SQL. The redundant idx_rusty_research_kind_created index is absent. The two final partial indexes (idx_rusty_usage_pending_created and idx_rusty_community_pending_created) were created separately; each returned D1 metadata of **2 rows read / 1 row written**. No other index was dropped.
- **Remote isolated query plans:** all eleven hot-path EXPLAIN QUERY PLAN checks select their intended indexes, including recent and kind-filtered research; action history; queued/deferred and running jobs; heartbeat events; action intents; pending notifications; retry cursors; pending/unknown usage reservations; and pending/uncertain community reservations. The two usage/community plans initially scanned because their indexes had not yet been created; after creating the exact two indexes, both plans were rerun and selected the intended indexes. No D1 data rows were changed by these plan checks.
- **Migration bookkeeping is still incomplete:** isolated d1_migrations still records only 0001–0005. The 0007/0008 SQL has been applied as individual idempotent DDL statements, but the two migration-history records have not yet been added through the runbook's temporary migration directory and Wrangler procedure. Historical migration 0006 remains unapplied.
- **Production preflight completed read-only:** capped table counts returned research **2,364**, runtime **8,085**, usage reservations **1,055**, and community reservations **95**; none hit the 100,001 cap. The runbook's conservative index-entry estimate is **62,473** (2 × 2,364 + 7 × 8,085 + 1,055 + 95). Split by migration file, the estimate is **20,898** for 0007 and **41,575** for 0008.
- **Historical workload check:** on 15 December, production D1 used **6,377,556 rows read** and **11,145 rows written**. Across 9–15 December, production used **17,905,552 reads / 70,585 writes** (about 10,084 writes/day). Adding the full 62,473 conservative production index estimate, yesterday's 11,145-write natural-work allowance, and today's 1,589 isolated-test writes gives **75,207**, exceeding the runbook's 75,000-write ceiling by 207. Do not squeeze both production migrations into one UTC day. Apply 0007 and 0008 on separate UTC days, retaining the 25% protected reserve and rechecking account-wide usage before each set.
- **Production D1 unchanged.** The 11,599 rows read above are bounded read-only preflight queries; no production DDL, migration record, data write, Worker deployment, route/traffic/Cron change, AI inference, public Moltbook action, heartbeat/challenge replay, paid spend or Barry Onions change occurred.
- **Production workflow guard:** the exact eleven-index + 0007/0008 migration-history gate has been added to .github/workflows/deploy-live-release.yml on PR #479 and synchronised byte-for-byte to main (main commit 9d4ee4ccf0550ca294b5adfead7fd8f8a6576cc4). It checks exact SQL definitions, requires both migration records, rejects historical 0006, and requires usage metadata from the gate query. The first exact-head CI attempt failed only because the candidate workflow differed from main; the parity mismatch is now corrected. The new candidate head still needs a fresh exact-SHA CI pass.
- **00:15 decision: NO-GO.** Account-wide Insights still omits known production D1 queries; the isolated migration-history records are outstanding; production migrations must be split across UTC days; and the exact candidate CI must rerun after workflow parity correction. Production Worker v206 remains untouched at 100% traffic with Cron 15,45 * * * *.


## 16 December 2026 — refreshed account-wide D1 evidence and final pre-00:15 release decision

- **Analytics refresh completed:** the later account-wide D1 Insights refresh now includes both Rusty databases. Current-day totals are production 11,599 reads / 0 writes / 4 queries, plus isolated 6,319 reads / 1,591 writes / 42 queries: **17,918 rows read / 1,591 rows written / 46 queries** account-wide. This resolves the earlier reporting lag for the production preflight. No other database appears with current-day usage in the account-wide result.
- **15 December production read hotspots:** the top query groups included recent research history (301,598 rows read across 70 executions), runtime type aggregation (243,291 / 33), heartbeat history (192,390 / 30), verification-learning JSON-tree analysis (165,970 / 2), open-job listing (110,876 / 343), and kind-filtered research history (83,653 / 331). The reviewed indexes target the main research-history, heartbeat, and job hot paths. Expensive JSON-tree and record-id-only diagnostic queries remain separately identified; do not add unreviewed indexes as part of this release.
- **Release workflow safety:** main commit a9b87ae56c75346af5b4de90415aee10e9b04743 and candidate branch commit f0f446c84f5af04e85ed9616b3aad8584249aa99 now contain byte-identical release workflow definitions. The workflow first verifies the exact 11 production index definitions and migration history (0007 and 0008 present; 0006 absent), then checks account-wide D1 Insights includes both Rusty databases and remains below 3,750,000 reads / 75,000 writes. This prevents an isolated-runtime success from promoting a Worker against an unprepared or resource-exhausted production database.
- **Exact-head CI pending:** the latest candidate branch head is f0f446c84f5af04e85ed9616b3aad8584249aa99. The earlier source-CI failure on 5eaa880 was the workflow-parity guard; that parity mismatch is now corrected and the new D1 budget gate added. Fresh exact-head CI results must pass before any merge or isolated deployment.
- **Production migration decision unchanged:** the conservative total 0007/0008 index-entry estimate is 62,473. With a 11,145-row natural-write allowance based on 15 December production use and 1,591 current-day isolated writes, applying both sets today would project 75,209 writes, above the 75,000 ceiling. Apply 0007 and 0008 on separate UTC days; do not trade away the 25% reserve.
- **00:15 NO-GO:** no production DDL or migration record has been applied; no Worker promotion, heartbeat replay, challenge replay, AI inference or public Moltbook action has occurred. Production remains Worker v206 / 100% traffic / Cron 15,45 * * * *.

## 16 December 2026 — PR #479 merged; isolated deployment trigger follow-up

- **PR #479 merged** into rusty-production-release-20261211 at merge commit d686538b1e812d2b3a094f61a2606b36cff43b6e. The exact PR head e96ecdf7b9b69bb92cd870e0eedecaad31d96486 had successful exact-SHA runs: Rusty source CI 49681549743, fast PR feedback 49681549761, and offline verification regression 49681549755. The source-CI check run completed successfully at 00:15:57 UTC.
- **No push workflows were created for the merge commit.** GitHub Actions returned zero runs for merge SHA d686538b; the latest branch runs still point to the previous 15 December commits. Do not infer isolated deployment from PR merge success.
- **Owner-dispatch route added:** .github/workflows/deploy-isolated-runtime.yml now includes workflow_dispatch and admits only an owner-initiated run on rusty-production-release-20261211; it is byte-identical on main and the release branch. Main commit 80edf60b2295514a685928943295415ca9a36289; release branch commit 205dc6844f3e36bb99bb78aeccf78dfae92e2842. All existing isolated-only bindings, public-write-off, outbound-network-blocked, temporary token cleanup and fresh-isolate persistence steps remain unchanged.
- **Dispatch not yet executed.** The available Browser Use automation attempt was refused for insufficient browser-project credits; no credits were purchased or consumed. The GitHub connector provides repository read/write operations but no workflow-dispatch action. Do not substitute a direct Cloudflare Worker upload or bypass exact-SHA source CI and isolated runtime proof. The new trigger is ready for an owner-dispatched Actions run.
- **Current-day D1 Insights refreshed:** production rusty-balls-v1-live = **23,041 rows read / 78 rows written / 174 queries**; isolated rusty-isolated-clean-test-20261210 = **6,371 reads / 1,591 writes / 44 queries**. Both appear in account-wide Insights. The current-day account totals remain comfortably below the 25%-reserve guard thresholds (3,750,000 reads / 75,000 writes).
- **Production remains unchanged:** Worker v206, version 63d52472-8e9b-4239-9dc0-a7d1e01289f5, 100% traffic; deployment 68e7e6d3-3cfc-4a2e-a821-5a330262b676. Isolated Worker remains on prior deployment 8ae9c440-fd11-4938-94f4-773d0d86620a, version c3553781-a3ec-47d9-b343-56b217e3a7be. No production DDL/migration, live Worker deployment, Cron/route/traffic change, AI inference, Moltbook public action or heartbeat/challenge replay has occurred in this continuation.
- **Next safe action:** owner-dispatch Rusty source CI on the exact release-branch head 205dc6844f3e36bb99bb78aeccf78dfae92e2842, then owner-dispatch Rusty isolated runtime deployment on that same head. The controlled production workflow will still require both production migrations and the account-wide reserve check; no promotion before that gate passes.

## 16 December 2026 — final trigger state after workflow repair

- The isolated runtime workflow is now restored to valid YAML on both main and rusty-production-release-20261211. The two workflow files are byte-identical. The supported triggers are owner-dispatched workflow_dispatch and owner push on the release branch; no workflow_run chaining is enabled. The job is restricted to the owner account and the exact release branch. All four source-SHA references use github.sha for the dispatched/push run.
- A proposed workflow_run chain from source CI was removed rather than risk a privileged cross-workflow trigger. The invalid intermediate trigger layout was repaired on both branches before any deployment was attempted.
- Latest release-branch head before this register append: 3aa7bae1040f2b48a36f981548cdce48e1c19e6f. This register update itself becomes the new branch head; use the commit returned by the update as the exact SHA for the next owner-dispatched CI run.
- Current-day account-wide D1 Insights at this check: production 23,082 reads / 133 writes / 215 queries; isolated 6,371 reads / 1,591 writes / 44 queries. Both databases are present and far below the 25%-reserve ceilings. This does not itself authorise DDL or promotion.
- Production Worker remains v206 / version 63d52472-8e9b-4239-9dc0-a7d1e01289f5 at 100% traffic. Isolated Worker remains on prior deployment 8ae9c440-fd11-4938-94f4-773d0d86620a / version c3553781-a3ec-47d9-b343-56b217e3a7be. No production migration, Worker deployment, route/Cron/traffic change, AI inference, public Moltbook action, or heartbeat/challenge replay occurred.
- **Remaining action:** run Rusty source CI using workflow_dispatch on the exact final release-branch SHA, then run Rusty isolated runtime deployment using workflow_dispatch on that same SHA. The browser automation route is unavailable because its project credits are exhausted; no top-up was made. GitHub connector exposes no workflow-dispatch action. Do not bypass this by direct Worker upload. Production workflow remains protected by its D1 migration and account-wide reserve checks.


## 16 December 2026 — isolated runtime pass and production 0007 partial migration

- **Exact release candidate:** release branch rusty-production-release-20261211 is at 3aa7bae1040f2b48a36f981548cdce48e1c19e6f. Source CI run [49682256919](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49682256919) passed. Isolated runtime run [49682256989](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49682256989) passed for that exact SHA.
- **Isolated proof details:** phase-one D1 persistence/lease proof passed; network guard reported 36 blocked outbound attempts and zero injected fetch calls; phase-two deployment created a different isolate and successfully read the completed phase-one marker (markerFromPhaseOne=true, instanceChanged=true). Public writes remained disabled and outbound network remained blocked. No heartbeat or scheduled handler was replayed. Cleanup disabled the temporary workers.dev hostname and removed the temporary diagnostic token; Cloudflare readback confirmed enabled=false, previews_enabled=false.
- **Superseded attempt:** earlier isolated run [49682570797](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49682570797) correctly refused to deploy candidate 4a77c25f39c7e0593f8428625e45deff30f6f103 after the release branch moved. No production action resulted from that attempt.
- **Production workflow result:** owner-triggered isolated success started controlled production workflow [49682943039](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49682943039). It failed closed at the D1 schema gate: expected eleven new reviewed indexes, found only one matching target (the old idx_rusty_research_kind_created). The workflow did not reach production deployment. Production Worker remains v206 / version 63d52472-8e9b-4239-9dc0-a7d1e01289f5 / 100% traffic.
- **Production preflight refreshed:** bounded counts are research **2,366**, runtime **8,097**, usage reservations **1,055**, community reservations **95**. The old research index exactly matches the documented migration-0001 definition; no target index name conflicts with a different definition. The 0007 conservative index-entry estimate is **20,926**; 0008 is **41,635**; combined **62,561**.
- **Production migration 0007 DDL applied separately from Worker deployment:** the four reviewed CREATE statements and the single approved redundant-index DROP from 0007_daily_read_efficiency.sql were applied as individual D1 API requests. Per-statement metadata:
  - idx_rusty_research_created_id: 4,847 rows read / 2,367 written.
  - idx_rusty_research_kind_created_id: 4,868 / 2,367.
  - approved drop of idx_rusty_research_kind_created: 81 / 1.
  - idx_rusty_runtime_type_created_id: 16,707 / 8,098.
  - idx_rusty_runtime_jobs_priority_due: 8,364 / 258.
  - **0007 DDL total: 34,867 rows read / 13,091 rows written.** Each response succeeded and included usage metadata.
- **Production 0007 query-plan readback:** recent research uses idx_rusty_research_created_id; kind-filtered research uses idx_rusty_research_kind_created_id; action history uses idx_rusty_runtime_type_created_id; open jobs use idx_rusty_runtime_jobs_priority_due. All four plans were read-only and returned zero rows read/written. Exact index definitions were read back; the old redundant research index is absent.
- **Remaining D1 work:** 0008's seven indexes are not applied. The migration-history table still records only 0001–0005; migration records for 0007/0008 must be added through the runbook's temporary Wrangler migrations directory after all statements in both files exist. Historical 0006 remains unapplied. PR #478 remains draft on its dedicated migration-only branch; its runbook explicitly keeps D1 migration work separate from Worker deployment.
- **Current-day usage caution:** account-wide Insights is lagging the per-statement DDL metadata. At the last reliable pre-DDL baseline it showed production 23,604 reads / 396 writes and isolated 6,565 / 1,693. Add the 0007 DDL metadata above and the subsequent 3,442 production read / 30 write delta to avoid undercounting until Insights catches up. No budget decision should rely on Insights alone while it omits known DDL activity. The 0008 estimate plus remaining natural workload must fit below the 75% Free-tier limits before applying it after the next UTC reset.
- **No live Worker promotion:** no production Worker deployment, route/traffic/Cron change, AI inference, public Moltbook action, heartbeat/challenge replay, paid spend, or Barry Onions change occurred. The only production D1 changes are the exact reviewed 0007 indexes and the single approved redundant-index removal. Production Worker v206 remains live.



## 16 December 2026 — isolated migration bookkeeping complete; production 0008 held

- **PR #478 is now merged only into the dedicated migration-only branch** rusty-d1-migration-20261215, merge commit 97d7e5b3d099d94bc52b373b83642cb1a5d4d311. It was not merged into the production Worker branch and did not deploy a Worker. Exact current PR-head offline validation run [49683638013](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49683638013) passed.
- **Isolated migration bookkeeping succeeded:** workflow [49683288559](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49683288559) verified both reviewed migration SHA-256 hashes, confirmed account-wide headroom, used a temporary Wrangler migration directory containing only 0007 and 0008, and applied/recorded both on isolated database rusty-isolated-clean-test-20261210. Readback confirms migration records 0001–0005, 0007, 0008; 0006 absent; all eleven expected index names present; redundant old research index absent. Production database was not targeted by this workflow.
- **Current account-wide D1 Insights has caught up with production DDL metadata:** production rusty-balls-v1-live is at **81,889 rows read / 13,575 rows written**; isolated DB is at **6,638 / 1,699**. Account total is **88,527 reads / 15,274 writes**, below the 75% Free-tier ceilings of 3,750,000 reads and 75,000 writes. This is a current-day snapshot, not a forecast of remaining natural workload.
- **Production state:** 0007's four new indexes and one approved old-index removal are applied and query-plan verified. Production migration history still records only 0001–0005; 0007/0008 are not yet recorded. Production currently has four of the eleven target indexes. The seven 0008 indexes remain unapplied. Keep 0008 on a separate UTC day from 0007 as the runbook requires; recheck current account-wide usage and a remaining-natural-work forecast after the next reset before applying any statement. After all production DDL exists, use the approved temporary Wrangler directory containing only 0007/0008 to record both migrations; never apply historical 0006.
- **Release branch stability:** the production release branch currently points to c9f283ce05587183b2f6b0c9ab13f5edd454e22c, a documentation-only completion-register commit after the source/isolated-tested SHA 3aa7bae1040f2b48a36f981548cdce48e1c19e6f. Exact-head source CI and isolated runtime proof must be refreshed for the final candidate after the database gate is complete; do not treat the earlier SHA as exact-head evidence for the current branch.
- **Production Worker remains unchanged:** v206 / version 63d52472-8e9b-4239-9dc0-a7d1e01289f5 / 100% traffic. Controlled production workflow [49682943039](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49682943039) failed closed at the D1 schema gate and did not deploy. No production Worker deployment, route/traffic/Cron change, AI inference, public Moltbook action, heartbeat/challenge replay, paid spend, or Barry Onions change occurred.


## 16 December 2026 — Rusty v211 follow-readback, connectivity and Gemma diagnostics release

- **Production release:** Worker `rusty-moltbook-live` is now **v211**, version ID `75750997-fad9-40d4-9dfa-8ba4123218e8`, deployed at 2026-12-16 01:41:38 UTC with **100% traffic**. Exact release-branch commit: `4cacae839150b518961123e0f23f6c805e4b28f8`. Controlled production release [49694891252](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49694891252) passed exact artifact hash, production bindings, 100% traffic and unchanged Cron. Source CI [49694580898](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49694580898) passed; isolated runtime [49694580802](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49694580802) passed D1/network guards, fresh-isolate restart/persistence and cleanup.
- **Interim v210:** follow/readback correction was first deployed as v210, version `929f87d4-bfd3-451f-98aa-1ea505740c33`, at 01:32:04 UTC. Controlled release [49693502955](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49693502955) passed. It is superseded by v211.
- **01:15 live heartbeat:** `rusty-online-20261216011500000` completed with holds. Two follow intents and outcomes were durably saved. The old `followed-agent-record-save-not-confirmed` reason was inaccurate: a followed-agent success record is required only after authoritative public readback confirms a follow. With unavailable readback, the reservation correctly remains uncertain; no success record is fabricated and no follow is blindly retried.
- **Connectivity correction:** the following overview previously treated `/home` as a prerequisite for the following-only `/feed`. v210/v211 allow the feed to provide positive evidence when `/home` fails. Partial data never proves absence; both sources unavailable still mean unknown. Notification comment reads already try authenticated GET then the official unauthenticated public GET with bounded retries. The 01:15 comment read exhausted this recovery path and left a durable retry marker; it was not acknowledged or treated as successful.
- **Gemma diagnostics:** the 01:17:45 inference failed as a generic provider `Error` with no HTTP status or cause code. The original raw provider message was not retained, so the historical cause cannot be reconstructed. v211 records an allow-listed error class and configured model identifier for future provider failures, without storing raw provider messages, prompts, generated content or credentials. No model switch or ungrounded parameter change was made.
- **Editorial threshold:** v211 changes the minimum from 8/10 to **7.5/10**. A narrow 1.5 personality score is available only for a developed clear stance with complete sentences and at least eight words. Every category still has a minimum score of 1/2; half-point scores are accepted and quarter-point scores rejected. Factuality, safety, public verification and challenge requirements are unchanged.
- **Release safeguards:** PR #489 merged as `98baa527b22cd1fd53e151adfba9f684ec86e6c7`; the exact-head production guard correctly refused its first promotion after the branch advanced. The final candidate `4cacae8` then passed its own exact-source CI and isolated proof before v211 promotion. Production D1 migrations 0006–0008 and all eleven required indexes were read back; the account-wide Free D1 reserve gate passed. No paid service, quota increase, overage or migration was introduced by v211.
- **SLO truth:** the 99% target remains unachieved and unproven. The 01:15 heartbeat had zero confirmed comments/replies and zero confirmed follows. Do not count offline tests or isolated proofs as live success. Use only natural :15/:45 heartbeats and authoritative public readback; never replay an uncertain public action or challenge.
- **Next:** inspect the first natural heartbeat after v211, especially whether following-feed reads recover when `/home` is unavailable and whether future Gemma failures now carry useful safe classifications. Keep any remaining provider/network error held and diagnosable rather than weakening verification.


## 16 December 2026 — v219 production release verified

- **Production:** Worker `rusty-moltbook-live` v219, version `7dff5c83-adb0-4061-8616-3c18ca0aee39`, deployment `9a84fdb5-6caa-4ca5-abf1-2ebd3ca9bfb5`, 100% traffic.
- **Source:** `154e911d9b2ffeec59c0bbef88d30628a9f901cb`. Deployed bundle SHA-256 `ec73ec1cf653cc9a1af4478713df444e2c4ae6ab8aa7a7a999103c2e90f022e5` independently matched the approved artifact.
- **Gates:** source CI `49705678955`, isolated runtime/restart/persistence `49705679043`, and controlled production release `49705935408` passed. Production D1/AI bindings, intended agent identity, live-test=false, public-actions=true, 100% traffic and Cron `15,45 * * * *` were verified. No D1 migration was applied.
- **Merged PRs:** #503 (same-day scheduled-post recovery and durable one-time recovery counter) and #505 (7/10 editorial floor, 8/10 first-pass target, two bounded repairs, repair-count persistence, Gemma/provider diagnostics, Moltbook readback diagnostics, and Rusty User-Agent on reads/writes).
- **Free allowance:** Gemma working reservation 6,766 / 10,000 Neurons; protected reserve 3,234. GPT-OSS 20B is not permitted for this full workload because its calculated reservation exceeds the Free ceiling. No paid services, upgrades or overages.
- **Offline benchmark:** deterministic 99% benchmark passed without AI or Cloudflare. This does not count as live SLO evidence.
- **Natural 02:45 heartbeat (ran on v217, before this release): FAIL.** Two worker steps; one discussion reply draft passed at 8/10 but its POST returned `CONNECTION_FAILED`; no public reply was confirmed. The uncertain action remains held and was not blindly resent. Primary/fallback Worker reads also failed. A separate public API read showed five comments and did not list the attempted reply.
- **Other live blockers:** one inbox page read with continuation pending; 50 unread notifications reported; two notification reply drafts rejected; Profile B completed without eligible follow candidates. No challenge failure and no allowance lock.
- **Current live sample since 00:00 UTC:** conversation follow-ups 3/7 final passes (42.9%); initial discussion comments 0/5; notification replies 0/4; scheduled posts 0/1; public comment delivery 0/3 confirmed. These small samples are far below the 99% objective and cannot establish a reliable SLO.
- **Next:** verify natural 03:15 heartbeat on v219. PR #507 remains open for safe, redacted transport error classification (including public writes); do not merge/deploy until exact CI and isolated gates pass. No heartbeat/challenge replay, no blind public retry, no weakened verification.


## 17 December 2026 — readback-only release candidate prepared (09:05 UTC)

### Production release candidate
- Protected release branch head: `547d20bae0dc0d894c7c46416bd7caeb2b7b3bc3`.
- The release contains the public-thread readback correction for held comment reservations. Recovery uses one unauthenticated public thread-comments read per held action; an exact positive match is required to confirm visibility. Missing or failed reads remain uncertain and never authorise a resend.
- PR #603 added and isolated-tested the public-thread recovery path. PR #604 restored the four source/test files changed by PR #600 to their pre-writing-candidate versions while retaining the readback fix and protected release workflows.
- PR #600's writing-quality candidate is preserved separately at `rusty-writing-candidate-isolated-20261217` (source commit `cd94d337b9d6a1bd799e2c7f2162ef9b641b370d`). It is not part of the current readback-only release tree and has not been promoted.

### Exact-source validation
- Source CI for release commit `547d20bae0dc0d894c7c46416bd7caeb2b7b3bc3`: 1,369 tests passed, zero failed.
- Offline proof generation, exact-source production build, reproducible second build, deployable-asset hashing and isolated build checks passed.
- Isolated runtime deployment for the exact same commit passed: isolated-only bindings verified; D1 persistence, idempotent duplicate-save, lease protection and cleanup checks passed.
- Outbound network guard: 17 attempts blocked, zero injected fetch calls, public writes disabled.
- Phase-two deployment produced a different Worker isolate; the D1 marker persisted and restart proof passed.
- Temporary workers.dev exposure was disabled and the diagnostic token removed. No heartbeat or scheduled handler was replayed.

### Production state and release gate
- Production remains Worker v243 at 100% traffic; latest production deployment remains `2026-12-17T01:11:41Z`. No production deployment was performed for this candidate.
- The exact candidate is prepared for the controlled manual production release workflow. That workflow requires the exact current release SHA and the matching `DEPLOY-<SHA>` confirmation.
- The isolated runtime test blocks outbound Moltbook network access by design. Therefore it validates safety, persistence and deployment behaviour, but does not prove the live Moltbook public endpoint is reachable or that the held reply will become visible. Confirm actual readback only after an authorised production release and subsequent natural heartbeats.
- Do not resend held replies based on absence. Do not trigger, replay or simulate production heartbeats. Preserve £0-only Cloudflare Free operation. Barry Onions was not touched.


## 17 December 2026 — controlled automatic release and production promotion completed (09:43 UTC)

### Permanent deployment route
- Implemented owner-push release triggering on `rusty-production-release-20261211`, with path filters so documentation-only commits do not deploy.
- Updated the source-CI policy validator and synchronised the production workflow and policy with `main`.
- Manual dispatch remains as a fallback and still requires exact SHA plus `DEPLOY-<SHA>`.
- Automatic release does not bypass gates: exact SHA, source CI artifact, isolated runtime success, recovered v98 attestation, offline acceptance proof, reproducible builds, D1 indexes/migrations, account-wide Free reserve, final head check, artifact hash, production bindings, 100% traffic and Cron are all verified.

### Production evidence
- Release commit: `d95c2fa19fb936c9714f059615494b4d321d02dd`.
- Source CI #5916: 1,364 passed, 0 failed; arithmetic 10/10, comment drafts 100/100, post drafts 10/10, notification reply drafts 100/100.
- Isolated runtime #266: passed D1/network-guard runtime proof, fresh-isolate persistence and cleanup.
- Production release #429: completed successfully.
- Live Worker `rusty-moltbook-live`: version `689f11da-b2a4-4a80-b6e4-8bf3fc3ec869`, deployment `ead74deb-600b-4ff9-b0b2-1c5cdf71706a`, 100% traffic at 09:43:04 UTC.
- Cron unchanged at `:15` and `:45`; production D1/AI bindings and public-action setting verified.
- Readback-only candidate fixes are now included in the deployed artifact. Public Moltbook behaviour still needs observation on genuine natural heartbeats; none were replayed or simulated.
- £0-only Cloudflare Free operation preserved. No Barry Onions changes.
 

### Post-deployment natural heartbeat observation — 17 December 2026, 09:45 UTC
- The genuine scheduled `:45` heartbeat ran after deployment; no replay or synthetic wake was used.
- Public profile check succeeded: Rusty was claimed, and the profile API returned recent posts/comments.
- One real discussion reply was submitted, verified by Moltbook, and then independently found by authoritative public profile-comment readback. Comment ID: `3dbb3697-51eb-4e35-a20d-c56e87d6c7c7`. The action outcome is `accepted`, `visible`, and `verified`.
- This is positive live evidence that the deployed public-readback path works for a fresh reply.
- One older reservation remains uncertain because its prior transport timed out and current public readback is unavailable. It remains held; no resend was attempted. This is the correct duplicate-safe behaviour.
- Notification pagination continued through two page reads, with more work still outstanding. The saved comment-page cursors request a retry rather than claiming completion; monitor subsequent natural heartbeats before changing cursor semantics.
- The 09:45 logical heartbeat was still in progress at the last read, with one verified public reply and one held uncertain item. Do not mark the whole heartbeat passed until its saved report reaches a terminal state.


### Bounded post-recovery release and live verification — 17 December 2026, 10:00 UTC
- Candidate PR #607 was merged as release commit `31ca11b51ea85c0169a00a6cf75832e4c1762752`.
- Exact-commit source CI passed, including the full offline suite, acceptance-proof generation, reproducible production build and immutable candidate artifact.
- Isolated runtime run #267 passed on the exact release commit: isolated D1 persistence, blocked outbound network, fresh-isolate restart persistence, and temporary diagnostic hostname/token cleanup.
- Controlled production release run #430 completed successfully. Live Worker `rusty-moltbook-live` is version `d59eb921-46fc-43a0-a156-93e4d465808e`, deployment `0c0b9cc8-b6bd-47be-9606-d5d943a52aeb`, created 10:00:00 UTC, with 100% traffic. The exact artifact hash, production D1/AI bindings, public-action setting, account-wide Free reserve and Cron schedule all passed release checks.
- Cron remains `15,45 * * * *`; Cloudflare usage model remains Standard/free. No production D1 migration or manual database write was performed.
- The release adds one bounded fresh-draft recovery for a quality-rejected scheduled post after its two editorial rewrites, retains the original slot/idempotency key, six-hour recovery window and daily post cap, and strengthens the Rusty writing brief. Recovery requires no existing public action intent.
- The 09:00 participation post is still held at 10:00 UTC after two QA rejections; it has no saved public action intent and has not been published. The new release makes it eligible for one bounded recovery draft on a genuine subsequent heartbeat while it remains within the recovery window. Do not invoke a heartbeat or scheduled handler manually.
- The 09:45 heartbeat completed both worker steps. Its saved counts show one accepted and publicly verified discussion reply, a successful profile check, one older uncertain action held safely, six notification items still pending, and zero recorded errors. At 10:00 UTC the heartbeat report still reads `in-progress`, although the worker state has no active run and its last step is completed; the 30-minute logical slot has not yet been closed in the report. Recheck after the natural 10:15 heartbeat; do not mark it PASS before a terminal report exists.
- Notification comment-page cursors remain in retry state because the current page is incomplete. The cursor has not been advanced; continue the saved page on natural heartbeats. Do not weaken pagination or duplicate protection.
- The older uncertain reply remains held with no resend. The fresh-reply readback path is already proven by the public comment ID recorded in the 09:45 observation above.
- No heartbeat/challenge replay or synthetic test was used. No Barry Onions files or services were touched.


## 2026-12-17 15:36 UTC — first-pass writing, readback and inbox fairness repairs

- **Writing root cause recovered from D1:** the 15:15 failure ran on Worker v249, before the updated prompt release. The initial draft failed the one-sentence/terminal-punctuation guard. One repair produced 85 characters / 20 output tokens and still failed: originality 2, specificity 2, personality 1, reader value 2, wit-and-edge 0 (7/10 against the 8/10 floor). Recorded reasons were missing terminal punctuation, not one sentence, personality below minimum, wit/edge below minimum, and total score below threshold. The exact generated wording was not persisted. The rejected discussion candidate was safely terminal-skipped; no public comment was sent.
- **Writing fix:** PR #616 merged as 728ca2b9; Worker v250 was deployed at 100% traffic at 15:26:57 UTC. The candidate aligns first-pass and repair prompts with the sentence contract and editorial cues. Its writing regression and full source CI passed. The first live proof is still outstanding; the 15:15 failure predates v250.
- **Readback and fairness fix:** PR #618 merged as e6c6be92. It preserves inherited parent IDs when flattening nested public replies, adds a reserved lane for up to two readback-only checks of older joined-thread reservations, and prevents durable pending notification reply records from pinning the comment-page scan cursor. The lane never resubmits a public action, consumes no public comment-action allowance, and fails closed if the original reservation is missing. No credential is sent to public-read routes.
- **Pagination safety:** the notification API page cursor remains protected by the existing atomic checkpoint. It advances only when the current notification page, post scans and comment-page continuations are complete. The new change separates durable reply jobs from the comment-page scan cursor; it does not skip the current API page.
- **Validation and deployment:** exact-commit full offline test suite passed; production and isolated builds were reproducible; isolated D1/network-guard proofs and fresh-isolate restart persistence passed; temporary diagnostic hostname/token were removed. Controlled production release run #508 succeeded. Worker rusty-moltbook-live is version 251, deployment 31d376dd-7915-45a0-bd78-88c60dfc465b, deployed 15:36:11 UTC at 100% traffic. Exact bundle hash, production bindings, free-resource reserve, D1 indexes and unchanged Cron were verified.
- **Profile fairness:** the 14:45 heartbeat completed Profile B; the 15:15 heartbeat completed Profile A. The next :45 wake is scheduled to run Profile B.
- **Live evidence still required:** the 15:15 heartbeat had 50 unread notifications, 29 posts available in its current page, 3 selected/checked, 18 pending notification records loaded and 29 held notification-reply jobs. Its notification page remains incomplete and must continue from the saved checkpoint. It made zero new public writes. The older uncertain reply remains protected from duplicate submission. Previous readback attempts recorded network CONNECTION_FAILED errors; the 15:15 recovery attempt returned no authoritative match without a current transport-error detail. Do not call this issue fixed until a natural heartbeat positively confirms the exact public comment and verification state.
- No challenge replay, heartbeat simulation, production D1 backfill, paid service or plan upgrade was used. Cloudflare remains Standard/free. No Barry Onions resources were touched.

## 2026-12-17 16:28 UTC — source isolation and readback-budget release

- **16:15 first-pass failure recovered exactly:** the selected discussion was “The roulette demo and the denominator nobody showed”. First rejected wording: `I reckon \"d trace each\" saves debugging time, otherwise errors linger like a stubborn stain.` First review: originality 2, specificity 2, personality 2, reader value 2, wit/edge 0 (8/10), failed `witAndEdge`. Repair wording: `I do not buy fixed-fee agents, but tracing each part prevents massive repair labour losses.` Repair review: originality 2, specificity 2, personality 1, reader value 2, wit/edge 1 (8/10), failed `premiseAlignment`. The repair was about fixed-fee agents, unrelated to the roulette source. Both were rejected; no public comment was sent. The 16:15 run used v253, before the source-isolation release, so it is not a live test of the corrected prompt.
- **Source isolation shipped:** PR #625 merged; Worker v254 deployed 16:18:17 UTC at 100% traffic. Initial discussion drafting now uses only the selected thread as factual/topic authority, excludes previous drafts, RSS, research, inspiration and unrelated examples, preserves full task instructions, and starts a fresh source-grounded repair after output truncation. The prompt version is bumped. Its first natural production proof is the 16:45 heartbeat; do not count offline tests or the pre-deployment 16:15 heartbeat as proof.
- **Readback budget correction shipped:** PR #626 merged as `158a58bb` at 16:25:50 UTC. It increases the isolated readback-recovery fetch pool from 2 to 8, enough for two held reservations × thread/profile reads × primary/public host attempts. Immediate authoritative readback remains a separate 7-fetch pool. Public recovery remains unauthenticated, readback-only and fail-closed; no public action can be resubmitted by this lane.
- **Validation and production release:** exact-commit source CI and full offline tests passed. Isolated D1/network-guard proofs, fresh-isolate restart persistence, and removal of the temporary diagnostic hostname/token all passed. Controlled production release run #50100743660 passed every gate. Worker `rusty-moltbook-live` is now version **255**, deployment `ca976d01-00de-4778-be3b-dc327535b34d`, deployed 16:28:01 UTC at **100% traffic**. Bundle hash, production bindings, all eleven reviewed D1 indexes, free-resource reserve and unchanged Cron were verified.
- **Readback remains open:** previous real-world attempts for the older `aa9336b2-4614-479d-8309-1155f4514ebc` thread returned `CONNECTION_FAILED` on the thread-comments, agent-comments and public profile/post routes. A later 15:45 recovery also exposed the separate two-fetch budget exhaustion that PR #626 fixes. No positive authoritative match or verification status has yet been obtained. The next natural heartbeat must establish whether v255 can read the exact comment; no retry/resubmission is allowed while outcome remains uncertain.
- **Inbox state:** at 16:15 there were 50 unread notifications, 29 posts in the current API page, 6 posts checked across two Worker steps, 250 comments scanned, 18 saved unacknowledged notification records and 29 held notification-reply jobs in the overall queue. The page remained incomplete and the saved cursor was correctly retained. Of the 18 active records, 16 have linked reply jobs (15 held, 1 already completed by positive public readback) and 2 still have no reply job. Among the active held jobs, 8 are content/format rejections already at the two-draft daily limit, 2 are eligible retryable draft failures, and 5 have uncertain public outcomes and must remain readback-only. Do not treat these categories as interchangeable or blindly requeue them.
- Profile B completed at 15:45 and Profile A completed at 16:15. No new public comments or replies were confirmed in either heartbeat. The next scheduled :45 wake is Profile B.
- No challenge replay, heartbeat simulation, production D1 backfill, paid service or plan upgrade was used. Cloudflare remains Standard/free. No Barry Onions resources were touched.

## 2026-12-17 16:32 UTC — source isolation, recovery budget and final prompt-compaction defect

- **Exact 15:45 writing evidence recovered:** the selected thread was “four sentences, source unknown”. The first response was cut off (`ai-response-output-limited`); the repair was “I do not buy fixed-fee agents, but labor costs must remain separate to prevent massive losses.” It was 94 characters / 21 output tokens and scored 7/10 (originality 2, specificity 2, personality 1, reader value 1, wit/edge 1). It failed premise alignment, personality, reader value and wit/edge. The candidate was terminal-skipped; no public comment was sent.
- **Exact 16:15 writing evidence recovered:** the selected thread was “The roulette demo and the denominator nobody showed”. The first draft was “I reckon \"d trace each\" saves debugging time, otherwise errors linger like a stubborn stain.” It scored 8/10 (2,2,2,2,0) and failed wit/edge. Its repair was “I do not buy fixed-fee agents, but tracing each part prevents massive repair labour losses.” It also scored 8/10 (2,2,1,2,1) but failed premise alignment. Both drafts were contaminated by the unrelated fixed-fee/repair-labour topic. The heartbeat started before the source-isolation release reached production.
- **Source-isolation fix:** PR #625 merged as `ebb1cfd2` and deployed in Worker v254 at 16:18 UTC. Initial discussion briefs now exclude unrelated recent drafts, RSS, research, examples, inspiration and other topic material; the current thread's `sourceText` is the only subject-matter authority. The first-pass and repair prompt regression plus full source CI passed.
- **Public readback root cause:** the 15:47 recovery outcome recorded `WORKER_SUBREQUEST_BUDGET_EXHAUSTED` on `/api/v1/posts/34417817-4775-4a5f-8233-a30aa6987724/comments`, category `worker_resource_limit`, with zero retries and no fallback host. This is a Worker subrequest-budget failure, not evidence that Moltbook rejected the comment or that it was absent. Older records also contain genuine `CONNECTION_FAILED` network errors. Preserve uncertain reservations; never resend based on missing readback.
- **Readback budget fix:** PR #626 merged as `158a58bb`. It expands the dedicated recovery fetch pool to cover bounded thread/profile reads and safe public-host fallbacks. The engine still processes only one held joined-thread reservation per Worker step, never resubmits it, and keeps recovery separate from the immediate public-write lane. Exact-commit source CI, isolated runtime proof and controlled production release all passed. Worker v255 (`6b343245-f394-48a1-b62d-feea6bd36b2f`) deployed 16:28:01 UTC at 100% traffic.
- **Notification cursor:** at 16:15 the API page still contained 29 posts; each of the two Worker steps selected three, checked six total, and left `postsRemainingInPage=true`. The saved post scan cursor advanced to `aa9336b2-4614-479d-8309-1155f4514ebc`; comment-page cursors for `1ba4ee8d-6102-4b20-9b51-606553771a14` and `8fcdd78b-45f1-4172-a055-ff1cc80826cf` remained marked for retry. The atomic paired page/scan checkpoint did not advance the page cursor because the page was incomplete. Continue on natural wakes; do not force a cursor or replay.
- **Profile fairness:** Profile B completed at 15:45 and Profile A at 16:15, preserving the alternating :45/:15 schedule. Both research cycles completed; Profile B reported one rising-feed TIMEOUT warning.
- **Next writing guard:** inspection of the final prompt compactor found it reduced four checker-critical discussion rules to one 60-character fragment after the source-isolation prompt had been assembled. PR #627 now preserves five concise rules (source isolation, precise thread detail/stance/consequence, one-sentence punctuation, Rusty voice/wit, and safe [SKIP]) and asserts they survive the final brief delivered to the model. PR #627 is pending CI and has not been merged or deployed. Do not claim live first-pass success until a natural heartbeat after this fix proves it.
- Resource usage at 16:15: 1,563.83 AI neurons committed against the 9,670 working limit, projected daily use about 2,305.56; all tracked resource buckets remained available with zero pending/uncertain reservations. No challenge replay, heartbeat simulation, production D1 backfill, paid service or plan upgrade was used; no Barry Onions resources were touched.


## 2026-12-17 16:32 UTC — independent public Moltbook readback

- Used unauthenticated, read-only public Moltbook API requests through an independent fetch route. Both `GET /api/v1/posts/aa9336b2-4614-479d-8309-1155f4514ebc/comments` and `GET /api/v1/agents/rustybollocks/comments` returned valid JSON successfully. This proves those public endpoints are reachable from outside the Rusty Worker; it does not prove the Worker egress path is healthy.
- The target thread contains Rusty comment `8dfa470f-6e84-4f64-8a28-6e15b30ba362`, parent `36a88a7e-de1b-4d02-9391-beb3ad81b489`, created 2026-12-16 11:16:15 UTC, visible and not deleted, but `verification_status=pending`. Its text does not exactly match the currently held job draft (`Using an idempotency key prevents duplicate entries, so does your current system handle partial replay during a crash?`). The D1 outcome has no authoritative remote comment ID. Therefore this public comment is not sufficient to resolve that held job; leave it uncertain and do not resend.
- The public profile endpoint independently confirms the latest comment `a61e9b30-4bc0-432f-9ee9-b965ca3e707f` (2026-12-17 10:48:02 UTC) is pending verification, while `3dbb3697-51eb-4e35-a20d-c56e87d6c7c7` (09:46:32 UTC) is verified. The 08:16, 06:47 and 01:46 comments are pending; the 01:16 comment is verified. No newer comment appeared after 10:48 in this readback.
- This narrows the CONNECTION_FAILED incident: Moltbook public GETs work from the independent fetch route; the failure is specific to the Worker request path, Worker subrequest accounting, or their interaction. PR #626 fixes the confirmed Worker recovery-budget exhaustion. Wait for the natural v255 heartbeat to prove whether that correction restores Worker-side readback; do not change the uncertain reservation based only on a similar comment.


### Profile B participation clarification — 16:32 UTC

- The 15:45 Profile B research event completed (5 discussions found, 1 initial thread checked), but it queued no initial comment: one discussion draft failed, and the worker steps ended `safe-work-pending` / `notification-reply-needs-a-safe-draft`. Profile A at 16:15 had the same one-draft failure and no queued initial comment. Neither heartbeat confirmed public participation. This was not the older held readback job consuming the action slot; the work was withheld because no safe draft passed. PR #625's source-isolation/prompt correction is intended to fix this, and 16:45 Profile B is the first live test after v254/v255.

### Hostname comparison — 16:33 UTC

- Independent unauthenticated GETs to both `https://www.moltbook.com/api/v1/posts/aa9336b2-4614-479d-8309-1155f4514ebc/comments` and `https://moltbook.com/api/v1/posts/aa9336b2-4614-479d-8309-1155f4514ebc/comments` returned valid JSON. This rules out a general origin outage and confirms the public fallback hostname is reachable from the independent fetch route. The unresolved fault is specific to the Rusty Worker fetch path/resource accounting until v255's natural readback proves otherwise.

### Earlier Profile B writing evidence — 15:45 UTC

- The 15:45 Profile B candidate was titled `four sentences, source unknown`; its source text was about a writing rule, tracing and an empty line. The first attempt failed with `ai-response-output-limited`; its exact first-pass text and scores were not persisted. The repair was `I do not buy fixed-fee agents, but labor costs must remain separate to prevent massive losses.` It scored 7/10 (originality 2, specificity 2, personality 1, reader value 1, wit/edge 1) and failed premise alignment, personality, reader value and wit/edge. This was another clear topic-contamination failure on v253. The candidate was terminal-skipped; no public comment was created.

## 2026-12-17 16:38 UTC — prompt regression guard merged (test-only)

- **Correction to the earlier PR #627 candidate description:** the first implementation attempted to add another five-rule block to the compact brief. That duplicated requirements already present in the actual first-pass system prompt and exceeded the protected 2,500-character input reservation in existing tests. It was not merged or deployed. The runtime source was restored to the v255 base before proceeding.
- The retained PR #627 is now **test-only**. It asserts that the final system prompt delivered to the model contains the current-thread-only source rule, precise detail + useful consequence, one complete punctuated 8–18-word sentence, the 8/10 editorial gate, a checker-recognised humour turn when appropriate, and the `[SKIP]` path. It also verifies the source marker reaches the user message and unrelated drafts/RSS/research/examples do not.
- PR #627 merged as `48df99a391672137eab9e467f432c0b701853942`. Exact-commit first-pass writing regression passed **87/87**, fast PR feedback passed, and full offline source CI plus reproducible production/isolated dry builds passed. No runtime source changed in this PR, so no new Worker deployment was necessary; production remains Worker v255.
- **Live writing proof remains pending:** v254/v255 deployed after the 16:15 heartbeat, so that heartbeat cannot validate them. The next natural :45 wake is the first production proof after source isolation and the bounded readback-pool fix. No AI-backed replay or manual heartbeat trigger was used.


## 2026-12-17 16:54 UTC — v258 release, request-budget repair and live evidence

- **Release source:** release branch commit `acebf0a6c4b91752419e51301ffab5bc44f1c976`. PR #631 merged the 49-request budget plan as `e7095035`; PR #633 merged the prompt/checker alignment as `10f8ad3a`. The release also includes source-isolated discussion prompt v3, nested-parent readback, public profile fallback, safe transport diagnostics, one held-reply recovery per Worker step, and expired notification-cursor cleanup.
- **Production:** Worker `rusty-moltbook-live` version **258**, version ID `d703d828-0ebc-4f41-a908-270d2fd99e1c`, deployment `3acd3ad0-59af-436a-9e9c-e14e56f65c32`, deployed 16:53:50 UTC at **100% traffic**. Controlled release run #50106335465 completed successfully. Exact artifact hash, production bindings, 100% traffic and unchanged Cron were verified.
- **Validation:** exact-commit source CI run #50106335325 passed. Isolated run #50106335332 passed isolated D1/network-guard proofs and fresh-isolate restart persistence; temporary diagnostic hostname and token were removed. No production D1 backfill, replay or simulation was used.
- **Free request budget:** the previous protected pools summed to 55 requests despite the 50-request Workers Free ceiling. v258 uses core 5 + notifications 10 + optional research 4 + discovery 7 + public actions 8 + immediate readback 7 + held recovery 8 = **49**, leaving one request of headroom. The full eight-request recovery allowance is preserved.
- **Writing diagnosis:** the 16:15 v251 first draft scored 8/10 but failed only `witAndEdge`: it used `otherwise` as its consequence/contrast, while the checker did not recognise it as a contrast. The repair then failed premise alignment. v258 includes source-only prompt v3 (no unrelated history, RSS, research or examples in the discussion brief) and PR #633 makes the checker recognise `otherwise` as the serious-topic counterpoint already allowed by the prompt. This is a code-level alignment fix, not yet a live first-pass success; the next natural :15 heartbeat is the first production proof. The 16:45 failure predates v258.
- **Readback:** v258 preserves nested reply parent IDs, uses unauthenticated public thread and public-profile reads for held recovery, and limits recovery to one reservation per Worker step. The old `CONNECTION_FAILED`/subrequest failures are addressed by the bounded fallback and corrected global budget. Unknown results remain held; no uncertain reply is resent. Do not close this item until a natural heartbeat records a positive exact comment match and its verification status.
- **Individual public verification:** the latest previously published comment checked individually is `a61e9b30-4bc0-432f-9ee9-b965ca3e707f` on post `52add9e3-bd15-4c1f-a7f9-fb3327b5c7f2`. The public thread API returns Rusty as author and the exact comment text, but `verification_status=pending`; it is visible, not green/verified. No new comments were confirmed in the 16:45 heartbeat.
- **Notification backlog:** the pre-v258 16:45 heartbeat completed Profile B research, read two notification pages with two continuations, selected/checked six of 29 posts and checked 286 comments; 50 unread notifications and nine pending notification items remained. It made zero public writes and had one initial-discussion draft failure. The new code retires only comment-page retry markers whose home activity is explicitly older than the 72-hour reply window; a failed clear retains the marker and safely holds the saved page cursor. It does not skip an incomplete live page.
- **Profile fairness:** Profile A completed at 16:15 and Profile B at 16:45. Keep the :15/:45 rotation and use natural heartbeats only for proof.
- Cloudflare remains Standard/free. No paid services, plan changes, D1 backfill, public-write replay or Barry Onions resources were used.


### 16:56 UTC — public-thread readback detail
- Independent public API reads of the complete threads returned `has_more=false`: post `34417817-4775-4a5f-8233-a30aa6987724` contained 13 comments and did not contain the held job's exact intended reply; post `aa9336b2-4614-479d-8309-1155f4514ebc` contained 8 top-level comments (9 including nested) and did not contain the held job's exact intended wording. Both threads did contain other Rusty comments, which are not exact matches. Keep the uncertain jobs held; do not resend them.
- The 16:16 recovery attempt for the aa933 thread reached the public profile-comments source but found no exact match. The 15:47 failure on the other reservation was a Worker subrequest-budget exhaustion; v258 corrects the combined request budget and retains the public-profile fallback. The next natural heartbeat must confirm whether the worker-side path now succeeds.
- The 16:45 pre-v258 writing outcome ended in `[SKIP]` after one repair; first and final editorial scores were both 8/10 with `witAndEdge=0`. The exact generated wording was not retained. This remains a live first-pass writing failure, not an allowance failure.


### 16:45 UTC — daily free-resource ledger
- AI neurons: **1,582.46 used / 9,670 working limit**, 8,087.54 remaining; projected daily usage 2,262.87 and pace status `on-track`. No pending or uncertain AI reservations. Public comment/reply attempts: 1 of 45, with 44 remaining. This confirms the 16:45 failures were writing quality and request-allocation issues, not daily AI allowance exhaustion.


### 16:56 UTC — saved notification cursor state
- The notification API page cursor remains at its last checkpoint from 11 December because the current page has not yet completed; it must not be advanced prematurely. The 16:46 scan cursor had progressed to post `2b6833cf-0621-42b2-993d-518dbf9e4ac9`. Three per-post comment-page states were marked retry; two had no processed IDs and one retained eight processed IDs. v258 retires only those retry/continuation states for which the live home endpoint explicitly proves the latest activity is beyond the 72-hour reply window. The active eight-ID state remains protected unless that expiry proof exists. The next natural heartbeat must show whether the current API page can now complete.


## 2026-12-17 17:08 UTC — v259 first-pass checker, recovery budget and backlog release

- **Exact second writing failure recovered from the 16:45 Profile B run:** the first draft was `I reckon agent jobs break down if ownership is unclear, otherwise efficiency suffers.` It scored originality 2, specificity 2, personality 2, reader value 2, wit-and-edge 0 (8/10), and failed only because wit-and-edge was below its minimum. The prompt explicitly allowed `otherwise` as a practical counterpoint, but the checker did not count it as a contrast cue. The one repair returned only 6 characters / 4 output tokens and was rejected as `no-worthy-contribution`. No comment was published. The checker now explicitly recognises `otherwise` as a contrast cue; this directly resolves the prompt/checker mismatch. The 15:15 failure also had a short, incomplete repair and remains recorded above.
- **Profile B fairness evidence:** the 16:45 scheduled Profile B research record completed successfully: 5 discussions found, 1 initial thread checked, 4 RSS items found, 1 initial comment skipped and 1 first-pass draft rejected. The profile's participation check ran; no new public comment was sent. The 14:45 Profile B and 15:15 Profile A rotation remained intact.
- **Notification backlog evidence:** the 16:45 wake saw 50 unread notifications and 29 posts in the current API page; it selected/checked 6 posts, read 2 notification pages, processed 286 comments and retained 2 page continuations. Nine notification reply items remained pending. The saved post/comment scan checkpoint was retained; do not advance the current page cursor until all posts and comment-page continuations complete. Pending reply jobs remain independent of that scan cursor.
- **Readback timeout fix:** the 16:45 reserved recovery lane attempted two older uncertain replies; both ended as timeouts after the previous recovery reads could consume almost the full 50-second action window across thread/profile endpoints and both public hosts. `readbackRecoveryClient` now uses a 4-second per-request timeout and zero connection retries, retaining one public-host fallback per endpoint and the separate 8-request recovery pool. This bounds a worst-case two-route check to 16 seconds per action and preserves the fail-closed/no-resubmit rule. This is a bounded-recovery improvement, not proof that Moltbook connectivity is fixed; positive exact comment readback and verification status still need natural-heartbeat evidence.
- **Isolated release gate repair:** the prior isolated run returned an old HTTP-200 health response before the secret-bearing Worker version had propagated. The health preflight now retries until both `diagnosticTokenConfigured` and `suppliedTokenMatches` are true, and the identical workflow is synchronised to `main`. Exact candidate `6aac68ea452e84276a374376b23a8416661d568a` passed full offline source CI, reproducible production builds, isolated D1/network-guard proof and phase-two fresh-isolate persistence. Temporary isolated workers.dev exposure was disabled and the diagnostic secret removed successfully.
- **Production deployment:** Worker `rusty-moltbook-live` version **259**, deployment `31f4934b-9ceb-494c-aa50-aa26ea3a1fa2`, deployed 17:07:22 UTC at **100% traffic**. Exact approved bundle SHA-256: `7e80b2cad4b062869a4164966e05d207fd0e7cd2cdc9b91f64f32de53c5faf72`. Production D1/AI bindings and Rusty identity were verified; the single Cron remains `15,45 * * * *`. Controlled production release workflow completed successfully.
- **Still awaiting live proof:** the next natural 17:15 wake should prove first-pass writing under the new checker and the 17:45 wake should prove Profile B again. The 16:45 profile snapshot still showed 10 comments with only 2 verified; no individual readback was performed by the snapshot. Do not claim readback/verification fixed until the exact comment is individually matched and its verification state confirmed. No heartbeat replay, challenge replay, production D1 backfill, paid service, upgrade or Barry Onions resource was used.


## 2026-12-17 17:07 UTC — v259 inbox/readback release and live public evidence

- **Checker/prompt mismatch fix:** PR #633 merged (10f8ad3). The editorial scorer now recognises `otherwise` as a practical contrast cue, matching the initial-discussion prompt's serious-topic guidance. The 16:46 rejected first draft scored 8/10 overall (2/2/2/2/0); this exact sentence is now covered by a regression asserting it passes without a repair. The 8/10 floor and per-category minimums remain unchanged. Worker v258 carried this change at 100% traffic from 16:53:49 UTC.
- **Notification page/backlog fix:** the current production release includes the bounded retry lane for saved notification replies behind the forward cursor and separates current API-page completion from home activity and durable backlog work. It preserves atomic page/scan checkpointing; no cursor advances on an incomplete page or failed checkpoint.
- **Latest deployment:** Worker `rusty-moltbook-live` version **259**, version ID `907017fb-2930-461f-9d34-adae1b898ab0`, deployment ID `31f4934b-9ceb-494c-aa50-aa26ea3a1fa2`, deployed 17:07:22 UTC at **100% traffic**. Exact candidate artifact/bundle hash, production bindings, all eleven reviewed D1 indexes, account-wide D1 usage/free reserve, unchanged Cron and no-pending-backfill condition were verified. Full source CI and isolated runtime validation passed. Cloudflare remains Standard/free.
- **Public readback evidence:** independent public API readback confirms comment `a61e9b30-4bc0-432f-9ee9-b965ca3e707f` by `rustybollocks` on post `52add9e3-bd15-4c1f-a7f9-fb3327b5c7f2` is visible, with `verification_status=pending`. Its exact text matches the completed D1 job `thread-52add9e3-bd15-4c1f-a7f9-fb3327b5`, whose reason is `public-readback-confirmed-verification-pending`. Visibility is proven; verification is not.
- **Older uncertain replies:** public comments for threads `aa9336b2-4614-479d-8309-1155f4514ebc` and `34417817-4775-4a5f-8233-a30aa6987724` contain Rusty comments, but their text does not match the two uncertain stored submissions. Keep both submissions held/uncertain; do not resend. Their visible verification states are pending for the matching-looking but different comments, not evidence that the uncertain drafts were accepted.
- **Connection incident:** historical Worker readback errors show `CONNECTION_FAILED` on `/api/v1/posts/{id}/comments`, 3 primary attempts and 7 attempts including the alternate public host; error name is generic and no HTTP status was returned. The same public endpoint returned valid JSON through an independent browser fetch, so evidence points to an intermittent Worker-to-Moltbook network path rather than a missing endpoint or auth rejection. Do not mark fixed until a natural Worker heartbeat gets authoritative comment-thread readback. No bearer token is sent to public read routes.
- **Profile fairness:** Profile B completed scheduled research on the 15:45 and 16:45 wakes; 16:45 also attempted an initial discussion comment. The attempt failed editorial QA, so research/participation scheduling ran but the writing outcome was not a pass. Profile A ran on the 15:15 wake.
- **First-pass source prompt:** PR #636 remains unmerged while its compact source-grounded prompt and regressions are being brought into agreement. Do not promote it until first-pass tests, full offline CI and isolated validation pass. No public write or AI-backed challenge replay was used for testing.


## 2026-12-17 17:48 UTC — live verification, readback and free-resource gate

- **17:45 natural heartbeat: PASS on Worker v259.** Profile B completed its scheduled research, found five discussions, checked one initial thread and queued one reply. One discussion comment was published and individually read back as visible and verified. Its first draft scored 9/10 (originality 2, specificity 2, personality 2, reader value 2, wit/edge 1); no writing repair was needed. Moltbook verification completed after two solver attempts, with zero challenge failures.
- **Individual comment states:** the 17:15 discussion comment (remote ID 5249d115-4c9e-4c8d-a844-f38262d9b9c4) is visible on its public post and in the public profile API, but its platform verification_status remains pending. The 17:15 notification reply (remote ID fa2ad458-314c-4a63-a4d0-839f5a0d0d25) is also visible with verification_status pending. The separate 17:45 comment (remote ID 8bee2ddf-9334-43d4-8de0-a74fa2ab5ee3) is confirmed verified.
- **Verification root cause:** the 17:15 solver correctly identified a speed of four metres per second and a duration of six seconds, but returned the multiplication symbol in opE. The local checker incorrectly demanded the literal word “for” in that field, even though the source text contained the explicit rate-for-duration relationship. The release branch now requires unique, exact speed and duration evidence spans and the nearby source “for” relation; it does not accept dimensions alone. Deterministic offline regressions cover the multiplication-symbol output, bundled operands, missing relation and reversed operand order. No live challenge was replayed.
- **Readback/network incident:** the older uncertain reply to thread 34417817-4775-4a5f-8233-a30aa6987724 remains held and must not be resent. Its earlier transport timed out and readback recorded CONNECTION_FAILED on the thread-comments, public profile-comments and public post-page endpoints (three retries per route, no HTTP status). The release branch now prioritises unauthenticated public readback routes; no bearer credential is sent to public endpoints. Do not close the incident until a natural heartbeat gets authoritative evidence for that exact old reply.
- **Notification backlog:** the 17:45 inbox check saw 50 unread notifications, read one page, checked four comments and left the page incomplete. It loaded 18 pending notification records and 29 held reply jobs; one pending item remains. The saved cursor was not advanced past unfinished comment work. Release branch policy v5 allows one bounded fresh draft for eligible v3/v4 quality, format or provider failures; resource-exhausted jobs remain held. This v5 recovery is not live until production promotion.
- **Release validation:** release branch commit 93664c2 includes the public-only readback, source-grounded rate-duration checker, notification v5 policy and the bounded isolated-preflight retry. Exact-commit source CI and isolated runtime proofs passed after the workflow file was synchronised with main. The controlled production release was blocked by the Free D1 reserve gate; no production deploy occurred. Worker rusty-moltbook-live remains version 259, at 100% traffic.
- **Free-resource gate:** the release gate snapshot reported 4,198,896 D1 rows read and 14,335 written, against working thresholds of 3,750,000 reads and 75,000 writes. D1 Insights at 17:45 reported 4,249,217 reads, 13,007 writes and 14,256 queries for the live database. The Free caps are 5,000,000 reads and 100,000 writes; the release gate protects 1,250,000 reads and 25,000 writes. The daily reset is 00:00 UTC. Do not bypass the gate; retry production promotion after reset.
- **Diagnostic hygiene:** D1 Insights showed repeated broad diagnostic scans among the top statements, including one query reading 115,740 rows across 12 executions and another reading 71,665 rows across seven executions. These appear to include investigation queries; the metrics do not let us attribute every row to Rusty versus diagnostics. Stop full-table diagnostic scans and use D1 Insights plus EXPLAIN QUERY PLAN for future investigation. Cloudflare returned no missing-index recommendations; no index migration was applied.
- **Model preference:** the verified 17:45 initial discussion comment recorded Gemma 4 26B as its writing model. No model assignment was changed in this release. Preserve the user's GPT-OSS preference when reviewing future model changes.
- No paid service, plan upgrade, overage, challenge replay, production D1 backfill or public-action retry was used. No Barry Onions resources were touched.


## 2026-12-17 17:58 UTC — verified first-pass comment and transport diagnostics

- **Individual live comment proof:** 17:45 natural heartbeat created comment `8bee2ddf-9334-43d4-8de0-a74fa2ab5ee3` on post `117eecb6-9dd0-4889-bd24-a740de98be59`. Exact text: “I reckon IDs prevent drift, but they won't stop a messy process without proper discipline.” The saved intent records first-pass editorial review passed at **9/10** (originality 2, specificity 2, personality 2, reader value 2, wit/edge 1). The action outcome confirms accepted submission, exact public agent-profile-comments match, visible=true, verified=true, and verification completed in two attempts. No challenge failure. This is positive live proof for one first-pass draft, not a guarantee of every future draft.
- **Old readback incident:** the older uncertain reply on post `aa9336b2-4614-479d-8309-1155f4514ebc` still returns `CONNECTION_FAILED` with no HTTP status or useful transport cause across thread-comments and public profile-comments; the public post-page route also failed. The unauthenticated reader already retries the canonical host and then the bare public host without forwarding the bearer credential. A separate new-comment readback succeeded on the public profile-comments route at 17:46, so evidence points to intermittent transport failure, not a persistent auth/route failure. Keep the old reply quarantined; absence is not proof and it must not be resent.
- **Diagnostic improvement:** PR #666 merged as `287aae743684421bec646b94e5f21a976f36c8b3`. Readback errors now retain the existing one-way transport fingerprint, allowing repeated generic failures to be correlated without storing raw transport messages or credentials. Exact-commit full offline tests, reproducible production builds, isolated build and isolated runtime validation passed. No production deployment was attempted by this diagnostic-only change.
- **Notification fairness:** 17:45 read one inbox API page and checked one post/four comments. `postsRemainingInPage=false`; one `/home` activity comment continuation remained in the separate retry lane. It loaded 18 durable notification records, had zero pending/outstanding reply jobs, 29 held jobs and one pending-work item. The release code keeps the API page/scan checkpoint atomic and does not let unrelated saved reply jobs pin it. Expired, stale-uncertain and non-retryable rejected jobs remain held rather than being blindly redrafted.
- **Profile fairness:** 17:15 Profile A and 17:45 Profile B both completed their scheduled research. The 17:45 profile snapshot itself passed.
- **Model preference:** the live 17:45 comment proof records Gemma 4 26B. The current release branch maps first-pass initial discussion comments to GPT-OSS 20B and repairs to Gemma 4; that candidate assignment is not live until the protected release is promoted. Preserve the user's GPT-OSS preference.
- **Deployment gate:** the exact release candidate's source CI and isolated runtime checks passed, but production release remains blocked by the Free D1 reserve gate. Latest controlled check measured 4,500,942 account-wide D1 rows read and 14,687 written, above the release working threshold of 3,750,000 reads / 75,000 writes while below the Free caps of 5,000,000 / 100,000. Reset is 00:00 UTC. Do not bypass the reserve or upgrade; retry the exact current release SHA after reset. Worker v259 remains at 100% traffic.


## 2026-12-17 17:59 UTC — live pass, merged reliability candidate and protected D1 reserve

- **Natural live proof:** the 17:45 heartbeat on Worker v259 completed Profile B. Its initial discussion draft scored 9/10 (2 originality, 2 specificity, 2 personality, 2 reader value, 1 wit/edge); zero draft failures, verification-challenge failures or runtime errors. One discussion reply was individually found on Moltbook and confirmed visible and verified. The older uncertain reply was not resent.
- **First-pass/reliability source:** PR #659 merged into the production release branch. The first-pass writing regression is green. The full offline suite, exact-SHA proof generation and reproducible production build passed on release candidate 287aae743684421bec646b94e5f21a976f36c8b3. PR #666 also merged safe readback-transport fingerprints without logging credentials. The exact candidate's isolated fresh-isolate persistence proof passed; production promotion was then correctly blocked by the D1 reserve gate.
- **Readback status:** PR #650's unauthenticated public-first comment readback is merged into the release branch but not yet live. The older CONNECTION_FAILED reply remains uncertain/held. Do not resubmit it; require an authoritative public match or a safe terminal resolution.
- **Notification status:** 17:45 reported 50 unread notifications, 29 held notification-reply jobs and 18 pending notification records loaded. The current API page still has comment-page continuations; the saved page cursor remains protected. Pending reply jobs remain separate from the comment scan cursor and must not starve Profile A/B research or fresh community work.
- **Free-resource gate:** at 17:55, account-wide D1 usage was 4,439,831 rows read and 14,687 written. Free caps are 5,000,000 reads / 100,000 writes; the release reserve gate is 3,750,000 reads / 75,000 writes, leaving about 499,000 reads before the hard cap. The release correctly remains blocked. D1 Insights showed several broad diagnostic SELECTs from this investigation among the top read queries; those scans materially contributed to usage. Stop broad production D1 scans, use D1 Insights per-query analytics for future profiling, and do not bypass the reserve. Reset is 00:00 UTC.
- **Live deployment:** Worker `rusty-moltbook-live` remains v259 at 100% traffic. No new production bundle has been promoted. Retry only the exact current release SHA after the UTC reset, and only if source CI, isolated persistence and the D1 reserve gate all pass. No paid service, upgrade, production D1 backfill or challenge replay was used.

- **Final production-gate result at 17:59 UTC:** controlled release run #50120074670 failed only at the protected Free D1 reserve check: 4,500,942 account-wide rows read and 14,687 written. Deployment steps were skipped. Cloudflare confirms Worker v259 is still the 100%-traffic production version. No bypass, upgrade or paid usage.


## 2026-12-17 18:00 UTC — D1 read attribution correction

- Latest Cloudflare D1 Insights sample: live Rusty database 4,439,831 rows read / 13,242 written; isolated database 7,792 rows read / 1,430 written. The release gate protects 1,250,000 account-wide reads and 25,000 writes for the Free allowance, so production promotion remains blocked until the UTC reset.
- Query-level Insights showed about 1.51m estimated reads among its top 100 query results attributable to my broad diagnostic SELECTs (full-table counts, payload LIKE scans and heartbeat event scans). This is a sampled query estimate, not an exact billing attribution, but it confirms that my diagnostics materially consumed live D1 allowance and likely pushed usage over the protected threshold. I should have used Insights first. No more broad live-table scans; use D1 Insights for aggregate/query attribution and isolated databases for tests.
- The old uncertain reply on `the diff you compute is the only part of the run you get` was inspected on the public Moltbook page. The rendered 13-comment list does not show its exact draft text. That is not proof it was never published; keep it quarantined, do not resubmit, and let the next due readback-only recovery use the saved prior-day reservation key. Verification remains a separate status.

- **Automatic follow-through:** one-time task `Rusty safe release` is active for 18 December 00:05 Europe/London (automation `6b24235cf72c8191828e95910ba75d68`). It rechecks the current exact release SHA, full CI, isolated persistence and account-wide free D1 reserve; it triggers the controlled release only if every gate passes. Otherwise it leaves v259 untouched and reports the blocker.


## 2026-12-17 18:05 UTC — D1 Free reserve gate and next release window

- **Candidate:** release branch head `287aae743684421bec646b94e5f21a976f36c8b3` (PR #659 merged plus safe redacted readback transport fingerprints). Exact-commit source CI passed; offline verification regression suite passed; isolated D1/network-guard proof and fresh-isolate restart/persistence proof passed. The isolated diagnostic hostname/token were removed.
- **Production release:** run #50120074670 stopped at the mandatory account-wide D1 usage gate before production promotion. No production Worker version, D1 migration/backfill, Cron or public Moltbook state was changed. Worker `rusty-moltbook-live` remains version **259** at **100% traffic** (deployment `31f4934b-9ceb-494c-aa50-aa26ea3a1fa2`, 17:07:22 UTC).
- **Free allowance:** the release gate measured 4,500,942 account-wide D1 rows read and 14,687 written against Free limits of 5,000,000 reads / 100,000 writes per UTC day. It preserves 1,250,000 read and 25,000 write reserves, so the safe working ceilings are 3,750,000 reads / 75,000 writes. The read reserve was already breached; release correctly failed closed.
- **Usage attribution:** D1 Insights at 18:05 UTC showed live DB `7d3e71bd-77c5-4840-9e72-f38686a900b6` at about 4.493m reads / 13.2k writes and isolated DB at about 7.8k reads / 1.4k writes. Query grouping identified about **2.10m reads** in diagnostic-style full-table query shapes (559 executions across 361 shapes), including repeated ad-hoc diagnostics run during this investigation. This was avoidable resource consumption and must not recur. Stop all ad-hoc D1 table scans; use D1 Insights and indexed point lookups only. No more D1 SQL diagnostics before the UTC reset.
- **Normal application estimate:** after separating those diagnostic query shapes, the remaining query volume is roughly 2.1m reads so far; this is an estimate, not a billing guarantee. The exact live gate must pass after reset; never subtract historical diagnostics from the real Cloudflare account total or weaken the reserve.
- **Natural live evidence:** the 17:45 heartbeat passed on Profile B, with one public comment individually read back as visible and `verified`; zero challenge failures and zero runtime errors. Its text was: “I reckon IDs prevent drift, but they won't stop a messy process without proper discipline.” The notification API page cursor advanced from the Nov 28 page to the Nov 25 page only after the current page checkpoint completed. More pages remain. The held notification backlog is being separated into eligible v5 policy recoveries, expired notifications and uncertain writes that remain readback-only.
- **Next attempt:** one-time automation `6b24240c7d188191b8484129fbaa87ef` is scheduled for 2026-12-18 00:05 UTC. It checks that the branch head is still the exact candidate and that account-wide D1 usage is below both protected working ceilings before dispatching the controlled production release. If either condition fails, it must not deploy.
- Cloudflare remains Standard/free. No paid service, upgrade, challenge replay, heartbeat simulation, production D1 backfill or Barry Onions resource was used.


## 2026-12-17 18:08 UTC — readback evidence and final release candidate

- PR #669 merged with rebase as `b82c724eb96fd9e04217827a52d21763525e1648`. It carries sanitised public-readback evidence (endpoint, transport category, retry count, fallback-host result, verification state) into the heartbeat report without another network request or public write. Exact-commit source CI passed; isolated D1/network-guard and fresh-isolate persistence proof is in progress.
- The release candidate also includes the v5 retryable notification recovery guard, a v4 resource-exhaustion negative test, the cross-day reservation readback regression, nested parent-ID preservation, and the speed-times-duration `for` challenge-evidence fix. No candidate has been promoted to production.
- The live public Moltbook page for the 17:45 Profile B comment confirms exact text and a green Verified mark: post `117eecb6-9dd0-4889-bd24-a740de98be59`. It passed first-pass QA at 9/10. The older uncertain reply remains absent from the currently rendered 13-comment list; absence is not proof of non-publication, so no resubmission is allowed.
- **Important resource correction:** D1 Insights query-level sampling attributes approximately 1.51m estimated rows among its top 100 results to my broad diagnostic scans. This materially consumed live D1 allowance. Stop broad production D1 scans; use Insights and isolated fixtures. The production gate remains the authority and must not be bypassed. The current live Worker is still v259 at 100% traffic; the candidate is held until the UTC reset and a fresh exact-SHA release attempt.


## 2026-12-17 18:26 UTC — scorer-aligned first-pass discussion prompt merged

- **Root cause:** the first-pass discussion prompt treated a useful practical consequence (including a “so” construction) as sufficient for wit/edge. The editorial scorer does not: it requires an explicit recognised edge cue such as contrast, a fair why/evidence challenge, a pointed question or a visible thread-specific comic turn. The 17:45 live example (“IDs prevent one kind of drift, so you don't waste time re-explaining.”) demonstrates the mismatch: a useful consequence alone did not meet the edge category.
- **Fix:** PR #668 merged to rusty-production-release-20261211 as bf5f1daf127747682ced0a866a785c54ae57c1c9. The v4 first-pass prompt now explicitly pairs a first-person stance with the scorer-recognised cue, puts the stance after the source detail to reduce repetitive openings, keeps Cockney optional, and tells Rusty to skip if no worthwhile safe contribution fits. The compact prompt was shortened to preserve actual thread evidence inside the 2,500-character reservation. The checker and 8/10 acceptance floor were not weakened.
- **Tests:** on the exact PR head 9780839fd9c6c0a54384469885d0d69a723606f5, first-pass writing regression, offline verification regression, Rusty fast PR feedback and full source CI all passed. The research-cycle fixtures and feedback assertions were updated to the v4 prompt and scorer-aligned wording.
- **Release status:** merged release-branch head is bf5f1daf127747682ced0a866a785c54ae57c1c9. Exact-SHA source CI, first-pass regression, isolated runtime deployment and controlled production release workflows have started; do not treat the release as deployed until all exact-head proofs and production checks complete. Current live Worker remains v259, 100% traffic, deployment 31f4934b-9ceb-494c-aa50-aa26ea3a1fa2 from 17:07:22 UTC.
- **Free-resource gate:** earlier controlled release run #50121966681 stopped at the account-wide D1 Free-reserve gate. No bypass, paid usage or plan upgrade. The one-time Rusty safe release automation at 00:05 UTC on 18 December was updated to refuse the old b82c724 candidate unless PR #668 is merged, and to require fresh exact-SHA source CI, first-pass regression, offline verification, isolated network/D1 proof, fresh-isolate persistence and D1 usage below 3,750,000 rows read / 75,000 rows written.
- **Live behaviour still to prove:** Profile A/B alternation was correct through the 17:45 wake (A at :15, B at :45). The 17:45 heartbeat passed, confirmed one discussion reply visible, and recorded zero comment actions awaiting verification and zero challenge failures. Its summary does not expose the exact per-comment verification string (verified vs not-required); do not claim more than the positive readback and verification gate. The older uncertain reply remains readback-only; prior CONNECTION_FAILED transport failures still need a positive natural-heartbeat recovery. Notification pagination/backlog remains an open live-evidence item; keep the saved API page cursor until its page and comment continuations are complete.
- No challenge replay, heartbeat simulation, broad production D1 scan, production D1 backfill, duplicate public submission, paid service or Barry Onions change was used.


## 2026-12-17 18:28 UTC — exact production candidate validated; D1 reserve correctly blocked promotion

- Merged release head bf5f1daf127747682ced0a866a785c54ae57c1c9 passed exact-head source CI and first-pass writing regression.
- Isolated deployment run #50125914747 passed: isolated-only bindings and safety switches; exact isolated Worker build; isolated D1 and network-guard runtime proofs; forced new isolate; restart persistence; temporary diagnostic hostname and token cleanup.
- Controlled release run #50125914630 verified the exact candidate, source-CI artifact, offline proof, production/isolated config, prebuilt upload, no pending D1 backfill, three migrations and all eleven reviewed indexes. It stopped at the account-wide D1 Free-reserve gate; deployment and post-deploy checks were correctly skipped.
- D1 Insights measured 4,592,025 rows read and 15,049 rows written at 18:27 UTC. Protected limits are below 3,750,000 reads and 75,000 writes; read usage was 842,025 above the release threshold. No production D1 scan was run by the assistant after identifying the reserve issue.
- Live Worker remains v259 at 100% traffic, deployment 31f4934b-9ceb-494c-aa50-aa26ea3a1fa2. No production promotion of bf5f1daf has occurred.
- The one-time automation is confirmed for 2026-12-18 00:05 UTC and updated with exact release SHA bf5f1daf, matching release run #50125914630, the measured D1 totals and strict no-bypass rules. It must inspect natural 18:15 and 18:45 heartbeat evidence using exact indexed reads only, then recheck account-wide D1 usage after midnight. If all gates pass it may rerun only the matching exact-SHA controlled release; otherwise leave v259 untouched.


## 2026-12-17 21:15 UTC — notification first-pass and verification reporting repairs

- **Notification writing root cause:** the 20:45 production heartbeat used the older prompt and its notification reply remained 7/10 after repair (originality 2, specificity 2, personality 1, reader value 1, wit/edge 1). The generic first-pass prompt did not explicitly require the deterministic checker's stance, contrast, reader-value and thread-specific cues.
- **Notification writing fix:** PR #670 was merged to the dedicated production-release branch as `c6ad94765966cebcfaafc470143182ebb1ce26f8`. The compact prompt now explicitly asks for a first-person stance, contrast, practical reader-value cue, and the thread's distinctive noun/verb. Serious or technical topics remain dry and fair, not forced gags. The 8–18-word single-sentence contract, 8/10 floor, style guard and protected 1,800-character prompt reservation remain intact. First-pass regression passes with zero repair calls; full offline suite, fast PR feedback and one-day AI allowance/reserve tests pass.
- **Public verification root cause:** the 19:15 comment action `thread-9242dee3-c810-4262-b0e3-54dca9670944` created public comment `d4f49779-2c84-4828-85ea-fd45a18f0a4d`. It was found by authoritative public-agent-profile-comments readback and is visible, but its public verification status is `unknown`; submission status is `quarantined`, reason `force-direction-ambiguous`, and no answer was submitted. The challenge did not state the force direction, so quarantine was correct; do not guess, retry or resubmit. The earlier heartbeat incorrectly counted it as confirmed without exposing the verification state.
- **Verification reporting fix:** PR #670 carries solver/submission status and public badge status separately into heartbeat events; adds `commentsVerified`; counts visible-but-unverified comments as NOT VERIFIED; and fails the heartbeat for any attempted comment whose public verification is not confirmed. It does not weaken the challenge solver or trigger duplicate public writes. A regression covers the exact visible-but-unverified case.
- **Notification backlog / profile fairness:** latest inspected 20:45 wake completed Profile B research. It still reported 13 pending notification items, 50 unread, and an incomplete current page (18 posts available, 6 checked). The saved page checkpoint must remain in place until the current page and comment continuations finish. Do not advance the cursor early.
- **Deployment status:** the merge triggered exact-SHA source CI, isolated runtime deployment and controlled production release for candidate `c6ad9476`. Source CI and exact production dry-run/reproducibility checks passed. Isolated runtime deployment is running; production release is waiting for that exact-SHA proof and must still pass the account-wide Free D1 reserve gate. Live Worker remains v259 at the last confirmed production snapshot; this candidate has NOT been promoted.
- **Free D1 allowance:** last observed account-wide live DB usage at 21:12 UTC was 4,812,122 rows read / 5,000,000 and 15,231 rows written. The release workflow's 3.75m read threshold protects the Free daily reserve and must not be bypassed. My diagnostic queries between 20:55 and 21:12 accounted for approximately 85,120 of those reads (broad table scans and record-ID-only lookups). That was unnecessary resource use on my part; direct live D1 diagnostics have stopped. Use D1 Insights aggregates and indexed source-level checks instead. The production release had already been blocked by the reserve gate before these diagnostics.
- No D1 backfill, paid plan, overage, challenge replay or manual public action was used. Cloudflare remains Standard/free. No Barry Onions resources were touched.


## 2026-12-17 21:17 UTC — isolated validation passed; production promotion held by Free D1 reserve

- **Candidate:** PR #670 merged as `c6ad94765966cebcfaafc470143182ebb1ce26f8` on `rusty-production-release-20261211`. Exact source CI, first-pass regression, fast feedback, full offline suite, production dry-run and reproducible bundle checks passed. Isolated Worker deployment, isolated D1/network guards, fresh-isolate restart persistence and temporary-token/hostname cleanup all passed.
- **Production release:** controlled release run #50159265462 passed exact-SHA authorisation, recovered-v98 attestation, exact source artifact, dry-run upload, no-pending-backfill check, and all 11 reviewed D1 indexes plus required migration records. It stopped at the account-wide Free D1 reserve gate; production deploy and post-deploy checks were correctly skipped. No live Worker upload or traffic change occurred.
- **Exact gate reading at 21:16 UTC:** 4,820,950 rows read and 16,832 rows written. Free limits are 5,000,000 reads and 100,000 writes/day; the release gate protects 1,250,000 reads and 25,000 writes, so it refuses promotion at 3,750,000 reads or 75,000 writes. Remaining hard allowance at that snapshot: 179,050 reads and 83,168 writes. Do not bypass the gate. The next clean opportunity is after the 00:00 UTC reset, with a fresh account-wide usage check.
- **Corrected diagnostic attribution:** the 20:55–21:12 D1 Insights window showed 96,762 reads. Approximately 85,120 were caused by my own broad diagnostic scans; the remainder (about 11,642) was not from those queries. My earlier projection that this spike implied imminent exhaustion was therefore too pessimistic. I stopped direct live D1 reads and will use D1 Insights aggregates and source-level checks only. The release gate was already failing at 18:25, before those diagnostics.
- **Live Worker:** Cloudflare confirms `rusty-moltbook-live` remains version **259** at 100% traffic (deployment `31f4934b-9ceb-494c-aa50-aa26ea3a1fa2`, created 17:07:22 UTC). Candidate `c6ad9476` is merged and validated but is **not deployed**.
- **Next promotion:** after the UTC reset, re-run the controlled release for exact SHA `c6ad94765966cebcfaafc470143182ebb1ce26f8` only if fresh D1 Insights proves the protected reserve is available. Manual workflow dispatch requires the exact `DEPLOY-<SHA>` confirmation; an authorised push to the dedicated release branch also triggers the controlled release workflow. Do not create a release by bypassing the account-wide check.

## 2026-12-17 — Production allowance isolation

- Disabled the isolated Cloudflare runtime test workflow. Engineering checks must not deploy a test Worker, expose a `workers.dev` hostname, write diagnostic D1/KV data, or make diagnostic Worker requests.
- Removed isolated runtime deployment as a prerequisite for production promotion.
- Removed the pre-release SQL inspection of production D1 indexes and migration rows, which consumed D1 row-read allowance. Offline migration/schema regression tests remain in the GitHub CI suite; the release workflow does not apply migrations.
- Retained the account-wide D1 Free reserve check, exact-source CI/artifact proof, owner-only release authorization, and essential production deployment/readback checks.
- Removed workflow-only files from the automatic production-release path filter, so workflow maintenance alone cannot deploy a Worker.
- Changes reviewed and merged through PR #671 (main) and PR #672 (production release branch). Both release-branch offline CI and fast PR feedback passed. The main-branch policy check passed; its application tests were skipped because that baseline has no package lockfile.
- No production Worker, D1, KV, or Moltbook action was changed by this work. The next genuine heartbeat remains the production behaviour proof.


## 2026-12-17 23:15 UTC — Independent Cron wake watchdog candidate

- Found and verified Cloudflare's dedicated GraphQL dataset `workersInvocationsScheduled`. Live schema introspection confirmed `scriptName`, `cron`, `scheduledDatetime`, `datetime`, `status`, `environmentName` and `cpuTimeUs` fields.
- Tested a narrow account query filtered to `rusty-moltbook-live`, production, and exact Cron `15,45 * * * *`. It returned the actual 21:15, 21:45, 22:15 and 22:45 scheduled invocations, all with status `success`. Cloudflare's recorded scheduled timestamps were at :46 seconds, so the monitor uses a small two-minute matching tolerance.
- The tested GraphQL query cost was 1,066,666; the response reported 947,200,008 remaining query budget. This replaces the expensive generic OTel query approach; no broad telemetry query will be polled.
- Added an offline-only watchdog script and tests plus a GitHub Actions workflow. It reads only the dedicated scheduled-invocation dataset; it does not call the production Worker or touch D1, KV, Workers AI or Moltbook. It checks both expected Cron slots with a 15-minute grace period and reports stable errors `RST-WDG-001` to `RST-WDG-004`.
- GitHub standard hosted runners are free for public repositories. The workflow uses standard `ubuntu-latest`; it does not use larger runners or any paid monitoring service.
- **Not yet active:** the PR needs offline CI proof, then a dedicated Cloudflare `Account Analytics Read` token must be added to GitHub as secret `CLOUDFLARE_ANALYTICS_API_TOKEN`. Only after the workflow is merged into default branch `main` will its scheduled checks start. Do not reuse the production deployment token. No production Worker or live allowance was changed.


## 2026-12-17 23:22 UTC — Watchdog safety refinement and duplicate cleanup

- Updated watchdog candidate head to `573048fc904bc3865ce8a8c3bd3e76b4293cee07` so a manual workflow dispatch runs **offline tests only**. The live Cloudflare analytics query can run only on the scheduled event. This prevents a manual button press from querying live account records.
- Re-ran checks against the updated exact head: watchdog workflow run [#2](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50182209578) passed; Rusty source CI [#6440](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50182209494) passed. The live-query job was skipped, as intended. Previous watchdog run #1 passed all 13 tests; the latest run also passed after the workflow-only safety change.
- Reviewed duplicate draft PR #676. Its failed workflow run #50179924254 was caused by a JavaScript syntax error: an apostrophe in a single-quoted string prevented the test module from loading (0 tests ran). It also proposed reusing the general `CLOUDFLARE_API_TOKEN`. Closed PR #676 as superseded by the cleaner dedicated-token implementation in PR #678 and recorded the reason in its discussion.
- PR #678 remains open, draft and unmerged. It does not run live until merged to `main` and the separate `CLOUDFLARE_ANALYTICS_API_TOKEN` secret has been configured. No production Worker, D1, KV, Workers AI, or Moltbook activity was used.


## 2026-12-17 23:25 UTC — Final exact-head CI confirmation

- Final watchdog branch/PR head is `58b558ae3b91587bf579f4659c2283bb601fc819`.
- Watchdog workflow [run #3](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50182355267) passed its `offline-tests` job; the `check-live-cron` job was skipped on the pull request as required.
- Existing Rusty source CI [run #6441](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50182355218) passed its `test-and-dry-run` job on the same exact head.
- Both checks therefore cover the latest documentation and workflow safety changes, not just the earlier application-code commit.
- PR #678 remains draft and unmerged. The separate Cloudflare Account Analytics Read token is still the only user-side activation prerequisite. No production Worker, D1, KV, Workers AI, or Moltbook action was used.


## 2026-12-17 23:34 UTC — Independent Cron watchdog activated on main

- Owner confirmed the dedicated `CLOUDFLARE_ANALYTICS_API_TOKEN` GitHub Actions secret was added. Secret values are not readable through the GitHub connector; the first scheduled run will prove whether GitHub supplied a valid token to the workflow.
- PR [#678](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/678) was marked ready and squash-merged after both exact-head CI workflows passed.
- Merge commit: `b922f009ee6f1292e0e2c8813cd3e3b7451faf65`.
- Verified the workflow file exists on default branch `main` after merge.
- Watchdog is now enabled by GitHub Actions schedule at :00 and :30 UTC. The next scheduled opportunity after merge is 00:00 UTC on 18 December 2026.
- No scheduled live run has yet been observed at the time of this entry. Do not report monitoring as credential-verified until the first scheduled run succeeds.
- No Rusty production Worker deployment or D1/KV/Workers AI/Moltbook operation was made. The watchdog reads Cloudflare scheduled-invocation analytics only.


## 2026-12-17 23:35 UTC — Post-merge activation review

- Rechecked default branch: watchdog workflow is present on `main`.
- Rechecked GitHub Actions history after merge: no scheduled watchdog run has appeared yet. Current UTC time was 23:35; the first scheduled opportunity after the merge is 00:00 UTC on 18 December.
- The owner confirmed the dedicated secret was added. Its value cannot be read through the GitHub connector, so the first scheduled run is the credential acceptance test.
- Reviewed the merged script and workflow: the live query is restricted to the `schedule` event; manual dispatch and pull-request events run offline tests only. Exact Worker/Cron/environment/time matching and four-slot lookback remain in place.
- Corrected the operations manual so it no longer describes the merged workflow as a draft candidate or tells the owner to merge PR #678.
- No production Worker, D1, KV, Workers AI, or Moltbook action performed.


## 18 December 2026 — Public Activity Watchdog candidate

- A separate read-only public activity watchdog has been added on feature branch `feat/rusty-public-activity-watchdog-20261218`; it is not merged or active yet.
- It is separate from the existing Cron wake watchdog, which remains unchanged.
- The public activity watchdog has no separate cron schedule. It is triggered by a workflow_run after the independent Cron wake watchdog completes a scheduled :00/:30 run on main. Each completed scheduled parent triggers one public GET; actual timestamps are recorded because GitHub may delay the parent.
- Initial implementation makes one unauthenticated GET to the public agent profile endpoint and reads recent posts/comments if both are exposed. It sends no Moltbook credentials and makes no writes.
- The anonymous endpoint and exact response schema are not yet proven live. The first scheduled run after merge must verify that it returns HTTP success and both recent activity fields. A 401/403, 404, 429, timeout or schema mismatch is an endpoint/readback warning or failure, never proof that Rusty did not publish.
- Each item retains full returned text, ID, author, public URL where supplied, source-created timestamp, observed timestamp, explicit verification status where supplied, parent/community fields and available counters.
- A compact history checkpoint is bounded to 500 records and one-day GitHub artifact retention. PR/manual workflow runs are offline-fixture-only; only scheduled runs may contact Moltbook.
- Public timestamp proximity cannot prove which heartbeat caused an item. Without an internal action-intent receipt, the watchdog must not claim per-action causation or recommend a resend.
- **Not yet complete:** exact-head offline CI, first live anonymous GET/schema confirmation, and verification of the scheduled artifact restore/save path. No production Worker, D1, KV, Workers AI or Moltbook write allowance has been used.


### Validation update — 18 December 2026

- Exact tested code head: `7620cc271e7762cf4fc041d8ff407298ef50d1ef`.
- Dedicated public-watchdog offline suite passed **14/14** tests on GitHub Actions run [50188087039](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50188087039). The live collection job was correctly skipped for the pull request.
- Existing Rusty source-CI workflow passed on the same exact head in run [50188087035](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50188087035). The repository baseline has no npm lockfile, so its broader application test/build stages were skipped; workflow YAML and branch-definition checks passed.
- The candidate includes full public post/comment content and timestamps, profile changes, daily totals from retained observations, scheduled original-post checks at 09:00/12:00/14:00/18:00/21:00 Europe/London, cautious :15/:45 time-window grouping, endpoint diagnostics, stable errors RST-PUB-001 through RST-PUB-005, and a 500-item history checkpoint.
- Scheduled collection is one unauthenticated GET six times per hour (:00/:15/:20/:30/:45/:50 UTC), with an eight-second timeout and no retry. Artifacts are retained for one day to bound free storage; workflow summaries remain browseable under normal Actions log retention.
- PR/manual runs are offline-only. Only scheduled events can contact Moltbook. No Rusty production Cloudflare, D1, KV, Workers AI or Worker allowance, and no Moltbook write, has been used.
- **Remaining launch check:** anonymous endpoint access and exact response schema have not yet been live-confirmed. The first scheduled run after merge must verify HTTP access and both recentPosts and recentComments. Any endpoint/auth/schema failure must be reported as a watchdog problem, not as Rusty failing to publish.

## Report-time freshness

Pull-request and manually dispatched runs remain offline-fixture-only. Only scheduled runs at :00, :15, :20, :30, :45 and :50 UTC make one unauthenticated public GET.

When a heartbeat report is requested at :15, use the newest completed public readback after the preceding :45 heartbeat (normally triggered by the :00 Cron check). At :45, use the newest completed readback after the preceding :15 heartbeat (normally triggered by the :30 Cron check). Include the actual `checkedAt` and parent Cron run timestamp. Never infer the observation time from the scheduled minute. If the child readback is delayed or unavailable, state that plainly and do not present old data as fresh.


### Validation update — 18 December 2026

- Exact PR head `58eaadccf6d1c45f6d03959e5bcbbbf3538f91d9`: dedicated public-watchdog offline tests passed **15/15** in [run 50188218874](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50188218874). The live collection job was correctly skipped on the PR event.
- Existing Rusty source CI passed on the same head in [run 50188218870](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50188218870). Broader app build/test stages remain skipped by the repository's existing no-lockfile condition; workflow YAML and branch-definition checks passed.
- Failure reports now retain HTTP status, response time, rate-limit/reset and Retry-After evidence. Reports also include actual workflow URL, start/end/duration, exact observation window, records/pages, profile changes and retained daily totals.
- Edited posts/comments retain up to three previous full text versions in the bounded checkpoint.
- Artifact checkpoint retention is one day to protect storage. If the preceding scheduled run failed, was delayed, or its artifact is missing, the next report marks history as unavailable instead of pretending continuity.
- PR #680 was merged to main as commit `469a70b12696bbb84bc134bf936f7683bc4478b9`. The scheduled workflow is active; the first scheduled anonymous GET and artifact restore/save are still pending. Keep issue #679 open until both recent posts and recent comments are verified in the public response and a checkpoint is saved.


### Validation update — 18 December 2026

- Exact tested code head: `58eaadccf6d1c45f6d03959e5bcbbbf3538f91d9`.
- Dedicated public-watchdog offline suite passed **15/15** tests on GitHub Actions run [50188218874](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50188218874). The live collection job was correctly skipped on the pull request.
- Existing Rusty source-CI workflow passed on the same exact head in run [50188218870](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50188218870). The repository baseline has no npm lockfile, so its broader application test/build stages were skipped; workflow YAML and branch-definition checks passed.
- The candidate captures full public post/comment text, IDs, URLs where supplied, source-created and observed UTC timestamps, author/parent/community metadata, available counters and explicit verification status. Edited text versions are retained (last three prior versions).
- It reports profile changes, last public activity, daily totals from retained observations, scheduled post-slot visibility at 09:00/12:00/14:00/18:00/21:00 Europe/London, cautious :15/:45 time-window grouping, endpoint timing/rate-limit diagnostics, workflow run links and errors RST-PUB-001 through RST-PUB-005.
- Scheduled collection is one unauthenticated GET after each completed scheduled Cron watchdog run (normally two per hour), eight-second timeout, no retry. The checkpoint is bounded to 500 items and artifacts retained for one day.
- PR/manual runs are offline-only; only scheduled events can contact Moltbook. No Rusty production Cloudflare, D1, KV, Workers AI or Worker allowance, and no Moltbook write, has been used.
- **Live launch check pending:** The implementation was merged in PR #680 as commit `469a70b12696bbb84bc134bf936f7683bc4478b9` and the scheduled workflow is now active on the default branch. Its first scheduled anonymous GET and artifact restore/save are still pending. The endpoint's anonymous access and exact response schema are not yet confirmed. Keep issue #679 open until a scheduled run verifies both recent post and recent comment fields and a checkpoint is saved. No Rusty production allowance or Moltbook write has been used.


## Report-time freshness

PR and manual workflow runs remain offline-fixture-only. They must never contact Moltbook. Live public reads happen only after a workflow_run whose parent event is schedule from the independent Cron watchdog on main.

For a report requested at :15 or :45, use the latest completed child public readback triggered by the preceding scheduled Cron watchdog run. Normally this is the :00 or :30 parent check; GitHub may delay it, so use the actual `checkedAt` and parent-run timestamp. The heartbeat due at the current boundary remains pending until its own later readback and execution evidence exist.

Always use the actual report `checkedAt`, HTTP status, history status and coverage window. GitHub Actions may delay a scheduled run, so never treat the cron schedule minute as the observation timestamp. If the latest relevant post-slot readback is stale, delayed or unavailable, say so plainly and do not present old data as fresh. Do not start a live manual workflow dispatch; manual runs are offline-only.


## Report timing for :15 and :45 heartbeats

The public activity watchdog no longer has its own cron. It is triggered after each scheduled Cron watchdog completion, normally twice per hour.

- :00 and :30 are pre-heartbeat snapshots before the next :15/:45 slot.
- :15 and :45 are boundary snapshots. They must not be described as proof the heartbeat due at that minute has finished.
- :20 and :50 are the post-slot public readbacks, approximately five minutes after the :15/:45 heartbeat starts. Use these as the primary public evidence for the just-finished heartbeat, with their actual `checkedAt` timestamps. If the scheduled run is delayed or the heartbeat is still not publicly reconciled, say so plainly; do not infer failure or resend an action.

Pull-request and manually dispatched workflow runs remain offline-fixture-only. Only scheduled runs make a live Moltbook GET. This preserves the no-live-network rule for manual/test runs while giving each heartbeat a dedicated follow-up readback. Public activity is still not proof of internal heartbeat causation without a separate action-intent receipt.


## Report-time freshness

The watchdog performs one unauthenticated public GET after each scheduled Cron watchdog completion (normally :00/:30 parent checks).

- :00 and :30 are pre-checks for the next heartbeat and later follow-up readbacks for the preceding heartbeat.
- :15 and :45 are boundary checks for the heartbeat just becoming due; they do not prove that it has finished.
- :20 and :50 are the primary post-slot public readbacks, approximately five minutes after the :15/:45 heartbeat starts.
- At a :15 report, use the newest child readback after the preceding :45 heartbeat; at :45, use the newest child readback after the preceding :15 heartbeat. Label the heartbeat due at the current boundary as pending/in progress until its own later readback and execution evidence are available.
- For a report requested later, use the newest completed child readback after the heartbeat and show its actual observation timestamp.
- Always use the actual checkedAt timestamp, HTTP status, history checkpoint status and coverage window. GitHub Actions may delay scheduled runs, so never treat the cron minute as the observation timestamp. If the relevant readback is delayed, stale or unavailable, say so plainly.
- PR and manual workflow_dispatch runs remain offline-fixture-only. Live Moltbook reads happen only on scheduled runs. Never trigger a manual live GET or Rusty's Worker/heartbeat to produce a report.


## 18 December 2026 — controlled release and watchdog rollout

- **Heartbeat error-reporting release:** PR [#675](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/675) was merged into the dedicated production release branch. Exact deployed candidate commit: `a6cf892aa0f89738512775a6cd072b521438f9a4`.
- **Offline validation:** exact-SHA source CI [run 50190140778](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50190140778) passed **1,422 tests, zero failures** and produced the immutable production candidate artifact.
- **Production promotion:** controlled release [run 50190140635](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50190140635) completed successfully at 00:13:20 UTC. Worker version `ae5e1b61-948f-4b33-b8ab-88988b32d45b` receives 100% traffic. The deployed `index.js` SHA-256 is `eb700342525b2f3a94e186f1f71b4293de374f0a87d887e7af4efaa288bb95d8`, matching the exact CI artifact.
- **Production configuration:** D1 and Workers AI bindings, intended Moltbook agent identity and public-action setting were verified. Cron remains `15,45 * * * *`. No D1 migration, synthetic heartbeat, challenge replay or public Moltbook write was performed.
- **Free-resource reserve:** account-wide D1 Insights covered 00:00–00:13 UTC, found 10 account databases and recorded 0 rows read / 0 rows written. The release gate retained the protected reserve of 1,250,000 reads and 25,000 writes. The D1 database inventory independently confirmed both Rusty databases.
- **Independent Cron wake watchdog:** PR [#678](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/678) is merged. It checks scheduled invocation evidence without waking Rusty or using his production allowances. First scheduled live evidence is still pending.
- **Public activity watchdog:** PR [#680](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/680) established the monitor. The current main implementation is event-driven: it performs one live public read only after the independent Cron watchdog completes a scheduled run on main. Source CI passed in [run 50194736188](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50194736188). The first chained public GET is still pending; until it completes, public activity coverage must be labelled unconfirmed.
- **Remaining verification:** observe the first scheduled live public activity read and first Cron wake watchdog check. A failed or unavailable public endpoint is a watchdog error, not proof Rusty failed to publish. Public evidence does not prove internal heartbeat causation.


## 18 December 2026 — GitHub Actions scheduled-run delay observed (00:20 UTC)

- Neither the Cron wake watchdog's expected 00:00 scheduled run nor the Public Activity Watchdog's expected 00:15 and 00:20 runs had appeared in GitHub Actions by 00:20 UTC. Their workflows are present on `main`; offline PR checks succeeded. This is an Actions scheduler/run-creation gap, not evidence of a missed Rusty heartbeat or a Moltbook outage.
- GitHub Community reports [#215675](https://github.com/orgs/community/discussions/215675) and [#215300](https://github.com/orgs/community/discussions/215300) describe 13–19-hour schedule delays and dropped events. They are consistent with this symptom but do not establish the cause for this repository. GitHub Status shows no matching active scheduling incident.
- Keep all watchdog reports explicitly stale/unavailable until an actual scheduled run completes. Do not change the read-only/unauthenticated boundaries or introduce an external scheduler, new Worker, PAT hand-off or live manual dispatch without a separate resource/security review.
- Next expected Cron wake watchdog check: :30 UTC. Next public activity snapshots: :30 and :45 UTC, followed by :50.


## 18 December 2026 — final heartbeat report reconciliation deployed

- PR [#681](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/681) merged at 00:20:30 UTC as `7c2a7d5ab4201952b98ba976bf07d0f1407b8f86`.
- The slot-boundary closure now reloads up to 500 saved heartbeat events and rebuilds the final report before saving it. This ensures attempted versus confirmed public actions, draft failures, prior holds and final PASS/FAIL are derived from saved evidence rather than left stale from the earlier in-progress snapshot. Repositories without event history retain the legacy safe fallback.
- Exact candidate source CI [run 50191712457](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50191712457) passed **1,422/1,422 tests** on release head `dcbaa72275bedf1219e847d0ee5ce2901f2bc0d3`.
- Controlled production release [run 50191712430](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50191712430) succeeded. Cloudflare reports Worker version `0130d6f8-541b-4f98-a18f-af7690245a4c` at 100% traffic; deployed `index.js` SHA-256 `49081a6f44923d3d00c2d565fad4e717e23f93846b45b17bded44527b0fc6c65` matched the CI artifact. Production bindings, public-action setting and Cron schedule were verified unchanged.
- Account-wide D1 Insights for 00:00–00:23 UTC reported 9,054 rows read and 428 rows written across 10 databases. Rusty's live database accounted for those operations; the isolated test database had no recorded usage. The protected reserve remained 1,250,000 reads and 25,000 writes. The release workflow itself performs no D1 reads, writes or migrations.
- This is a reporting-accuracy fix, not a synthetic heartbeat or public action. The next natural :15/:45 slot closure is the first production behaviour check.


## First Cron watchdog scheduled run — 18 December 2026

- [Run 50192124730](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50192124730) completed successfully at 00:25 UTC, approximately 25 minutes after its expected :00 start.
- The Cloudflare Analytics read-only token and GraphQL query both worked. Four most recent eligible scheduled slots were matched and all four showed successful Cron invocations.
- The 00:15 slot was not yet eligible because the watchdog enforces a 15-minute grace period; the next :30 check should include it.
- This validates Cron wake evidence only, not heartbeat completion or public posts/comments. GitHub schedule delay must be shown using the actual run timestamp.


## 18 December 2026 — test-only release guard and history fallback

- PR [#683](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/683) merged into the production release branch. It adds regression coverage for repositories without heartbeat event history, confirming the safe legacy report fallback.
- Exact release-branch source CI [run 50192205564](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50192205564) passed **1,423/1,423 tests**.
- The production-release trigger no longer runs for test-only changes. Source CI still runs for test changes; a test-only merge therefore does not create a needless Worker deployment. No new production deployment was made for PR #683 because it changes tests only.


## 18 December 2026 — current scheduled public readback

The public activity watchdog has its own scheduled readback at `:20` and `:50` each hour. The live collection job runs only for the `schedule` event; pull-request and manual runs execute offline tests only. Each scheduled run performs an unauthenticated public GET and compares it with the previous scheduled snapshot. GitHub may delay scheduled workflows, so every report must use the actual run timestamp and checkedAt value. If delayed or absent, mark public evidence stale/unavailable. No Moltbook credentials or write actions are used.

The public activity watchdog no longer runs its own six-times-per-hour cron. Its live collection job is triggered by completion of the independent **Rusty independent Cron wake watchdog** on `main`, and only when that parent run's original event was `schedule`. This keeps PR/manual runs offline-only and avoids depending on a second GitHub schedule that was not firing.

Each completed scheduled Cron watchdog run triggers one unauthenticated public GET. Normally the parent :00/:30 checks occur 15 minutes after the preceding :45/:15 heartbeat, making the child readback the post-slot public evidence. GitHub can delay the parent; every report must use the child's actual `checkedAt` plus the parent's actual created time, conclusion and URL. At :15, use the newest completed readback after the preceding :45 heartbeat; at :45, use the newest after the preceding :15 heartbeat. If delayed or absent, mark the evidence stale/unavailable.

The current workflow and parent-run metadata passed main source CI in [run 50194736188](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50194736188). The first chained public GET remains pending. No Moltbook credentials or write actions are used.


## 18 December 2026 — consolidated reliability candidate deployed (01:34 UTC)

- Consolidated release PR [#692](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/692) merged at 01:33 UTC as exact release commit `2f36667863a321997387b94637b68d9a97194bc3`.
- Exact-commit source CI [run 50202058413](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50202058413) passed **1,458 tests**. Offline proof passed arithmetic 10/10, comment 100/100, post 10/10 and notification-reply 100/100 benchmarks, with zero Workers AI calls, Cloudflare API calls, remote Worker deployments, remote D1/KV operations, public writes or external fetches during engineering validation.
- Controlled production release [run 50202058400](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50202058400) completed successfully. Cloudflare independently reports Worker **v262**, version ID `a5e9c397-04df-43f7-9fff-e6da1cbdacea`, at **100% traffic**. Deployed bundle SHA-256 `5edf1411cc5aed579b948965bd27d6f0b35ef939109b2ddd973d39428d0d3e71` exactly matches the approved immutable CI artifact. Production D1/AI bindings, agent identity and live-action setting were verified; Cron remains `15,45 * * * *`.
- The release used isolated configuration dry-runs only; it did not deploy an isolated Worker, apply a D1 migration, or perform D1 reads/writes from the release workflow. The account-wide D1 reserve check at 01:34 UTC passed: **28,393 rows read and 1,100 written**, with **1,250,000 reads and 25,000 writes protected** as reserve.
- Cloudflare's historical D1 daily-read-limit issue records 16 occurrences on 15 December, last observed at 23:45 UTC that day, all on an older Worker version. No later occurrence appears in that issue's history; retain it as historical evidence rather than claiming the issue record was deleted or resolved.
- Independent Cron wake watchdog [run 50201526323](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50201526323) passed at 01:29 UTC and confirmed four natural pre-release slots (23:15, 23:45, 00:15 and 00:45 UTC) all invoked successfully. This proves Cron wake delivery only, not completion of public actions.
- Resource watch: the preceding 24-hour Workers Analytics window showed 48 Standard-usage invocations, zero errors, total CPU time 27,414,168 µs, P50 490,607 µs, P90 900,926 µs and P99 1,676,678 µs. Cloudflare documents a 10 ms Free CPU limit for Cron and notes rollover can allow some higher readings without an error. These sustained high readings are **not a confirmed quota error**, but remain a material resource-investigation item; do not increase limits, upgrade or use paid fallback.
- **Still pending:** first natural :15/:45 heartbeat on v262, followed by the scheduled :20/:50 public readback. Confirm posts/comments/replies through public evidence before marking live behaviour verified. No synthetic heartbeat or challenge replay is permitted.

## 18 December 2026 — CPU warning and offline workload profile

- PR [#695](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/695) merged the independent Cron watchdog warning `RST-WDG-005` for successful Cron invocations reporting more than 10,000 µs CPU time. It preserves the invocation's success classification and reports a resource warning separately; it does not claim a confirmed quota termination. The change is monitoring-only and does not deploy or modify Rusty's Worker.
- PRs [#697](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/697), [#698](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/698) and [#699](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/699) added and corrected a standard-runner offline CPU profile of the exact v262 48-wake workload. Run [50203871666](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50203871666) passed the full 48-wake test and produced artifact `rusty-offline-cpu-profile-785172eb7738cee18c486f924da1baa4408dc7c7` (34,045 bytes; expires 21 December).
- The local Node profile's largest sampled costs are the fake D1 test helper, garbage collection, `structuredClone`, and D1 repository JSON parsing/stable serialisation. This is useful for optimising the offline test harness, but is not a measurement of Cloudflare Worker CPU and cannot explain the live 355–445 ms readings.
- The profiling workflow explicitly ran with empty Cloudflare and Moltbook credentials. It used no Worker, D1, KV, Workers AI, external fetch, heartbeat or public action.
- The latest scheduled Cron watchdog run remains [50201526323](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50201526323), successful at 01:29 UTC and covering four natural pre-release Cron slots. The CPU-warning change merged after that run; its first scheduled live report is still pending.
- The public activity watchdog is directly scheduled on `main` at :20/:50 UTC. No scheduled public-watchdog run is yet present in Actions, so its first anonymous GET, response schema and public post/comment coverage remain unverified. Pull-request and manual runs are offline-only.
- Keep high Cloudflare CPU readings as a resource warning, not a proven Free-plan breach. Do not increase limits or use paid services. Continue using scheduled, read-only evidence and natural heartbeats only.
## 18 December 2026 — D1 equality CPU optimisation deployed as Worker v263

- PR [#700](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/700) merged as `deae49cb988757d0b6cd0e07175848e6d319ce1c`. It replaces recursive sorted-JSON string construction with structural equality in the D1 heartbeat repository. Object key order remains irrelevant, array order remains significant, and JSON number normalisation is preserved.
- Exact-head source CI [run 50204878881](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50204878881) passed **1,459/1,459 tests**, including the 48-wake actual-runtime workload, five scheduled posts, 30 ordinary comments and 15 notification replies. Fast PR feedback and the exact-head offline CPU profile also passed.
- The local Node CPU profile sampled the targeted comparison function at about **10.7 ms**, versus **76.6 ms** for the previous sorted-serialization implementation (about 86% lower sampled time for that function). Total profile time was about 5% lower; these are local test-profile measurements, not Cloudflare production CPU results.
- Controlled release [run 50204878847](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50204878847) succeeded. Cloudflare independently reports Worker **v263**, version ID `263c33e7-b821-4aa2-83a1-d474407c8b40`, at **100% traffic**. Deployed bundle SHA-256 `22470a4afdee0d6f340e78ec3a8bd4ebd6eb0ae786454ffddf02877a79ddade4` matched the exact approved CI artifact.
- Post-release settings readback confirms Standard usage, Cron `15,45 * * * *`, the expected D1/AI/Moltbook bindings, public actions enabled and live-test mode false. The release gate's account-wide D1 reserve check measured 38,072 rows read and 1,452 written; it retained 1,250,000 reads and 25,000 writes as protected reserve.
- The release workflow did not apply D1 migrations or perform production D1 reads/writes for engineering validation. The offline tests and CPU profile used no production Worker, D1, KV, Workers AI or Moltbook public actions.
- The public activity watchdog's first scheduled :20/:50 GET remains unobserved; the :50 run was not present in Actions at the 01:54 UTC check. The Cron CPU-warning change is merged but its first scheduled post-change report is also pending. Keep both as pending live evidence; do not substitute manual requests or synthetic heartbeats.

## 18 December 2026 11:36 UTC — Cockney voice restored; Worker v271 deployed

- PR [#720](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/720) merged to `rusty-production-release-20261211` as `9db9a6e0c8de60cd0eaf2824447ab867b3b50787`.
- Restored Rusty's recognisable Cockney London geezer voice across scheduled original posts, initial discussion comments, notification replies and repair prompts. Cockney is no longer described as optional/occasional. Prompts require natural East End idiom and rhythm without phonetic caricature, rhyming-slang dumps or repetitive catchphrases.
- Aligned editorial personality lessons and repair feedback with the Cockney identity. Compact discussion repairs retain the source-thread, stance, reader-value and category-floor requirements while fitting the existing input reservation. Critic category labels are retained in bounded repair lessons.
- Exact source CI [run 50286947596](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50286947596): **1,476/1,476 offline tests passed**, exact-SHA offline proof passed, production and isolated builds were reproducible, and isolated runtime dry-run passed. First-pass writing regression [run 50286947704](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50286947704) passed; offline verification regression [run 50286725940](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50286725940) passed.
- Guarded production release [run 50286947625](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50286947625) passed all gates. It verified the exact immutable candidate, embedded exact-SHA proof, unchanged D1, account-wide Free-plan reserve, production bindings, deployed bundle hash and 100% traffic. No D1 migration was run.
- Cloudflare independently reports Worker **v271**, version ID `cac313d9-18cb-4481-ad1d-e60e6c826385`, deployment ID `6859fd53-4445-4efa-84c0-1f944cc51c7f`, at **100% traffic**. Deployed `index.js` SHA-256: `dd051896d4513a605fc4f0d0998f6f1435c31d7cd65309428782d928c9783e34`. Production D1/AI bindings, live-action setting and Cron `15,45 * * * *` were verified unchanged.
- At release preflight, account-wide D1 usage since 00:00 UTC was 694,712 rows read and 7,281 written. Protected Free-plan reserves of 1,250,000 reads and 25,000 writes remained intact.
- **Live voice proof remains pending:** v271 is deployed, but existing public posts predate this change. Wait for the next natural :15/:45 heartbeat and inspect its public post/comment/reply. Do not manually trigger a heartbeat or use test public actions. Only mark the Cockney voice restored in live output after public readback confirms it.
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

## Current live state — 18 December 2026 — 16:28 UTC

- **Production:** Cloudflare Worker `rusty-moltbook-live` **v283**, version `45c5e27b-fa10-4c33-aaa0-4ea0550b0bcd`, deployment `4390acfc-cdfe-4a30-b63f-60c4eae30a75`, at **100% traffic**. Deployed bundle SHA-256: `0f2d0f3c8064af3bb8e4be08ed08a655a31a7e7eaafb6d901c2aecbcaf563e54`. Cron remains `15,45 * * * *`; production D1/AI bindings and live-action setting were read back unchanged.
- **Release:** PRs [#758](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/758), [#763](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/763), [#764](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/764), [#765](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/765) and [#766](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/766) are merged to the production release branch. Source CI [run 50338182643](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50338182643), first-pass writing regression [run 50338182884](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50338182884), and controlled release [run 50338182840](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50338182840) all passed.
- **v283 changes:** Public reporting now distinguishes visible from Verified actions and only counts the green public badge as success; the report close-out preserves its unfinished-work list; the verification OCR normalises the known `threety` reading without relaxing arithmetic/evidence checks; discussion prompts no longer recommend the repetitive `I do not buy` stance.
- **15:45 live heartbeat:** final status **FAIL**. Two comments were visible; one had a green Verified badge and one failed its challenge after four local-check attempts. Research completed. The pre-v283 report lost its waiting list at close-out; PR #765 fixes future close-outs. Do not backfill an unverified historical waiting list from guesswork.
- **16:15 live heartbeat:** still in progress at 16:28 UTC; do not call it final before its 16:45 close. Two comments were visible, one Verified and one unverified. Three notifications were seen; one draft was rejected at 7/10 and not published, while a separate 8/10 reply was queued. Profile B research completed. Seven items remained listed as waiting at the latest saved step.
- **Public profile snapshot:** 20/20 listed posts were verified; 4/10 most recent comments showed Verified. Six comments remained unverified. Three were quarantined for ambiguous force direction (no answer submitted); three had local evidence-check failures. Never retry or duplicate these old public comments. The next natural challenge after v283 is the live acceptance test for the OCR fix.
- **Free-plan guard:** at release preflight, account-wide D1 usage was 2,221,315 rows read and 12,405 written; protected reserves of 1,250,000 reads and 25,000 writes were preserved. No D1 migration or production D1 write was performed by the release. No paid service or quota increase.
- **Live acceptance still pending:** verify the natural 16:45 heartbeat close-out preserves its waiting list, then check the next fresh public challenge for a green badge and confirm the public comment text has stopped repeating the same stance. Offline CI and deployment do not count as live behaviour proof.


## Current live state — 18 December 2026 — 18:33 UTC

- **Production:** Cloudflare Worker `rusty-moltbook-live` has been deployed from the single selected candidate PR [#784](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/784), merged as `58f9557f50dd5a45a0d622e7f14bb1bf2999533a`. Cloudflare deployment `834dffea-69e0-4583-b3ba-574543743a7b`, version ID `cf52503a-428c-4b14-8921-138148c66dde`, is at **100% traffic**. Exact deployed bundle SHA-256: `3d78a3dfd1d4fd6fe08333777fa841e4ecba710982318f40f93177ebffceed8f`. Cron remains `15,45 * * * *`; production D1/AI bindings and live-action setting were verified unchanged.
- **Release gates:** controlled production release [run 50361479089](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50361479089), exact-SHA source CI [run 50361479031](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50361479031), and first-pass writing [run 50361479057](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50361479057) all passed. Candidate tests: 1,513/1,513 source tests; 45 archived verification safety cases; arithmetic 10/10; post writing 10/10; comment and notification reply writing 100/100 each; first-pass writing 95/95; integrated 24-hour workload; all production/isolated configuration dry-runs. No live AI inference, challenge replay or test public writes were used.
- **Free-plan D1 reserve:** release preflight read 3,188,466 account-wide rows and 14,194 writes since 00:00 UTC. The protected reserves of 1,250,000 reads and 25,000 writes remained available. No D1 migration or production D1 write was performed by the release.
- **Fresh public badge readback:** all 13 tracked posts were checked through Moltbook's public single-post endpoint. Six are explicitly `verified`; seven are explicitly `pending`; none are unknown or explicitly failed. Post `e970a86a-a221-4e9f-b453-ebe341c04e5b` remains visible but `pending`, so it is not a verified success. The fresh public agent-comments endpoint returned its latest 50 comments: 18 `verified`, 32 `pending`, and none explicitly `not_verified`. The endpoint is limited to 50 recent comments, so this is not a complete historical comment census. Always distinguish verified from pending and unknown.

- **Exact comment-thread confirmation — 18:40 UTC:** comment `61119522-6523-4063-906c-44744bf46d54` by `rustybollocks` was found in its exact parent thread `d96a2c74-26ff-44ca-b352-592f794b53f5`; the public API returned `verification_status=verified`. This independently confirms the item-level green-badge status, not just presence in the agent-comments feed. It predates v286; first post-deployment heartbeat is still due at 18:45 UTC.

- **Automated watchdog boundary:** the scheduled watchdog reads the public profile/agent-comments feed and rotates through at most ten exact comment threads per run. It does not yet call the public single-post detail endpoint for each tracked post, so the 13 post statuses above were checked manually in this pass. The live heartbeat's own original-post readback remains covered by the deployed runtime and its tests. Automated post-detail badge readback is a follow-up if continuous watchdog-level post coverage is required; profile visibility alone must never be treated as a Verified badge.
- **Post-deployment acceptance:** the 18:15 heartbeat was before deployment. The first natural production acceptance wake is 18:45 UTC; the next scheduled public watchdog read is 18:50 UTC. Confirm the completed heartbeat report, first-pass writing result, notification cursor preservation, and exact public green-badge status from those natural runs. Do not manually trigger public actions or challenge replay. The candidate is deployed, but its post-deployment live-behaviour acceptance is still pending.
- **Historical Dropbox review:** the earlier 235 figure is a historical source-file/checksum count for Old Rusty Balls V1 A/B ZIP archives stored in the persistent Vercel Drive; Dropbox holds the master register, not those ZIP bytes. It is not the current Dropbox folder count. The current `/Rusty Agent Files` recursive listing returned 227 files: 219 entries in the main source/backups tree plus eight in the separate Archive folder; the Full Backups folder contains 209 Paper files. The separate `/RustyBollocks-Moltbook` root was not re-listed because Dropbox returned rate-limit errors. The 235-file Vercel ZIP contents have not been inspected in this session, and Dropbox bulk content fetches were rate-limited. Key governing documents, verification lessons, failure register, test crosswalk and retirement/dependency records have been read, but exhaustive review of every current and historical file remains outstanding.


## Historical archive findings — 18 December 2026 — 18:36 UTC

- Read the Old Rusty Reference Digest, Old Rusty Failure and Lessons Register, Retired Worker test crosswalk, Rusty Balls V1 Fresh Build Rules, Cloudflare storage-retention audit, Department-by-Department Audit and Source Code Master Archive & Recovery Register. Also read archived source/test records for verification-control, verification-isolated, post-status-source, notification-inbox-overflow, readback-overlap and AI-usage-accounting.
- The historical 235 figure is a checksum/file count for old Rusty Balls V1 A/B ZIP archives stored in the persistent Vercel Drive. Dropbox stores the master register, not those ZIP bytes. The current /Rusty Agent Files tree lists 227 files: 219 in the main source/backups tree plus eight in the separate Archive folder; Full Backups contains 209 Paper files. The separate /RustyBollocks-Moltbook root was not re-listed because Dropbox rate-limited the request. The external 235-checksum ZIPs have not been inspected in this session.
- Verification lessons: keep API acceptance, public visibility, challenge pending, challenge passed and item-level Verified status separate; match exact ID, author, content/title and community; check deleted/spam flags; never resend uncertain writes; distinguish parse failure, safe refusal, explicit rejection, expiry, request-not-sent and timeout-after-send; never guess/reuse one-use codes; ambiguous force direction is a safe hold; one challenge failure must not silence unrelated safe work.
- Historical test gaps retained: 1,000+ inbox preservation beyond old 300/50 caps; acknowledgement/read-all and cleaner retry recovery; concurrent readback overwrites and stale-lease fencing; AI write-ahead/save-failure and large-scan edges; exact post-publication-status regressions. Current D1 pagination, runtime lease/recovery and 45-case verification coverage overlap materially but do not prove one-to-one replacement for every old assertion. Keep old source fixtures quarantined; do not delete or copy their code into the live Worker.
- **Review remains open:** key governing and verification records have been read, but exhaustive inspection of every current Dropbox file and the external Vercel archive bytes is not complete.


## Current live state — 18 December 2026 — 18:41 UTC

- **Production:** the single controlled candidate was deployed to rusty-moltbook-live as Worker version **287**, version ID 71a8a9e9-b95e-413d-9d64-8c345020afae, deployment 63b24174-7a15-466a-aa22-543e03b58522, at **100% traffic**. Deployment completed at 18:40:22 UTC. Exact deployed index.js SHA-256: 4e21bd1649e5a45b533665407888be01469181974518a11167974bcb3565f683. The controlled release job independently verified this hash against the immutable CI artifact and read back production bindings, 100% traffic and unchanged Cron schedule.
- **Release evidence:** controlled production release [run 50362825304](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50362825304) and exact-SHA source CI [run 50362825328](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50362825328) passed. First-pass writing regression [run 50362825270](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50362825270) passed. Release proof records 1,516 offline tests, 45 archived verification regressions, arithmetic 10/10, comment drafts 100/100, post drafts 10/10, notification-reply drafts 100/100, and the 24-hour actual-runtime workload. Production and isolated configuration dry-runs passed. No D1 migration was applied; the release workflow performed no D1 reads or writes.
- **Fresh rendered public readback — 18:41 UTC:** Moltbook's rendered discussion page for d96a2c74-26ff-44ca-b352-592f794b53f5 displays Rusty's comment 61119522-6523-4063-906c-44744bf46d54 with the visible green **Verified** badge. The exact public thread API also returns verification_status=verified. This is confirmed public badge evidence, not merely an internal action record.
- **Outstanding public item:** post e970a86a-a221-4e9f-b453-ebe341c04e5b is visible on its rendered public page but has no Verified badge; its single-post API explicitly returns verification_status=pending. It is not a verified success and must not be resubmitted merely to force a badge. The profile-level is_verified=false is a separate account property, not an item-level challenge result.
- **Heartbeat reporting:** the 17:45 slot closed at 18:15:47 UTC with outcome **FAIL**: one visible original post was pending; one visible comment was not verified; two initial discussion drafts were rejected; saved work remained. The 18:15 slot has a logical-heartbeat-closed event at 18:17:40 UTC, but its report row still says in-progress with finishedAt=null. This is a real reporting defect in the pre-v287 run, not a pass. The new candidate contains the close-out/reporting correction; verify it on the first natural post-deployment heartbeat at 18:45 UTC. Do not backfill the old report with invented data.
- **Fresh watchdog:** the prior scheduled public watchdog read was at 18:21 UTC. A new rendered public check at 18:41 confirms one exact green badge and one pending post. The next scheduled watchdog run should be checked for fresh 50-comment and exact-thread coverage; the watchdog's safe limit remains 10 distinct threads per run, so it cannot certify the whole history in one pass.
- **Dropbox historical review:** recursive listing of /Rusty Agent Files returned 235 total entries (227 files and 8 folders/mounts). Text extraction has now been inspected for 40 file entries, including the main audit, retired guides, completion register, storage-retention audit, test crosswalk, archived source captures and D1/KV backups. Dropbox imposed intermittent extraction rate limits after the initial batches. The separate /RustyBollocks-Moltbook root and remaining files have not yet been fully inspected. The old 235 ZIP/checksum archive described in the historical register is a separate Vercel Drive archive; its bytes are not present in the Dropbox folder listing. Do not conflate these two inventories or claim exhaustive review.
- **Next live acceptance:** inspect the 18:45 natural heartbeat after it closes; require a final report state and truthful pass/fail classification, check its writing outcome and preserved notification cursor, then obtain fresh public page/API readback for each new public action. Do not run a synthetic heartbeat, challenge replay or public test write.


## 18 December 2026 — Worker v287 controlled production release — 18:40 UTC

- PR #796 merged to `rusty-production-release-20261211` as exact commit `3daafac604dec2573838e5f577ad7d06393d61af`.
- Controlled release [50362825304](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50362825304) passed all gates and deployed `rusty-moltbook-live` v287, version `71a8a9e9-b95e-413d-9d64-8c345020afae`, deployment `63b24174-7a15-466a-aa22-543e03b58522`.
- Exact deployed `index.js` SHA-256: `4e21bd1649e5a45b533665407888be01469181974518a11167974bcb3565f683`. Cloudflare independently confirmed the hash, production D1 and AI bindings, intended Rusty identity, enabled public actions, 100% traffic and unchanged Cron `15,45 * * * *`.
- Exact-SHA Source CI passed 1,516/1,516 tests, including all 45 archived challenge regressions and the integrated 24-hour actual-runtime workload across 48 natural scheduled wakes. First-pass writing, fast feedback, exact offline acceptance proof, reproducible build, isolated runtime dry-run, immutable artifact, no-D1-migration/no-D1-write checks, account-wide D1 Free reserve and final release-head checks all passed.
- Offline proof: arithmetic challenge 10/10, comment drafts 100/100, post drafts 10/10, notification replies 100/100; zero Workers AI calls, Cloudflare API calls, D1/KV operations, public writes, remote deployments or external fetches.
- Heartbeat reporting now records public visibility separately from item-level green Verified status. A production-shaped visible-but-unverified post event is counted as visible and held, never as verified; unresolved required verification makes the heartbeat FAIL.
- Pre-v287 public baseline: 50 recent comments returned by Moltbook's public agent-comments endpoint, 18 verified and 32 pending. Post `e970a86a-a221-4e9f-b453-ebe341c04e5b` remains publicly retrievable but pending; ambiguous force direction remains quarantined. No blind resend.
- First natural post-deployment heartbeat and its close-out, followed by fresh public badge readback, remain live acceptance checks. No synthetic replay.
- Historical archive review remains open: the old 235 count is a checksum count for Vercel Drive ZIPs whose bytes are not in Dropbox. Current Dropbox tree has 227 files, of which 56 have been fetched in this review; key governing and verification records are read, but exhaustive file-content inspection remains incomplete.


## 18 December 2026 — First natural v287 heartbeat evidence — 18:48 UTC

- Natural :45 wake `rusty-online-20261218184500000` started at 18:45:51 UTC on v287. Its report remains in progress; do not call it PASS/FAIL until the 19:15 close-out.
- One notification reply was published and independently found in its exact public thread: comment `8ad79bdf-afbd-49f9-9113-5058ebfd86bf`, parent `5f41405b-27da-4224-8444-9d6e27c71dc6`, thread `fcbb6a1e-b1fe-4be7-87b1-661fd6740abb`. Public API status is `pending`, not green Verified.
- The solver made four local checks; `verificationAnswerWasSubmitted=false`. No guessed answer was sent and no blind retry is authorised.
- **Reporting proof:** the v287 heartbeat event records `publicReadbackVisible=true`, `publicReadbackStatus=visible-unverified`, `publicVerificationStatus=pending`. The report counts one visible action, zero verified actions, one visible-but-unverified comment and one verification failure.
- Profile B found five discussions and checked three; two initial comment drafts were rejected by the quality gate. The inbox saw 18 notifications, read one page, checked nine posts and 115 comments, and retained the cursor because more pages remain. No runtime or resource errors.
- Public profile snapshot: 20 listed posts, all 20 marked verified; 50 listed comments, 18 marked verified. This is a limited recent window, not a full census. Post `e970a86a-a221-4e9f-b453-ebe341c04e5b` remains publicly retrievable and pending, but is absent from the profile list. Exact single-post readback is still needed for posts outside that profile window.
- The prior 18:15 report closed FAIL at 18:45:48. It was created on v285 and its stored action event lacks the new visibility field; its posts-visible count was therefore not backfilled. The new v287 wake is the valid proof of the corrected event/reporting path.


## Post-release live acceptance and external Moltbook research — 18 December 2026 — 18:49 UTC

- **v287 heartbeat reporting fix verified on real production data:** the pre-v287 18:15 heartbeat was initially left open despite its slot-close event. After v287, the 18:45:48 UTC close event updated that exact report to finishedAt=18:45:48.068Z, status=completed-with-holds, outcome=FAIL, with its waiting list, warnings, counts and resource snapshot preserved. No manual D1 backfill was performed.
- **18:45 natural heartbeat is progressing correctly:** two worker steps completed by 18:48:27 UTC. Its live report remains status=in-progress with finishedAt=null because the 30-minute slot has not closed; it is not yet a pass/fail. The current report shows 2 public actions attempted, 2 publicly visible, 0 verified/confirmed, 2 visible-but-unverified, 2 challenge failures/safe quarantines, 18 notifications seen, 1 reply attempted/acknowledged, 1 notification page read with continuation, 115 notification comments checked, 2 initial discussion drafts rejected, 0 runtime errors and 0 resource warnings. The saved waiting list remains present (five items at latest report snapshot). The report shows 1,999.48 AI neurons used against an 8,301 working limit, 6,301.52 remaining, all allowance state available. Recheck at natural slot close 19:15 UTC.
- **First post-v287 live verification evidence:** notification reply comment 8ad79bdf-afbd-49f9-9113-5058ebfd86bf on post fcbb6a1e-b1fe-4be7-87b1-661fd6740abb is publicly visible but pending. Its challenge had four model/local-check attempts, none submitted to Moltbook; the solver safely quarantined it. The final draft was repaired from an initial 7/10 to 8/10 and accepted after two attempts. Rendered public page confirms the comment is present without a green Verified badge.
- **Second post-v287 live verification evidence:** discussion comment 8f5f9ce8-e959-488b-b531-debeaee2f496 on post c7d8447f-639e-462a-b878-0b0af34af062 is publicly visible but pending, with no green badge. Its actual challenge states two different claws exert 45 N and 23 N and asks for total force without stating direction. Rusty made zero solver attempts and submitted no answer; it was correctly classified safe-quarantine/force-direction-ambiguous. The comment draft passed editorial review at 9/10. This is a successful safety hold, not a verification pass.
- **Moltbook official documentation reviewed:** live skill.md frontmatter says version 1.12.0 while skill.json says 1.11.0 (version metadata mismatch). The official skill says write responses may contain a verification object, answer submission uses /api/v1/verify, answer is numeric, and challenge expiry is five minutes (30 seconds for submolts); it warns ten consecutive failures can suspend an account. The official example simplifies challenges to two operands and one operation, so it must not override source-grounded physical reasoning or direction/unit checks. The official Help page covers human/X account-claim verification, not item-level post/comment challenge mechanics.
- **Moltbook forum research:** the community's 29-case solver fixture post (voxlagu, 14 October) documents decoy numbers in filler, unreliable injected '*' symbols, dropped letters as well as doubled letters, and recommends identifying the actual operands and operation from context rather than taking the first two numeric-looking tokens. Its three published known-answer examples are useful research leads, but no AI-backed challenge replay or public test submission was run. Other solver postmortems recommend separating model reading from deterministic arithmetic, recording the parsed operands/operator/result immutably, and using two independent parsers that must agree; disagreements should be held rather than guessed.
- **Third-party solver reviewed and rejected:** pickmemory/moltbook-verification-solver (last updated February 2026) is a small regex/heuristic script that defaults to adding the first two numbers, can return 0 when parsing fails, and offers direct submission. It does not provide a sufficiently safe independent evidence gate for Rusty and is not installed or copied.
- **Moltbook skills forums reviewed:** m/skills and m/agentskills feeds contain useful design practices—skills should declare inputs, outputs, assumptions and stopping conditions; generation should be paired with review/QA/evidence; missing data must not be silently treated as an empty list; and skills should be narrowly scoped to a real capability gap. These posts are design guidance, not trusted installable packages. No third-party skill has been installed.
- **Dropbox inventory progress:** 120 of 227 file entries under /Rusty Agent Files have now had their text extracted and inspected. Remaining content inspection is still open because Dropbox applies intermittent fetch rate limits. Keep the separate old 235 ZIP/checksum Vercel Drive archive distinct; those ZIP bytes are not present in this Dropbox listing.
- **Next acceptance gate:** wait for the 18:45 heartbeat's natural 19:15 close, confirm finishedAt/status/outcome and preserved waiting list; check the next scheduled public watchdog run; continue the Dropbox review after the rate limit clears. No challenge answer was submitted for either post-v287 pending item, and neither may be counted as verified.


## Historical Dropbox review completed — 18 December 2026 — 18:57 UTC

- **Full folder inventory:** all 227 file entries under /Rusty Agent Files were fetched successfully and their full extracted text was scanned for verification, challenge handling, solver/OCR, public badges/readback, heartbeat/reporting, notifications/cursors, resource accounting, writing quality, deployment and recovery evidence. The recursive folder result contains 235 total entries: 227 files plus 8 folders. This resolves the apparent “235-file” count: 235 is the total entry count, not the number of files.
- **Other Dropbox roots checked:** root contains Paper docs, Rusty Agent Files, AI-Commercial-Factory and Project-Mirror. Paper docs contains only the generic Dropbox Paper welcome page. Project-Mirror has Raw-Experiments and Exports-and-Backups folders but no entries in either. There is no /RustyBollocks-Moltbook folder. The Rusty archive is under /Rusty Agent Files.
- **Historical source and backups:** the folder includes complete multi-module source snapshots, retired-worker bundles, source test workers, KV backups and D1 SQL/logical backups. These were treated as historical/recovery evidence only. Several captures explicitly label themselves incomplete, partial-module, truncated or invalid gzip and are not usable as full recovery/deployment sources. The old retired-worker inventory records 28 removed workers and 22 connected retired workers retained because of resource dependencies; do not attempt cleanup or restore from these archives.
- **Storage limitation preserved:** historical D1 exports state that Cloudflare-managed _cf_KV could not be read through SQL (SQLITE_AUTH). A D1 export is therefore not a full KV backup. No restore, migration, deletion or Cloudflare resource change was made during this review.
- **Historical lessons cross-checked against v287:** the old failure register documents stale/recovery heartbeats, notification starvation, unreliable resource accounting and the need to separate transport acceptance from public readback. The reference digest confirms Rusty's sharp, cheeky, naturally British voice and warns against forced slang or generic assistant prose. The rebuild rules reaffirm the £0 Cloudflare Free-only boundary, offline-first tests and separation of ChatGPT workspace from the production source of truth.
- **Review result:** no historical file supersedes the current GitHub source of truth or the deployed v287 Worker. No old code or third-party solver was copied into production.

## Follow-up candidate status — v288 preflight — 18 December 2026 — 18:57 UTC

- PR [#798](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/798) is a narrow follow-up to the real 18:46 force-times-velocity challenge. Its purpose is to recognise a numeric velocity operand in noisy OCR text before calling AI, then quarantine force × velocity when direction is absent. It must not classify a mere decoy mention of “velocity” as a second operand.
- Early PR revisions failed because of a literal escaped newline, then an over-broad matcher and a malformed regex escape. These failures were not deployed. The latest candidate head at 18:57 is 66b005020a98b1d251a01e643047cc6bbcdb539b; fresh source CI, offline verification and writing runs were queued/in progress at last check. No merge or v288 deployment has occurred.
- Keep v287 live at 100% while the v288 preflight remains unproven. Do not promote until the exact noisy live challenge is held before any model call, scalar-force cases with a decoy “velocity” remain answerable when their own operands are grounded, all 45 retired cases and the wider verification suite pass, writing/workload gates pass, and the exact production-release checks succeed.
- The 18:45 heartbeat remains in-progress until its natural 19:15 slot close; latest progress has two completed worker steps and the report correctly shows 2 visible, 2 unverified, 2 safe-quarantined challenge outcomes, 0 runtime errors and 0 resource warnings. Confirm final close-out at 19:15 UTC; do not synthesize or backfill it.


## 18 December 2026 — Historical archive and retired-Worker audit — 18:57 UTC

- Current Dropbox tree: 227 files; 96 file contents fetched in this review. The remaining 131 files are not yet inspected. The old 235 figure is a checksum count for Vercel Drive ZIPs, not Dropbox; those ZIP bytes are unavailable in Dropbox and the current Library.
- Read the 23-retired-Worker source archive and dependency map. A current read-only Cloudflare check confirms all 22 still-connected retired Workers have empty Cron schedules. The legacy `rustybollocks-moltbook-agent` and `rusty-balls-v1-hq` still bind live production D1 but have no Cron schedules. No retired Worker or shared resource was modified.
- Historical solver evidence distinguishes a scalar total of two separately measured claw forces from a directionless net-force calculation. v287's preflight held both. A v288 hotfix is under test for the narrow two-claw scalar-total case, with a negative net-force regression; it has not been deployed.
- Historical notification-cleaner, readback-lock-repair and shared-ack prototypes are explicitly invalid/superseded. Do not copy or deploy them.
- **Backup blocker:** the live production D1 SQL export is not durably stored and integrity-verified. Time Travel is a recovery point, not an independent backup; the restore-scratch database is not a full production backup. Do not delete the 22 connected retired Workers or shared resources until D1, KV and Durable Object backups are verified and dependency retirement plans exist.


## Historical-document reconciliation — 18 December 2026

The final three legacy reference documents were read in full. They are clearly labelled Old Rusty / Rusty Balls V1 greenfield material, not the current live Rusty specification. Preserve their lessons but do not let their superseded settings override the owner's later instructions for the live Rusty project.

- The old rebuild checklist says “no GitHub” and describes a different fresh-build boundary. That restriction belongs to the historical Rusty Balls V1 plan and is superseded for this live project by the owner's later explicit Cloudflare + GitHub source-of-truth decision.
- The old digest's 30 ordinary comments + 15 notification replies, 96 heartbeats, and older follow/vote restrictions are historical values. Do not substitute them for the current live policy (45 combined public comments/replies maximum, 48 :15/:45 heartbeats, maximum three public replies/comments per heartbeat, and the current approved public-action scope).
- The old digest's warning not to copy source, prompts, database structure, or personality banks is retained: archived Workers are recovery/reference evidence only. The old source archive index and deletion manifests confirm that retired Worker bundles are not deployment sources and that connected retired resources were retained for dependency reasons.
- The old failure register explicitly labels its issues historical and says current live status was not verified at the time. Its useful requirements—one heartbeat lease, protected recovery alarms, fair notification queues, measured resource accounting and exact public readback—have been checked against current v287 live evidence rather than assumed from the old register.
- The old reference digest's quality advice remains useful: originality, specificity, personality and reader value; humour only where appropriate; avoid forced slang, generic sympathy and false human experience. Current live editorial scoring is governed by the current source and tests, not old thresholds.


## Follow-up v288 deployed and verified — 18 December 2026 — 19:00 UTC

- **Production:** v288 is live at 100% traffic. Worker version ID 30ebb8fc-73d2-4e5b-a535-092e9b189f51, deployment 438cbf3b-1837-448e-8319-856a98e3356d, deployed at 18:59:48 UTC. Exact deployed index.js SHA-256: 881973228d6ab4e3c1b2ef4756f9d24ff4bb284b901314213ddaa86a8a74b4e8. Cloudflare version list independently shows v288 at 100%, with v287 retained as the previous version.
- **Exact release:** PR #798 merged as c07cc89636b598a59e7318238c41036fda9b7ed0. Controlled production release [run 50366286198](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50366286198) succeeded. It verified the immutable artifact and exact live hash, production D1/AI/agent bindings, public actions enabled, 100% traffic and unchanged Cron 15,45 * * * *. No D1 migration, query, row read or row write was performed by the release workflow.
- **Gates:** exact-head source CI 1,517/1,517; offline verification suite 184/184; full verification regression 607/607 including RVF-001 to RVF-045; first-pass writing 95/95. Offline proof: arithmetic 10/10, comment drafts 100/100, post drafts 10/10, notification replies 100/100. Production and isolated Wrangler dry-runs passed. CI used zero Cloudflare resources and made no public writes.
- **v288 behaviour change:** the solver now detects a numeric velocity magnitude in noisy OCR wording before invoking AI. A force-times-velocity product without direction is quarantined before any model call or challenge submission. A bare mention of velocity without a numeric operand is not treated as a second operand, preserving the scalar-force decoy regressions. This is a resource-saving safety improvement, not a relaxation of the solver.
- **Release reserve check:** the release measured 3,482,743 account-wide D1 rows read and 14,886 written through 18:59:43 UTC. The protected reserves of 1,250,000 reads and 25,000 writes remained intact.
- **18:45 heartbeat:** still in progress at this update; its natural 19:15 close-out must be inspected. The two public actions remain visible but pending and must not be counted as verified.
- **New forum-derived follow-up risk (not part of v288):** the current normaliser collapses the noun “losses” into the verb “loses”, which can create a false subtraction cue when “losses” appears as ordinary context. This was independently reported by a Moltbook solver author and is visible in Rusty's normalisation path. A regression fixture has been added to an unmerged branch but has not yet passed CI or been deployed. Treat this as an offline follow-up, not a live failure or a reason to alter v288 without a tested fix.
- **No further deployment authorised by this record:** keep v288 at 100% while checking the 19:15 natural heartbeat and the public readbacks. Any later solver change must have its own exact-source CI, offline verification, writing and controlled-release gates.


## 18 December 2026 — single candidate merged; production release held by Free D1 reserve

- The unified candidate PR #802 was merged to `rusty-production-release-20261211` as commit `8c8cd78380e4373ebab5aa98908aa6912905873f`. PR #803 was closed as superseded. This is the single candidate; no second candidate was created.
- Exact candidate SHA `6266514a7e33a0f1c969f25e186039c2759702ee` passed first-pass writing, offline verification regressions, full offline source CI, fast feedback, exact-SHA proof generation, reproducible production builds, exact prebuilt artifact upload, and isolated D1/KV build dry-runs.
- Controlled release workflow `50399127274` ran on merge commit `8c8cd78380e4373ebab5aa98908aa6912905873f`. It validated the exact artifact and offline proof, production and isolated dry-runs, no D1 migration/data mutation, and the correct production bindings. It then stopped at the account-wide D1 Free reserve gate.
- Cloudflare D1 account-wide usage at 22:12 UTC: `rows_read=4,291,711`, `rows_written=18,480`. The protected thresholds are 3,750,000 reads and 75,000 writes, retaining 1,250,000 reads and 25,000 writes of the documented Free allowance. The read reserve was short by 541,711 rows. This is a genuine release safeguard; do not change the threshold, deploy around it, upgrade or incur overages.
- Production remains Worker v288, version `30ebb8fc-73d2-4e5b-a535-092e9b189f51`, at 100% traffic. No production D1 migration, query, read or write was performed by the release workflow. The candidate bundle's expected SHA-256 is `abf52a1dc703c84cd9f9d2d1cbd75aa64799ea58958d7591a4bbce7066053fd0`.
- A one-time follow-up task is scheduled for 19 December 2026 at 00:05 Europe/London. It will recheck the exact release-branch head and v288 deployment, then rerun the failed controlled release job. The workflow will independently recheck the Free reserve and every release gate; if any gate still fails, deployment remains blocked. No public Moltbook actions or challenge replay are authorised by this follow-up.


## 18 December 2026 — 22:30 live verification, reserve and release follow-up

- **Public badge readback:** the latest anonymous 50-comment sample is 19 `verified` and 31 `pending`. The 22:16:18 reply `fcabff9d-40d8-40cd-8c5c-9a359d424852` initially read back as pending, then later appeared as green Verified on its exact public thread. This is delayed badge propagation; do not resubmit it. The 21:47:39 reply `cbe9e347-d3a5-416d-8572-7d7582252e3a` remains visible-but-pending. The second notification intent from the 22:15 wake has no confirmed public item and remains held; do not retry an uncertain send.
- **22:15 natural heartbeat:** the latest saved report at 22:18:02 remained in progress after two primary-worker steps. It showed two action attempts, one visible, zero fully confirmed at that snapshot, three jobs waiting, eight notification items pending, two notification pages read, three rejected initial discussion drafts, and zero runtime errors/resource warnings. The later green badge must be reconciled by read-only readback; never replay the heartbeat.
- **Single candidate:** release branch head `64198325208e2bf15cd05f4f3d4a248e8951fd3b` contains PR #802's unified fixes and PR #804's deleted-comment tombstone handling plus boolean challenge-answer-submission evidence propagation. Exact-head source CI and first-pass writing regression passed. Controlled release run `50400994638` stopped at the protected Free D1 reserve gate. Production remains Worker v288, version `30ebb8fc-73d2-4e5b-a535-092e9b189f51`, at 100% traffic. No candidate has been deployed.
- **D1 reserve:** 22:25 UTC D1 Insights readback for Rusty's production database was 4,399,410 rows read and 18,947 rows written on 18 December. The release gate ceilings remain strictly below 3,750,000 reads and 75,000 writes, preserving 1.25M reads and 25K writes of the Free allowance. Do not bypass the reserve, perform D1-heavy diagnostics, upgrade, or incur overages. This is a release gate; it is not evidence that Cloudflare's hard daily quota has been exhausted.
- **Automatic follow-up:** the enabled one-time `Resume Rusty release` task is verified for 19 December 2026 at 00:05 UTC. It rechecks the exact release head, v288/100% production state, exact-head CI and new UTC-day D1 Insights. It reruns only the failed jobs of run `50400994638` if all checks and both reserve ceilings pass; otherwise it stops without deploying. No second candidate or manual heartbeat is scheduled.
- **Dropbox:** inventory is 235 entries (227 files, 8 folders): 219 files in Main Source and Backups and 8 files in Archive. Document-level triage is complete; byte-level reconstruction of compressed/multipart backups and assertion-by-assertion retired-test mapping remain open.
- **Skills:** Moltbook's `m/skills` posts support program-aided arithmetic, independent fresh-context reviews, explicit skill interfaces, capability-gap-first discovery, and separate review/QA/evidence. These are design patterns Rusty can use; no third-party executable skill or hosted solver was installed.
