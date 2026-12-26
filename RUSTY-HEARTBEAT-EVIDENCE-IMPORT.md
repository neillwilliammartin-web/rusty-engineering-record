# Rusty heartbeat evidence import contract — v1

**Status:** implemented as a local/offline validator and read-only candidate generator. No live-source connection or automatic ledger append.  
**Owner:** Neill.  
**Purpose:** turn an already-reviewed natural-heartbeat report into a small, structured measurement candidate for the Rusty Development Brain.

## 1. Scope and authority

An operator manually prepares one sanitised JSON packet from one completed, reviewed natural-heartbeat report. The report may be in Notion, but the importer receives only a local packet file. It does not fetch Notion, Cloudflare, D1, Worker logs, Moltbook, Firecrawl or any other external source. It does not call an AI model or change production state.

The \`review_state: completed-reviewed\` field is an explicit operator attestation. The importer does not infer that a report was reviewed from its wording or Notion's separate page-verification metadata. A report URL/page ID is provenance, not proof that the importer independently fetched or verified the page. An optional report SHA-256 is stored only when the exact export bytes were hashed; the importer does not fetch bytes to validate it.

No automatic ingestion, scheduled job, connector, webhook, Worker binding, D1 table, production credential, live test or production integration is part of this milestone.

## 2. Policy window and no-backfill rule

The 17-department completion policy is \`department-completion-v1\`. It became effective at **2026-12-26T02:03:21.778Z**, the Control Board page's last-edited timestamp: [Rusty Heartbeat Control Board](https://app.notion.com/p/43581affb0fd81cabaffd6faf5ac576f).

The validator pins both the version and exact effective timestamp. Both \`scheduled_at\` and \`reviewed_at\` must be later than that timestamp. Pre-policy heartbeats cannot enter the new numerator or denominator.

The rolling 30-day window begins at the \`reviewed_at\` timestamp of the first eligible heartbeat. The first candidate must set \`rolling_30d_window_start_at\` to its own \`reviewed_at\`; later candidates must use the same start time already recorded in the ledger. Do not backfill historic PASS/PARTIAL labels or invent historic denominators.

## 3. Packet identity and provenance

The v1 packet includes:
- \`schema_version\`: exactly \`rusty-heartbeat-evidence/v1\`.
- \`packet_id\`: deterministic SHA-256-derived ID from the exact \`heartbeat_id\` and \`report_source.revision\`.
- \`heartbeat_id\`: exact natural Rusty heartbeat ID; never a synthetic run.
- \`profile\`: A or B.
- \`scheduled_at\`, \`reviewed_at\`: required canonical UTC timestamps. \`started_at\` and \`finished_at\` may be null only with explicit reasons.
- \`report_source\`: exact Notion page UUID, canonical HTTPS Notion URL, title, retrieval timestamp, stable report revision, and optional exact export SHA-256.
- \`review_state\`: exactly \`completed-reviewed\`.
- \`measurement_policy_version\`, \`measurement_policy_effective_at\`, \`rolling_30d_window_start_at\`.
- \`unavailable_reasons\`: explicit reasons for unavailable optional timestamps and metrics.

The report must be retrieved after the operator review. Candidate \`recorded_at\` is supplied explicitly in UTC seconds and cannot precede report retrieval.

The packet ID is deterministic. Re-importing the same packet or heartbeat is rejected. A changed report revision can be represented only as an explicit correction that names the exact prior event ID; the new correction is append-only and supersedes that event. Existing ledger lines are never overwritten.

## 4. Department measurements

The packet must contain each of these 17 department IDs exactly once and in canonical order:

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

Each row contains this-heartbeat and rolling 30-day numerator/denominator counts, status, exact evidence references, and optional shortfall/corrective-action/next-proof fields. Percentages are calculated by the importer from the counts; input percentages are not accepted.

Status rules:
- **PASS:** positive eligible denominator and completed = eligible.
- **PARTIAL:** positive denominator and 0 < completed < eligible.
- **FAIL:** positive denominator and completed = 0. If some checks passed and some failed, status is PARTIAL, not FAIL.
- **NOT_DUE:** eligible = 0 and completed = 0; no percentage and no failure.
- **NOT_AVAILABLE / PENDING:** one or both counts are missing; no percentage. A known count may be preserved, with evidence and a reason.
- **N_A:** both this-heartbeat and rolling counts are null; reserved for a genuinely inapplicable department/profile.
- **SAFE_HOLD:** a correct safety decision, not a failed action. In v1 it is accepted only for fully completed eligible checks in public-action-safety. The blocked unsafe action is not counted as a failed completion.

Rolling numerator/denominator values must be paired, non-negative and internally consistent. A zero denominator cannot produce a percentage. Scored counts require evidence references. The importer never converts an empty queue, missing source, API acceptance or historic status label into a successful check.

## 5. Public activity and verification

Public activity contains aggregate action counts, notification counts, evidence references and reasons for unavailable counts. It distinguishes:
- attempted
- API accepted
- publicly visible on exact readback
- rendered green Verified badge confirmed
- visible-but-unverified
- pending/unavailable

Verified and visible-unverified counts cannot exceed the total publicly visible count. They remain separate: API acceptance is not public visibility, and public visibility is not rendered verification. A public item is platform-verified only when its individual rendered item carries the green Verified badge.

Notification counts are grouped as reply, follow, upvote/like and other. No author handles, sender identities, message bodies or raw notification payloads are accepted.

## 6. Runtime, CPU and resource evidence

Runtime fields keep these measurements separate:
- Worker version, deployment ID and serving traffic percentage.
- Scheduled Cron CPU precision: \`exact_microseconds\`, \`rounded_milliseconds\` or \`not_available\`.
- Exact CPU is stored only in \`cron_cpu_us\`; rounded telemetry is stored only in \`cron_cpu_rounded_ms\`. A rounded value is never substituted for exact microseconds.
- Cron wall time, Workflow wall time, completed/total Workflow steps, errors and per-step CPU remain separate.
- Unavailable fields are null with an explicit reason; they are never coerced to zero.

Resource fields keep Cloudflare Worker requests, Workers AI neurons, D1 rows/storage, Workflow daily steps, internal research allowance and internal reply allowance distinct. Used and limit values are paired, but an observed over-limit value is preserved as evidence rather than rejected. Internal limits are never labelled Cloudflare quotas.

## 7. Observed, inferred and unknown

The packet has separate:
- \`observed_facts\`: claims directly supported by cited source references.
- \`inferences\`: explicit hypotheses with confidence and supporting references.
- \`unknowns\`: facts the source does not establish, with a reason.

The importer does not invent a lesson. Its generated measurement event has confidence \`not_assessed\`; it validates structure, not the truth of the source report. A later lesson or proposal must cite the packet and exact evidence.

## 8. Privacy and secret rejection

The packet fails closed on:
- API keys, tokens, passwords, bearer strings, secrets, credentials, private keys, cookies and signed URLs.
- Raw posts, comments, replies, drafts, challenge strings, prompts, responses, private messages and raw notification payloads.
- User IDs, handles, usernames, names, email addresses, phone numbers, addresses, sender/recipient identities and unnecessary account identifiers.
- Unknown fields or structures that the validator cannot interpret.

No redact-and-continue behaviour is permitted. A rejected packet creates no candidate and does not mutate the ledger.

## 9. CLI and ledger behaviour

Commands:
- \`node tools/rusty-heartbeat-import/packet.mjs validate <packet.json> [learning-ledger.jsonl]\`
- \`node tools/rusty-heartbeat-import/packet.mjs candidate <packet.json> <recorded_at_utc> <learning-ledger.jsonl>\`

\`validate\` checks packet structure and, when a ledger path is supplied, duplicate heartbeat/packet IDs. \`candidate\` validates the packet, reads the existing ledger, checks duplicates/corrections and the fixed rolling-window start, validates the proposed ledger event, then prints one JSON candidate to stdout.

Neither command writes to the packet, candidate file or ledger. Candidate output is not automatically appended. The operator must inspect it and separately use the existing learning-ledger append helper if it is approved. The tool never creates a lesson or a production change.

## 10. Test and acceptance boundary

Rusty Source CI runs local fixture tests for:
- all 17 department IDs and every status/count combination
- pre-policy rejection and rolling-window consistency
- duplicate packets and explicit corrections
- public visibility versus rendered Verified counts
- exact microseconds versus rounded milliseconds and wall time
- missing evidence reasons and over-limit resource observations
- source provenance, timestamps, privacy fields and secret-like values
- deterministic candidate output and no ledger mutation

Fixtures are test data only. They do not represent heartbeat evidence, trigger a natural or synthetic heartbeat, replay a challenge, publish a public action or contact production services.

This milestone grants no permission for automatic Notion retrieval, live telemetry access, D1/Moltbook/Cloudflare integration, scheduled ingestion, self-approval, production changes or self-deployment. Each requires a separate design review and explicit owner approval.
