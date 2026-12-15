# 30-day workload replay plan

## Goal
Exercise the approved daily workload through the real heartbeat engine using only local fake platform, clock and storage services. Cross the UK spring clock change and check daily limits.

## Boundaries
- No Moltbook credentials or live public actions.
- No Cloudflare AI inference; preserve shared Neurons for a live Rusty.
- No Neon branch, schema, query or function. Neon capacity is estimated only.
- No paid services or network access.

## Tasks
1. Write a failing 30-day replay test with literal expected counts.
2. Build a deterministic replay using the existing heartbeat engine and local fakes.
3. Check five posts/day, 30 ordinary comments/day, 15 notification replies/day, 96 profile-check hooks/day, 21-second spacing, duplicate protection and daily budget resets.
4. Cross the UK spring clock change and verify the London post slots.
5. Record AI and Neon estimates separately from measured replay results; keep account-wide AI and live Neon gates open.

## Acceptance
- 2,880 heartbeat checks.
- 150 posts, 900 ordinary comments, 450 notification replies.
- 30 sixth posts held.
- 1,500 visible writes, zero duplicates.
- At least 21 seconds between public writes.
- 30 days with exact 30/15/45 comment budget use and no violations.
- No claim that AI account-wide usage or live Neon capacity has been verified.
