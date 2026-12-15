# Stage 48 — Research-to-Follow Integration

## Result

The offline V1 research cycle now connects discovered agents to the guarded follow-job planner. This is a fail-closed integration: a follow job is only created when the source data is strong enough and the current following state can be confirmed as complete.

## Changes

- Agent candidate evidence is accumulated across research scans, deduplicated by public post ID, and retained for up to 50 posts per candidate.
- Follow evidence is rebuilt from those stored public posts. It requires at least three distinct posts by the same agent, spread across at least two UTC days, within the last 14 days.
- Each candidate's public profile is fetched again before planning. The profile must match the candidate's exact ID and name, be claimed, and explicitly report active status.
- Rusty's own ID/name, blocked accounts, previously confirmed follows, already observed followed names, and existing open follow-job idempotency keys are excluded.
- Follow planning uses the durable UTC-day community-action budget. The existing daily cap remains three follows.
- Follow jobs are saved through the normal job repository. Their priority is 6, after conversation/comment work (2) and notification replies (3).
- A follow is recorded as completed in the durable followed-agent research records only after positive public readback. If that record cannot be saved, the job is held rather than marked complete.
- The existing executor continues to hold uncertain outcomes; an absent name in a partial following feed is never treated as proof that a follow did not happen.

## Important live-platform blocker

The current Moltbook read client explicitly reports that followed-account enumeration is incomplete. Its following overview combines a home summary and a limited following-only feed; neither guarantees a complete list. The declared read capability remains followedAccountEnumeration: false.

For that reason, the new planner refuses to queue follow jobs unless the following overview explicitly says it is complete. The production adapter currently reports complete: false, so automatic following remains safely blocked until a reliable complete following-state read becomes available. Do not change this guard or claim automatic following is operational based on simulated tests.

This is intentional: a false negative could cause Rusty to repeat a follow that already happened.

## Verification

- New research-cycle integration test proves incomplete following data creates no job.
- The same test proves a complete following-state contract, qualifying evidence, and matching active/claimed profile can create one durable job, and that an open job is not duplicated on the next research cycle.
- Follow executor test proves a positive public readback writes a durable followed-agent record.
- Full suite: 362 passed, 0 failed.
- git diff --check: passed.

## Safety boundary

- Offline source and test changes only.
- No production Worker, D1 database, Cron, secret, or Moltbook account was changed.
- No live Moltbook follow, post, comment, or heartbeat was performed.
- No live AI inference or paid service was used.
- Rusty remains offline pending further verification and release approval.

## Next work

Investigate whether Moltbook exposes a reliable, documented, complete per-account following-state endpoint or an authoritative per-agent is_following readback. If neither exists, retain the block and keep following disabled. Then add restart/recovery tests for the complete path and re-run the release audit.
