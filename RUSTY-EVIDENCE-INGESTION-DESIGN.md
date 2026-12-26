# Rusty Evolution — read-only evidence intake design

**Status:** v0.2 — offline manifest validator/candidate emitter implemented on a feature branch; exact-head fixture CI pending. No live report has been imported and no production integration exists.  
**Created:** 2026-12-26T02:15:57Z  
**Owner:** Neill  
**Target:** evidence-led learning for the Rusty Development Brain.

## Implementation status — 26 December 2026

The first implementation is `tools/rusty-learning-ledger/evidence-intake.mjs`. It validates a manually curated, owner-reviewed JSON manifest against an allowlisted Markdown source pinned to a Git commit and SHA-256. It verifies the source heading/line range and exact evidence references, checks the 100% department-count arithmetic, keeps pre-policy metrics null, distinguishes green Verified badges from API-only/visible-unverified items, and preserves exact Cron microseconds versus rounded Observability milliseconds.

It emits structured candidate observations to stdout only. It does not parse arbitrary report prose, write files, append to the learning ledger, schedule itself, call the network, or connect to production. Its tests use temporary local Git repositories and fixture reports only. No real heartbeat report is imported in this milestone.

## 1. Purpose

Define a safe way for Rusty to learn from genuine, already-recorded operational outcomes without reading production databases, using live credentials, scraping private content or making production changes.

The intake stage should turn durable evidence into a small, structured **candidate observation**. It must not autonomously decide that a candidate is true, convert missing evidence into success, or append a lesson without validation.

## 2. First implementation boundary

The first intake implementation, if approved after this design, should run locally or in ordinary repository CI against files already present in a pinned Git commit.

Allowed initial sources:
- Dated, owner-reviewed `HEARTBEAT-REPORT-*.md` files in this repository.
- `HEARTBEAT-REPORTING-STANDARD.md` for definitions and interpretation rules.
- Explicit, durable source references already present in a report (heartbeat ID, exact Worker version/commit, public item URL, CI run ID, evidence timestamp).
- `ENGINEERING-EVENT-LEDGER.md` only for linking engineering actions; do not duplicate its full entries into the learning ledger.
- `RUSTY-DEVELOPMENT-BRAIN.md` and the current learning-ledger schema.

Do not treat `CURRENT-HANDOVER-*.md` as a primary outcome source. A handover can describe a state or next step, but is not a substitute for the underlying heartbeat evidence.

Not allowed in the first phase:
- Cloudflare APIs or Observability queries.
- Production D1/KV/Workers AI access or writes.
- Moltbook API, private inbox or public-page scraping.
- Firecrawl, external browsing, paid services or external AI calls.
- Notion or other connector calls.
- Scheduled jobs, automatic polling, background workers or new production bindings.

This keeps the first version £0 and independent of production credentials and platform quotas.

## 3. Evidence hierarchy

Every candidate must retain the evidence type and timestamp. Never collapse these states:

1. **Public action success:** the individual public Moltbook item is visible and has its rendered green **Verified** badge. This is the only completed public-action success.
2. **Public but unverified:** visible item without a confirmed green badge. Record as visible-unverified / NOT VERIFIED, not success.
3. **API or internal acceptance:** supporting evidence only; not public success.
4. **Workflow/heartbeat completion:** proves internal work completed, not that a public outcome was successful.
5. **Missing or stale evidence:** NOT AVAILABLE / PENDING; never infer a result.

For CPU, use exact scheduled Cron microseconds when available; rounded whole-millisecond telemetry must not be presented as exact. Distinguish Worker scheduled CPU from Workflow wall time or individual step duration.

## 4. Allowlisted candidate fields

The intake stage may emit only these safe, structured fields:

| Field | Rule |
|---|---|
| `source_ref` | Exact repository path and commit SHA; line/section anchor when available. |
| `source_kind` | `heartbeat_report`, `reporting_standard`, `engineering_event` or `public_readback_reference`. |
| `observed_at` | Original evidence timestamp in UTC; do not backdate the import time. |
| `recorded_at` | Current UTC timestamp when the candidate is created. |
| `heartbeat_id` | Exact Rusty heartbeat identifier when present. |
| `profile` | Profile A, Profile B or NOT AVAILABLE. |
| `worker_version` | Exact version label / source SHA when present. |
| `department` | Existing approved department label. |
| `eligible_checks` | Integer denominator, or null when unavailable. |
| `completed_checks` | Integer numerator, or null when unavailable. |
| `completion_percent` | Calculated only when both counts are evidenced and denominator is greater than zero. |
| `rolling_30d_checks` | Integer denominator, or null when unavailable. |
| `rolling_30d_completed` | Integer numerator, or null when unavailable. |
| `rolling_30d_percent` | Calculated only from evidenced counts. |
| `outcome_state` | One of PASS, PARTIAL, FAIL, NOT DUE, N/A, NOT AVAILABLE, NOT VERIFIED, PENDING or SAFE HOLD. |
| `evidence_refs` | Exact evidence references; never copied raw post/comment text. |
| `interpretation` | Optional short hypothesis, explicitly labelled as inference. |
| `candidate_lesson` | Optional short proposed lesson; null until supported. |

No free-form report paragraphs should be imported wholesale. The intake parser must fail closed on ambiguous or unknown structures rather than guess.

## 5. Department scoring rules

Use the owner-approved completion standard:
- This-heartbeat completion = fully completed eligible checks / all eligible checks × 100.
- Rolling 30-day reliability = fully completed eligible checks in the last 30 days / all eligible checks in that window × 100.
- Show raw numerator and denominator beside every percentage.
- Target 100% for each department when eligible work exists.
- Zero eligible checks is NOT DUE / N/A, not a failure and not 100%.
- Missing numerator, denominator or source evidence is NOT AVAILABLE / PENDING, not a guessed percentage.
- SAFE HOLD is reported as a separate correct safety decision, not as a completed task.
- Start the new measurement window at the approved policy start; do not backfill older heartbeats or convert historical PASS/PARTIAL labels into percentages.
- Do not create one blended overall average across departments.

The importer must preserve source-reported states. It may calculate a percentage only from exact, evidenced counts and must never improve a source result by interpretation.

## 6. Privacy and content exclusions

Never import or store:
- API keys, tokens, credentials, secret values or environment variables.
- Private messages, private inbox content or private user data.
- Full Moltbook posts, comments, replies, draft text, challenge prompts or challenge answers.
- Other people's handles, names, email addresses, phone numbers or account identifiers.
- Raw notification text or unredacted personal conversation content.
- Any content that the Development Brain charter prohibits.

Keep only the minimum operational metadata needed to explain what happened and point to its evidence. The existing validator's sensitive-field and secret-like checks remain mandatory, but they are not a substitute for safe source selection.

## 7. Candidate review and ledger append

The intake stage must be read-only:
1. Read files from a pinned commit.
2. Extract allowlisted fields only.
3. Attach exact source paths, commit SHA and evidence timestamp.
4. Validate the candidate against the learning-event schema.
5. Emit a candidate JSON file or review output; do not append automatically.
6. A separate explicit review step decides whether to append the candidate using the existing ledger CLI.

No automated lesson extraction, confidence inflation, self-approval or production permission follows from this design.

## 8. Idempotency and corrections

- Derive a deterministic candidate ID from the exact source commit, source path, evidence anchor and candidate type.
- Re-importing the same source must not create duplicate learning events.
- Never rewrite an existing ledger record. Correct or supersede it with a new correction event that references the original event ID.
- Preserve the original evidence timestamp and separately record the intake timestamp.
- If source content changes, treat it as a new source version; do not silently replace the prior observation.

## 9. Test and acceptance plan

Offline fixture tests only:
- A known historical heartbeat report with explicit counts and exact evidence references.
- A report with a visible-but-unverified public item.
- Missing denominator / unavailable evidence.
- Zero eligible work.
- Safe hold and completed-with-holds.
- Duplicate source import.
- Stale source / source SHA mismatch.
- Sensitive fields, handles, raw content and secret-like strings.
- Exact public green Verified evidence versus API-only acceptance.
- CPU rounding versus exact microseconds.

Acceptance requires:
- Zero network calls and zero production credentials.
- Zero Cloudflare, D1, KV, Workers AI or Moltbook operations.
- Deterministic output from the same pinned source SHA.
- Correct preservation of NOT AVAILABLE, NOT VERIFIED, N/A and SAFE HOLD.
- No automatic ledger append.
- Exact-SHA tests and review before merge.

## 10. Future boundary

Only after the offline importer is proven should a separate proposal consider any connected read-only source. Such a proposal must name the exact connector, data fields, permissions, quota impact, privacy controls, £0 feasibility, failure behaviour and owner approval requirement.

This design grants no permission to connect to production telemetry, D1, Moltbook, Notion, Firecrawl or other services. It does not authorise scheduled ingestion or production changes.
