# D1 governor coverage and live CPU acceptance — source audit

**Recorded:** 2026-12-30T19:46:52.861Z UTC  
**Reviewed candidate:** `8e16902baf5e775a4846fde029c59f456431313c`  
**PR:** #1611

## Source findings

1. `src/persistence/d1-usage-meter.js` explicitly documents that its counters cover D1 work made through the current Worker binding only. It is not an account-wide ledger.
2. The metered wrapper records row counts from D1 `all()`, `run()` and `batch()` result metadata. D1 `first()` does not expose the required row counters in this wrapper and is deliberately marked unknown rather than estimated.
3. The scheduled preflight in `src/worker/index.js` reads the operation-mode record and reserves the heartbeat through the metered database wrapper. Workflow-step code separately meters its own database work.
4. The daily governor validates a fresh account-wide snapshot, including a completeness watermark covering the whole requested reporting window. Missing or invalid watermark rejects the snapshot. The five-minute poller offset is not treated as proof of completeness.
5. The account-wide snapshot and the Worker-local ledger serve different purposes. The local ledger cannot prove that every Rusty Worker/script/database in the Cloudflare account is included. That requires a read-only account inventory and reconciliation against the actual account's D1 databases and Workers.

## Decision

No source patch is made from this audit. Do not weaken the completeness-watermark requirement or relabel the Worker-local meter as account-wide. A deployment that fails closed before normal work would not provide a valid real-world CPU measurement.

## Next safe path

- Complete source-only review and CI on the exact candidate.
- Obtain explicit owner authorisation before any live Cloudflare read, including account D1/Worker inventory or a production job-history row count.
- Once authorised, reconcile the actual account resources and confirm the job-history ceiling without writes.
- Only after the live safety gates are genuinely satisfied should the candidate be considered for deployment and judged using natural `:15`/`:45` production CPU observations.

## Safety

No live Cloudflare request, production D1 query, migration, Worker deployment, schedule change, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook write was performed during this audit.
