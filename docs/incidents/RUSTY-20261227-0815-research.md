# Profile A research continuation investigation — 2026-12-27T08:33:06Z

## Evidence reviewed

- Read the current v471 handover and operator handbook, the 06:45/07:15 incident review, PR #1460 production source, the active research Workflow coordinator and selector, discussion-candidate retry policy, and coordinator/Workflow regression tests.
- GET-only Cloudflare Workflow inspection of natural instances `rusty-online-20261227071500000` and `rusty-online-20261227081500000`.
- No D1 query, KV read/write, public Moltbook request, manual heartbeat, synthetic interaction, challenge replay, or production mutation was performed.

## Confirmed source behaviour

1. `runResearchWorkflowLoop` stops after a research unit returns anything other than `completed`. This deliberately prevents repeated same-heartbeat attempts.
2. An incomplete unit remains in the current Workflow envelope with its consumed request budget. The coordinator tests explicitly cover this behaviour.
3. A later natural heartbeat creates a fresh envelope and reselects eligible records from the research repository. Candidate ordering is by score, then first-discovered/created time, with age, terminal-skip and next-attempt filters.
4. A discussion-candidate unit is marked completed only when at least one candidate was queued, intentionally skipped, or expired. If none of those counters advances, the unit remains incomplete.
5. Profile A's public-action continuation can release an unfinished research pointer with reason `public-action-after-research`. This is a deliberate lane-priority mechanism, not proof that a candidate was lost.

## Exact natural-run evidence

- 07:15 candidate: `discussion-candidate:2dc261ed-56ee-4250-b6cc-513f64201719`.
- 08:15 candidate: `discussion-candidate:a265aaf7-aace-4d68-876a-1873d9a15060`.
- Both runs report research status `incomplete`, one research step, and no research phase checkpoint.
- Candidate IDs differ. This alone does **not** prove a lost checkpoint: each new natural heartbeat reselects from eligible D1 candidate records and may legitimately select a different higher-ranked record.
- 08:15 diagnostics report zero initial comment draft failures and zero first-pass accepted comments for the research unit. The step's full diagnostic output is truncated by the Workflow API response, so the exact reason for its incomplete state (for example, record-not-found, not-ready, or a later processing exception) is not established from current evidence.
- 08:15 notification draft job is `notification-reply:87d14a8b-f060-4477-b677-20027f3031e6`. Separate public-action preparation job `notification-reply:3f1e19a6-31e4-4e06-a34e-f9669a30fa55` was held for insufficient immediate readback reserve; no public write.

## Decision at 2026-12-27T08:33:06Z

**No code patch or release.** Current evidence proves the intentional stop/defer behaviour but does not identify a defect in persistence or candidate selection. Do not weaken research priority, candidate eligibility, public-action readback reserve, or same-heartbeat retry protection.

Next proof: inspect the natural 08:45 Profile B run at/after 09:00 UTC, then 09:15 Profile A at/after 09:30 UTC. For Profile A, capture any safe compact research warning/candidate disposition available from the natural Workflow output. If the issue persists, pursue a low-cost, GET-only way to identify the exact selected record state before considering a patch.

## Safety and production state

Worker v471 remains at 100% traffic; no new deployment. £0 / Cloudflare Free / Gemma 4 26B / public-only policy unchanged. No D1/KV mutation, public write, synthetic heartbeat, challenge replay, restart/pause, or rollback.

**Housekeeping:** Notion remains source of truth. Canva 08:15 dashboard copy is still not visually verified or committed. Recycle-bin register unchanged; no eligible obsolete/superseded/duplicate item identified.
