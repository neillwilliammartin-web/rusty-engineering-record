# D1 daily-governor key lookup schema and exact-head CI evidence

**Recorded:** 2026-12-30T13:53:40.632Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`  
**Observed PR head:** `a7464843320cc5899b72bca122734b1d3381cac9`

## Schema/index proof

Reviewed `migrations/0003_persistent_heartbeat_runtime.sql` on the candidate branch. The `rusty_runtime_records` table declares:

`PRIMARY KEY (record_type, record_id)`

The daily-governor read query uses three equality-constrained pairs on those exact primary-key columns. Each OR arm therefore performs a primary-key lookup; the query cannot scan the full table for these records. This closes the previously noted missing schema/index proof for `daily-governor-read-records`. No schema or production migration was changed.

## Exact-head workflow status

For the observed PR head, `a7464843320cc5899b72bca122734b1d3381cac9`:

- Rusty source CI run 52763829123: success. The full offline test suite, exact-commit acceptance proof generation, reproducible production build, artifact hashing, dry-run upload and isolated build stages all completed successfully.
- Independent Cron wake watchdog run 52763829193: success.
- First-pass writing regression run 52763829166: success.
- Candidate offline CPU profile run 52763829071: success; offline diagnostic only, not production CPU acceptance.
- Rusty fast PR feedback run 52763829143: still in progress at the time of this record; do not claim complete until its run concludes.

Earlier run IDs 52763733086 and 52763732948 were cancelled and are not counted as passes. The newer exact-head runs above supersede them for this checkpoint.

## Remaining SQL boundary inventory

A source scan of the three remaining repository modules found these legacy provider-boundary helpers/calls:

- `src/persistence/d1-heartbeat-repository.js`: three generic helper calls (`firstBounded`, `all`, `run`) plus one direct research-record insert at line 466.
- `src/research/d1-community-action-budget.js`: two generic helpers plus four direct prepare sites (candidate-window checks, reservation write, and reconciliation/read paths).
- `src/research/d1-research-repository.js`: three generic helpers and a four-statement batch at lines 590–605.

This is an inventory only. The generic helpers contain variable SQL shapes and cannot safely be admitted by a loose string or table-name check. Each fixed statement needs a stable catalogue ID and exact bind validator; dynamic statements need either a finite reviewed set or a deny-before-provider design. The four-statement research batch must be admitted atomically before the first provider prepare.

## Safety

No live Cloudflare call, production D1 read/write/migration, Worker deployment, synthetic heartbeat, challenge replay or public Moltbook action was performed. PR #1611 remains draft and unmerged. Universal D1 pre-execution admission remains a hard release blocker.
