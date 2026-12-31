# Research vote-decision claim — pre-change record

**Recorded:** 2026-12-30T15:15:43.887Z UTC  
**Branch:** `fix/rusty-d1-governor-20261230`  
**PR:** #1611  
**Pre-change head:** `16780bb77f883e6d7eb5bba63797ccf32f7a33ae`

## Existing behaviour reviewed

- `claimVoteDecision(record)` performs an INSERT into `rusty_research_records` with `ON CONFLICT(id) DO NOTHING`.
- It binds seven values: record ID, fixed kind `vote-decision`, fixed lane `moltbook`, subject ID, creation timestamp, current update timestamp, and serialized payload.
- The method validates the basic vote shape before SQL: ID, kind, subject ID, creation timestamp, direction (`up`/`down`), and target type (`post`/`comment`). It then updates the in-memory record cache only when D1 reports one inserted row.
- The statement still goes through the generic `run(sql, ...values)` helper, which calls provider `prepare` before any query-catalogue admission. The existing catalogue has a similar create-if-absent statement but does not admit this vote-specific SQL identity and payload contract.

## Intended narrow change

Add one exact catalogue entry for the existing vote-decision INSERT, with seven-binding validation and payload-to-binding identity checks. Change only `claimVoteDecision` to call `prepareAdmitted(...).run()`. Add provider-call tests proving invalid values are rejected before provider prepare and valid values prepare/run the exact statement once. Preserve the INSERT conflict behaviour, cache update rule, and return value.

## Safety

Source-only work on draft PR #1611. No live Cloudflare call, production D1 query/write/migration, Worker deployment, synthetic heartbeat, challenge replay or public Moltbook action was performed.
