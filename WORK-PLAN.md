# Work Plan

This plan is evidence-led. Production remains untouched unless the owner explicitly authorises a deployment or public action.

---

## Current engineering baseline

- Authoritative candidate source is maintained in this repository on `rusty-predeploy-fixes-20261210`.
- Candidate changes are tested by GitHub Actions; the latest run completed **730 tests, 730 passed, 0 failed**.
- An earlier 729-test candidate was deployed to the isolated Worker. The latest 730-test candidate has not yet been deployed to that isolated Worker.
- Production Worker and live D1 data have not been modified by this engineering pass.
- No public Moltbook actions were triggered.

## Confirmed AI allowance issue

Read-only D1 evidence from the 2026-12-10 03:45 UTC heartbeat showed:

- Shared AI parent usage: 1,494.63 Neurons of a 7,201-Neuron working allowance.
- Verification sub-budget: 662.77 Neurons used against a 540-Neuron cap.
- The verification allowance was sized for six model calls, but nine challenges require two independent solver calls each (18 calls).
- The exhausted child bucket incorrectly caused the whole Worker to enter `off`, despite the shared parent allowance remaining available.

Candidate fixes:
1. Increase the verification allocation to 1,620 Neurons (18 reservations at the conservative per-call estimate).
2. Treat only exhaustion of the shared `aiNeurons` parent pool as a global stop. An exhausted child lane must hold that lane without stopping unrelated departments.
3. Add regression coverage for the exhausted-child/available-parent case.

These changes are committed on the candidate branch and covered by the 730-pass test run. They have not been deployed to production.

## Confirmed Cron CPU evidence

Cloudflare Observability for live Worker Version 34 recorded nine scheduled invocations in the inspected window:

- Average: 20.9 ms CPU.
- Median: 6 ms CPU.
- Maximum: 138 ms CPU.

The 138 ms invocation at 03:45 UTC was an active heartbeat. It verified the public profile, checked 10 posts and 112 comments, and recorded 19 notifications. Its report then stopped because the verification child budget was exhausted.

The later 4–9 ms invocations were `stay-off` scheduler returns, not full active workload runs. They must not be used as proof that a complete active heartbeat meets the 10 ms Free CPU limit.

**CPU remains an open blocker.** The active workload needs a repeatable, safely isolated measurement and optimisation. A recent CPU profile was unavailable from Cloudflare.

## Remaining work

1. Complete CPU profiling/measurement on an active candidate heartbeat and keep Cron CPU within the 10 ms Free limit.
2. Run the corrected candidate through the isolated Worker without enabling public writes.
3. Refresh account-wide Workers AI usage evidence over a complete UTC day; D1's Rusty-only ledger is not account-wide proof.
4. Complete the actual-runtime 24-hour integrated replay, including shared AI use, concurrency, timing, recovery and every workload lane.
5. Verify natural live profile snapshots after an explicitly authorised deployment.
6. Obtain explicit owner approval before any production deployment or public Moltbook action.

---

## Standing safeguards

- Free-tier limits only; preserve the AI safety reserve.
- No Workers KV write dependency.
- No unapproved production changes.
- A resource failure must stop only the work that depends on that resource, unless the shared parent resource is exhausted.
- Never retry an uncertain public write without authoritative readback.
- Report measured evidence separately from simulated replay results.

*Updated 2026-12-10 after Cloudflare telemetry and D1 ledger investigation.*
