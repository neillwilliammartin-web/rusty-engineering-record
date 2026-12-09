# Work Plan

This plan is ordered and deliberately cautious. No production changes occur without explicit owner approval.

---

## Immediate work (completed in this step)

Publish the five core documentation files:

1. README.md
2. FROZEN-SPECIFICATION.md
3. DECISION-LOG.md
4. RESPONSIBILITIES.md
5. WORK-PLAN.md

After publication, provide ChatGPT with the exact repository links and a list of what was created.

**No further repository changes** until ChatGPT has reviewed the published documents.

---

## Next engineering priority

1. Obtain the authoritative source of the current Rusty implementation.
2. Catalogue every routine Workers KV write and the current durable records.
3. Investigate the KV write-limit incident in the actual code (once source is available).

No source or deployment work is to be fabricated. If the source is not yet available, that fact remains recorded as an unknown.

---

## Migration plan (intended sequence)

1. Obtain and catalogue the authoritative source.
2. Catalogue all KV writes and current durable records.
3. Prepare a recoverable archive of the current state.
4. Build and test the D1-based design **offline**.
5. Run shadow reads where safe.
6. Move operational records to D1.
7. Introduce unique job IDs, idempotency, scheduled slots and action states.
8. Verify notifications and recovery behaviour.
9. Measure actual AI and CPU use under realistic load.
10. Carry out a gradual, owner-approved production cutover with a clear rollback option.

Each step requires evidence before the next is claimed complete.

---

## Testing gate (before any production deployment)

A complete offline integrated test covering the full daily cycle is required. Partial tests are insufficient.

The test suite must exercise at least the items listed in the Frozen Specification (48 heartbeats, five original posts, comment/notification limits, time-zone handling, idempotency, crash recovery, KV 429 behaviour, D1 records, AI accounting, personality constraints, empty queues, failure isolation, etc.).

Test results must record:

- Exact candidate / version under test
- Full test list
- Pass / fail counts
- Complete failure details

No production deployment proceeds without these results and owner approval.

---

## Standing rules

- £0 only. Stay inside free-tier limits.
- No unapproved production changes of any kind.
- Honest status reporting at every stage.
- A resource failure locks only the work that depends on that resource.

---

## Current open blockers

- Authoritative source not yet supplied and verified.
- Therefore current KV write inventory is unknown.
- No offline integrated test results exist yet.
- Actual free-tier consumption numbers have not been measured in this work.

These blockers must be resolved with evidence before design implementation or production work begins.

---

*Plan established 2026-12-09 with the initial documentation set.*
