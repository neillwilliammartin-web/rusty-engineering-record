# PR #1655 deployment — pre-change audit

**Recorded:** 2026-12-31T05:00:24.678Z UTC  
**Release commit:** `c567fc3ba20e8295711251dd277e2a222b19e356`  
**Controlled release:** [run 52904827085](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52904827085)

## Deployment result read-back

- GitHub reports the controlled release run completed successfully at `2026-12-31T04:58:44Z`.
- The exact candidate Worker version is `7563dc37-0c37-4cb6-9867-46c25b1d4dda`, deployed at 100% traffic.
- The production Workflow resource is `1d58ffe8-1579-4833-a57d-19ac3c3337d8`; its updated version is `c7f24f86-202e-49f7-acfd-01deea68b358`.
- The release verified the deployed bundle hash, Worker bindings, Workflow resource, 100% traffic and unchanged Cron schedule `15,45 * * * *`.
- No D1 migration or production D1 row operation was performed by this Worker release.
- Five exact historical readback-recovery failures were reconciled against their metadata. They remain failed and fully charged; no error was deleted or marked successful.

## CPU evidence boundary

The release preflight reported the previous active Worker’s Cron CPU as p95 **11.203 ms** and max **12.364 ms**, above the strict below-10-ms target. It ran in observe mode and allowed this repair-forward candidate so the new version could be measured after activation. This is not a pass for the new version.

The same preflight reported Workflow-step CPU as `not-exposed-by-cloudflare-workflows-analytics`. No post-deployment natural heartbeat has yet supplied new-version CPU evidence. The next natural Cron slot is 05:15 UTC. Do not create a synthetic heartbeat or manually dispatch a Workflow.

## Safety

No automatic rollback was performed or is enabled. If natural measurements fail the strict CPU target, use manual repair-forward only. Direct production log inspection remains subject to the owner’s fresh approval boundary.
