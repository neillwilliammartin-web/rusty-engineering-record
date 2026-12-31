# Community reservation admission INSERT — pre-change record

**Recorded:** 2026-12-30T14:06:15.756Z UTC  
**Branch:** `fix/rusty-d1-governor-20261230`  
**PR:** #1611

## Scope

Review the conditional community reservation INSERT and shared usage aggregate fallback. Both currently pass through generic repository helpers that call D1 `prepare` without query-catalogue admission.

## Intended change

Catalogue the exact conditional INSERT and shared-usage aggregate SQL, validate all 20 INSERT bindings against the UTC day, configured bucket/action identity, repeated identity/day values, and exact configured daily limit, then route both statements through `prepareAdmitted`.

## Safety

Source-only candidate change. No live Cloudflare, production D1, migration, Worker deployment, synthetic heartbeat, challenge replay or public Moltbook operation. CI status for the previous transition-admission commit has not yet been returned.
