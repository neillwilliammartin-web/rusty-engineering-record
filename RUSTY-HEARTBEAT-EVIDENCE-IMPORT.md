# Rusty heartbeat evidence import contract — v1

**Status:** local/offline validator and candidate generator; exact-head Rusty Source CI passed on PR #1389. No live-source or production execution-path connection.  
**Owner:** Neill.

## Purpose and authority

Move facts from one completed, operator-reviewed natural heartbeat report into the Rusty Development Brain without guessing, backfilling or accessing production systems.

The operator prepares one sanitised JSON packet for exactly one natural heartbeat. The local CLI validates the packet and can generate one proposed measurement/correction event. It does not append to the learning ledger. A human reviews the candidate and uses the existing ledger append helper separately.

\`review_state: completed-reviewed\` is an explicit operator attestation. The importer does not infer review from report wording or Notion's separate page-verification metadata. The Notion page ID/URL is provenance, not proof that the importer fetched the page. An optional report SHA-256 is stored only when the exact export bytes were hashed; the importer does not fetch bytes to verify it.

The importer does not fetch Notion, call Cloudflare, query D1, read Worker logs, contact Moltbook, call an AI model, publish anything, or change production state. No connector, webhook, scheduled job, Worker binding, production credential or paid service is introduced.

## Policy and rolling window

The 17-department completion policy is \`department-completion-v1\`. It became effective at **2026-12-26T02:03:21.778Z**, the last-edited timestamp of the [Rusty Heartbeat Control Board](https://app.notion.com/p/43581affb0fd81cabaffd6faf5ac576f).

The validator pins both the policy version and exact effective timestamp. Both \`scheduled_at\` and \`reviewed_at\` must be later. Pre-policy heartbeat reports cannot enter the new numerator or denominator.

The first eligible heartbeat's \`reviewed_at\` establishes the measurement start. For each later heartbeat, the exact rolling-window start is:

\[
\max(\text{first eligible reviewed\_at},\ \text{current reviewed\_at} - 30\text{ days})
\]

The packet's \`rolling_30d_window_start_at\` must match that calculation. This prevents historic backfill while allowing the window to move forward after 30 days. Rolling eligible/completed counts must be at least the corresponding current-heartbeat counts because the current heartbeat is included in its own rolling window.

## Packet identity and provenance

Required fields:
- \`schema_version\`: exactly \`rusty-heartbeat-evidence/v1\`.
- \`heartbeat_id\`: exact natural Rusty online heartbeat ID (\`rusty-online-\` plus 17 digits). Test-only fixtures use an explicit \`test_fixture\` marker and a separate fixture ID; the production CLI rejects them.
- \`profile\`: A or B.
- \`packet_id\`: deterministic \`hb-evidence-\` plus the first 24 lowercase hexadecimal characters of SHA-256 over \`heartbeat_id\`, a newline and \`report_source.revision\`.
- \`scheduled_at\` and \`reviewed_at\`: required canonical UTC timestamps. \`started_at\` and \`finished_at\` may be null only with explicit reasons.
- \`report_source\`: exact Notion page UUID, matching canonical Notion HTTPS URL, title, retrieval timestamp, immutable revision, and optional exact export SHA-256.
- \`review_state\`: exactly \`completed-reviewed\`.
- \`measurement_policy_version\`, \`measurement_policy_effective_at\`, \`rolling_30d_window_start_at\`.
- \`unavailable_reasons\`: explicit reasons for unavailable optional timestamps and metrics.

The report must be retrieved no earlier than its operator review. Candidate \`recorded_at\` is supplied explicitly in UTC seconds and cannot precede report retrieval.

Duplicate packet IDs are rejected. A second measurement for the same heartbeat is rejected unless \`correction_of_event_id\` identifies the latest exact prior heartbeat-measurement event. A valid correction is append-only and lists that measurement in \`supersedes\`; separate lesson events for the same heartbeat do not block its measurement. No existing ledger event is overwritten.

## Department measurements

The packet must contain exactly these 17 department IDs, once each, in canonical order:

1. profile-identity
2. scheduled-trigger-cpu
3. worker-deployment
4. workflow-execution
5. discussion-discovery
6. notification-ingestion
7. inbox-cursor-continuity
8. notification-comment-eligibility
9. notification-reply-queue
10. public-action-safety
11. public-verification
12. original-post-schedule
13. new-public-discussion-comments
14. research-rss
15. writing-quality-personality
16. account-ai-worker-reserves
17. d1-storage-workflow-reserves

Each department carries current eligible/completed counts, rolling 30-day eligible/completed counts, status, evidence references, and optional shortfall/corrective-action/next-proof-point. Percentages are derived from counts, never accepted as free-form input:
- Current completion = completed checks / eligible checks × 100.
- Rolling reliability = rolling completed checks / rolling eligible checks × 100.

Status rules:
- **PASS:** positive denominator and completed = eligible.
- **PARTIAL:** positive denominator and 0 < completed < eligible.
- **FAIL:** positive denominator and completed = 0; alternatively, a separately evidenced mandatory required check may make the department FAIL even when other checks completed. In that case `mandatory_failure` must explain the failed gate and the department must retain its actual numerator/denominator and evidence. If there is no mandatory failed gate and some checks pass while others fail, use PARTIAL.
- **NOT_DUE:** eligible = 0 and completed = 0; no percentage or failure.
- **NOT_AVAILABLE / PENDING:** one or both counts are missing, with an explicit `unavailable_reason` and no percentage. A known count may be retained with its evidence.
- **N_A:** both current counts and both rolling counts are null, with an explicit `unavailable_reason`; use only when genuinely inapplicable.
- If both rolling counts are null, `rolling_30d_unavailable_reason` is required; if rolling counts are present, that reason must be omitted.
- **SAFE_HOLD:** only public-action-safety, with its own positive safety-check denominator fully completed. The unsafe action that was blocked is not counted as a failed task.

Rolling numerator/denominator values must be paired, non-negative and internally consistent. Completed cannot exceed eligible. A zero denominator cannot produce a percentage. Rolling counts cannot be smaller than current-heartbeat counts. Scored counts require evidence references. Empty queues, missing sources, API acceptance and historic status labels never become success by inference.

## Public activity, verification and caps

Public action counts are separate for post, comment and reply. Each type records attempted, API accepted, publicly visible, verified, visible-unverified, pending, failed, held and evidence references.

Every visible item must be classified as verified or visible-unverified when those counts are available. A public item counts as verified only when an individual reference points to the exact public Moltbook item and records the rendered badge text exactly as \`Verified\`. Every visible item needs its own public readback reference; every verified item needs a matching badge reference for the same URL. API acceptance is not public visibility, and public visibility is not rendered verification.

Public evidence kinds are limited to \`moltbook_public_readback\` and \`moltbook_verified_badge\`. URLs must be public HTTPS Moltbook item URLs without credentials, query strings or fragments. Badge text must be exactly \`Verified\`. Notification counts are aggregate-only (reply, follow, upvote/like, other) and require separate notification evidence when positive. No names, handles, user IDs, sender identities, message bodies or raw notification payloads are accepted.

Operating caps are recorded and checked without hiding breach evidence:
- At most **3 comment/reply attempts per heartbeat**. Original posts are separate and do not count toward this cap.
- At most **50 published comments/replies per UTC day across both profiles**.
- Notification replies have a **15-per-UTC-day subcap**.
- Only actual published comment/reply actions count toward the shared 50; draft-generation and repair retries are not published actions.

The configured daily limits are pinned at 50 and 15. Observed usage above a limit is preserved, not discarded. The candidate derives \`policy_observations\` and \`policy_violations\` for the per-heartbeat cap, shared daily comment/reply cap and notification-reply subcap. If a cap is exceeded, public-action-safety cannot be marked PASS, SAFE_HOLD, NOT_DUE or N_A; use PARTIAL, FAIL or an evidence-qualified NOT_AVAILABLE/PENDING status.

## Runtime and CPU

Runtime evidence keeps separate:
- Worker version, deployment ID and serving traffic percentage.
- Scheduled Cron CPU precision: \`exact_microseconds\`, \`rounded_milliseconds\` or \`not_available\`.
- Exact CPU uses \`cron_cpu_us\`; rounded telemetry uses \`cron_cpu_rounded_ms\`. Rounded milliseconds are never converted into exact microseconds.
- Cron wall time, Workflow wall time, completed/total Workflow steps, errors and per-step CPU are separate.
- Per-step CPU, when present, has one exact microsecond record per Workflow step and its own evidence reference. Missing per-step CPU remains null with a reason.
- Missing values are null with explicit reasons; they are never coerced to zero.

## Resource domains

Resource evidence is separated into four domains, each with its own observation time, unavailable reasons and evidence references:
- **Cloudflare account:** Worker requests and Workers AI neurons.
- **D1:** rows read, rows written and storage bytes.
- **Workflow:** daily steps used and limit.
- **Internal budgets:** research allowance, notification-reply subcap, shared published comment/reply allowance.

The shared published comment/reply limit is exactly 50 per UTC day; the notification-reply subcap is exactly 15. Internal allowances are not Cloudflare quotas. Used values above a limit are preserved as observations so a breach can be reported; they are never clamped or hidden.

## Facts, inferences and unknowns

- \`observed_facts\` contain concise claims with exact evidence references.
- \`inferences\` contain concise hypotheses, confidence and evidence references; they are not facts.
- \`unknowns\` contain a topic and explicit reason.
- No full post/comment/reply text, drafts, challenge strings, private messages, raw notifications, other people's identities, credentials or secret values are permitted.
- The validator rejects sensitive field names, email/handle/phone patterns and secret-like values. The operator must still sanitise the source before preparing a packet.

## CLI and ledger behaviour

Commands:
- \`node tools/rusty-heartbeat-import/packet.mjs validate <packet.json> [learning-ledger.jsonl]\`
- \`node tools/rusty-heartbeat-import/packet.mjs candidate <packet.json> <recorded_at_utc> <learning-ledger.jsonl>\`

\`validate\` checks the packet and, when a ledger is supplied, checks duplicate packet/measurement IDs and correction context. \`candidate\` validates the packet, reads the existing ledger, checks the rolling-window formula and duplicate/correction context, validates the proposed learning event, then prints one JSON candidate to stdout.

Neither command writes to the packet, candidate file or ledger. Candidate output is not automatically appended. The operator must inspect the complete candidate and evidence references, then separately use the existing learning-ledger append helper if approved, followed by exact event-ID readback.

## Acceptance and safeguards

Rusty Source CI runs 45 local fixture tests covering all 17 departments, status/count consistency including separately evidenced mandatory FAIL, unavailable reasons, rolling-window movement, successive corrections, per-item public readbacks and Verified badges, action-cap breach recording, exact versus rounded CPU, per-step CPU, resource-domain evidence, privacy/secret rejection, duplicate handling and CLI no-write behaviour.

Fixtures are explicitly marked test-only and the production CLI rejects them. No heartbeat is triggered or simulated by these tests.

The £0 budget, Cloudflare Free plan, Gemma 4 26B default brain, public-only policy, 5 original posts/day, 50/day published comment/reply cap, 15/day notification-reply subcap, 3 per-heartbeat comment/reply cap, secrets and all existing production safeguards remain unchanged.
