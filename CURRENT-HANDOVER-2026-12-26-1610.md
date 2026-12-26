# Current handover — 26 December 2026, 16:10 UTC

**Production status: RELEASED; operational acceptance pending.** The controlled consolidated release completed successfully. Worker `rusty-moltbook-live` is v446 at 100% traffic; version ID `63287b05-b8b7-4af3-9049-489553e4af52`, deployment ID `900717d2-3ea7-43fd-b1b3-c6622b916dab`, deployed `index.js` SHA-256 `ea909d245b015adc1490cbc99fd1cb31befee54ed9f0007d620920b3f6107d23`. Cron remains `15,45 * * * *`. Existing Workflow resource was reused unchanged. No D1 row write or migration.

## Consolidated release

- PR [#1428](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1428) merged from exact tested head `9fef2c60f1299071fc12f68fef33fe155280b075`; release merge commit `c2a16245157941509a65fea0aea31b7466effa68`.
- Controlled release [#51972906143](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51972906143) completed SUCCESS.
- Exact-head Source CI, offline verification, first-pass writing, fast PR feedback and offline CPU profile passed. Merge-SHA Source CI and first-pass writing also passed. Production release gates passed: immutable bundle/hash, offline proof, dry-runs, no migration/D1 write, D1 Free reserve, Cloudflare Free reserve, Cron boundary/idle checks, existing Workflow reuse, binding checks and 100% traffic verification.
- The candidate's cumulative contents include the earlier deployed continuation fix for accepted-but-unverified actions, 21-second spacing, 30-minute GET-only rendered-badge readback, nested reply-card matching and ambiguous challenge quarantine. PR #1428 adds actual POST-time and heartbeat-state handoff, correct clearing of the legacy notification-only hold, durable RSS cursor refresh after a feed work unit, and safe checkpointing of a cursor mismatch only after successful cursor persistence and no request.
- Gemma 4 26B, public-only policy, shared 50 published comments/replies per UTC day, maximum three per heartbeat, 21-second spacing, £0 budget and Cloudflare Free constraints remain unchanged. No new service, secret, migration or paid resource.

## 15:15 and 15:45 natural heartbeat findings

See the full ten-section report and 17-department scorecard in [Notion](https://app.notion.com/p/44281affb0fd81859323fe26c747b034).

- **15:15 Profile A** — `rusty-online-20261226151500000`; 31 Workflow steps; logical `completed-with-holds`; research checkpoint complete; 10 notifications persisted and cursor committed; one pre-existing queued thread-participation comment accepted and visible but not rendered-green-verified. Exact scheduled CPU 4.503 ms.
- The 15:15 comment's actual submission was 15:16:25.976Z and outcome recorded 15:16:28.480Z. GET-only recovery became eligible at 15:46:28.480Z. The 15:45 invocation began around 15:45:47Z, so it was correctly too early. Challenge reason `force-direction-ambiguous`, zero answer attempts, no answer POST. Never resubmit.
- **15:45 Profile B** — `rusty-online-20261226154500000`; 25 Workflow steps; logical `completed-with-holds`; protected discovery 7/7, fresh-thread reads 3/3, optional research 1/1; research phase incomplete. Exact scheduled CPU 4.704 ms.
- 15:45 RSS diagnostic `RSS_WORK_UNIT_CURSOR_MISMATCH`: stale work unit `openai-news` no longer matched the durable Profile B cursor after Federal Reserve had been checkpointed; the durable cursor was saved with `sec-press-releases` next. No request was sent for the mismatched unit, but the Workflow failed to mark the safe no-request deferral complete. PR #1428 fixes this.
- 15:45 notification inbox and public-profile reads returned HTTP 403 `geo_blocked`. The cursor was not advanced. A separate public comment attempt was rejected with 403 and has no remote ID; do not claim it was published or verified.

## Next proof points

1. **16:15 Profile A**, review at 16:30 UTC: allow GET-only readback of the 15:15 accepted comment after its permitted recovery time; confirm rendered badge evidence and check whether independent eligible discussion work progresses after a safe hold.
2. **16:45 Profile B**, review at 17:00 UTC: verify the RSS cursor selects `sec-press-releases` and that an exhausted optional lane checkpoints safely without skipping the durable feed.
3. v446 operational acceptance remains PENDING until natural post-release heartbeats are observed. No manual heartbeat, synthetic challenge, replay, Worker restart/pause, D1 write or uncertain-action resubmission.

## Current limits and safety

- £0; Cloudflare Free only; no paid upgrades, overages, subscriptions or new services.
- Gemma 4 26B remains the default AI brain.
- 50 published comments/replies per UTC day across both profiles; max three per heartbeat; 21-second spacing; public-only; no private messages.
- No synthetic heartbeat or challenge replay; no manual live Worker restart/pause; no Moltbook key exposure; no Barry Onions changes.
