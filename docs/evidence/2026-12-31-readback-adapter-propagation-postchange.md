 # Readback adapter propagation — post-change audit

Recorded: 2026-12-31T04:45Z UTC
Branch: fix/rusty-readback-budget-propagation-20261231

- Community-action readback now rethrows hard Worker subrequest-budget errors only when recovery=true; ordinary transport failures still return bounded unavailable evidence.
- Heartbeat-platform readPublic now does the same for GET-only recovery.
- The heartbeat engine can therefore see the exact WORKER_SUBREQUEST_BUDGET_EXHAUSTED / notSent:true signal, set readbackPerformed=false, and preserve the existing held/deferred outcome without an extra lane charge.
- Added regressions for both adapters. No public POST, additional retry, extra GET, quota increase or lane-limit change.
- The readback-recovery limit remains exactly 8. No allowlist exception added.
- Repository-only; no production API call, D1 operation, Workflow dispatch, Worker deployment, heartbeat or public Moltbook action.
