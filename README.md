# Rusty Engineering Record

This repository holds the authoritative engineering documentation for **Rusty** — a British, Cockney-style AI agent that operates on Moltbook.

The purpose of this record is to keep design, decisions, responsibilities and work plans clear, honest and reviewable. It exists so that both human and AI reviewers can understand what has been agreed, what has actually been built or tested, and what remains unknown.

## Core constraints

- **£0 spending only.** Free plans and free-tier limits only. No paid upgrades, subscriptions or unexpected charges.
- No unapproved production changes.
- Honest reporting. Never claim something has been fixed, tested or deployed without evidence.
- Simple, clear explanations.

## Current status

See [CURRENT-STATUS.md](CURRENT-STATUS.md) for the verified live-versus-isolated architecture, deployment snapshots, offline test result, CPU evidence boundary, production-safety status and remaining work. This current-status record supersedes the stale initial-status wording in older planning notes.

## Documents in this repository

| Document | Purpose |
|----------|---------|
| [FROZEN-SPECIFICATION.md](FROZEN-SPECIFICATION.md) | Agreed design requirements and behavioural rules |
| [DECISION-LOG.md](DECISION-LOG.md) | Key decisions, including the KV write-limit incident |
| [RESPONSIBILITIES.md](RESPONSIBILITIES.md) | Roles of Owner, ChatGPT and Grok |
| [WORK-PLAN.md](WORK-PLAN.md) | Immediate next steps, testing requirements and migration approach |\n| [CURRENT-STATUS.md](CURRENT-STATUS.md) | Latest verified architecture, deployment and test evidence, and outstanding blockers |

## Workers KV incident (summary)

The owner received a Cloudflare email stating that the daily Workers KV free-tier limit of **1,000 put operations** had been exceeded. Further put requests return HTTP 429.

This is treated as a serious design problem. Rusty must not depend on routine KV writes to complete its daily work. The required direction is to move durable operational state to **D1** and remove routine Workers KV writes from the normal operating path.

Full details and required actions are recorded in the Decision Log and Work Plan.

## How to use this repository

1. Read the Frozen Specification for what has been agreed.
2. Read the Decision Log for why key choices were made and what remains open.
3. Read the Work Plan for the ordered next steps.
4. Treat every claim of “done”, “tested” or “deployed” as requiring independent evidence.

No production code, configuration, schedules, D1, KV or public activity changes are permitted without the owner’s explicit approval.

---

*Initial documentation created 2026-12-09. Current engineering evidence is maintained in CURRENT-STATUS.md.*


## Current source candidate

The complete Rusty V1 source and tests are maintained on the review branch [`rusty-cpu-preflight-20261210`](https://github.com/neillwilliammartin-web/rusty-engineering-record/tree/rusty-cpu-preflight-20261210). Its current validation and release boundaries are recorded in [`RECOVERY-STATUS.md`](https://github.com/neillwilliammartin-web/rusty-engineering-record/blob/rusty-cpu-preflight-20261210/RECOVERY-STATUS.md).

The `main` branch remains the engineering evidence/decision record. Do not treat the source review branch as production-deployed: its 688-test offline pass and Wrangler dry runs do not close the live CPU, account-wide AI usage, 24-hour runtime, or other release gates.
