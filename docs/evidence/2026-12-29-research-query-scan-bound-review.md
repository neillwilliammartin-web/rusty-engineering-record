# Offline research-query scan-bound review

**Recorded:** 2026-12-29T22:07:04.745Z UTC  
**Repository:** neillwilliammartin-web/rusty-engineering-record  
**Audited source head:** e6495483baab39b7db91226796150c510fac8772  
**Scope:** Research repository hot reads and their current index support. Local synthetic SQLite only.

## Queries and bounds

### Joined conversations

- `getNextJoinedConversationWorkUnit` selects from the newest 2,000 `joined-conversation` records, then applies due-state JSON checks, completed-work-unit exclusion, and due-order sorting.
- `listDueJoinedConversations` uses the same 2,000-row recent window and returns at most 200 records. It remains a compatibility/fallback method in the Workflow selection path.
- The 2,000-row universe is a hard query bound, though the JSON due-state and ordering work still applies within that window.

### Discussion discovery context

- `listDiscussionDiscoveryContext` independently caps each of four histories at 2,000 rows: joined discussions, joined conversations, muted discussions and discussion candidates.
- Its index-backed windows are bounded individually. The maximum logical history window is therefore four independent 2,000-row streams, not one 2,000-row total.
- This method aggregates compact JSON projections in D1 instead of transferring and parsing full historical payloads in Worker code.

### Discussion-candidate selection

- `getNextDiscussionCandidateWorkUnit` uses the 72-hour freshness cutoff on indexed `created_at`, plus a JSON source/first-discovered timestamp check as the authoritative freshness condition.
- It applies several JSON-based eligibility, retry, skip, terminal and completed-work-unit filters.
- It orders eligible candidates by JSON score and discovery time, then returns at most 12 candidates when recent community history is supplied, otherwise one.
- **Important:** the final LIMIT bounds returned candidate rows, not the number of rows inspected. The 72-hour indexed range has no explicit row-count ceiling. Its scan cost can therefore grow with candidate arrival volume during that period.
- The selector subsequently reorders the small returned set using recent community history. A naive early LIMIT or index-only ordering change could alter which candidate is selected and must not be made without differential equivalence tests.

## Offline SQLite evidence

A deterministic synthetic fixture contained 60,000 research records across six kinds, including 24,126 discussion candidates and 4,923 joined conversations. For the fixture's 72-hour cutoff:

- 2,430 discussion candidates fell within the 72-hour indexed created_at range.
- The recent joined-conversation window returned exactly 2,000 records.
- `EXPLAIN QUERY PLAN` for the recent joined-conversation window used `idx_rusty_research_kind_created_id` with `kind=?`.
- `EXPLAIN QUERY PLAN` for the discussion-candidate freshness window used `idx_rusty_research_kind_created_id` with `kind=? AND created_at>?`.
- The four discovery-history CTE windows each used the same composite kind/created/id index.
- This is synthetic SQLite evidence, not live D1 rows_read, not a production throughput estimate and not an account-level daily governor measurement.

## Decision

No query rewrite or schema/index change is justified by this evidence alone. Keep the current selection semantics. Treat discussion-candidate 72-hour range size as a remaining scan-bound gap.

A safe next step is to measure realistic candidate volume and test a bounded candidate-selection strategy against the current selector across adversarial distributions: high-scoring old candidates, many terminal/skipped/deferred rows, future retry times, prompt-version exceptions, recent-community history reordering and completed work-unit exclusions. Any candidate cap must preserve the selected candidate or explicitly prove an owner-approved change to selection semantics. Do not assume a top-N score index can preserve the current dynamic community-history reordering.

## Safety and limitations

No Cloudflare, D1, KV, Worker, Workflow or Moltbook operation occurred. No production records were used. No source code, schema, migration, release configuration or public activity changed. This is a source/query-plan review with synthetic offline evidence only.