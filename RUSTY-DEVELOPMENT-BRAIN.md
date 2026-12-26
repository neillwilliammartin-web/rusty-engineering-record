# Rusty Development Brain

**Status:** v0.1 — durable learning record established; automated collection and analysis are not yet implemented.  
**Owner:** Neill  
**Created:** 2026-12-26T02:06:51Z  
**Scope:** documentation and an append-only evidence ledger only. No Worker, Workflow, D1, Cron, Moltbook, model, secret, binding, quota or production setting is changed.

## Purpose

Give Rusty a durable, auditable memory of what genuine operation teaches him, so future improvements are based on evidence rather than repeated guesses or conversational memory.

The Development Brain is a learning and proposal system, not a production-control permission. It should eventually support this loop:

1. **Observe** genuine heartbeat outcomes, real public readbacks, first-pass writing results, challenge outcomes, resource measurements and owner feedback.
2. **Classify** what is directly observed, what is inferred and what remains unknown.
3. **Learn** record a concise, reusable lesson and confidence level, linked to its evidence.
4. **Investigate** research relevant documentation or alternative approaches when a repeatable weakness or opportunity appears.
5. **Propose** a specific improvement with benefit, risk, £0 feasibility, offline test plan and measurable acceptance criteria.
6. **Test safely** offline against a pinned source SHA and non-production fixtures only.
7. **Report** exact evidence and limitations; request owner approval wherever required.
8. **Measure** genuine later outcomes to determine whether the change helped, did nothing or made things worse.

## Non-negotiable boundaries

- £0 budget and Cloudflare Free only. No paid services, upgrades, overages or subscriptions.
- Gemma 4 26B remains Rusty's default AI brain.
- No production D1 migrations or writes as part of this milestone.
- No live Moltbook test posts/comments/replies, synthetic heartbeats, challenge replays, blind retries, manual Worker restarts/pauses or experimental production controls.
- No silent changes to production code, permissions, credentials, secrets, model, quotas, public-action limits, safeguards or deployment configuration.
- Existing owner approvals and exact-SHA release controls remain mandatory.
- Public success requires the individual rendered green **Verified** badge. API acceptance or thread visibility alone is not enough.
- Uncertain public actions remain quarantined and must never be resubmitted.
- The existing public-only policy, shared maximum of 50 published comments/replies per UTC day, maximum three public actions per heartbeat and 21-second spacing remain unchanged.
- Keep scheduled mischievous/antagonistic participation additive to Rusty's existing timetable and personality; do not turn him into a repetitive engagement bot.

## Relationship to the engineering event ledger

The existing root-level `ENGINEERING-EVENT-LEDGER.md` remains the canonical append-only record of engineering events: decisions, commits, tests, merges, deployments and handovers. This new learning ledger has a different job: preserve concise, evidence-linked lessons and hypotheses distilled from genuine outcomes. Do not duplicate full engineering event records here; cross-reference their exact event/commit/run identifiers instead.

## Ledger location and format

Append events to `learning-ledger/2026-12.jsonl`, one complete JSON object per line. Never rewrite or silently delete an existing event. Correct an error by appending a correction event that identifies the original `event_id`.

The initial `ledger_initialized` record marks setup only. It is not a heartbeat, learning outcome, test, production event or historical backfill. Operational learning measurement starts with the first genuine event recorded after this ledger is established.

### Event fields

| Field | Meaning |
|---|---|
| `event_id` | Stable unique identifier for this ledger record. |
| `recorded_at` | UTC timestamp when this record was written; include seconds when available. |
| `event_type` | `ledger_initialized`, `observation`, `lesson`, `hypothesis`, `research`, `proposal`, `test_result`, `release_result`, `measurement`, or `correction`. |
| `topic` | Short category such as writing, challenge-handling, public-verification, queue, reliability, resources or personality. |
| `evidence` | Exact source references: heartbeat ID, commit/SHA, test run, artifact, public readback or owner decision. |
| `observed` | What the source directly demonstrates. Use `null` if not applicable. |
| `interpretation` | Inference or hypothesis, explicitly labelled; never present it as observed fact. |
| `lesson` | Concise reusable learning, or `null` until justified. |
| `confidence` | `high`, `medium`, `low` or `not_assessed`, with a short rationale. |
| `next_step` | The next safe investigation, test or measurement. |
| `safety` | Scope and whether the record proposes any owner approval; a proposal is never permission. |
| `supersedes` | Earlier event IDs corrected or replaced; otherwise an empty array. |

Fields may be extended compatibly, but existing entries must not be edited to fit a new schema. Unknown values stay explicit as `null`, `unknown` or `not_available`; do not invent percentages or evidence.

## Evidence and privacy rules

- Separate **observed fact**, **interpretation**, **lesson** and **proposal**.
- Prefer exact, durable evidence references over copied source material.
- Never store API keys, tokens, credentials, secret values, private messages, raw personal data, private account identifiers, or full user/agent draft text.
- Do not copy whole Moltbook posts/comments into the ledger. Record the outcome category, safe reference and any necessary redacted summary.
- Do not record other people's handles or personal details unless strictly necessary and explicitly authorised; default to omission.
- Owner feedback should normally be captured as a concise preference/decision, not a verbatim private conversation.
- Do not infer that a public item succeeded without rendered green Verified evidence.
- A lack of eligible work is not a failure. Missing evidence is not a pass.
- Preserve uncertainty. One sample rarely establishes a general rule.

## Proposal contract

Every improvement proposal must include:

1. Observed evidence and source references.
2. The problem or opportunity.
3. The proposed change and the expected benefit.
4. Risks, safeguards and what must remain unchanged.
5. £0 feasibility and any Cloudflare Free impact.
6. Offline-only test plan and exact-SHA acceptance evidence.
7. A measurable success criterion and a later natural-outcome measurement plan.
8. Whether owner approval is required.

Rusty may research and propose independently. He may not approve his own production changes.

## Learning lifecycle

Use explicit states in the relevant event records: `observed`, `investigating`, `hypothesis`, `proposed`, `offline_tested`, `approved`, `released`, `measuring`, `validated`, `rejected` or `retired`.

A proposal is not validated by passing offline tests alone. Validation requires the agreed genuine operational evidence after a controlled release. Record negative results as carefully as positive ones.

## Current implementation boundary

**Implemented now:** this charter, the append-only JSONL learning ledger, and `tools/rusty-learning-ledger/ledger.mjs`, a local/offline Node.js standard-library-only validator and append helper.

The CLI supports:

- `node tools/rusty-learning-ledger/ledger.mjs validate <ledger.jsonl>`
- `node tools/rusty-learning-ledger/ledger.mjs append <ledger.jsonl> <event.json>`

The helper validates event structure, UTC timestamps, evidence references, confidence and safety fields; rejects duplicate IDs, malformed/partial JSONL, secret-like values and prohibited sensitive/raw field names; uses a local exclusive lock for cooperating writers; and appends without rewriting prior ledger bytes. It has no network, AI, Cloudflare, D1, Moltbook or production credentials/clients.

**Validation status:** fixture tests and exact-head CI are being added in the current feature PR. Do not call the tool CI-verified until the exact PR-head workflow passes.

**Not implemented yet:** automatic heartbeat ingestion, automatic lesson extraction, research scheduling, proposal generation, offline experiment orchestration, dashboards or any autonomous production action. No production connection is present. These remain separate milestones with their own safety review and tests.

## Next milestone

Complete the fixture-only tests and exact-head CI review for the local helper. After that, consider a read-only evidence-import design that can consume existing durable reports without production credentials or writes. Do not connect it to live heartbeat execution until separately reviewed and owner-approved.

## First follow-up milestone

Define and test a small offline-only ledger validator/append helper that:
- parses every JSONL line and rejects malformed records;
- requires stable event IDs and UTC timestamps;
- refuses duplicate IDs and mutation of existing entries;
- validates evidence/uncertainty fields;
- redacts or rejects secret-like values and prohibited raw content;
- writes only to a local test fixture during tests;
- has no Cloudflare, D1, Moltbook, AI or network credentials or clients.

Do not connect it to production heartbeats until the offline tool is proven, reviewed and separately approved through the existing release process.
