# Rusty heartbeat evidence import contract — v1

**Status:** local/offline validator and candidate generator under exact-SHA Source CI review. No live source or production execution-path connection.  
**Owner:** Neill.

## Purpose and boundary

Move facts from one completed, operator-reviewed natural heartbeat report into the Rusty Development Brain without guessing, backfilling, or accessing production systems.

The operator prepares one sanitised JSON packet for exactly one natural heartbeat. The local CLI validates the packet and can generate one proposed measurement event. It does not append to the learning ledger. A human reviews the candidate and uses the existing ledger append helper separately.

The v1 importer does not fetch Notion pages, call Cloudflare, query D1, read Worker logs, contact Moltbook, call an AI model, publish anything, or change production state. No connector, webhook, scheduled job, Worker binding, production credential or paid service is introduced.

## Packet identity and provenance

Required fields:
- schema_version is exactly rusty-heartbeat-evidence/v1.
- heartbeat_id is the exact natural Rusty online heartbeat identifier: rusty-online- followed by 17 digits.
- profile is A or B.
- packet_id is deterministic: hb-evidence- plus the first 24 lowercase hexadecimal characters of SHA-256 over heartbeat_id, a newline, and report_source.revision.
- scheduled_at and reviewed_at are required canonical UTC ISO-8601 timestamps. started_at and finished_at may be null only with an explicit unavailable_reasons entry.
- report_source contains the exact Notion page UUID, its matching Notion URL, title, retrieval timestamp, immutable revision, and optional export_sha256 only when the exact exported bytes are available.
- report_source.retrieved_at must be no earlier than reviewed_at.
- review_state must be completed-reviewed. In-progress, unreviewed, partial or unknown reports are rejected.
- measurement_policy_version must match the owner-approved department-completion-v1 policy.
- measurement_policy_effective_at must match the control-board policy timestamp, 2026-12-26T02:03:21.778Z.
- rolling_30d_window_start_at equals max(first eligible heartbeat reviewed_at, current reviewed_at minus 30 days). The first eligible heartbeat starts the window at its own reviewed_at; once the dataset is older than 30 days, the window advances on each reviewed heartbeat.

The CLI rejects test fixtures. Tests use test_fixture=true and an explicit fixture-heartbeat-not-real- identifier through a test-only API option. A fixture can never be imported as operational evidence.

## Department measurements

The packet must contain exactly these 17 department IDs, once each, in this order:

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

Each department carries status, current eligible/completed counts, rolling 30-day eligible/completed counts, evidence references, and optional shortfall/corrective-action/next-proof-point.

Percentages are derived from integer counts, never trusted as free-form input:
- Current completion = completed_checks / eligible_checks × 100.
- Rolling reliability = rolling_30d_completed_checks / rolling_30d_eligible_checks × 100.

Status rules:
- PASS: positive denominator and completed equals eligible.
- PARTIAL: positive denominator and some, but not all, checks completed.
- FAIL: positive denominator and zero completed checks.
- NOT_DUE: zero eligible and zero completed; no percentage.
- NOT_AVAILABLE or PENDING: at least one count is missing, with an explicit shortfall/reason; no percentage.
- N_A: both current counts and both rolling counts are null; use only when genuinely inapplicable.
- SAFE_HOLD: only the public-action-safety department, with its own positive safety-check denominator fully completed. Do not count the unsafe action that was blocked as a failed task.

Rolling numerator and denominator must both be present or both null. Completed cannot exceed eligible. A zero rolling denominator requires zero completions. The first eligible heartbeat establishes the earliest measurement timestamp. For each later packet, rolling_30d_window_start_at must equal max(that first eligible reviewed_at, this packet's reviewed_at minus 30 days). It therefore remains at the first eligible review during the initial 30 days, then advances as a true rolling 30-day window. It must never be reset forward to hide eligible history or moved backward into pre-policy time. Pre-policy reports cannot enter the new measurement window and historic PASS/PARTIAL labels must never be backfilled into numeric denominators.

## Public activity and notifications

Public action counts are separate for post, comment and reply. Each type records:
- attempted
- api_accepted
- publicly_visible
- verified
- visible_unverified
- pending
- failed
- held
- evidence_refs

Every visible item must be classified as either verified or visible-unverified. A public item counts as verified only when an individual evidence reference points to the exact public Moltbook item and records the rendered badge text exactly as Verified. A visible item requires an individual public readback reference. API acceptance alone is never verification.

Evidence kinds for public items are limited to moltbook_public_readback and moltbook_verified_badge. URLs must be public HTTPS Moltbook item URLs without credentials, query strings or fragments. Each verified count requires a corresponding individual badge reference with badge_text=Verified. Each visible item requires its own public readback reference.

Notification counts are aggregate-only: reply, follow, upvote_like and other. No names, handles, user IDs, sender identities or message bodies may be included.

## Runtime, CPU and resources

Runtime evidence keeps distinct:
- Worker version, deployment ID and traffic percentage.
- Scheduled Cron CPU precision: exact_microseconds, rounded_milliseconds or not_available.
- Exact CPU uses cron_cpu_us and its source. Rounded whole milliseconds remain cron_cpu_rounded_ms and must never be converted into an exact microsecond value.
- Cron wall time, Workflow wall time, step counts, errors and per-step CPU are separate fields.
- Missing values are null with an explicit unavailable reason.

Resource domains remain separate:
- Cloudflare account: Worker requests, Workers AI neurons, D1 rows read/written, D1 storage bytes and Workflow daily steps.
- Internal budgets: research allowance, notification-reply allowance and shared published public-action allowance (50 per UTC day).

Each resource value has evidence references. Values above a reported limit must be preserved as observed; do not clamp, hide or reinterpret an over-limit reading. An internal daily allowance is not a Cloudflare quota.

## Facts, inferences and unknowns

- observed_facts contain concise claims with exact evidence references.
- inferences contain concise hypotheses, confidence and evidence references; they are not facts.
- unknowns contain a topic and explicit reason.
- No full post/comment/reply text, drafts, challenge strings, private messages, raw notifications, other people's identities, credentials or secret values are permitted.
- The validator rejects sensitive field names, email/handle patterns and secret-like values. The operator must still sanitise the source before preparing a packet.

## Duplicate handling and candidate generation

- A duplicate packet_id is rejected.
- A second measurement for the same heartbeat is rejected unless correction_of_event_id identifies the one exact prior event. A valid correction is append-only and lists the prior event in supersedes; no existing ledger entry is overwritten.
- The first measurement establishes the earliest eligible reviewed_at. Each packet uses max(first eligible reviewed_at, current reviewed_at minus 30 days), so the window advances after the first 30 days.
- validate reads the packet and optionally the ledger; it makes no writes.
- candidate validates the complete packet and existing ledger, then emits one review-required measurement event as JSON to stdout. It never writes to the ledger or creates a candidate file.
- A human must review the complete candidate and evidence references. Only then may the existing ledger append helper be used as a separate action, followed by readback of the exact event ID.

## Acceptance and safeguards

Offline fixture coverage must include all 17 departments, status/count consistency, rolling-window continuity, corrections, public visibility versus individual green Verified evidence, exact versus rounded CPU, unavailable resources, over-limit resource readings, privacy/secret rejection, duplicate handling and CLI no-write behaviour.

Acceptance requires exact-head Source CI, zero network calls, zero production credentials, zero Cloudflare/D1/KV/Workers AI/Moltbook/Notion API operations, zero ledger writes by the importer, and no public actions or synthetic heartbeats.

The £0 budget, Cloudflare Free plan, Gemma 4 26B default brain, public-only policy, 50/day published comment/reply cap, per-heartbeat limits, secrets and all existing production safeguards remain unchanged.
