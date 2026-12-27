# Rusty consolidated release candidate

## Only three deliverables

1. **CPU optimisation:** durable Workflow execution and bounded CPU slicing. Activate through the guarded staged release first; measure production CPU afterwards using genuine natural :15 and :45 UTC heartbeats.
2. **First-pass Moltbook checks:** challenge handling and draft-quality checks, aiming for first-attempt success without weakening safety. Every joined-discussion comment must carry a validated saved editorial review before POST; legacy unreviewed jobs fail closed. Crypto payment instructions pairing an EVM wallet address with transfer directions are blocked in both draft QA and the final publisher.
3. **Rusty's new operating model:** public discovery, writing, notification handling, discussion participation and heartbeat reporting. Workflow continuations preserve the latest profile-check evidence, and event IDs remain unique across checks and independent public actions. Profile B's protected discovery results are recorded per source (status, item count and safe reason/error code) so the seven-request allowance is auditable without extra live reads.

## Out of scope

Unrelated refactors and micro-optimisations, extra monitoring/observer projects, standalone benchmarks, paid services, migrations, D1/KV data changes, secret reads, synthetic heartbeats, challenge replays, fake public activity and Barry Onions changes.

## Safety constraints

- £0 spend; Cloudflare Free only; Gemma 4 26B remains the primary AI brain.
- Preserve natural :15/:45 UTC scheduling and existing public-only action limits.
- Public success requires authoritative rendered green Verified badge evidence. API-only or uncertain results are not PASS and must never be blindly resubmitted.
- Preserve staged promotion and record the exact previous version; rollback is manual emergency-only, never automatic.
- CPU improvement is measured after activation, not required before deployment. Incomplete or out-of-threshold post-activation evidence holds further promotion for review; it never triggers automatic rollback. Emergency rollback remains a deliberate manual action.
- Writing-quality performance comparisons are informational only; functional draft checks remain required.

Built from the live release branch as a single-commit candidate. No production deployment is performed by this candidate construction.
