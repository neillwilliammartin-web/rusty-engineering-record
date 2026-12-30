# Candidate regression fixes — post-change evidence

**Recorded:** 2026-12-30T18:14:39.748Z UTC
**PR:** #1611
**Latest code-bearing head validated:** `ef596f2f3b225e338b802336a0e9b1c8264d9182`
**Scope:** offline candidate source, tests, guarded config and evidence only.

## Corrections completed

1. **D1 research upsert fixture:** canonicalised the injected clock and both `createdAt` values to the strict ISO form; the production validator and SQL binding order were left unchanged.
2. **Natural Worker schedule:** restored all Worker/Workflow/profile-selection/governor/persisted-slot/profile-pacing/watchdog/release/config rules to :15/:45 UTC. Profile A is :15; Profile B is :45. The separate account-wide D1 Insights poller remains :10/:40 UTC.
3. **Remaining schedule paths:** corrected the heartbeat scheduler's profile routing and slot-close checks, the heartbeat engine's research profile routing, and the Workflow's natural-minute mapping.
4. **D1 research read admission:** corrected the over-escaped control-character regex in the kind, lane and kind+lane read validators. Added tests for actual runtime kind `discussion-candidate`, lane `moltbook`, and actual NUL-containing invalid inputs. The default-deny boundary, SQL templates and binding limits remain strict.
5. **Test fixtures:** corrected Worker slot IDs and wake times while preserving :10/:40 poller snapshot timestamps.

## Exact-head validation

All five checks passed on the code-bearing head above:
- Source CI: PASS — run `52810366809`.
- Fast PR feedback: PASS — run `52810366862`.
- First-pass writing regression: PASS — run `52810366819`.
- Independent Cron wake watchdog: PASS — run `52810366728`.
- Offline CPU profile: PASS — run `52810366757`, artifact `18263849468`.

Source CI also completed its isolated Wrangler dry-run builds. No live deployment was performed.

## CPU evidence limitation

The offline profile artifact contains 46 isolated Node-test profiles and sampled CPU summaries. Its own summary states that the samples do not measure Cloudflare CPU time and do not prove the cause of production Cron overruns. Therefore the offline profile PASS is not evidence that production Cron/Workflow p95 or maximum CPU is below 10 ms. Production CPU acceptance remains unproven without permitted natural production evidence; no synthetic or manual heartbeat was used.

## Production boundary

No live Cloudflare API call, production D1 query or migration, Worker Cron change, Worker deployment, Workflow dispatch, account-usage poller dispatch, Moltbook write, challenge replay or public-activity experiment was performed. PR #1611 remains draft and unmerged.
