# Dynamic usage-reservation insert — pre-change admission audit

**Recorded:** 2026-12-30T19:23:09.167Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`

## Finding

`reserveUsage()` still executes its final reservation INSERT through the generic `run(sql,...values)` helper. This is the central write that reserves capacity before an external operation.

The SQL is assembled from bounded configuration:
- the reservation chain is capped at three entries;
- cap rows are built from the chain (one to three UNION ALL branches);
- legacy community-writing accounting is included only when that configured limit is enabled;
- the shared ordinary-comment budget guard is included only when the chain contains `commentReplyAttempts`;
- all daily accounting remains inside the atomic INSERT ... SELECT ... WHERE NOT EXISTS.

The method already performs daily attempt counters, the 2,001-row history overflow check and chain-depth validation before this final insert. These protections must remain unchanged.

## Planned correction

Register exact SQL templates for the bounded chain-depth/configuration variants, with validators for the exact ordered bindings, UTC day, timestamps, numeric estimates and owner/reservation IDs. Route the final write through admitted execution and add provider-boundary tests for each reachable variant.

Do not weaken the atomic cap check, shared-comment cap, legacy accounting or daily attempt counters to make the query easier to catalogue. Until then, this write remains a known pre-execution admission gap.

No live Cloudflare API call, production D1 query/migration, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed.
