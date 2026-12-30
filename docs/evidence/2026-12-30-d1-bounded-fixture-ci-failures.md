# Full source CI failures — bounded D1 fixtures

**Recorded:** 2026-12-30T05:51:32Z  
**Run:** #52689738191, candidate head `2a55b20a6e847628872342f5a51965ebd3f22ef4`  
**Scope:** Offline-only diagnosis. No live D1 or Cloudflare operations.

## Exact failures

The full source suite ran 2,683 tests: 2,677 passed, 6 failed.

1. `daily usage reservation counter initialises above the cap and fails closed`: read-side sentinel throws before the reservation counter can initialise to the 1,001 overflow value. The reservation path should rely on the counter's own bounded 1,001-row initialisation and return the existing explicit daily-limit denial; read-only aggregate paths retain the sentinel exception.
2. `community budget snapshots use the active-only index and ignore released history`: test query capture matches a whitespace-specific SQL fragment and misses the current compact predicate.
3–4. Two concurrent reservation tests: the SQLite fake starts overlapping BEGIN transactions on one connection. Production D1 batch is atomic; the offline fake needs a serialized batch queue.
5. `daily budget snapshot uses the day-scoped usage-reservation index`: fixture inserts 1,500 rows for the same UTC day, exceeding the newly enforced 1,000-row daily ceiling. Keep the 3,000-row cross-day history but reduce the current-day portion to 1,000 and assert the corresponding total.
6. `community budget snapshot and reservation use day and idempotency indexes on large history`: the separate community test fixture does not create the partial active-only index from migration 0013 before checking its plan.

## Planned correction

- Move the usage-ledger preflight call out of `reserveUsage`; its atomic counter already performs the MAX+1 initialization and denies before the aggregate. Keep preflight on all read-only aggregate methods and in the community repository's shared-usage admission path.
- Make the SQLite fake serialize batch transactions.
- Correct test SQL capture to match the actual predicate.
- Align the day-scoped index fixture with the enforced 1,000/day cap.
- Create migration 0013's active-only partial index in the offline community test fixture only. Do not add migration 0013 to the Worker PR or apply it live.

## Safety

All changes are test/source-level only. PR #1611 remains draft. No production D1, Worker, Moltbook, scheduled poller or public activity was touched.
