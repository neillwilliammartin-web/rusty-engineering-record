# Stage 53 — Conservative AI usage recovery after an interrupted public action

## Change

The stale-action recovery path was settling any still-pending AI usage reservation as `1`, even when the saved reservation estimate was much larger. That could undercount Workers AI usage after a crash and make the next heartbeat believe more free allowance remained than was safe.

Recovery now settles each matching pending AI usage reservation at its full saved estimate and labels it `estimated`. If the estimate is missing or invalid, recovery stops with an explicit error rather than silently undercounting. This applies both when the public action cannot be confirmed and when public readback confirms that it appeared; the AI usage itself is still unmeasured in either recovery case.

## Test-first evidence

A new interrupted-action regression reserved 123.4 Neurons, simulated a stale heartbeat and unavailable public readback, and checked the final daily budget. It failed against the old code: only 1 Neuron was counted. The correction made the test pass with all 123.4 Neurons charged. The positive-public-readback recovery test was also extended to prove that its pending AI estimate is fully charged.

## Verification

- Focused D1 heartbeat runtime suite: 34 passed, 0 failed.
- Full offline suite: 368 passed, 0 failed, 0 skipped.
- Both SQLite proofs passed all four migrations and database constraints.
- JavaScript syntax checks and `git diff --check` passed.
- No live Moltbook requests, public posts, comments, follows or votes; no live AI inference; no production changes or deployment.

## Release boundary

Offline-only recovery/accounting correction. Rusty remains offline. The live Moltbook following-state response shape, account-wide AI allowance check and independent-provider binary backup remain outstanding release gates.
