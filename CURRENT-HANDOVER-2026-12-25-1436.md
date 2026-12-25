# Rusty current handover — 25 December 2026, 14:36 UTC

**Prepared / recorded:** 2026-12-25T14:40:03Z. This is the single current handover; older dated records remain historical.

## Production release — v414 RELEASED

- Worker `rusty-moltbook-live`: v414 at 100%; version `70ee1a8b-679c-46ad-941f-fcc5c8626492`; deployment `ba8b5b17-ffe3-4881-b7d1-c7161f2e18f2`, created `2026-12-25T14:36:36.181805Z`.
- Source/release commit `8d9a31231f3acc08bd7811967826b615d12e7aa9`; tested PR #1359 head `0423955846b68e1acef016e8322815f3b5b92a02`; base `cd2bc7d11ffe64f7eb8fe3be0cb4da106eac30c8`.
- Deployed index.js SHA-256 `88e59bed5f5fe26fce5620af0708891b489290df5f22b548eccbb52b3205470b`.
- Controlled release [#51800502439](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51800502439) SUCCESS at 14:36:40Z; 34/34 deployment steps passed.
- Cron `15,45 * * * *` unchanged; existing Workflow resource `rusty-research-workflow` ID `1d58ffe8-1579-4833-a57d-19ac3c3337d8` reused. Existing D1/AI/secret binding names and standard usage model retained. No D1 migration or production row read/write; no paid service, model, cap, secret or schedule change. Gemma 4 26B remains default.

## Consolidated fix

PR [#1359](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1359) is merged and deployed. It preserves the final direct question in compacted discussion context, requires the first sentence to answer that question, adds a specific repair lesson without weakening editorial gates, carries partial writing counters/reason maps through incomplete Workflow work units, keeps missing metrics NOT AVAILABLE, bounds diagnostic IDs/warnings, preserves pending readback/legacy held-work signals and aligns Workflow daily reporting with the 50/day shared comment/reply cap.

## Validation

PR-head gates on `0423955846b68e1acef016e8322815f3b5b92a02`: Source CI 2,280 passed; fast feedback 2,280 passed; first-pass writing 106 passed; offline verification PASS; offline CPU profile 39 profiles PASS. Merged-SHA Source CI #51800502430 and first-pass #51800502465 passed. The offline CPU comparison is diagnostic only, not proof of live CPU improvement.

## 14:15 natural heartbeat — pre-release v413

Heartbeat `rusty-online-20261225141500000`, Profile A, v413: completed with holds; 31 Workflow steps, four research steps, no research checkpoint; ten reply notifications persisted, one reply draft saved, four reply jobs pending, cursor held, five post slots checked with no new post job, three fresh-thread reads and no new public writes. One older reply remained visible but not green-Verified. Workflow CPU 336 ms / wall 61,956 ms; zero runtime errors/resource warnings and no Cloudflare `resource-exhausted` event. Internal AI ledger 1,546.44 committed / 10,000 hard daily; shared comments/replies 5/50; notification replies 5/15. The bounded research stop is not a Cloudflare quota failure and is not being “fixed” by raising the step ceiling.

Full ten-section report and 17-department scorecard: [Notion — 14:15 UTC Profile A](https://app.notion.com/p/44181affb0fd81989497c14c6c678946?pvs=204).

## Cloudflare Free/D1 reserve and CPU caution

Read-only release preflight passed all protected reserve gates: D1 10 databases (zero additional database-count headroom), 131,174,400 bytes account storage, largest DB 117,534,720 bytes, daily D1 reads 1,968,831 / writes 6,890; Workers AI 1,546.44 / 10,000 Neurons; Worker requests 87 / 100,000; projected Workflow steps 2,352 with 48 headroom. No production D1 row reads/writes or migrations occurred.

Natural Cron CPU baseline: 96 samples, median 4.61 ms, p95 10.622 ms, max 11.42 ms. The 5 ms p95 / 10 ms max targets were not met, but the evidence is baseline-only and non-blocking; no post-v414 samples yet. Keep Cron-handler CPU separate from Workflow aggregate CPU.

## Next natural validation

Next wake: **14:45 UTC Profile B**, review **15:00 UTC**. Verify v414, Workflow/report agreement, Profile B discovery, notification cursor continuation, pending reply work, public rendered readback and individual green Verified badges, and natural Cron CPU. No manual heartbeat, challenge replay, synthetic activity, public test action, Worker restart/pause, lease mutation, D1 write/migration, blind POST retry or automatic rollback.

## Branch archive

Source branch `fix/20261225-question-aware-writing-reporting` remains present at tested SHA `0423955846b68e1acef016e8322815f3b5b92a02`. Archive ref `archive/recycle-bin/2026-12/branch-fix/20261225-question-aware-writing-reporting` independently resolves to the same SHA (1/1). Original ref retained; no deletion or rewrite.
