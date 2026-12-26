# Rusty heartbeat evidence import contract — v1

**Status:** v1.1 offline evidence validator and candidate generator are merged on main in commit `d2703e527a8c1580c4fc9b405e5a5fe9f00064c6` (PR #1396). Exact Source CI run #51886313683 passed: 11 release-approval, 18 ledger and 42 packet fixtures, committed-ledger validation and workflow parity. No live source or execution-path connection.  
**Owner:** Neill.  
**Purpose:** define a safe, auditable packet format for moving facts from an already-reviewed natural-heartbeat report into the Rusty Development Brain.

## 1. Scope and non-goals

The first importer is an offline file reader. An operator explicitly exports or prepares one sanitised packet from a completed, reviewed heartbeat report and runs the local validator. The tool may validate the packet and prepare proposed learning-ledger entries; it must not fetch Notion pages, call Cloudflare, query D1, read Worker logs, contact Moltbook, call an AI model, publish anything, or change production state.

No automatic heartbeat ingestion, scheduled job, connector, webhook, Worker binding, D1 table, production credential or network client is part of this milestone. Importing a packet does not authorise a production change.

The importer is not a report generator and must not reinterpret missing facts as success.

## 2. One packet per natural heartbeat

A packet represents exactly one genuine scheduled heartbeat and its completed operator review.

Required identity/provenance:
- schema_version: fixed string rusty-heartbeat-evidence/v1.
- packet_id: stable unique identifier derived from the exact heartbeat ID and report revision; never generated randomly on retry.
- heartbeat_id: exact natural heartbeat ID from the authoritative record.
- profile: A or B.
- scheduled_at, started_at, finished_at, reviewed_at: UTC ISO-8601 timestamps with seconds and trailing Z; unavailable timestamps remain null with an explicit reason.
- report_source: exact Notion report page URL/ID, report title, and retrieval timestamp. Include an export SHA-256 only when the exact exported bytes are available; never invent a digest.
- review_state: must be completed-reviewed before import. in-progress, unreviewed, partial, or unknown reports are rejected or held, not imported as complete evidence.
- measurement_policy_version: exact scorecard policy identifier used by the report.

The packet must not be accepted twice. A duplicate packet_id or heartbeat_id is a hard stop unless a new explicit report revision is represented as a correction that references the earlier packet. Existing ledger entries are never overwritten.

## 3. Department measurements

Use the stable 17-department identifiers from the Heartbeat Control Board:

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

Each department entry carries:
- department_id
- status: PASS, PARTIAL, FAIL, SAFE_HOLD, NOT_DUE, NOT_AVAILABLE, PENDING, or N_A
- eligible_checks and completed_checks, as non-negative integers or null when not evidenced
- rolling_30d_eligible_checks and rolling_30d_completed_checks, as non-negative integers or null when not evidenced
- evidence_refs: one or more exact source references for any scored result
- shortfall, corrective_action, and next_proof_point, when applicable

Percentages are derived from the integer counts, never trusted as free-form input:
- This heartbeat: completed_checks / eligible_checks × 100.
- Rolling 30 days: rolling_30d_completed_checks / rolling_30d_eligible_checks × 100.

Consistency rules:
- PASS requires a positive denominator and completed = eligible.
- PARTIAL requires a positive denominator and 0 < completed < eligible.
- FAIL requires a positive denominator and completed = 0, or a separately evidenced mandatory acceptance failure.
- NOT_DUE means eligible = 0; it has no percentage.
- NOT_AVAILABLE / PENDING means the evidence or denominator is missing; it has no percentage.
- N_A is reserved for a department genuinely inapplicable to that profile/slot; it has no percentage.
- SAFE_HOLD records a correct safety decision. Score the safety decision's own checks; do not count the unsafe action that was blocked as a failed completion.
- If some eligible checks pass and some fail, use PARTIAL, not FAIL.
- Do not infer counts from a historic PASS/PARTIAL label, a narrative sentence, an empty queue, or a missing item.

The first eligible heartbeat reviewed after policy activation establishes the start of measurement history. For each later packet, the rolling-window start is max(first eligible reviewed_at, current reviewed_at minus exactly 30 days). The window starts at the first eligible review and advances once that history is older than 30 days. Rolling counts must include the current heartbeat and only eligible measurements inside that window. Do not backfill old heartbeat reports or invent historical denominators. Pre-policy reports may be referenced as qualitative context only and must not enter any numerator or denominator.

## 4. Public activity and verification

Public actions are counted separately for posts, comments and replies. Each action type records attempted, API accepted, publicly visible, rendered Verified, visible-unverified, pending, failed and held counts, plus its own evidence references. Aggregate totals alone are not sufficient to prove verification.

For every publicly visible item:
- Include exactly one individual `moltbook_public_readback` evidence reference to that exact public Moltbook item URL.
- Classify it as either `verified` or `visible_unverified`; these two counts must reconcile exactly to the visible count.
- For each verified item, include exactly one `moltbook_verified_badge` reference to the same exact item URL.
- The badge evidence must explicitly record `badge_text: "Verified"` and `badge_color: "green"`. Text-only, colour-only, API acceptance or a badge on another item is not sufficient.
- Evidence URLs must be public HTTPS Moltbook item URLs without credentials, query strings or fragments. Duplicate readback or badge references are rejected.

No raw post/comment/reply text, drafts, challenge strings, author handles, follower identities or notification sender identities may be stored. Notifications remain aggregate counts by reply, follow, upvote/like and other, with a separate notification-summary evidence reference whenever any count is positive.

API acceptance is not rendered verification. Uncertain writes remain quarantined; import must never trigger a retry or a new public action.

## 5. Runtime, CPU and resource evidence

Keep distinct measurement domains:
- Scheduled Cron CPU uses exact integer `cron_cpu_us` when the authoritative microsecond source is available. If only rounded Observability milliseconds exist, store them in the separate rounded field; never place them in the microsecond field.
- CPU precision is explicitly `exact_microseconds`, `rounded_milliseconds`, or `not_available`. Exact and rounded values cannot be substituted for each other.
- Cron wall time is a separate `cron_wall_time_ms` field and must never be treated as CPU.
- Workflow wall duration, completed/total steps, errors, and per-step CPU are separate. Per-step CPU uses exact microseconds and its own evidence; unavailable step CPU remains null with a reason.
- Worker identity includes exact version UUID, deployment ID and serving traffic percentage when independently read back.
- Resource evidence is separated into Cloudflare account reserves, D1 rows/storage, Workflow daily-step usage and internal budgets. Each domain has its own observation time, source kind, units and evidence.
- Internal budgets are not Cloudflare quotas. The shared published comment/reply cap is fixed at 50 per UTC day, the notification-reply subcap at 15 per UTC day, and public comment/reply attempts at no more than 3 per heartbeat. These limits are independently validated.
- A Cloudflare quota failure may be asserted only when the exact Cloudflare counter/error proves it.

Unavailable values are null with an explicit reason and source state; they are not zero. Above-limit measurements must be preserved, not clamped or silently normalised.

## 6. Evidence references and epistemic labels

Every material claim must be classified as:
- observed fact: directly present in the cited source, with exact evidence references.
- inference: a reasoned interpretation, with supporting observations, confidence and evidence references.
- unknown: the source does not establish the fact; record the topic and why it remains unknown.

The packet carries separate `observed_facts`, `inferences`, and `unknowns` arrays. Do not convert an inference into an observed fact or fill an unknown with a guess. A lesson or proposal generated from the packet must link back to the packet ID and exact source references. The learning ledger remains append-only; corrections are new records with supersedes references.

## 7. Privacy and secret rejection

The packet and importer must reject:
- API keys, access/refresh tokens, passwords, bearer strings, secrets, credentials, private keys, cookies and signed URLs.
- Raw post/comment/reply content, draft text, challenge text, prompt/response bodies and private messages.
- Moltbook user IDs, handles, usernames, names, email addresses, phone numbers, addresses or other personal identifiers.
- Full raw notification payloads, provider request/response bodies and unnecessary account-level data.

Allow only aggregate activity counts and minimum operational identifiers needed to prove provenance. Do not redact-and-continue when a prohibited field is found; reject the packet and leave the ledger unchanged.

## 8. Mapping to the learning ledger

A validated packet may produce:
- one measurement event summarising the reviewed heartbeat's eligible department measurements and source packet; and
- zero or more lesson / hypothesis / proposal events only when the report explicitly supports them.

Do not create a lesson merely because a department is below 100%. First distinguish a proven failure from a correct hold, not-due work, missing evidence or a one-off result. Repeated patterns require multiple independent natural-heartbeat references. A proposal must include benefit, risk, £0 feasibility, offline test plan and measurable acceptance criteria.

The importer must validate the complete packet before appending anything. If any field, source reference, timestamp, privacy check, duplicate check or count/status consistency rule fails, append zero events. A successful append is read back and its exact event IDs recorded. Never rewrite or truncate existing ledger lines.

## 9. Acceptance gates for the local v1 validator and candidate generator

Before implementation is accepted:
1. Schema and validator tests cover valid packets and every rejection rule above.
2. Tests use temporary local fixture files only; fixtures are explicitly labelled test data, never heartbeat evidence.
3. Duplicate import, malformed packet, invalid timestamps, missing source, pre-policy backfill, false PASS, percentage/count mismatch, raw content, PII and secret-like values all reject without changing ledger bytes.
4. NOT_DUE, SAFE_HOLD, NOT_AVAILABLE, PENDING and N_A survive import without being coerced into PASS/FAIL.
5. The importer has no network imports, connectors, Cloudflare/D1/Moltbook clients, AI calls, credentials or production paths.
6. Exact-SHA tests pass and the diff is read back before merge.
7. Automatic Notion retrieval, heartbeat ingestion, scheduled operation and production integration remain separate proposals requiring their own design review and explicit owner approval.

## 10. Exact packet shape and offline command interface

The v1 JSON packet uses a strict allowlist. Unknown fields reject the packet; do not silently ignore them.

Top-level fields:
- `schema_version`, `packet_id`, `heartbeat_id`, `profile`.
- `scheduled_at`, `started_at`, `finished_at`, `reviewed_at`; unavailable values are `null` with a matching `unavailable_reasons` entry. A completed-reviewed packet must have `reviewed_at`.
- `report_source`: both `page_id` and canonical HTTPS `url` identifying that same Notion page, plus `title`, `retrieved_at` after operator review, stable `revision`, and optional `export_sha256` only when the exact exported bytes are available.
- `review_state` must be `completed-reviewed`.
- pinned `measurement_policy_version = department-completion-v1`, `measurement_policy_effective_at = 2026-12-26T02:03:21.778Z`, and `rolling_30d_window_start_at`.
- `departments`: exactly the 17 department IDs in the canonical order above.
- `public_activity` with per-type post/comment/reply counts, individual readback/badge evidence and notification summaries; `runtime` with exact/rounded CPU, wall time and per-step Workflow CPU; `resources` with separate Cloudflare, D1, Workflow and internal-budget domains; plus `observed_facts`, `inferences` and `unknowns`.

The deterministic packet ID is `hb-evidence-` plus the first 24 lowercase hexadecimal characters of SHA-256 over `heartbeat_id + newline + report_source.revision`. A revision correction must identify the one prior ledger event using `correction_of_event_id`; it produces a correction candidate with a `supersedes` reference. A duplicate heartbeat without that exact reference is rejected.

Department entries carry raw integer counts only. `NOT_AVAILABLE`, `PENDING` and `N_A` require an explicit `unavailable_reason`; unknown rolling counts require `rolling_30d_unavailable_reason`. The candidate generator derives this-heartbeat and rolling percentages from the counts, rounded to two decimal places. A zero denominator or unavailable counts produce `null`, never 0% or 100%. A non-zero numerator with status FAIL requires a separate evidenced `mandatory_failure`.

The validator accepts exact UTC timestamps ending in Z, checks chronological order where timestamps are available, requires source retrieval to be after operator review, and requires candidate recording to be at or after review. Both the scheduled heartbeat and its review must be after the pinned policy-effective time. The rolling-window start must equal max(first eligible reviewed_at, current reviewed_at minus exactly 30 days), using the existing measurement ledger to establish the first eligible review. Public action counts are separate for posts, comments and replies; every visible item needs its own exact public readback, and every verified item needs matching rendered badge evidence with literal text `Verified` and colour `green` on the same URL. Exact Cron CPU microseconds, rounded Observability milliseconds, wall time and Workflow per-step CPU remain separate.

The local CLI is:

```sh
node tools/rusty-heartbeat-import/packet.mjs validate <packet.json> [learning-ledger.jsonl]
node tools/rusty-heartbeat-import/packet.mjs candidate <packet.json> <recorded_at_utc> <learning-ledger.jsonl>
```

`validate` checks the packet and optional duplicate history. `candidate` emits one deterministic ledger event as JSON to stdout using the supplied recorded-at timestamp. Neither command writes to the ledger. After human review, the existing ledger helper may be used as a separate explicit append step. No importer code is permitted to append automatically. The existing committed initialization marker has a historical uppercase `T/Z` suffix in its event ID; the ledger helper accepts that one exact legacy shape only for the first initialization record, without rewriting the append-only ledger.

**Current decision:** the offline validator and candidate generator are implemented and merged. Next, use one operator-prepared sanitised packet from an eligible natural heartbeat, validate it and preview the candidate. Do not read Notion automatically, scan heartbeat reports, connect live telemetry, append automatically, schedule ingestion or backfill historic reports.
