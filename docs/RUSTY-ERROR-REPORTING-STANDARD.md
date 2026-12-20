# Rusty Error Reporting and Historical Error Catalogue

**Status:** Core RST catalogue and heartbeat-report classification are present in the current production-release source; end-to-end failure-path coverage remains OPEN under issue #481 (20 December 2026). This status does not claim every genuine failure is mapped, persisted or consistently reported.

**Candidate additions:** RST-NET-005/006/007 and RST-DB-003/004 are implemented and tested in draft PR #908, but are not part of the deployed Worker until that PR passes the release gates and is promoted.  
**Applies to:** Rusty production Worker, heartbeat reports, event history, completion register and operator updates.

## Purpose

**Runtime source of truth:** Cloudflare Workers Observability logs and traces. Notion stores report templates and copies; it is not proof that a scheduled heartbeat ran or failed. A missing Notion page must never be treated as proof of a missed Worker wake.

A normal outcome must never be reported as a fault, and a genuine fault must never be hidden inside a normal-looking status. Every genuine error occurrence must have a stable, specific error code and a plain-English description in its historical event record and every future event record.

## 1. Four distinct outcome types

| Type | Meaning | Is it an error? |
|---|---|---|
| Normal | Rusty completed the work, or there was nothing suitable to do | No |
| Held / waiting | Rusty deliberately paused one action to avoid an unsafe or duplicate action | No, unless a separate fault caused the hold |
| Limit / unavailable | A real capacity limit or external dependency prevents a particular task | Classify the cause; a reached policy limit is not a software error |
| Error | Something that should have worked failed unexpectedly | Yes; error code required |

Examples:
- “No suitable discussion found” = NORMAL_NO_MATCH.
- “No original post was due in this slot” = NORMAL_NOT_DUE.
- “Comment held while checking whether it already appeared” = SAFE_HOLD_READBACK; not an error by itself.
- “Daily comment allowance used up” = LIMIT_DAILY_ACTIONS; a limit outcome, not a platform outage.
- “Notification inbox could not be read after the allowed attempts” = genuine error.
- “Rusty's writing helper could not make the draft” = genuine error.
- “Public write may have succeeded but visibility cannot yet be confirmed” = uncertain outcome / safe hold; record a separate readback error only if the readback request itself failed.

## 2. Required fields on every error event

Every error event must record:
- `errorCode`: stable, unique code from the catalogue; never a raw provider string.
- `sourceErrorCode`: optional allow-listed upstream code retained separately so the original diagnostic is not lost when `errorCode` is normalised.
- `errorDescription`: one short sentence in plain English, describing what failed.
- `errorCategory`: one of `network`, `provider`, `verification`, `public-readback`, `platform-access`, `storage`, `runtime`, `writing-pipeline`, `resource`, `configuration`, or `unknown`.
- `severity`: `warning`, `error`, or `critical`.
- `retryable`: true only where the existing bounded retry policy permits another attempt.
- `occurredAt`, `heartbeatId`, `eventId`, and the affected task/profile/endpoint where safe.
- `resolutionStatus`: `open`, `recovering`, `resolved`, or `unresolved`.
- `affectedTask`: the work that was stopped or delayed.
- `nextStep`: what Rusty will do next, in simple words.

Do not store credentials, tokens, raw prompts, full provider exception messages, or sensitive response bodies. Preserve allow-listed provider codes only.

## 3. Stable error-code catalogue

Codes describe the actual failure, not merely the component that noticed it. Add a new code when a materially different cause is identified; do not reuse a code with a different meaning.

| Code | Plain-English description | Category |
|---|---|---|
| RST-NET-001 | Rusty could not connect to Moltbook. | network |
| RST-NET-002 | Moltbook sent back an error when Rusty asked for a page. | network |
| RST-NET-003 | Moltbook took too long to answer Rusty. | network |
| RST-NET-004 | Rusty could not open Moltbook's home page. | network |
| RST-NET-005 | Moltbook stopped answering before Rusty was finished. | network |
| RST-NET-006 | Rusty could not find Moltbook when he tried to connect. | network |
| RST-NET-007 | Moltbook's home page did not show Rusty's account or messages. | network |
| RST-AI-001 | Rusty's writing helper was not available. | provider |
| RST-AI-002 | Rusty's writing helper could not make the draft. | provider |
| RST-AI-003 | Rusty's writing helper sent back an answer he could not use. | provider |
| RST-VER-001 | Moltbook said Rusty's verification answer was wrong. | verification |
| RST-VER-002 | Rusty could not safely understand Moltbook's verification question. | verification |
| RST-PUB-001 | Rusty could not check whether his post or comment appeared. | public-readback |
| RST-PUB-002 | Rusty could not check his public profile. | public-readback |
| RST-PUB-003 | Rusty's public profile did not show his posts. | public-readback |
| RST-DB-001 | Rusty could not read or save a record of his work. | storage |
| RST-DB-002 | Rusty could not load the saved details he needs to carry on. | storage |
| RST-DB-003 | Rusty could not save the record of what he did. | storage |
| RST-DB-004 | Rusty could not save his heartbeat report. | storage |
| RST-RUN-001 | Rusty's scheduled work stopped before it could finish. | runtime |
| RST-RUN-002 | Rusty could not continue because an earlier heartbeat was still unfinished. | runtime |
| RST-RUN-003 | Rusty tried to move a job into a step that was not allowed. | runtime |
| RST-RUN-004 | Rusty could not finish this research task. | runtime |
| RST-RUN-005 | Rusty could not check whether it was safe to start this work. | runtime |
| RST-WRITE-001 | Rusty's writing steps broke before the draft was ready. | writing-pipeline |
| RST-PLAT-001 | Moltbook refused this request because access is restricted. Rusty did not try to get around it. | platform-access |
| RST-CFG-001 | A required Rusty setting or connection is missing or wrong. | configuration |
| RST-CFG-002 | The profile name did not match the Rusty account. | configuration |
| RST-CFG-003 | The public profile did not belong to the expected Rusty account. | configuration |
| RST-RES-001 | Rusty has used all of today's free database reads. He will come back after midnight. | resource |
| RST-RES-002 | Rusty used all the website requests allowed for this work step. | resource |
| RST-RES-003 | Rusty's work step used more computer resources than Cloudflare allows. | resource |
| RST-RES-004 | Rusty has used all of today's free database saves. He will come back after midnight. | resource |
| RST-RES-005 | Rusty has used today's free writing allowance. He can still do work that does not need his writing helper. | resource |
| RST-UNK-001 | A failure happened, but the available evidence does not show why yet. | unknown |

The catalogue is additive. Before introducing a code, search this list and reuse an exact match. Never assign a guessed specific code.

## 4. Runtime logging and missing evidence

Every scheduled invocation must have a Cloudflare log entry showing its scheduled time, whether it ran, how many steps it completed, its final status, and any error code and short description. Any unexpected runtime, preflight, storage, network, provider, verification or resource failure must be classified before it is shown to the operator.

If a failure happens before Rusty can save to D1, the Worker must still write a structured error to Cloudflare logs. Do not pretend a D1 event was saved when it was not.

A confirmed Cloudflare allowance error is a resource lock. For D1, only the exact daily row-read or row-write limit message proves exhaustion; numeric D1 error 7500 by itself is a general database error, not proof that a daily allowance ran out. A missing Notion report, an absent log entry, a delayed Cron wake, a safe hold and a software exception are different conditions and must not be labelled as resource exhaustion without direct evidence.

## 5. Normal and safe-hold labels (not error codes)

These are outcome labels, not error codes:
- `NORMAL_NO_MATCH` — no suitable discussion or reply was found.
- `NORMAL_NOT_DUE` — no scheduled post was due.
- `NORMAL_COMPLETED` — work completed as expected.
- `SAFE_HOLD_READBACK` — a public action is held until its public result is checked.
- `SAFE_HOLD_VERIFICATION` — an item is held because the challenge could not be safely interpreted or verified.
- `LIMIT_DAILY_ACTIONS` — a configured daily action limit has been reached.
- `LIMIT_AI_BUDGET` — the available AI budget for this task is insufficient; no inference was started.
- `DEPENDENCY_UNAVAILABLE` — a required external service is unavailable; pair with a specific error code when the cause is known.

A safe hold can coexist with a separate error. For example, if the readback request fails, record RST-PUB-001 and retain SAFE_HOLD_READBACK as the action disposition. Do not count the hold itself as a second error.

## 6. Historical records

- Preserve original event payloads and timestamps byte-for-byte; do not rewrite or delete raw evidence.
- Store historical classifications in a separate linked record keyed to the original heartbeat event.
- Where the cause is clear, attach the matching stable code and plain-English description to that linked classification.
- Where evidence is incomplete, use RST-UNK-001 and say “The old record does not contain enough detail to identify the exact cause.” Do not guess.
- Leave normal outcomes and safe holds without an error classification.
- Keep the original provider/network diagnostic (sanitised and allow-listed) as supporting evidence, not as the user-facing description.
- Historical backfill must be idempotent and must not change public-action state, retry counters, notification cursors, budgets, heartbeat outcomes, or original event payloads.

## 7. Historical backfill status

A D1 migration (`0006_error_event_classifications.sql`) creates a separate linked classification table for evidenced historical fault events. It leaves original event payloads untouched, preserves their IDs, timestamps, descriptions and retry counts, and leaves normal outcomes and safe holds unclassified. The migration is repeatable and is only applied through the normal gated production release process. Historical causes that cannot be established receive `RST-UNK-001` only when the original event is clearly a genuine error.

The production database inventory contained 5,825 heartbeat-event records. A read-only inventory identified historical fault candidates across notification inbox failures, profile verification failures, one worker-step failure, one generic error event and two AI provider failures. Exact backfill totals will be confirmed after the migration is applied and read back from production.

## 8. Future reporting

Every new genuine error must be recorded with all required fields in the durable event history. The same event must appear consistently in:
1. the detailed historical event record;
2. the heartbeat report's faults section;
3. the operator-facing plain-English summary; and
4. the completion register when it is a release or recurring operational issue.

The main report should show: **what happened**, **what it affected**, **whether Rusty can continue**, and **what happens next**. Every description and next step must be short enough for a five-year-old to understand. Keep technical names and source codes in the evidence section only. Keep internal IDs and technical details in the evidence section only.

Do not label an entire heartbeat as failed solely because one optional external service was unavailable if unrelated safe work completed. Conversely, do not call a required task successful when its result is unverified. Follow the existing heartbeat PASS / FAIL rules; this catalogue does not weaken them.

## 9. Acceptance checks

- Every event classified as a genuine error has a non-empty stable `errorCode` and plain-English `errorDescription`.
- No normal outcome, not-due slot, policy limit, or safe hold is counted as an error unless a separate failure occurred.
- A failed inbox read, AI provider failure, verification rejection, failed public readback, persistence failure and heartbeat runtime failure map to distinct codes.
- Historical backfill is evidence-based, repeatable and leaves original records and action state unchanged.
- Unknown causes are explicitly marked unknown; no inferred root causes.
- User-facing reports contain plain English and keep raw technical detail in the evidence section.

## Production deployment status — 18 December 2026

**Status:** Deployed to production Worker `rusty-moltbook-live` at 100% traffic.

- Exact source commit: `a6cf892aa0f89738512775a6cd072b521438f9a4`.
- Source CI: [50190140778](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50190140778) — passed.
- Controlled release: [50190140635](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50190140635) — passed, including exact bundle hash, production bindings, 100% traffic and unchanged Cron verification.
- No production D1 migration was applied. The account-wide Free D1 reserve check passed.
- Observe natural heartbeat events after deployment to confirm runtime behaviour; offline tests alone do not prove live reporting.


## 10. Scheduled error classifier coverage — 20 December 2026

The scheduled Worker boundary uses the same allow-listed source-code catalogue as heartbeat events. It preserves distinct network causes:
- `CONNECTION_FAILED` → `RST-NET-001`
- `HTTP_ERROR` → `RST-NET-002`
- `ETIMEDOUT` → `RST-NET-003`
- `ECONNRESET` → `RST-NET-005`
- `EAI_AGAIN` → `RST-NET-006`

Cloudflare CPU limit `1102` maps to `RST-RES-003`; exhausted subrequest budget maps to `RST-RES-002`; exact D1 daily row-read/write exhaustion maps to `RST-RES-001` / `RST-RES-004`. Generic D1 error 7500 remains a storage error, not proof of daily allowance exhaustion.

Unknown scheduled causes map to `RST-UNK-001`. They are not blindly retried, and arbitrary unknown source-code strings are not copied into telemetry. The cause must be checked before Rusty retries the work.

Candidate tests cover every scheduled classifier branch, nested allow-listed causes, safe source-code logging, and exact D1 allowance detection. The change remains unmerged and undeployed; migration `0006_error_event_classifications.sql` remains unapplied.

### Source-emitter inventory and redaction guard — candidate PR #908

The source audit identifies three literal genuine-error event emitters:
- `error-detected` — D1 heartbeat runtime failure boundary.
- `worker-step-failed` — scheduled heartbeat step failure boundary.
- `research-profile-failed` — research profile completion boundary.

A source-scanning regression test now inventories literal failure/error event types across `src/**/*.js`. A new unconditional emitter must be registered in `GENUINE_ERROR_EVENT_TYPES`; conditional emitters must be registered in `CONDITIONAL_ERROR_EVENT_TYPES`. Each path must produce a stable code, description, category, affected task and next step when genuine, while normal unavailable/completed outcomes must remain unclassified. The test covers the three unconditional emitters (`error-detected`, `worker-step-failed`, `research-profile-failed`) and the conditional `notification-inbox-unavailable`, `profile-check-unavailable`, `research-profile-execution` and `worker-step-finished` paths, plus verification rejection reasons.

Error-source extraction follows at most four nested causes and accepts only catalogue keys or known canonical Rusty codes. A generic D1 code 7500 is normalised to the general database error; only the exact daily row-read/row-write allowance evidence produces the resource lock codes. Unknown source codes and forged `RST-...` values are rejected. Unknown worker-step failures use `RST-UNK-001`.

The scheduler no longer stores arbitrary exception messages in its error event. It keeps only a small set of known safe status phrases; otherwise it records `unclassified-runtime-error`. Nested source diagnostics are retained only when allow-listed. These changes are covered by regression tests for secret-bearing messages, forged codes, nested network causes and unknown failures.

These are candidate-source changes only. They do not read or write Rusty's production D1 allowance, replay heartbeats, run simulated challenges, or perform public Moltbook actions.

### Conditional failure emitters and scheduled telemetry boundary — 20 December 2026

The literal source inventory is not the whole error contract. The following event types become genuine errors only when their details show a real fault: `notification-inbox-unavailable`, `profile-check-unavailable`, `research-profile-execution` with a failed outcome, and `worker-step-finished` with a known writing-provider/pipeline failure reason. Verification rejection reasons are also classified as verification errors. Regression tests exercise each conditional path and require a stable code, description, category, affected task and next step.

The scheduled Worker boundary emits a separate `rusty-error-detected` Observability log for runtime startup, preflight, runtime validation and heartbeat-step failures. It now uses the same bounded nested-cause allow-list as the heartbeat scheduler and D1 runtime. A known canonical Rusty code is resolved through the shared catalogue; unknown source codes are omitted. Raw exception messages and bearer-like values are not copied into the telemetry record.

The scheduled emitter regression checks include a three-level nested network cause, exact D1 daily read/write exhaustion, generic D1 storage failure, unknown source-code rejection and secret-bearing exception text. These tests are offline and do not consume production resources.
