# Rusty heartbeat evidence intake contract — v1

**Status:** offline/read-only implementation candidate; no production connection.  
**Owner:** Neill.  
**Policy version:** department-completion-v1.  
**Effective at:** 2026-12-26T02:03:21.778Z (UTC).

## 1. Purpose and boundary

Turn evidence in a completed, owner-reviewed natural-heartbeat report into small, structured candidate observations for the Rusty Development Brain.

The first importer runs locally or in repository CI against a root-level report file already committed at a pinned Git SHA. An operator prepares a manifest that identifies the exact report path, commit, SHA-256, heading/line anchors and allowlisted observations. The tool reads the exact source bytes from that commit and emits deterministic candidate JSON.

It does not fetch Notion, Cloudflare, D1, Worker logs, Moltbook or Firecrawl data; use connectors; call AI; access production credentials; make network requests; append automatically to the learning ledger; publish; or change production state. The only permitted Git operations are local read-only lookup of the pinned commit and file.

The existing broad design remains authoritative for source selection: RUSTY-EVIDENCE-INGESTION-DESIGN.md. Allowed initial source kinds are:
- Owner-reviewed HEARTBEAT-REPORT-YYYY-MM-DD-HHMM.md files.
- HEARTBEAT-REPORTING-STANDARD.md for definitions.
- ENGINEERING-EVENT-LEDGER.md only to link engineering actions, not duplicate its full history.

Do not treat CURRENT-HANDOVER files as primary outcome evidence.

## 2. Manifest and source provenance

The manifest is a JSON file with exactly these top-level fields:
- schema_version: 1.0.
- measurement_policy_version: department-completion-v1.
- import_id: stable lowercase slug.
- review_status: owner_reviewed only.
- reviewed_by: owner.
- reviewed_at and imported_at: valid UTC ISO-8601 timestamps to seconds; imported_at cannot precede reviewed_at.
- redaction_checked: true, explicitly confirmed by the operator.
- source: kind, path, commit, sha256.
- observations: 1–50 structured observations.

The source object contains only:
- kind: heartbeat_report, reporting_standard or engineering_event.
- path: exact allowlisted root-level filename; path traversal and nested paths are rejected.
- commit: exact 40-character Git commit SHA.
- sha256: exact SHA-256 of the source file bytes at that commit.

The source commit must be present in the checked-out repository history. The importer reads source bytes using that exact commit and verifies the SHA-256 before considering any observation. A branch name, current file contents or unpinned report copy is not sufficient provenance.

Each observation includes a stable observation_id, claim_type, observed_at, heartbeat_id, profile, worker_version, department, policy_window, eligible/completed counts, percentages, rolling 30-day counts/percentage/window start, outcome_state, exact Markdown source_anchor, one-based line_start/line_end, evidence_refs, and optional public_verification, cpu_measurement, interpretation and candidate_lesson fields.

Unknown or extra fields are rejected. Candidate IDs are deterministic from source commit, path, anchor and observation ID.

## 3. One complete heartbeat scorecard

When source.kind is heartbeat_report:
- Include exactly one department_completion observation for each of the 17 approved department IDs.
- Reject missing or duplicate department IDs.
- All observations must refer to the same exact heartbeat_id and Profile A or Profile B.
- The profile identity must be present in the pinned report.
- Every observation must cite an exact Markdown heading and a valid source line range.
- Heartbeat ID, worker version, observed timestamp and evidence references must exist in the pinned source bytes.

The 17 stable department IDs are:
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

Other observations may describe public actions, CPU, resources, workflow outcomes, notification outcomes, writing outcomes or safety decisions. They do not replace the 17 department records.

## 4. Measurement and 30-day window rules

All percentages are calculated from evidenced integer counts; a supplied percentage must exactly match the numerator and denominator to two decimal places.

This-heartbeat completion = completed_checks / eligible_checks × 100.  
Rolling 30-day reliability = rolling_30d_completed / rolling_30d_eligible × 100.

The policy effective timestamp is 2026-12-26T02:03:21.778Z:
- A department observation at or before that time must be labelled pre_policy_historical and all new-policy counts, percentages and rolling-window start must be null. Historical PASS/PARTIAL labels are qualitative context only.
- A department observation after that time must be labelled current_100_percent. It cannot be labelled pre-policy historical.
- The rolling 30-day window starts at max(policy effective timestamp, observed_at minus 30 days). If rolling counts are supplied, the exact computed window-start timestamp must also be supplied and appear in the pinned source. A window before the policy effective time is rejected.
- If rolling counts or the window start are unavailable, rolling counts, percentage and window start remain null and the rolling result is NOT AVAILABLE/PENDING. Do not infer a denominator.
- Never backfill historic denominators from old reports or convert historic PASS/PARTIAL labels into percentages.

Status rules:
- PASS: positive denominator; completed equals eligible.
- PARTIAL: positive denominator; some, but not all, eligible checks completed.
- FAIL: positive denominator; zero eligible checks completed.
- NOT DUE / N/A: zero eligible checks; no percentage.
- NOT AVAILABLE / PENDING: missing evidence or denominator; no percentage.
- SAFE HOLD: correct safety decision, scored separately; never counted as a failed task merely because an unsafe action was blocked.

## 5. Public verification

Public action candidates must distinguish API acceptance, exact public visibility, rendered green Verified badge, visible-unverified, and pending/unavailable.

A public PASS requires:
- an exact Moltbook public URL in evidence_refs;
- the cited source range to show the rendered green Verified badge for that item; and
- outcome_state PASS with public_verification green_verified_badge.

Visible-unverified or API-only evidence must remain NOT VERIFIED/PENDING, never PASS. Missing readback remains NOT AVAILABLE/PENDING. No source content is copied into the candidate and no public action is retried.

## 6. CPU and resource evidence

Scheduled Cron CPU must retain its source and precision:
- workersInvocationsScheduled.cpuTimeUs is exact integer microseconds.
- Observability rounded CPU remains rounded milliseconds.
- Never convert rounded milliseconds into exact microseconds.
- Wall time and Workflow duration are not CPU.

Internal research/reply budgets are not Cloudflare quotas. A Cloudflare quota failure may be asserted only when the exact Cloudflare counter/error proves it.

## 7. Privacy and source minimisation

Reject manifests containing API keys, tokens, passwords, bearer strings, credentials, private keys, email-like identifiers, user IDs/handles/names, private messages, raw post/comment/reply/draft/challenge text, raw notification payloads or provider request/response bodies.

The candidate output contains only allowlisted structured fields, exact source references and short operator-authored interpretation/lesson proposals. It must not copy report paragraphs or raw public content. If a prohibited field is found, reject the whole manifest and emit no candidates.

## 8. Candidate review and ledger boundary

The intake tool is read-only. It emits candidate JSON only; it does not append to the learning ledger.

A human reviews each candidate, verifies that the source evidence supports it, then separately decides whether to create a learning event using the existing append-only ledger helper. Re-importing the same source/anchor/observation produces the same candidate ID. A source change creates a new source version; it never silently replaces an earlier candidate.

Do not create a lesson merely because a department is below 100%. Separate proven failure from safe hold, not-due work, missing evidence and one-off results. Repeated patterns require independent natural-heartbeat references.

## 9. Acceptance gates

- Exact pinned source SHA and source line/heading anchors verified.
- Exactly 17 unique department observations for a heartbeat report, all tied to one heartbeat ID/profile.
- Policy version and effective timestamp enforced; no pre-policy metric backfill.
- Rolling 30-day start is explicit and cannot predate policy effective time.
- Public PASS requires exact public URL and rendered green Verified evidence.
- Exact CPU microseconds remain distinct from rounded milliseconds and wall time.
- Privacy/secret rejection, duplicate IDs, malformed timestamps, inconsistent counts/statuses and stale/mismatched source all fail closed.
- Failure emits zero candidates and never modifies the learning ledger.
- Tests use temporary local Git repositories and fixture-only report files. No network, credentials, Notion, Cloudflare, D1, Moltbook, AI or production resources.
- Exact-SHA tests pass and the complete diff is read back before merge.

**Current boundary:** local/offline candidate generation only. No automatic Notion retrieval, scheduled polling, automatic ledger append, Worker/D1 integration or production action.
