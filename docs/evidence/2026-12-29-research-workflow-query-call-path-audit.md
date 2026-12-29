# Research Workflow query-call-path audit

**Recorded:** 2026-12-29T22:08:34.341Z UTC  
**Audited source head:** c7349dae24bc53686585fd2798629abfa47ac00d  
**Scope:** Actual call paths and existing regression coverage for D1 research selection.

## Selection query call paths

- `runResearchWorkflowUnitStep` loads a selection context only when the durable envelope has no current work unit. Once selected, the work-unit ID is carried in the envelope; the following execution step does not repeat the initial selection lookup.
- After a completed unit, the coordinator refreshes selection context to choose the next unit using the updated completed-work-unit keys and post-execution request-budget snapshot. This is intentional: conversation records, candidate retry state, discovery-created candidates, RSS cursor and remaining protected thread reads can change during execution.
- The coordinator's comment says only discovery needs a fresh projection, but the actual condition refreshes after discovery, candidate, conversation and RSS units. This is consistent with the need to see those respective durable state changes; the comment is not evidence that those reads are redundant.
- Joined-conversation selection is conditional: Profile A does not load it; the Profile B protected discovery scan takes precedence while due; it is not loaded when the protected thread-read lane is exhausted.
- Candidate selection is conditional: Profile B defers it while protected discovery is pending and does not load it after the protected thread-read allowance is exhausted. Profile B also loads at most 10 recent public comments for diversity ordering alongside an eligible candidate shortlist.
- RSS schedule/cursor reads are deferred until no conversation or candidate is selected and discovery is not due. The cursor is fetched by exact primary-key ID where supported.

## Research-cycle read paths

- Discovery aggregation uses one D1 query with four independently bounded history windows (up to 2,000 each). When a specific candidate work unit is active, candidate history is omitted from that query and the selected candidate is loaded by ID.
- The non-Workflow conversation fallback uses the bounded due-conversation query (up to 2,000 recent rows examined, up to 100 returned); a selected Workflow conversation instead reads its exact record by primary key.
- Daily recommendation planning, when due and eligible, loads five separate bounded history lists (RSS items, discussion candidates, observations, Rusty recommendations and owner recommendations; each requested at up to 500). These are separate kind-indexed queries. They are not part of every research unit selection and are lower-priority work after public work.

## Existing test coverage

- `tests/worker/research-workflow-coordinator.test.js` asserts a one-row conversation selector is refreshed after completion, candidate selection is refreshed after candidate completion, community history is loaded with candidate selection, consumed thread-read budget is applied before the next selection, and RSS cursor is refreshed before selecting the next feed.
- `tests/research/d1-research-repository.test.js` checks the candidate 72-hour indexed freshness condition and EXPLAIN plans for discovery, due-conversation and candidate queries using `idx_rusty_research_kind_created_id`.
- The tests confirm intended call semantics and index selection; they do not measure live D1 rows_read or production query costs.

## Decision

No selection refresh was removed. Those refreshes are necessary to avoid stale durable state or stale request-budget decisions. No change to SQL, indexes or query limits is justified by the call-path audit alone.

Remaining measurable gap: candidate selection's indexed 72-hour `created_at` range has no explicit row-count ceiling. A hard cap would need a differential proof that the selected candidate remains equivalent under eligibility filters, completed keys and community-diversity ordering. Do not replace this with a naive top-N cap.

## Safety

Source and test review only. No Cloudflare, D1, KV, Worker, Workflow, production or Moltbook operations. No code, migration or release configuration changed.