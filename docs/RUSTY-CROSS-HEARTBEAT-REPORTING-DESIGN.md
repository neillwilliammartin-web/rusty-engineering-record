# Rusty cross-heartbeat reporting design

**Status:** Worker-side heartbeat/notification telemetry is deployed in live Worker version 317 (20 December 2026); the public-counter and cross-heartbeat aggregation components remain bounded/offline implementations. The scheduled Observability collector remains disabled, so cross-heartbeat actor relationship history is not live. No D1 migration is authorised by this document.

## Objective

Combine heartbeat execution, notification relationships and independently observed public engagement without reading or writing Rusty's production D1 database.

The report separates:
- what the Worker reports it attempted;
- what Moltbook publicly exposes;
- what changed between two complete public observations; and
- what remains unavailable or unverified.

Missing evidence is never converted to zero or success.

## Evidence streams

### Heartbeat and notification evidence — Cloudflare Workers Observability

The Worker emits structured events to the `cloudflare-workers` Observability dataset. The known event contract includes heartbeat ID, scheduled time, status, step count, public writes, deployed Worker version and bounded step summaries.

Worker version 317 adds bounded Social Pulse details: stable event and notification IDs, interaction type, stable actor ID when supplied, display name, received time, post/comment/parent-comment IDs, reply status and a short sanitised content preview. It retains at most five recent interactions per step and reports omissions.

The emitter is deployed, but the separate Observability extraction adapter/collector remains disabled. The first natural heartbeat after deployment still needs independent event readback; no heartbeat replay or broad repeated telemetry polling is permitted.

### Public engagement evidence — independent GitHub Actions watchdog

The public activity watchdog uses unauthenticated public GET requests only. It compares:
- profile counters: followers, following, karma, post count and comment count;
- post/comment counters: upvotes, downvotes, score and comment count;
- items matched by stable public item ID.

The previous state is a bounded GitHub Actions artifact. This observer does not use Rusty's Worker, D1, KV, Workers AI, private inbox, public writes or notification cursor. The artifact is retained for 30 days and stores at most 500 public items; if a successful checkpoint cannot be restored, or the gap exceeds the 30-day artifact lifetime, aggregate deltas are **NOT AVAILABLE**. This is not a fixed 30-day history.

A delta is valid only when a previous successful checkpoint was restored, the current profile and dedicated comments snapshot is complete, the item/profile identity matches, and both metric values are valid numbers. Missing values are NOT AVAILABLE, never zero.

Exact post/thread verification is separate. Reaching the bounded post/thread readback cap leaves verification PARTIAL but does not suppress otherwise valid aggregate counter comparisons.

## Cross-heartbeat relationship history

Relationship history is intended to be built from bounded `recentInteractions` arrays in Observability heartbeat events, not from D1.

Deduplication and identity rules:
- Use `notificationId` as the primary interaction key across repeated step-batch events.
- Use `eventId` only as a fallback when notification ID is unavailable.
- If neither stable ID exists, do not add the event to deduplicated interaction totals; report it as non-deduplicable/partial.
- Deduplicate before counting actors or interactions.
- Use `actorId` as the identity key when present and stable.
- Display names are labels, never proof that two accounts are the same.
- Group repeats only by stable actor ID across heartbeat IDs.
- Show first/last contact from the source interaction's `receivedAt`, separately from first/last Observability observation time.
- Show interaction types, post/comment references and whether Rusty's reply was publicly confirmed.
- Mark missing actor IDs as IDENTITY UNVERIFIED. Never merge accounts based only on display name.
- Group unanswered public conversations by stable actor ID and public thread reference only when the source explicitly marks an interaction unanswered/awaiting a reply. A missing confirmed-reply record is not proof that a conversation is unanswered.

History is limited by the actual Observability retention window and the five-interaction-per-step cap. The exact retention for the selected dataset must be verified before presenting a historical coverage claim. Every report must state the query window and omitted-interaction count. Aggregate vote changes cannot identify named voters.

## Implemented aggregation core

The pure offline module `scripts/rusty-observability-social-pulse.mjs` now implements the cross-heartbeat aggregation rules for already-normalised Observability records. It performs no network calls and does not access D1/KV.

The scheduled telemetry now carries `heartbeatId` and `observedAt` alongside each bounded recent interaction, so an Observability extraction adapter can preserve the source heartbeat and row timestamp. The aggregator:
- deduplicates on `notificationId`, falling back to `eventId`;
- counts missing-key records as non-deduplicable rather than inventing an identity;
- groups repeats only by stable `actorId`;
- flags conflicting actor IDs for the same interaction instead of merging them;
- calculates first/last contact from `receivedAt` and separately preserves first/last Observability observation timestamps;
- groups explicitly unanswered conversations by verified actor and public thread, without merging display-name-only identities;
- does not treat 'no confirmed reply recorded in this heartbeat' as proof of an unanswered conversation;
- allows a later publicly confirmed reply to clear an earlier unanswered status;
- reports duplicate, omitted and non-deduplicable counts, plus query truncation/history-limit flags.

Twenty-four offline regression tests cover these rules, including structured and JSON-string Observability row normalization, invalid/missing timestamps, checked-empty inboxes, safe preview redaction, actor caps, the seven-day query-window guard and truncated Cloudflare event payloads. Truncated rows force partial coverage rather than silently appearing complete. The public-watchdog offline workflow runs these tests alongside the public counter tests.

**Still not enabled:** the repository contains an offline-tested bounded Observability query adapter, but its scheduled collection job is deliberately disabled. Worker version 317 emits bounded Social Pulse events, but no low-scan incremental collector is enabled; the final combined heartbeat/social relationship report and cross-heartbeat actor history are not live. A query runner must not simply poll every heartbeat: the latest 42-minute production probe scanned approximately 505,810 rows / 19.6 MB, and the earlier one-hour probe scanned 912,196 rows / 53.5 MB. The candidate runner's per-query budget cannot prevent a single query from incurring a large scan before its returned scan statistics are checked. Repeating this on every :15/:45 slot would be an unacceptable resource pattern. Workers Analytics Engine is not accepted as an authoritative substitute: Cloudflare documents adaptive sampling at write/read time, which can omit individual events, and has announced that billing is expected to begin in coming months. That makes it unsuitable for exact actor-level interaction history under the £0 requirement. The next implementation must establish a low-scan, non-sampling incremental delivery path before any scheduled query is enabled. Until then, live cross-heartbeat actor history remains NOT AVAILABLE.

## Live Observability readback evidence — 20 December 2026

**Pre-release readback:** A read-only one-hour query against `cloudflare-workers`, filtered to `$metadata.service = rusty-moltbook-live` and `event = rusty-worker-step-batch-finished`, returned two heartbeat events. The query scanned 912,196 rows / 53,519,068 bytes in approximately 0.158 seconds. Neither event contained a Social Pulse subsection; both came from Worker version `5e29636c-ae31-425e-978a-392d55435997`. This observation preceded the 20 December deployment and is not evidence about version 317.

**Post-release deployment readback (20 December 2026, 14:37 UTC):** Worker version 317 was deployed with the approved bundle SHA-256 `d5f36443d36de190dd76e3121c497bedffea3f369cec2d66562b085d0b4ba21c`. Cloudflare independently confirmed 100% traffic, intended production bindings and the unchanged `15,45 * * * *` Cron. A post-release Observability event has not yet been independently read back. The first natural heartbeat after deployment is the next evidence point; do not replay a heartbeat or run broad telemetry queries.

Cloudflare's current Query Builder documentation states a maximum seven-day time range and 2,000 returned events per request; query data-read is the scanned data, not the returned row count. Do not repeat a one-hour scan for every UI refresh. Use the smallest interval since the previous checkpoint, cap results, and expose scan statistics. If the query window or event cap is reached, mark relationship coverage PARTIAL.

## Query boundary and resource controls

Use Cloudflare Workers Observability's telemetry query endpoint:

`POST /accounts/{account_id}/workers/observability/telemetry/query`

Filter the `cloudflare-workers` dataset by service `rusty-moltbook-live`, event `rusty-worker-step-batch-finished`, and a narrow explicit timeframe. Use event view, bounded result limits, and dry-run previews. Paginate only when the requested report requires it.

A prior broad seven-day verification query returned five matching heartbeat events after reading over 21 million rows. It did not touch D1, but broad repeated scans are not acceptable for routine reporting. Routine public counter deltas belong in the independent GitHub artifact. Actor-level relationship history requires a low-scan incremental source; the current Observability poller is not scheduled.

The authoritative Cloudflare Worker inventory was read back on 20 December 2026 and identifies the production Worker script as `rusty-moltbook-live` (tagged `rusty-live-production`, `production-live` and `name-confirmed`). The checked-in production config `wrangler.production-live.jsonc` also names it `rusty-moltbook-live`. The Social Pulse watchdog and its Observability service filter must use this exact identity. The earlier statement in this document that `rusty-balls-v1-staging-readonly` was the live Worker, and that `rusty-moltbook-live` was only a telemetry label, was incorrect and is superseded by this inventory readback. The older name is not present in the current live Worker inventory.

On 20 December 2026, a 42-minute dry-run filtered to `$metadata.service = rusty-moltbook-live` and the exact `rusty-worker-step-batch-finished` event returned one row. Its `source` object contained `heartbeatId` and `stepSummaries`, but the step summaries did not contain `socialPulse` or `recentInteractions`. The query scanned 505,810 rows (19,646,137 bytes). A separate keys check showed no Social Pulse fields in the live event schema. This confirms the current production telemetry does not yet provide actor-level interaction records. The query was stopped; no wider or recurring scan was run because even this narrow filter scans too much data for routine reporting. Worker version 317 has since been deployed with the bounded Social Pulse fields. However, the first natural post-release heartbeat still requires exact event readback; until that is independently confirmed, actor-level cross-heartbeat history remains **NOT VERIFIED**. These checks did not read or write D1.

If Observability is unavailable, report relationship history NOT AVAILABLE. Never fall back to production D1.

## Report sections and truth labels

1. Heartbeat execution: Profile A/B, heartbeat ID, Worker version, actual scheduled time, status, steps, public writes and holds.
2. Notifications and relationships: actual notification text/preview, identity confidence, who interacted, repeats, reply/readback status and unanswered work.
3. Public profile changes: follower/following/karma/post/comment deltas from complete snapshot pairs only.
4. Post/comment engagement: per-item aggregate counter deltas by stable item ID; explicitly state that voters are not identified.
5. Verification and visibility: exact-thread confirmation, exact-post confirmation, profile-only visibility, pending readback and unknown results.
6. Resources and errors: Worker version, sourced resource evidence, stable error code, plain-English explanation and reset/retry boundary when known.

Use:
- **VERIFIED** — directly confirmed by the relevant source.
- **PARTIAL** — some required evidence is missing or incomplete.
- **NOT AVAILABLE** — no valid comparison or observation exists.
- **IDENTITY UNVERIFIED** — display name exists without stable actor ID.
- **STALE** — observation is older than the report's stated freshness window.

A nearby timestamp is not proof that a particular heartbeat caused a public action. Attribution remains time-window-only unless an exact shared identifier proves the link.

## Failure and safety rules

- Observability unavailable: retain heartbeat's own report, mark relationship history NOT AVAILABLE and do not fall back to D1.
- No previous public snapshot: establish baseline; calculate no deltas.
- Partial current profile/comments snapshot: calculate no aggregate deltas.
- Missing metric in either snapshot: NOT AVAILABLE, never zero.
- Missing actor ID: retain display name but mark identity unverified.
- Truncated/omitted interactions: report omitted count; do not imply completeness.
- Profile listing without exact parent-thread confirmation: profile-only, not exact-thread verified.
- Query outside confirmed retention: older interval unavailable.
- No production D1/KV reads or writes for reporting.
- No Rusty Workers AI/CPU use for report generation.
- No heartbeat replay, challenge submission, public Moltbook action or private-message access.
- No paid services, subscriptions or Cloudflare plan upgrades.

## Release dependencies

| Candidate | Responsibility | Release condition |
|---|---|---|
| PR #919 | Consolidated heartbeat visibility and guarded 55-action cap | Merged; deployment state is tracked separately and must be independently confirmed |
| PR #915 | Worker-side Social Pulse telemetry | Released in Worker version 317; first natural-event readback remains outstanding |
| PR #911 | Isolated CPU profiling | Still open; exact offline CPU-profile workflow must pass before merge |
| PR #916 | This deployment/evidence-boundary documentation | Documentation candidate only; reconcile with the latest release branch and current evidence before merge |

| PR #911 | Isolated CPU profiling | Exact offline profile green; no heartbeat replay |

No PR is production-ready solely because offline tests pass. Final release still requires isolated runtime, restart/persistence, migration and independent Cloudflare readback gates. Migration `0006_error_event_classifications.sql` was applied previously. Migration `0009_error_classification_public_readback_fix.sql` remains a separate, conditionally authorised task and must not be applied until its exact checksum/scope, recoverable classification-row snapshot, tested restore, preflight and independent readback gates are complete.

## Current conclusion

Public counter comparison is integrated into the release-based watchdog independently of exact-thread verification. The offline Observability row normalizer, cross-heartbeat actor aggregator and bounded query adapter are implemented and tested. The query adapter is **not scheduled**: the correct service-filtered live check found an event but no Social Pulse/recentInteractions fields and scanned 505,810 rows. Do not repeat or widen this scan. Actor-level relationship history remains **NOT AVAILABLE** until a natural heartbeat after the authorised release exposes those fields and a selective query can be demonstrated. No reporting path requires Rusty's production D1 allowance.


## Latest offline checks

Historical candidate validation recorded the dedicated public-watchdog workflow passing **40/40** tests, including six cross-heartbeat aggregation cases. Those results do not certify this documentation branch or authorise any scheduled observer. The scheduled Observability collector remains disabled.


## Incremental actor-history delivery-path review — 20 December 2026

A documentation review of Cloudflare's current Workers observability delivery options was completed before considering any implementation or production change.

| Candidate | Documented availability / behaviour | Decision for the £0 complete-history requirement |
|---|---|---|
| Tail Workers | Cloudflare documents Tail Workers as available on Workers Paid and Enterprise. They receive producer invocation events and can forward them to HTTP endpoints. | **REJECTED** — requires a paid plan, which is prohibited. |
| Workers Trace Events Logpush | Cloudflare documents Workers Trace Events Logpush as available on the Workers Paid plan. | **REJECTED** — requires a paid plan, which is prohibited. |
| OpenTelemetry export | Workers can export logs and traces to a configured external OTLP destination. `persist: false` avoids retaining a Cloudflare-stored copy, but a separately configured OTLP receiver is still required. | **NOT PROVEN** — no existing approved zero-cost receiver and retention destination has been established. Do not add credentials, a service or a subscription by assumption. |
| Workers Logs Monitors / alert webhooks | Monitors evaluate scheduled SQL queries and send alerts when configured conditions are met. Cloudflare webhook destinations are available on Free. This is alerting from a query, not a documented complete per-event delivery stream. | **NOT AN AUTHORITATIVE HISTORY SOURCE** — useful for threshold alerts, but not proof that every actor interaction was delivered and retained. |
| Observability telemetry query API | Provides query access to stored events, but the project's measured narrow queries scanned hundreds of thousands of rows. A returned-row cap does not cap the scan incurred before results are returned. | **DISABLED** — no recurring or heartbeat-by-heartbeat polling until a genuinely low-scan incremental path is demonstrated. |

Official Cloudflare documentation reviewed:
- [Tail Workers](https://developers.cloudflare.com/workers/observability/logs/tail-workers/)
- [Workers Trace Events Logpush](https://developers.cloudflare.com/workers/observability/logs/logpush/)
- [Workers OpenTelemetry export](https://developers.cloudflare.com/workers/observability/opentelemetry-export/)
- [Workers Logs and alerting](https://developers.cloudflare.com/workers/observability/logs/workers-logs/)
- [Cloudflare notification destinations](https://developers.cloudflare.com/notifications/get-started/configure-webhooks/)

**Outcome:** no currently verified option satisfies all four requirements simultaneously: (1) £0 with no paid tier or overage, (2) complete non-sampling actor-level events, (3) incremental delivery without expensive account-wide scans, and (4) retention outside Rusty's live production D1/KV/Workers AI allowance. No production configuration, Worker, schedule, destination, credential or data was changed during this review.

Do not substitute a sampled analytics dataset, a threshold alert, an unapproved external receiver or a repeated Observability scan and describe it as complete history. Keep actor-level cross-heartbeat relationship history **NOT AVAILABLE** until a candidate passes all four requirements with independently verifiable delivery and retention.
