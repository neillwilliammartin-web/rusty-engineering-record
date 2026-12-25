## 2026-12-25T01:08:33Z — original four-part remediation scope confirmed in production

The original four defects from the 16:15–23:17 UTC audit are all fixed in current production v397. The work was delivered in guarded stages (not one atomic deployment), with later natural-heartbeat evidence producing additional reporting/continuation follow-ups:

- Settled reservation recovery idempotency: PR #1313; historical error fingerprints #1317.
- Accepted/non-retryable remote-ID action isolation so unrelated eligible work can continue safely: PR #1324.
- Workflow/report aggregation and redacted failure reports: PR #1313/#1327; strict unexpired-lease failure-report guard: PR #1330.
- Safe bounded continuation after accepted readback without retry/public write: PR #1335 and actual readback-result correction #1339.
- Later reporting completeness: discussion job IDs #1340; nested per-wake action/profile evidence #1342; readback-only recovery counted separately from new attempts #1343.

Exact 100%-traffic production sequence:
- v382 — 23:49:01.466322Z — source `0053de72e4d13eacec07b76e82058bc6181716a2`.
- v384 — 23:56:21.636993Z — source `b459d36fff09ece0d1b6bdc99673ca8852fcf51b`.
- v386 — 00:02:41.739756Z — source `f1a7519d893b11b1d4bc7ec8f1cede261a7d15e0`.
- v388 — 00:08:24.176345Z — source `39847f26beab81627f9909f0f88094e0bc4d85ee`.
- v390 — 00:18:47.770459Z — source `33ed666602014b45ac7b6487427b088b599cc480`.
- v392 — 00:28:30.655908Z — source `f6209637b2088cd9c5523940f01797babed12b2f`.
- v395 — 00:36:55.019644Z — source `b3a85284715ca819ea557a16d47ebdf9c5400aca`.
- v397 — 00:47:23.332798Z — source `38fa5d29a3351f3fb440b135c866fff47996a054`.

PR #1334 was superseded by #1335 and was not merged. All above fixes are in current v397; no part of the original four-fix scope remains pending. The latest remaining items are live v397 natural acceptance and RST-CPU-20261225-001, not an unshipped fix for those four defects.

---

# Rusty current handover — 2026-12-25 01:05:06 UTC

**State:** Production v397 is live at 100%; PR #1343 is merged and archived. First post-v397 natural acceptance is due at 01:15 UTC. No new runtime candidate is open.

## Live release

- Production branch `rusty-production-release-20261211`; exact release SHA `38fa5d29a3351f3fb440b135c866fff47996a054`.
- PR #1343 merged at 00:45:21Z from tested head `9b84c5b76978ff7de873b0e8024c30be13fcaf07`.
- Controlled release #51696312009 SUCCESS at 00:47:35Z; 36/36 release steps passed. Exact-SHA Source CI, fast feedback, first-pass writing regression, offline CPU profile (33 profiles), and stale-promotion guard passed.
- Worker `rusty-moltbook-live` v397, version `f072fa4c-f3d8-4409-8152-4e6d7c483c77`, deployment `d3f4302b-e445-47e3-903a-eb5655c76326`, 100% traffic; deployment created `00:47:23.332798Z`. Bundle SHA-256 `68cd89395415efde691707b68fe0469f75f3c96299307a4a4d325eff9b4d2e05`.
- Existing Cron remains `15,45 * * * *`; Workflow resource `rusty-research-workflow` (ID `1d58ffe8-1579-4833-a57d-19ac3c3337d8`) remains bound. No D1 migration/write, model, secret, limit, public-action or paid-service change. Gemma 4 26B remains the AI brain.
- PR #1343 corrects per-wake reporting: readback-only recovery of an earlier accepted public reply is no longer counted as a new public attempt; visibility/unverified evidence is retained and readback-only recovery has its own count. No public-action selector/retry/challenge/idempotency logic changed.
- Exact-SHA archive exists for source branch `fix/wake-readback-not-attempt-20261225`; original source ref retained. `RECYCLE-BIN.md` records the exact archive SHA. No open runtime PR at 00:49:53Z.

## Pre-v397 heartbeat evidence

### 00:15 UTC Profile A — `rusty-online-20261225001500000`

- Workflow infrastructure completed successfully, no Workflow error, 31 final steps. Logical result `completed-with-holds / FAIL`.
- Ten notifications persisted (9 replies, 1 follower); three notification replies pending; inbox cursor held; post queue more-pending.
- An older reply `notification-reply:72c6e30f-ba00-4803-8d08-b82e4f752c6e` was readback-only. Anonymous thread API showed visible, but rendered green Verified badge was not confirmed; profile listing/parent relation were not confirmed. Keep visible-unverified / uncertain / non-retryable; do not resubmit. The per-wake reporting misclassification was fixed by PR #1343.
- Research phase incomplete with a retained discussion candidate. No green Verified proof for the old item.

### 00:45 UTC Profile B — `rusty-online-20261225004500000`

- Workflow completed successfully (`success=true`), no Workflow error, 29 final steps (28 work steps before final summary). Logical result `completed-with-holds / FAIL`.
- Five notifications persisted (all replies); one comment work unit processed; one rejected notification reply held and not regenerated; page cursor held; post queue more-pending; zero public writes.
- Seven scheduled Profile B discovery sources and finalisation completed; protected fresh-thread reads 3/3 (11/11 protected research steps). Separate discovery request counter 4/7 and optional research lane 1/1 are different units; do not conflate them.
- RSS continuation was deferred because the protected subrequest lane had no request remaining. Exact read-only D1 lookup at 00:55:12Z confirmed `rusty_research_records.id='feed-scan-cursor:b'`: `status=active`, last scanned `bank-of-england-news`, next `federal-reserve-press`, `feedBudgetExhausted=true`. One row read, zero written. Resume at natural Profile B 01:45.
- AI usage 132.2876 measured Neurons / 18 calls; remaining 6,285.7124 against 6,418 working allowance; projected full-day 4,233.20. Caps not exhausted. Social Pulse identities/history NOT AVAILABLE.

Both heartbeats predate v397 and do not validate PR #1343.

## CPU history — corrected activation analysis

- Earlier Notion wording that v360 at 22:25Z on 23 Dec was the first Workflow-enabled promotion was wrong; it was a later release. An earlier 100%-traffic Worker version with a Workflow binding existed at 02:55Z, but Workflow creation was intermittent after that attempted cutover.
- The first **sustained, continuous Workflow-backed Cron period** is anchored to Worker v340, version `17fa3d7c-d283-4645-8590-79f2f7f45b63`, deployment `3eda45da-f639-4e2d-9c10-801c3589af3c`, 100% traffic at `2026-12-23T12:25:16.984113Z`, source `7e4a884b577397402570e1d6d7bf040f916741d9`. The first following natural Workflow instance started 12:45:52.032Z.
- Read-only Cloudflare GraphQL comparison for `2026-12-23T00:47:13Z`–`2026-12-25T00:47:13Z`: 96/96 expected Cron samples. Before the sustained cutover: 23 samples, 19 without Workflow instances; the no-Workflow group median was 633.312 ms, maximum 1,357.574 ms, all 19 over 100 ms. After the cutover: 73/73 slots had Workflow instances and successful status; median 4.912 ms, p95 10.622 ms, max 10.981 ms; 34/73 >=5 ms and 5/73 >=10 ms. All scheduled statuses successful; Cloudflare Worker analytics reported zero errors in the reviewed window.
- Cloudflare Free Cron CPU limit is 10 ms. Cloudflare documents that infrequent overshoots may be tolerated, but consistent overshoots are terminated. Five over-10 ms samples were successful and no CPU-limit error was recorded. The 5 ms p95 / 10 ms max remains Rusty's protected working target.
- The strict release script supports `RUSTY_WORKFLOW_ACTIVATED_AT`, but the release workflow currently leaves it blank. Do **not** set it yet: using the exact sustained boundary with the current strict 5/10 ms targets would fail the current 73-sample baseline and block a repair-forward release.
- Offline CPU artifact for the exact release SHA contains 33 isolated profiles; scheduled launcher profile top application function was `startScheduledWorkflow` at 1.1 ms; two other scheduled profiles sampled no application function. These profiles do not measure production Cloudflare CPU and do not establish a root cause.
- **RST-CPU-20261225-001 remains OPEN.** Capture the first post-v397 natural Cron sample at 01:15; inspect narrow scheduled CPU metrics only. Do not infer CPU from Workflow duration, repeat broad Observability scans, or change code without production-root-cause evidence.

## Other investigations

- **RST-HB-20261225-005 CLOSED — expected legacy projection.** D1 `heartbeat_state.lastRun` records lease-managed public-action completions, not every Workflow. At 00:52:01Z and 00:55:32Z, `activeRun=null`, `recoveryAlarm=null`, no active Workflow. Source at release SHA shows `completeHeartbeat()` updates the field only for the matching active lease; Profile B is independently evidenced by its Workflow instance/report. No D1 write or lease mutation.
- The filtered Observability query scanned 8,604,202 rows / 124,281,265 bytes and returned only two scheduled-start events, no CPU. Avoid repeating it.
- No public retries, challenge replays, synthetic heartbeats, manual trigger, restart/pause, production D1 write/migration, paid service, resource quota bypass or automatic rollback.

## Next natural acceptance

1. **01:15 Profile A / 01:30 review:** confirm exact serving v397, per-wake readback-only count, Workflow/report consistency, natural Cron CPU, and public rendered green Verified evidence for any new item.
2. **01:45 Profile B / 02:00 review:** confirm the saved `federal-reserve-press` feed cursor resumes; do not duplicate completed discovery sources.
3. Keep public caps and 21-second pacing unchanged; Gemma 4 26B; £0 / Cloudflare Free; public-only; green Verified required. Keep Social Pulse and unavailable metrics NOT AVAILABLE.

