# Branch cleanup checkpoint — 2026-12-27T23:02:00.000Z UTC

## fix/ family, batch 10 — exact CPU read, writing, lease and pacing (10 branches)

- Ten branches screened; all ten current source/archive comparisons are identical.
- PR associations: #1492 merged, #763 merged, #1329 merged, #271 merged, #1413 merged, #572 merged with earlier #569/#570/#571 closed-unmerged on the same branch, #1356 merged, #1143 merged, #929 closed-unmerged, #708 merged.
- #1329 source branch has two commits beyond the merged PR head and a separate exact current-tip archive (5efa8981); preserve that tail. #929 remains closed-unmerged comment-budget attribution evidence.
- #explicit-verified-post-reporting has no PR, exact archive and two commits beyond its common release base; preserve its unique reporting work. #572 is the merged GPT-OSS output-budget history; historical only and not permission to change Rusty's Gemma 4 26B default.
- #1143 is historical owner-approved fast-promotion workflow work; it does not override the current manual-only production release rule.
- All other branches are exact-snapshotted. No new archive refs, no original-ref changes/deletions/rewrites, and no production, Cloudflare, D1/KV, Worker, Workflow or public Moltbook activity.
