# Research schedule update admission — pre-change record

**Recorded:** 2026-12-30T14:35:11.185Z UTC  
**Branch:** `fix/rusty-d1-governor-20261230`  
**PR:** #1611  
**Pre-change head:** `2127439fdc5f5c5843245cd3b9fbd0ffc4deb76b`

## Finding

The research repository already admits the exact schedule-name read, but `setSchedule` still sends its INSERT/UPSERT through the generic `run(sql, ...values)` helper. The production metered wrapper therefore records this write after execution instead of rejecting an unrecognised SQL shape before provider prepare.

## Planned bounded change

Add one exact query-catalogue entry for the schedule INSERT/UPSERT, validate exactly two bindings (the same bounded safe schedule name and a canonical UTC timestamp), and route only `setSchedule` through `prepareAdmitted(...).run()`. Add a provider-call-counter regression proving invalid bindings are rejected before provider prepare and valid bindings are admitted.

## Scope and safety

This is one write-path slice only. Other generic research reads/writes and the four-statement discovery-finalisation batch remain outstanding. It does not establish universal D1 admission.

No live Cloudflare call, production D1 query, migration, Worker deployment, synthetic heartbeat, challenge replay or public Moltbook action is authorised or performed.
