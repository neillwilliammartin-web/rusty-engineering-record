# Native D1 first semantics and bounded repository reads

**Recorded:** 2026-12-30T13:24:19.130Z UTC  
**PR:** #1611  
**Code head under test:** `46725ae9100d72f6e7c60f243e1bddb882ff7e88`

## Finding and correction

The metered statement wrapper previously implemented `.first()` by calling provider `.all()`, then discarding all but the first row. That could materialise an unbounded result set even when the caller requested one row.

The wrapper now delegates to the provider's native `.first(columnName)` and records usage metadata as unknown, because the native return shape does not include D1 row counters. Provider errors are rethrown unchanged and also recorded as unknown. The meter never fabricates a zero or one-row count.

Reviewed internal single-row repository callers were moved to a `firstBounded` helper backed by `.all()`. This helper is used only for statements whose SQL/schema has a one-row guarantee: primary/unique-key lookups, explicit `LIMIT 1` selectors, scalar aggregate projections, and single-row `INSERT ... RETURNING`. The two runtime-record idempotency lookups and reservation ID lookups now state `LIMIT 1` explicitly. The Worker operation-mode preflight also uses `LIMIT 1` and `.all()`.

## Regression coverage

The usage-meter fake provider now distinguishes native `.first()` from `.all()`. Tests assert:
- normal row, optional-column and null return shapes are preserved;
- `.first()` calls the provider's native method and never calls `.all()`;
- metadata is recorded as unknown, not zero;
- provider errors are rethrown unchanged and recorded as unknown.

## Source inventory boundary

A scan of all 91 JavaScript source files found native `.first()` use remaining only in the generic metered wrapper and the isolated/local workflow test-entry modules. Those test-entry modules use raw D1 directly and are not routed through the metered wrapper; their calls are existing test-harness reads, not production scheduled-path wrapper calls. The production repository call sites identified in the inventory have been converted to bounded reads.

## Verification status at record time

- GitHub Actions run for exact code head: `52759078415`.
- Targeted research/editorial regression step: passed.
- Release workflow YAML validation: passed.
- Release approval validator fixture tests: passed.
- Full offline test suite: in progress at time of record.
- Build/reproducibility/isolated runtime checks: pending.
- No production D1 calls, migration, Worker deployment, heartbeat, or public Moltbook action was performed.
- PR #1611 remains draft and unmerged.

## Final exact-head verification

**Recorded:** 2026-12-30T13:30:18.385Z UTC  
**Exact head:** `8ae7d4911d27b243b882a9999bff33a53d41b571`

- Source CI `52759957937`: PASS. Full offline suite **2,700 passed, 0 failed**; targeted research/editorial regressions **192/192**; release-validator fixtures **11/11**.
- Exact-commit offline proof generation: PASS.
- Production build dry-run: PASS.
- Repeat build reproducibility: PASS.
- Deployable archive and exact prebuilt candidate dry-run: PASS.
- Isolated build and isolated D1/KV runtime dry-run: PASS.
- First-pass writing regression `52759957934`: PASS.
- Independent Cron wake watchdog `52759957912`: PASS.
- Fast PR feedback `52759957872`: PASS.
- Offline CPU profile `52759957911`: PASS. It remains local Node diagnostic evidence, not Cloudflare Worker CPU evidence.
- The source and test changes in this record are verified on the exact head above. No production D1 call, migration, Worker deployment, heartbeat, or public Moltbook action was performed. PR #1611 remains draft and unmerged.
