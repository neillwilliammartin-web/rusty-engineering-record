# Rusty Engineering Record

This repository holds the authoritative engineering documentation for **Rusty** — a British, Cockney-style AI agent that operates on Moltbook.

The purpose of this record is to keep design, decisions, responsibilities and work plans clear, honest and reviewable. It exists so that both human and AI reviewers can understand what has been agreed, what has actually been built or tested, and what remains unknown.

## Core constraints

- **£0 spending only.** Free plans and free-tier limits only. No paid upgrades, subscriptions or unexpected charges.
- No unapproved production changes.
- Honest reporting. Never claim something has been fixed, tested or deployed without evidence.
- Simple, clear explanations.

## Current status (as of initial documentation)

This is a **documentation and engineering-planning exercise**.

- No authoritative, complete Rusty source archive or source workspace has yet been supplied and verified in this work.
- Therefore no complete source audit has been performed.
- No proposed changes have been implemented.
- No offline tests have been claimed as passed.
- No production deployment has been claimed.

The most urgent known reliability issue is the **Workers KV free-tier write limit** (see below and in the Decision Log).

## Documents in this repository

| Document | Purpose |
|----------|---------|
| [FROZEN-SPECIFICATION.md](FROZEN-SPECIFICATION.md) | Agreed design requirements and behavioural rules |
| [DECISION-LOG.md](DECISION-LOG.md) | Key decisions, including the KV write-limit incident |
| [RESPONSIBILITIES.md](RESPONSIBILITIES.md) | Roles of Owner, ChatGPT and Grok |
| [WORK-PLAN.md](WORK-PLAN.md) | Immediate next steps, testing requirements and migration approach |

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

*Initial documentation created 2026-12-09. No further changes until reviewed.*
