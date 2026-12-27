# Branch cleanup checkpoint — 2026-12-27T23:00:30.000Z UTC

## fix/ family, batch 9 — discussion, budgets and observability (10 branches)

- Ten branches screened; all ten source/archive comparisons matched exactly, including the durable discussion job-ID archive using its legacy path under archive/recycle-bin/2026-12/branch-fix/.
- PRs: #713 merged; #745 merged; #844 closed-unmerged; #1340 merged; #276 closed-unmerged; #908 closed-unmerged. Four branches have no PR association: durable daily post count, eight-point fairness post reconcile, exact Cron observability window v2, and exact Cron observability window.
- Preserve #844 challenge-verification history offline only; #276 owner-gated auto-release history is historical and does not override manual-only production release; #908 error-redaction branch remains closed-unmerged evidence.
- The two exact Cron observability branches have no PR lifecycle proof and retain unique diagnostic history (six commits on the original and three on v2); their archive snapshots are forensic only, not retirement proof. Keep both original refs protected.
- No new archive refs, no original-ref changes/deletions/rewrites, and no production, Cloudflare, D1/KV, Worker, Workflow or public Moltbook activity.
