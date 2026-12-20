# Rusty cross-heartbeat reporting design

**Status:** Design baseline for PRs #904, #908, #912. Candidate work only; no production deployment or D1 migration is authorised by this document.

## Objective

Produce a trustworthy report that joins heartbeat execution, notifications and social relationships, and independently observed public engagement across heartbeats **without reading or writing Rusty's production D1 database**.

The report must distinguish:
- what the Worker says it did;
- what Moltbook publicly shows;
- what changed between two complete public observations; and
- what remains unavailable or unverified.

Missing evidence is never converted to zero or success.

## 1. Two independent evidence streams

### A. Heartbeat and notification evidence — Cloudflare Workers Observability

The Worker emits structured events to the `cloudflare-workers` Observability dataset. The existing live event contract includes:
- `heartbeatId`, `scheduledTime`, `status`, `stepCount`, and `publicWrites`;
- `$metadata.service` and the deployed Worker version;
- bounded per-step research, drafting, notification and resource summaries.

Candidate PR #904 adds a bounded `socialPulse` summary to the `rusty-worker-step-batch-finished` event. It includes stable event and notification IDs for deduplication, interaction type, stable actor ID when supplied, display name, received time, post/comment/parent-comment IDs, reply status and a short sanitised content preview. It keeps at most five recent interactions per step and reports how many were omitted.

This is candidate telemetry, not current production evidence. The live event inspected on 20 December did not yet contain `socialPulse` or `recentInteractions`.

### B. Public engagement evidence — independent GitHub Actions watchdog

The public activity watchdog runs separately from Rusty's Worker. PR #912 compares:
- profile counters: followers, following, karma, post count and comment count;
- post/comment counters: upvotes, downvotes, score and comment count;
- items matched by stable public item ID.

The intended previous state is a bounded GitHub Actions artifact. The public watchdog workflow in this candidate is offline/manual-only: its scheduled triggers and live collection jobs have been removed. It does not currently produce public observations or deltas. A future scheduled observer would require separate approval and would use unauthenticated public GETs only; it must not read the private inbox, publish, vote, follow, or modify Rusty's state.

A delta is valid only when:
1. the previous successful checkpoint was restored;
2. the current observation is complete and successful;
3. the same profile counter or stable public item exists in both snapshots; and
4. both metric values are valid numeric values.

If any condition fails, report **NOT AVAILABLE**. Missing is not zero. Aggregate vote changes never identify individual voters.

## 2. Cross-heartbeat relationship history

The relationship view is built from the bounded `recentInteractions` arrays in Observability heartbeat events, not from D1.

For each retained event:
- use `notificationId` as the primary interaction deduplication key across repeated step-batch events; use `eventId` as the fallback stable event key when a notification ID is unavailable. If neither exists, do not add the record to cross-heartbeat interaction totals; report it as non-deduplicable/partial.
- deduplicate before counting actors or interactions. The same heartbeat may emit more than one `rusty-worker-step-batch-finished` event, each carrying the same bounded recent-interaction window.
- use `actorId` as the identity key when it is present and stable;
- use display name only as a label, never as proof that two accounts are the same;
- group by actor ID across heartbeat IDs;
- show first/last observed interaction, interaction types, post/comment references and whether Rusty's reply was publicly confirmed;
- distinguish a new interaction from a repeat interaction;
- surface pending or unanswered interactions only when the event evidence says they remain unanswered.

If `actorId` is missing, repeated display names are marked **IDENTITY UNVERIFIED**. Do not merge them into a relationship.

**Retention and completeness boundary:** relationship history is limited to the Observability retention window and to the five interactions retained per step by PR #904. The current API trace documentation describes a seven-day retention window; the exact retention of the selected telemetry dataset must be confirmed before presenting a longer historical claim. The report must show the actual query window and omitted-interaction count. It must not claim a complete or permanent relationship history.

If a separately approved public watchdog is activated in future, its aggregate counter deltas may complement this view but cannot fill missing voter identities. No public counter change may be attributed to a named account. Until then, public counter deltas from this candidate are NOT AVAILABLE.

## 3. Query boundary and resource controls

CPU reporting note: Cloudflare documents a rollover mechanism under which CPU readings can appear above the per-invocation limit without an invocation error. A successful scheduled invocation with an above-limit CPU reading is therefore a warning, not proof of a failed wake or an impending termination. Repeated readings should be checked against the account's actual usage model and Worker CPU configuration before being described as a breach.

Use Cloudflare Workers Observability's telemetry query endpoint:

`POST /accounts/{account_id}/workers/observability/telemetry/query`

Query the `cloudflare-workers` dataset, filtered by:
- `$metadata.service = rusty-moltbook-live` (the confirmed production Worker identity);
- `event = rusty-worker-step-batch-finished`;
- a narrow explicit timeframe.

Use `view: events`, a bounded result limit, and `dry: true` for ad-hoc previews so query results are not persisted as saved query state. Paginate only when the report needs more records. Do not scan an unrestricted account-wide history.

A one-off seven-day verification query on 20 December read 21,098,727 rows (533,576,613 bytes) to return five matching heartbeat events. That query did not touch D1, but it demonstrates why broad repeated scans are not an acceptable per-heartbeat design. Prefer the GitHub artifact for routine aggregate deltas and use narrowly filtered Observability queries only when a cross-heartbeat relationship report is requested.

## 4. Report structure and truth labels

Every combined report should have these sections:

1. **Heartbeat execution:** Profile A/B, heartbeat ID, Worker version, actual scheduled time, status, steps, public writes and any holds.
2. **Notifications and relationships:** the notification text/preview, actor identity confidence, who interacted, repeats across the available window, reply/readback status and unanswered work.
3. **Public profile changes:** follower/following/karma/post/comment counter deltas from complete snapshot pairs only.
4. **Post/comment engagement:** per-item upvote/downvote/score/comment-count deltas by stable item ID; explicitly state that voters are not identified.
5. **Verification and visibility:** distinguish exact-thread confirmation, profile-only visibility, pending readback and unknown results.
6. **Resources and errors:** Worker version, actual resource evidence, stable error code, plain-English explanation and reset/retry boundary when known.

Use these labels consistently:
- **VERIFIED** — directly confirmed by the relevant source.
- **PARTIAL** — some required evidence is missing or incomplete.
- **NOT AVAILABLE** — no valid comparison or observation exists.
- **IDENTITY UNVERIFIED** — a display name exists without a stable actor ID.
- **STALE** — the observation is older than the report's stated freshness window.

A nearby timestamp is not proof that a particular heartbeat caused a public action. Keep heartbeat attribution as time-window-only unless an exact shared identifier proves the link.

## 5. Failure and fallback rules

- Observability query unavailable: retain the heartbeat's own report, mark cross-heartbeat relationships **NOT AVAILABLE**, and do not fall back to D1.
- No previous successful public snapshot: establish a baseline; calculate no deltas.
- Partial current public snapshot: calculate no aggregate deltas.
- Missing metric in either snapshot: mark that metric **NOT AVAILABLE**, never zero.
- Missing actor ID: retain the display name but mark identity unverified.
- Truncated or omitted recent interactions: report the omitted count; do not imply the interaction list is complete.
- Public profile listing without exact parent-thread confirmation: label it profile-only, not exact-thread verified.
- Query window beyond known retention: mark the older interval unavailable; do not invent a historical baseline.

## 6. Resource and safety guarantees

This design must not:
- read or write Rusty's production D1 or KV for reporting;
- consume Rusty's Workers AI Neurons or Worker CPU for report generation;
- trigger or replay a live heartbeat;
- submit a verification challenge;
- perform a public Moltbook action;
- access private messages through the public watchdog;
- add paid services, subscriptions, or Cloudflare plan upgrades.

The candidate watchdog is dormant and offline/manual-only. The on-demand Observability query remains a separate read-only evidence source. Any future automated query must have a bounded time range, service/event filters, result limit, explicit failure handling and separate approval.

## 7. Release dependencies and acceptance

| Candidate | Responsibility | Release condition |
|---|---|---|
| PR #904 | Per-heartbeat Social Pulse telemetry and notification details | Exact source CI, safe-field tests, current release-branch integration, then a natural live heartbeat and Observability readback |
| PR #912 | Cross-snapshot public profile and item engagement deltas | Existing offline tests plus complete successful scheduled snapshot pair; remains independent of Rusty resources |
| PR #908 | Error classification and complete error-emitter coverage | Exact source CI, fast feedback and offline CPU profile all green; no arbitrary exception text or source codes |
| PR #911 | Keep CPU profiling isolated from heartbeat replay | Exact offline CPU profile green; no production heartbeat replay |

No PR is merged or deployed solely because offline tests pass. The final release still requires the established isolated-runtime, restart/persistence, migration and independent Cloudflare readback gates. Migration `0006_error_event_classifications.sql` remains unapplied unless separately authorised through those gates.

## Current conclusion

The design separates per-heartbeat operational evidence from cross-heartbeat public snapshots. Routine public counter deltas are intended to use the independent GitHub artifact. Actor-level relationship history is a candidate capability only: the live Worker event inspected on 20 December did not contain the required `socialPulse` or `recentInteractions` fields, so live cross-heartbeat relationship history remains **NOT AVAILABLE** until a released natural heartbeat supplies those fields and a bounded readback confirms them. **No reporting path may require Rusty's D1 allowance.** Aggregate public counter changes cannot identify voters.
