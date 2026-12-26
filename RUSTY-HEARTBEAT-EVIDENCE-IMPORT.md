# Rusty heartbeat evidence import contract — v1 proposal

**Status:** v1 contract; local/offline candidate validator is being implemented. Not connected to any live source or execution path.  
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
- report_revision: exact immutable report revision, matching report_source.revision.
- packet_id: deterministic value `hb-` plus the first 24 lowercase hex characters of SHA-256 over heartbeat_id, a newline, and report_revision. Never generated randomly on retry.

- heartbeat_id: exact natural heartbeat ID from the authoritative record. The v1 CLI accepts the Rusty online heartbeat identifier form (rusty-online- followed by 17 digits); test fixtures use a separate explicit fixture-only prefix and cannot be imported by the CLI.
- profile: A or B.
- scheduled_at, started_at, finished_at, reviewed_at: UTC ISO-8601 timestamps with seconds and trailing Z; unavailable timestamps remain null with an explicit reason.
- report_source: exact Notion report page URL/ID, report title, and retrieval timestamp. Include an export SHA-256 only when the exact exported bytes are available; never invent a digest.
- review_state: must be completed-reviewed before import. in-progress, unreviewed, partial, or unknown reports are rejected or held, not imported as complete evidence.
- measurement_policy_version: exact scorecard policy identifier used by the report.
- measurement_policy_effective_at: exact UTC timestamp when this policy became effective.
- measurement_window_start_heartbeat_id and measurement_window_start_reviewed_at: exact first eligible heartbeat and review timestamp for the new rolling 30-day denominator. Both must be at or after policy effectiveness and no later than the packet review.


The packet must not be accepted twice. A duplicate packet_id or heartbeat_id is a hard stop in v1. Corrections require a separate reviewed correction event that references the earlier packet; the v1 candidate importer does not create corrections. Existing ledger entries are never overwritten.

If this is the first eligible heartbeat in the new policy window, measurement_window_start_heartbeat_id must equal heartbeat_id and rolling 30-day counts must equal this heartbeat's counts. The importer must reject any report reviewed before measurement_policy_effective_at; it must not backfill pre-policy reports.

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

The 30-day window starts at the first heartbeat reviewed after the department-measurement policy became effective. Do not backfill old heartbeat reports or invent historical denominators. Pre-policy reports may be referenced as qualitative context only and must not enter the new numerator or denominator.

## 4. Public activity and verification

Public activity is represented only by aggregate counts and evidence references. Do not store post/comment/reply text, drafts, challenge strings, author handles, follower identities or notification sender identities.

For each public-action type, distinguish:
- attempted
- provider/API accepted
- publicly visible on exact readback
- rendered green Verified badge confirmed
- visible-but-unverified
- pending/unavailable

API acceptance is not rendered verification. A public item counts as platform-verified only when the individual rendered item has the green Verified badge. Require one exact public-readback reference per visible item and one individual rendered-badge reference per verified item. Keep visibility and verification as separate fields. Uncertain writes remain quarantined; import must never trigger a retry or a new public action.

Notification counts may be grouped by category (reply, follow, upvote/like, other) but must not contain names, handles, user IDs or message bodies.

## 5. Runtime, CPU and resource evidence

Keep distinct measurement domains:
- Scheduled Cron CPU is an exact integer cpu_time_us when the authoritative microsecond source is available. Derive milliseconds only for display. Do not substitute rounded whole-millisecond Observability values when exact microseconds are required.
- Wall time is a separate wall_time_ms field and must never be treated as CPU.
- Workflow wall duration, step count, step errors and per-step CPU are separate. The packet records a per-step array when available; each step's CPU is exact microseconds or null with an explicit unavailable reason. If the per-step inventory is unavailable, the packet records a null array and an explicit reason. Never substitute scheduled Cron CPU or workflow wall time for per-step CPU.
- Worker identity includes exact version UUID, deployment ID and serving traffic percentage when independently read back.
- Cloudflare account reserves, D1 rows/storage, Workflow daily-step projections and internal budgets are four separate resource domains, each with its own source timestamp, typed evidence reference and unit. Never label an internal research/reply budget as a Cloudflare quota.
- A Cloudflare quota failure may be asserted only when the exact Cloudflare counter/error proves it.

Unavailable values are null with a reason and source state; they are not zero.

## 6. Evidence references and epistemic labels

Every material claim must be classified as:
- observed: directly present in the cited source.
- inferred: a reasoned interpretation, with the supporting observations and confidence stated.
- unknown: the source does not establish the fact.

Each evidence reference records an allowlisted source kind (heartbeat_report, reporting_standard, engineering_event, public_readback, public_verified_badge, scheduled_cron_cpu, cloudflare_reserve, d1_snapshot, internal_budget, worker_version, workflow_run, notion_page, repository_report or report_section), exact URL or immutable identifier, capture/retrieval timestamp no later than reviewed_at, and optional exact SHA-256 when the bytes are available. Duplicate source-kind/reference pairs are rejected. Resource-domain source references must also appear in the packet's top-level evidence_refs. Keep source references small and specific. Do not copy large report bodies into the packet.

A lesson or proposal generated from the packet must link back to the packet ID and the exact source references. The learning ledger remains append-only; corrections are new records with supersedes references.

## 7. Privacy and secret rejection

The packet and importer must reject:
- API keys (including prefixed environment-variable names such as MOLTBOOK_API_KEY), access/refresh tokens, passwords, bearer strings, secrets, credentials, private keys, cookies, signed URLs and phone numbers.
- Raw post/comment/reply content, draft text, challenge text, prompt/response bodies and private messages.
- Moltbook user IDs, handles, usernames, names, email addresses, phone numbers, addresses or other personal identifiers.
- Full raw notification payloads, provider request/response bodies and unnecessary account-level data.

Allow only aggregate activity counts and minimum operational identifiers needed to prove provenance. Do not redact-and-continue when a prohibited field is found; reject the packet and leave the ledger unchanged.

## 8. Mapping to the learning ledger

A validated packet may produce:
- one measurement event summarising the reviewed heartbeat's eligible department measurements and source packet; and
- zero or more lesson / hypothesis / proposal events only when the report explicitly supports them.

Do not create a lesson merely because a department is below 100%. First distinguish a proven failure from a correct hold, not-due work, missing evidence or a one-off result. Repeated patterns require multiple independent natural-heartbeat references. A proposal must include benefit, risk, £0 feasibility, offline test plan and measurable acceptance criteria.

The v1 CLI has two operations: validate the packet, or prepare a review-required measurement-event JSON candidate. It never appends automatically. Candidate preparation checks the existing ledger read-only for duplicate packet_id and heartbeat_id, and writes a new local candidate file without overwriting an existing file. The owner reviews the candidate and, only when satisfied, uses the existing ledger append CLI as a separate action. Any validation or duplicate failure writes no candidate and changes zero ledger bytes. A later approved append must be read back and its exact event ID recorded. Never rewrite or truncate existing ledger lines.

## 9. Acceptance gates for the future local importer

Before implementation is accepted:
1. Schema and validator tests cover valid packets and every rejection rule above.
2. Tests use temporary local fixture files only; fixtures are explicitly labelled with test_fixture=true and a fixture-heartbeat-not-real- ID. They are accepted only through an explicit test-only API option. The CLI also requires the exact natural Rusty online heartbeat ID form and rejects fixture IDs. Test fixtures are never heartbeat evidence.
3. Duplicate import, malformed packet, invalid timestamps, missing source, pre-policy backfill, false PASS, percentage/count mismatch, raw content, PII and secret-like values all reject without changing ledger bytes.
4. NOT_DUE, SAFE_HOLD, NOT_AVAILABLE, PENDING and N_A survive import without being coerced into PASS/FAIL.
5. The importer has no network imports, connectors, Cloudflare/D1/Moltbook clients, AI calls, credentials or production paths.
6. Exact-SHA tests pass and the diff is read back before merge.
7. Automatic Notion retrieval, heartbeat ingestion, scheduled operation and production integration remain separate proposals requiring their own design review and explicit owner approval.

**Current decision:** implement only the offline validator and candidate-preparation CLI described above. Do not add automatic source retrieval, automatic ledger append, live or scheduled ingestion, or historic denominator backfill.
