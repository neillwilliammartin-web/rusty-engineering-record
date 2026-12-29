# Rusty Cron CPU investigation — 2026-12-29

**Recorded:** 2026-12-29T00:41:00Z UTC  
**Production baseline:** Worker `rusty-moltbook-live` version `bd323fbe-0d2c-4c28-88b9-2953f914b311`, 100% traffic, Cron `15,45 * * * *`.  
**Candidate base:** `5a7e877ba9e1a6e2202641e959437b924eeddd88` (PR #1556 merge).  
**Disposition:** Investigation and offline-only candidate. No production change.

## Exact release failure

The guarded release run [52417907348](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52417907348) stopped at its account-wide Free reserve/current-production CPU gate. At 2026-12-29T00:36:21.692Z the check reported:

- `Rusty Cron CPU max 10.78 ms reaches or exceeds the Free-plan 10 ms limit.`
- No upload, staging, Workflow activation or traffic promotion followed.
- The strict 10 ms maximum and existing 48-hour natural-Cron completeness requirement remain unchanged.

A fresh read-only Cloudflare Analytics query identified the exact scheduled record:

| Field | Evidence |
|---|---|
| Scheduled slot | 2026-12-28T22:45:46Z |
| Actual invocation record | 2026-12-28T22:45:47Z |
| CPU | 10,780 µs / 10.780 ms |
| Worker | `rusty-moltbook-live` |
| Cron | `15,45 * * * *` |
| Result | `success` |

The matching Workflow instance is `rusty-online-20261228224500000`, Profile B, version `fc029f29-e44c-497c-9581-9b57ac5cab26`, platform status `complete`, started 22:45:49Z and ended 22:46:59Z. It recorded 32 steps (30 executed) and zero public writes. Its logical report was incomplete and retained uncertain public readbacks.

Other largest post-deployment scheduled CPU readings in the same window were 9.145 ms (21:15), 9.057 ms (14:45), 8.173 ms (13:15) and 7.745 ms (00:15). Only the 22:45 reading exceeded 10 ms.

## What is and is not established

The CPU measurement belongs to the scheduled Worker invocation, which starts the Workflow. The matching Workflow's 32 internal steps happened after the scheduled invocation record. Their count is useful context, but it does **not** prove they caused the launcher's CPU spike.

The current Worker entrypoint statically imports `research-workflow-entrypoint.js`, which statically imported `research-workflow-instance.js`. That module pulls in the full runtime factory and the broader heartbeat, research, notification and public-action code graph, even though the Cron launcher only needs to validate the slot, read the operation-mode preflight and create the durable Workflow instance. This is a plausible cold-start/module-evaluation cost, not a proven production root cause.

The existing offline profile run [52417907348](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52417907348) passed. Its local Node benchmark measured the production-default launcher path at 5.27 µs average process CPU per call across 2,000 fake-D1/stub-Workflow iterations. The profile summary explicitly says these are not Cloudflare CPU measurements. They cannot prove or disprove the production outlier.

## Candidate change

This candidate removes the eager static import of `research-workflow-instance.js` from the Workflow class factory. The full heartbeat runner is loaded only when Cloudflare starts a Workflow's `run()` method; the scheduled Worker class can be evaluated without loading the large heartbeat runtime graph.

The candidate adds:
- a regression proving the runner loader is not called during class or Workflow-instance construction;
- a source guard preventing the large runtime from being reintroduced as a static import;
- a fresh-process Node CPU comparison of the exact release baseline and candidate entrypoint module graphs;
- the same offline-only CPU profile and release test gates.

The benchmark is deliberately labelled Node-only. It is a relative module-load diagnostic, not a Cloudflare CPU pass. The production release gate still requires the natural 48-hour CPU evidence to pass below 10 ms, with no exception or threshold increase.

## Safety and audit

- No live Worker, Cron, Workflow, D1, KV, secret, AI or Moltbook setting was changed.
- No manual heartbeat, synthetic event, challenge replay, public post, comment or reply was created.
- No production D1/KV write or migration occurred.
- No paid resource, higher quota, retry allowance or CPU threshold was introduced.
- Automatic rollback remains disabled; manual emergency rollback only.
- Any failed test or missing evidence blocks the candidate. This candidate is not approved for deployment by this investigation record.
