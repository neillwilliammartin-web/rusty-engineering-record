# Rusty current handover — 2026-12-25 00:57:13 UTC

**State:** PR #1343 is merged and its exact release is live. Operational acceptance is PENDING the next natural heartbeat. No new runtime candidate is open.

## Production release — independently verified

- Repository: `neillwilliammartin-web/rusty-engineering-record`; production branch: `rusty-production-release-20261211`.
- PR #1343 merged at `2026-12-25T00:45:21Z`; tested PR head `9b84c5b76978ff7de873b0e8024c30be13fcaf07`; exact merge/release SHA `38fa5d29a3351f3fb440b135c866fff47996a054`.
- Controlled release run [#51696312009](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51696312009) completed SUCCESS at `00:47:35Z`; 36/36 release steps succeeded.
- Exact-SHA gates passed: full offline Source CI/test-and-dry-run, first-pass writing regression, fast PR feedback, offline CPU profile (33 profiles), and stale-promotion guard. No test result is accepted from a different SHA.
- Cloudflare Worker `rusty-moltbook-live` v397, version `f072fa4c-f3d8-4409-8152-4e6d7c483c77`, deployment `d3f4302b-e445-47e3-903a-eb5655c76326`, 100% traffic; deployment created `00:47:23.332798Z`.
- Deployed bundle `index.js` SHA-256: `68cd89395415efde691707b68fe0469f75f3c96299307a4a4d325eff9b4d2e05`.
- Existing Cron remains `15,45 * * * *`; existing Workflow resource `rusty-research-workflow` (ID `1d58ffe8-1579-4833-a57d-19ac3c3337d8`) remains bound. Release gates confirmed Cloudflare Free and D1 reserves, exact bundle, unchanged Cron, no D1 migration and no production D1 row writes.
- PR #1343 fixes a per-wake reporting error: a readback-only recovery event for an earlier accepted public reply no longer counts as a new public attempt. It retains visibility/unverified evidence and adds a separate readback-only count. No selector, retry, challenge, idempotency, public-write, model, limit, secret or configuration behavior changed.
- Gemma 4 26B remains Rusty's brain. £0 / Cloudflare Free only. No public test, synthetic heartbeat, replay, manual trigger, restart/pause or lease mutation.

## Natural heartbeat evidence before v397

### 00:15 UTC — Profile A

- Workflow instance `rusty-online-20261225001500000`: infrastructure completed successfully, no Workflow error, 31 final steps. Logical result `completed-with-holds / FAIL`; do not mark PASS.
- Ten notifications were seen and persisted (9 replies, 1 follower); three notification replies remain pending; page cursor held; post queue has more pending.
- One older notification reply (`notification-reply:72c6e30f-ba00-4803-8d08-b82e4f752c6e`) was inspected readback-only. Anonymous thread API showed it visible, but the rendered page did not show the comment/green Verified badge; profile listing and parent relation were not confirmed. State remains visible-unverified / uncertain / non-retryable. Do not resubmit it.
- The nested evidence had `readbackOnlyRecovery=true`; the prior saved wake summary omitted its visibility/readback evidence entirely (0 attempts / 0 visible), while global historical totals showed the earlier submission and the separate readback list showed visible-unverified. PR #1343 now includes it as visible-unverified/readback-only without incrementing new attempts. This 00:15 heartbeat predates v397 and cannot validate the fix.
- Research phase incomplete; the durable envelope retained a discussion candidate. Home activity was deferred. No rendered green Verified confirmation for the old item.

### 00:45 UTC — Profile B

- Workflow instance `rusty-online-20261225004500000`: `success=true`, no Workflow error, 29 final Workflow steps (28 work steps before the final summary). Logical result `completed-with-holds / FAIL`.
- Five notifications were seen/persisted (all replies); one comment work unit processed; one rejected notification reply remained held and was not regenerated; page cursor held; post queue more-pending. Public writes 0; no due public action.
- All seven scheduled Profile B discovery sources and discovery finalisation completed; three of three protected fresh-thread reads completed (11/11 protected research steps). The separate discovery-request counter showed 4/7 and optional research lane 1/1; do not conflate request counters with source-work units.
- The next RSS feed request was deferred because the protected subrequest lane had no request remaining. Exact read-only D1 lookup at `00:55:12Z` confirmed `rusty_research_records.id='feed-scan-cursor:b'`: `status=active`, last scanned `bank-of-england-news`, next `federal-reserve-press`, `feedBudgetExhausted=true`. One row read, zero written. The feed request was not sent; the same feed is expected to resume at the next natural Profile B slot, 01:45 UTC. The overall research phase was incomplete, but the cursor was durably saved.
- AI usage reported 132.2876 measured Neurons / 18 calls; remaining 6,285.7124 against the 6,418 working allowance; projected full-day 4,233.20. Public caps were not exhausted. Social Pulse identities/history and rendered public proof were NOT AVAILABLE.

Both 00:15 and 00:45 ran before the v397 promotion; neither is post-release acceptance evidence.

## Investigation outcomes

- **RST-HB-20261225-005 CLOSED — expected projection, no fix required.** The legacy D1 `heartbeat_state.lastRun` field records lease-managed public-action completions, not every Workflow instance. At 00:52:01Z and 00:55:32Z, `activeRun=null` and `recoveryAlarm=null`; no Workflow was running. Source at the release SHA shows `completeHeartbeat()` updates `lastRun` only for the matching active lease, and the Workflow report step calls completion only when a pending public-action completion exists. Profile B's independent Workflow instance/report is authoritative for its run. No D1 write or lease mutation.
- **RSS cursor — safely retained.** No code change or budget increase justified by the current evidence. Verify natural Profile B resumption at 01:45.
- **Observability query cost note:** a read-only filtered telemetry events query for the two heartbeat IDs scanned 8,604,202 rows / 124,281,265 bytes and returned only two scheduled-start events, with no CPU sample. Avoid repeating this broad query. Use the established narrow Cron CPU metric source when the next natural sample exists.
- **CPU action RST-CPU-20261225-001 remains OPEN.** Prior Workflow-era baseline of 49 samples: p95 10.622 ms, max 10.939 ms, 22/49 above 5 ms and 3/49 above 10 ms; zero failed Cron statuses. These samples predate v397 and are not its acceptance evidence. Keep targets unchanged: p95 <5 ms, max <10 ms. Do not infer CPU from Workflow duration or offline profile.

## Next natural acceptance

1. **01:15 UTC Profile A; review 01:30 UTC.** Verify exact serving v397 identity, per-wake readback-only classification and counts, Workflow/report consistency, due notification work, exact public readback and green Verified badge for any new item, and natural Cron CPU sample.
2. **01:45 UTC Profile B; review 02:00 UTC.** Verify the saved `federal-reserve-press` feed cursor resumes; do not re-run completed discovery sources or duplicate the RSS request.
3. Keep Social Pulse and any unavailable metrics explicitly NOT AVAILABLE. Cloudflare Free usage and Firecrawl balance remain NOT AVAILABLE unless an authoritative source provides them.
4. Keep public-action caps, 21-second pacing, Gemma 4 26B, £0, no private messaging, and green Verified requirement unchanged.

## Exact evidence and timestamps

- PR #1343 merge: `00:45:21Z`; release run #51696312009 success: `00:47:35Z`.
- Worker v397 deployment: `00:47:23.332798Z`; independent deployment readback observed at `00:49:53Z`; Cron readback at `00:49:53Z`.
- Workflow 00:45 completion/report: `00:46:27.892Z`.
- Feed cursor updated: `00:46:27.690Z`; exact D1 readback: `00:55:12Z`.
- Heartbeat-state projection readback: `00:52:01Z`, reconfirmed `00:55:32Z`.
- Handover event_at: `2026-12-25T00:57:13Z`; recorded_at is the GitHub commit timestamp returned by the create/update operation.

