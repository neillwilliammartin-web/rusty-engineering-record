# Final readback repair deployment — pre-change audit

**Recorded:** 2026-12-31T05:03:54.593Z UTC  
**Current release branch head:** `d99593ebd07ab1d795d753768df62f68b95d1f8f`  
**First controlled release:** [52904827085](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52904827085)  
**Follow-up controlled release:** [52905306358](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52905306358)

## Verified production sequence

1. PR #1655 deployed the comment-readback not-sent propagation fix at 04:58:44Z as Worker `7563dc37-0c37-4cb6-9867-46c25b1d4dda`, with Workflow version `c7f24f86-202e-49f7-acfd-01deea68b358`.
2. Review then found the same swallowed before-send budget signal in the individual-post readback endpoint. PR #1657 added the narrow `WORKER_SUBREQUEST_BUDGET_EXHAUSTED && notSent === true` propagation and a regression; ordinary transport errors remain unavailable evidence.
3. PR #1657 merged as `d99593ebd07ab1d795d753768df62f68b95d1f8f`. Its exact-head Source CI, fast feedback, first-pass writing and offline CPU profile passed.
4. The second controlled release completed successfully at 05:02:53Z. Current Worker `d9035d8e-8cb4-4d2d-844d-a649979ecad5` is at 100% traffic. Workflow resource `1d58ffe8-1579-4833-a57d-19ac3c3337d8` is preserved and updated to version `da65d955-0d89-409b-89d5-fac30d2faa50`. The exact bundle hash, bindings, Workflow resource, 100% traffic and Cron `15,45 * * * *` were verified.

## Reserve and error history

The second release's live preflight passed the exact five historical readback-recovery records. No additional unexplained errors were reported. All five remain errored and fully charged; no history was erased or marked successful. The eight-request recovery lane and 49-request Workflow ceiling are unchanged. This release performed no production D1 row reads/writes or migrations.

## CPU evidence boundary

The first release's preflight measured the previous Worker at p95 11.203 ms and max 12.364 ms, above the strict <10 ms target. That sample belongs to the version before the repair-forward releases.

The second release's preflight reported both Cron and Workflow-step CPU as `pending-no-natural-slots-since-active-deployment`. The new active Worker has not yet had a natural heartbeat. The next natural Cron slot is 05:15 UTC. The strict <10 ms p95/max target remains mandatory; no CPU pass is claimed.

No direct production log query is performed by this documentation update. Read-only Cloudflare Observability inspection still requires fresh owner approval. No synthetic heartbeat, manual Workflow dispatch, public Moltbook action or automatic rollback is permitted.
