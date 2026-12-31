# Post-deployment CPU evidence boundary — pre-change audit

**Recorded:** 2026-12-31T05:05:17.464Z UTC  
**Source release:** [52904827085](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52904827085)  
**Final release:** [52905306358](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52905306358)

The first release's read-only Cloudflare reserve report measured the Worker that was active before PR #1655 at Cron p95 **11.203 ms** and max **12.364 ms**, above the strict <10 ms target. The release ran in observe mode and deployed the repair-forward candidate; that old-version sample is not evidence about the new version.

The second release's read-only preflight reported `scheduledCpuEvidenceStatus=pending-no-natural-slots-since-active-deployment` and `workflowStepCpuEvidenceStatus=pending-no-natural-slots-since-active-deployment`. The final Worker version `d9035d8e-8cb4-4d2d-844d-a649979ecad5` was activated at 05:02:46Z. The next natural Cron slot is 05:15 UTC.

Decision: record the precise distinction between the old CPU sample and new-version pending evidence. Do not claim CPU acceptance. Do not create synthetic heartbeats or dispatch Workflows. Direct Cloudflare Observability/log inspection requires fresh owner approval.
