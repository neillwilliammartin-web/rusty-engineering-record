# Daily reservation batch catalogue migration — post-change evidence

**Recorded:** 2026-12-30T13:42:49.935Z UTC  
**PR:** #1611  
**Reviewed branch head:** `f1fd420bf93eae07926bc76e18176fb22d0109a2`

## Source changes

- `src/persistence/d1-heartbeat-repository.js` blob `2220cf58f5fc8804b2b22d96e4621f28c4a93512`: four exact SQL templates have stable IDs. Validators enforce positional arity, UTC-day values, timestamp values, and equality constraints for repeated identity/time bindings. The daily usage reservation batch now calls `db.batchAdmitted(specifications)`.
- `src/persistence/d1-heartbeat-runtime.js` blob `f5acc99d03e848c025cef4c7f2b0e71699c8b2d1`: the standard heartbeat runtime creates the trusted reservation catalogue internally and passes it into `createMeteredD1Database`.
- `tests/persistence/d1-heartbeat-repository.test.js` blob `689a53a46fa6e4af8faff010271c2224bd72b5e5`: the SQLite D1 fixture now supplies the same metered admitted-batch implementation to repository tests.

## Preserved behavior

- Non-AI reservation remains two statements in the original order.
- AI reservation remains four statements in the original order.
- Original SQL, binding order, result indices, and usage/AI allowance interpretation are retained.
- Catalogue validation for all batch members happens before the provider prepares any statement, through the existing atomic `batchAdmitted()` implementation.

## Validation state

- GitHub workflow-run lookup for the exact latest head returned no runs at the time of this record; combined commit status was empty.
- No local test runner was available in this repository tool session. Therefore this change is **not yet test-verified**.
- The earlier generic catalogue tests cover unknown IDs, invalid bindings, and atomic rejection before provider calls, but the new repository integration still needs exact-head CI confirmation.
- The query catalogue remains a partial slice. Other heartbeat SQL helpers, another heartbeat batch, research/community repositories and other execution paths remain on legacy `prepare()`/`batch()`. Universal default-deny is not achieved.

No live Cloudflare calls, production D1 reads/writes, migration, Worker deployment, synthetic heartbeat or Moltbook public action.
