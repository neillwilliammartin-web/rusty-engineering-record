# Research repository read helpers — pre-change admission audit

**Recorded:** 2026-12-30T18:38:32.730Z UTC  
**PR:** #1611  
**Reviewed head:** `69401388a08524a4d309cbcdfe47e361244e915b`

## Finding

Five active read operations in `src/research/d1-research-repository.js` still use generic `firstBounded(sql)` or `all(sql)` helpers, which call provider `db.prepare(sql)` without query-ID admission:

1. `listDiscussionDiscoveryContext`: four independently bounded recent-history windows, with an optional candidate window.
2. `listDueJoinedConversations`: a 2,000-row recent joined-conversation source window, due/follow-up filtering and a bounded output limit.
3. `getNextJoinedConversationWorkUnit`: a 2,000-row source window, due sorting and completed-work-unit exclusion.
4. `getNextDiscussionCandidateWorkUnit`: a freshness-bounded candidate source window and multiple due/terminal/retry filters, with a bounded source/output limit.
5. `listDiscussionCandidateWorkUnits`: a bounded recent candidate history read.

The SQL is fixed apart from the optional candidate branch in operation 1. The result limits alone do not establish universal pre-execution admission; these paths must be catalogued with strict binding validation before the generic helpers can be removed.

## Planned correction

- Give each fixed SQL shape an exact query ID; use two fixed variants for discovery context with/without candidate history.
- Validate each operation's exact binding count, bounded integer limits, timestamps, prompt version, and completed-work-unit JSON.
- Route all five reads through `prepareAdmitted()` before provider preparation.
- Preserve existing CTE windows, result ordering, filtering and return shapes.
- Add provider-boundary tests that reject malformed bindings before provider `prepare()`, plus existing repository-level behaviour tests.

## Safety boundary

No D1 schema/index changes, no migration, no production database reads/writes, no Worker deployment, no Workflow dispatch, no schedule changes, and no public Moltbook activity. This is a source-only admission correction. Full exact-head CI remains required.
