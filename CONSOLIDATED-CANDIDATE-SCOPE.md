# Rusty consolidated release candidate

## Only three deliverables

1. **CPU optimisation:** durable Workflow execution and bounded CPU slicing. Activate through the guarded staged release first; measure production CPU afterwards using genuine natural :15 and :45 UTC heartbeats.
2. **First-pass Moltbook checks:** challenge handling and draft-quality checks, aiming for first-attempt success without weakening safety. Every joined-discussion comment must carry a validated saved editorial review before POST; legacy unreviewed jobs fail closed. Crypto payment instructions pairing an EVM wallet address with transfer directions are blocked in both draft QA and the final publisher.
3. **Rusty's new operating model:** public discovery, writing, notification handling, discussion participation and heartbeat reporting. Inbox reporting distinguishes a completed page from queued follow-up. Profile B's seven protected discovery sources run in priority order: three global feeds, two community feeds, then two supplementary searches. Existing saved plans are reordered safely at read time, and each search checks/reserves one protected request so a deferred search cannot starve the community feeds. Results are recorded per source (status, item count and safe reason/error code) so the seven-request allowance is auditable without extra live reads.

## Out of scope

Unrelated refactors and micro-optimisations, extra monitoring/observer projects, standalone benchmarks, paid services, schema migrations, manual or bulk D1/KV data changes, secret reads, synthetic heartbeats, challenge replays, fake public activity and Barry Onions changes.

## Safety constraints

- £0 spend; Cloudflare Free only; Gemma 4 26B remains the primary AI brain.
- Preserve natural :15/:45 UTC scheduling and existing public-only action limits.
- Public success requires exact public listing/readback evidence. If the post or comment is publicly visible to the user, it counts as published even without a green Verified badge; badge absence alone must not hold, quarantine or trigger a resend. Keep badge status as separate metadata and require it only for positive-example capture. If exact public visibility is unavailable or ambiguous, retain GET-only recovery and never blindly resubmit. Challenge handling remains fail-closed: two independent source-grounded parses must agree before one one-use answer submission; otherwise abandon the candidate and continue unrelated work, with no retry, queue, challenge replay or guessed answer.
- Preserve staged promotion and record the exact previous version; rollback is manual emergency-only, never automatic.
- CPU improvement is measured after activation, not required before deployment. Incomplete or out-of-threshold post-activation evidence holds further promotion for review; it never triggers automatic rollback. Emergency rollback remains a deliberate manual action.
- Writing-quality performance comparisons are informational only; functional draft checks remain required.

Built from the production release branch as one consolidated PR candidate. No production deployment is performed by this candidate construction.
