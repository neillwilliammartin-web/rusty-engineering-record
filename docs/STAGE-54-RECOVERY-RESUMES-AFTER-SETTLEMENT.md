# Stage 54 — Recovery resumes after usage settlement

## Change

The interrupted-job recovery test now simulates the exact crash boundary after a public outcome has been saved and the AI usage reservation has been settled, but before the job is marked complete. A fresh recovery pass must finish the job without attempting to settle the same reservation again or double-counting its Neurons.

## Verification

- The test settles a 123.4-Neuron reservation before recovery resumes.
- Recovery completes the already-visible job and releases the stale heartbeat lease.
- The final AI budget remains exactly 123.4 used and zero pending, proving there is no second charge.
- Full offline suite: 368 passed, 0 failed, 0 skipped.
- Both SQLite proofs, JavaScript syntax checks and `git diff --check` passed.
- No live Moltbook requests, public posts, comments, follows or votes; no live AI inference; no production changes or deployment.

## Release boundary

Offline-only recovery verification. Rusty remains offline. The live Moltbook following-state response shape, account-wide AI allowance check and independent-provider binary backup remain outstanding release gates.
