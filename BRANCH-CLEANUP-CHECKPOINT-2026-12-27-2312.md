# Branch cleanup checkpoint — 2026-12-27T23:12:00.000Z UTC

## fix/ family, batch 15 — Moltbook transport/auth, CPU profiling and notification budgets (10 branches)

- Ten branches screened; all ten source/archive comparisons are identical.
- PRs: #499 merged, #198 merged, #335 closed-unmerged, #336 closed-unmerged, #1491 closed-unmerged, #911 merged, #377 closed-unmerged, #735 merged, #742 closed-unmerged. The older no-suffix transport diagnostics branch also has an exact archive but is a separate historical ref.
- Important tails: `fix/moltbook-readback-transport-diagnostics-20261216b` is four commits ahead of merged PR #499 head; `fix/moltbook-token-redaction-20261213` is nine commits ahead of merged PR #198 head. Both current tips have exact archive snapshots; preserve unique tails.
- Preserve closed-unmerged auth variants #335/#336, narrow targeted CPU alternative #1491, D1 guard #377 and notification snapshot forwarding #742. #742's current tip is three commits beyond the merged baseline. Historical CPU profiling branch #911 explicitly disables heartbeat replay; do not introduce synthetic heartbeats or replay.
- Notification budget preflight #735 merged. No credentials were exposed or changed. No new archive refs, no original-ref changes/deletions/rewrites, and no production, Cloudflare, D1/KV, Worker, Workflow or public Moltbook activity.
