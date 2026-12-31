# Runtime-record secondary/tertiary-key reads — pre-change audit

**Recorded:** 2026-12-30T18:32:08.137Z UTC
**PR:** #1611
**Reviewed branch head:** `310e2f40703fc9e6380fbe41bb8bb256ebbce2d1`

## Operations

Five generic first-row lookups remain in the idea-use and post-draft paths:

- `idea_use` by `secondary_key=cardId` in `saveIdeaUse` and `recordIdeaPerformance`.
- `idea_use` by `tertiary_key=postSlotKey` in `saveIdeaUse`.
- `post_draft` by `secondary_key=postSlotKey` in `savePostDraft` and `getPostDraftBySlot`.

Migration 0003 defines unique partial indexes `idx_rusty_runtime_secondary(record_type,secondary_key)` and `idx_rusty_runtime_tertiary(record_type,tertiary_key)`. The current queries are fixed and use `LIMIT 1`, but they still pass through generic `firstBounded` without catalogue admission.

## Planned correction

- Add exact catalogue entries for the secondary-key and tertiary-key reads.
- Force the corresponding deployed index and include the matching non-null predicate for the partial index.
- Allow only `idea_use` and `post_draft` for secondary-key reads, and only `idea_use` for tertiary-key reads.
- Validate the key as non-empty, at most 512 characters and free of control characters.
- Route all five call sites through `firstAdmitted`.
- Add invalid-key provider-boundary and valid query-plan coverage.

No production D1 query, migration, schema change or live action.
