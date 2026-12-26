# Rusty heartbeat evidence import contract — v1

**Status:** implemented as a local/offline validator and read-only preview; no live source connection or automatic ledger append.  
**Owner:** Neill.  
**Purpose:** define a safe, auditable packet format for moving facts from an already-reviewed natural-heartbeat report into the Rusty Development Brain.

## 1. Scope and non-goals

The importer accepts one sanitised JSON packet explicitly prepared by an operator from a completed, reviewed natural-heartbeat report. The operator may export a report from Notion, but the tool receives only the local packet file. It does not fetch Notion pages, call Cloudflare, query D1, read Worker logs, contact Moltbook, call an AI model, publish anything, or change production state.

No automatic heartbeat ingestion, scheduled job, connector, webhook, Worker binding, D1 table, production credential or network client is part of this milestone. Importing a packet does not authorise a production change.

The importer is not a report generator and must not reinterpret missing facts as success. Unknown or unsupported packet structures fail closed.

## 2. One packet per natural heartbeat

A packet represents exactly one genuine scheduled heartbeat and its completed operator review.

Required identity/provenance:
- \`schema_version\`: fixed string \`rusty-heartbeat-evidence/v1\`.
- \`packet_id\`: deterministic \`<heartbeat_id>-r1\`; no random IDs or retry-dependent IDs.
- \`report_revision\`: v1 accepts revision 1 only. A later correction is a separate, manually reviewed correction event; never overwrite the prior event.
- \`heartbeat_id\`: exact natural Rusty heartbeat ID, not a test or synthetic run.
- \`profile\`: A or B.
- \`scheduled_at\`, \`started_at\`, \`finished_at\`, \`prepared_at\`, \`reviewed_at\`: canonical UTC ISO-8601 timestamps. Optional operational timestamps may be null only with an explicit reason. Import/review times must not be invented.
- \`report_source\`: \`notion-page-export\`, exact Notion page UUID and HTTPS page URL, title, retrieval timestamp, and optional SHA-256 of the exact exported report bytes. The URL must identify the supplied page UUID.
- \`review_state\`: must be explicitly set to \`completed-reviewed\` by the operator. The importer must not infer review from report wording or Notion's separate page-verification metadata.
- \`measurement_policy\`: exact policy version and effective timestamp.

The department-completion policy became effective when the Control Board page was last edited at **2026-12-26T02:03:21.778Z** (source: [Rusty Heartbeat Control Board](https://app.notion.com/p/43581affb0fd81cabaffd6faf5ac576f)). The v1 importer pins this timestamp and policy version \`department-completion-v1\`. Both the heartbeat's scheduled time and its reviewed time must be later than this effective timestamp. Earlier reports may be used as qualitative background outside the ledger, but must never be imported into the new numerator or denominator.

The packet must not be accepted twice. A duplicate packet ID, event ID or heartbeat ID already present in the ledger is a hard stop. V1 does not silently treat a revised report as a fresh heartbeat.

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
- \`department_id\`
- \`status\`: PASS, PARTIAL, FAIL, SAFE_HOLD, NOT_DUE, NOT_AVAILABLE, PENDING or N_A
- \`eligible_checks\` and \`completed_checks\`, as non-negative integers or null when not evidenced
- \`rolling_30d_eligible_checks\` and \`rolling_30d_completed_checks\`, as non-negative integers or null when not evidenced
- \`evidence_refs\`: exact source references for scored results
- \`shortfall\`, \`corrective_action\` and \`next_proof_point\`, when applicable

Percentages are derived from integer counts, never trusted as free-form input:
- This heartbeat: completed checks / eligible checks × 100.
- Rolling 30 days: rolling completed checks / rolling eligible checks × 100.

Consistency rules:
- PASS requires a positive denominator and completed = eligible.
- PARTIAL requires a positive denominator and 0 < completed < eligible.
- FAIL requires a positive denominator and completed = 0. A failed required check is counted as a failed eligible check; if other eligible checks passed, use PARTIAL.
- NOT_DUE means eligible = 0 and completed = 0; it has no percentage.
- NOT_AVAILABLE / PENDING means a numerator or denominator is missing; it has no percentage and needs a reason.
- N_A is reserved for a department genuinely inapplicable to that profile/slot; it has no percentage or guessed counts.
- SAFE_HOLD records a correct safety decision. Score the safety decision's own eligible checks; the blocked unsafe action is not a failed completion. In v1, SAFE_HOLD is valid only for completed public-action-safety checks.
- If some eligible checks pass and some fail, use PARTIAL, not FAIL.
- Do not infer counts from a historic PASS/PARTIAL label, narrative sentence, empty queue or missing item.

The 30-day window starts at the first heartbeat reviewed after the policy became effective. Do not backfill old heartbeat reports or invent historical denominators. Zero eligible checks is not 100%; missing evidence is not zero.

## 4. Public activity and verification

Public activity is represented only by aggregate counts and evidence references. Do not store post/comment/reply text, drafts, challenge strings, author handles, follower identities or notification sender identities.

Keep these states separate:
- attempted
- provider/API accepted
- publicly visible on exact readback
- rendered green Verified badge confirmed
- visible-but-unverified
- pending or unavailable

API acceptance is not rendered verification. A public item counts as platform-verified only when the individual rendered item has the green Verified badge. Visibility and verification are separate fields. Uncertain writes remain quarantined; import must never trigger a retry or a new public action.

Notification counts may be grouped by category (reply, follow, upvote/like, other), but must not contain names, handles, user IDs or message bodies.

## 5. Runtime, CPU and resource evidence

Keep distinct measurement domains:
- Scheduled Cron CPU is exact integer \`scheduled_cpu_us\` only when the authoritative microsecond source is available.
- Rounded whole-millisecond telemetry stays in \`scheduled_cpu_rounded_ms\`; it must never populate \`scheduled_cpu_us\`.
- Wall time is a separate \`wall_time_ms\` field and must never be treated as CPU.
- Workflow duration, step count, step errors and per-step CPU are separate. Missing per-step CPU remains unavailable.
- Worker identity includes exact version, deployment ID and serving traffic percentage only when independently read back.
- Cloudflare account reserves, D1 rows/storage and Workflow daily-step projections are separate resource observations with their own units.
- Internal research/reply budgets are never labelled Cloudflare quotas.
- A Cloudflare quota failure may be asserted only when the exact Cloudflare counter/error proves it.

Unavailable values are null with an explicit reason; they are not zero.

## 6. Evidence references and epistemic labels

Every material claim must be classified as:
- observed: directly present in the cited source.
- inferred: a reasoned interpretation with supporting observations and confidence.
- unknown: the source does not establish the fact.

Evidence references record a source kind, exact URL or immutable identifier, observation/retrieval timestamp when available, and optional exact SHA-256 when the bytes are available. Keep references small and specific. Do not copy large report bodies into the packet.

The packet has separate \`observed_facts\`, \`inferences\` and \`unknowns\` arrays. The importer does not invent inferences. A lesson or proposal must link back to the packet ID and exact source references.

## 7. Privacy and secret rejection

The packet and importer reject:
- API keys, access/refresh tokens, passwords, bearer strings, secrets, credentials, private keys, cookies and signed URLs.
- Raw post/comment/reply content, draft text, challenge text, prompt/response bodies and private messages.
- Moltbook user IDs, handles, usernames, names, email addresses, phone numbers, addresses or other personal identifiers.
- Full raw notification payloads, provider request/response bodies and unnecessary account-level data.

Allow only aggregate activity counts and minimum operational identifiers needed to prove provenance. Do not redact-and-continue when a prohibited field is found; reject the packet. Existing ledger bytes must remain unchanged.

## 8. Mapping to the learning ledger

A valid packet produces exactly one candidate \`measurement\` event containing the 17 department records, derived percentages, public activity, runtime, resource and notification summaries, source provenance, observed facts, inferences and unknowns. It does not create a lesson merely because a department is below 100%.

The candidate's confidence is \`not_assessed\`: the importer validates packet structure but does not independently verify the operational claims. A separate evidence-led lesson, hypothesis or proposal can be recorded only when justified by reviewed evidence. Repeated patterns require multiple independent natural-heartbeat references.

The importer validates the complete packet and candidate against the existing learning-event schema before output. It never appends to the ledger. A separate explicit review uses the existing ledger CLI to append an approved candidate. Never rewrite or truncate existing ledger lines.

## 9. Local CLI and acceptance

Implemented commands:
- \`node tools/rusty-learning-ledger/heartbeat-packet.mjs validate <packet.json>\`
- \`node tools/rusty-learning-ledger/heartbeat-packet.mjs preview <packet.json> --ledger <learning-ledger.jsonl>\`

\`validate\` checks packet structure and ledger-event compatibility. \`preview\` also reads the local ledger to reject duplicate heartbeat/packet/event IDs, then prints one candidate event to stdout. Both commands are read-only; neither writes a packet, candidate file or ledger. The operator may save and append a candidate separately after review.

Offline fixture acceptance covers:
- complete reviewed packets and all 17 department IDs
- missing/unreviewed reports and pre-policy backfill
- false PASS, PARTIAL/FAIL confusion, zero eligible work, N_A, NOT_AVAILABLE/PENDING and SAFE_HOLD
- duplicate import and deterministic event IDs
- visible-but-unverified versus rendered Verified counts
- exact CPU microseconds, rounded milliseconds, wall time and unavailable CPU
- malformed timestamps, source/page-ID mismatch, raw content, personal identifiers and secret-like values
- no network clients, write APIs or ledger mutation during preview

Fixtures are test data only, not heartbeat evidence. No natural heartbeat is triggered or simulated by the tests.

## 10. Future boundary

This milestone grants no permission to connect to production telemetry, D1, Moltbook, Notion, Firecrawl or other services. It does not authorise scheduled ingestion, automatic lesson extraction, production changes or self-deployment. Any connected read-only source requires a separate proposal naming the exact connector, data fields, permissions, quota impact, privacy controls, £0 feasibility, failure behaviour and owner approval requirement.
