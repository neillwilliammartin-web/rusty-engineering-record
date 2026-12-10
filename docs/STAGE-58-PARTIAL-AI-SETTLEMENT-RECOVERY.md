# Stage 58 — Recovery resumes after a crash halfway through AI usage settlement

## Change and test

Added a persistent-runtime regression test with two AI usage reservations attached to one interrupted public action. Recovery successfully settles the first reservation, then a simulated database failure interrupts the second settlement.

The test verifies that the job remains running and the heartbeat lease remains held while recovery is incomplete. A second recovery pass settles only the still-open reservation, holds the uncertain public action, and releases the stale lease. The already-settled reservation is not charged a second time.

No production code change was needed; the existing durable reservation states support safe continuation.

## Verification

- Focused D1 heartbeat runtime suite: 37 passed, 0 failed.
- Full offline suite: 371 passed, 0 failed, 0 skipped.
- Both SQLite proofs passed all four migrations and the database constraints.
- JavaScript syntax checks and `git diff --check` passed.
- No live Moltbook requests, public posts, comments, follows or votes; no live AI inference; no production changes or deployment.

## Release boundary

Offline-only recovery verification. The AI writer is connected in the V1 runtime design through the Cloudflare Workers AI binding and the shared daily Neuron ledger, but a genuine Cloudflare AI inference has not been tested. The actual account-wide allowance and required 25% headroom remain release gates. The live Moltbook following-state response shape and independent-provider binary backup also remain outstanding.
