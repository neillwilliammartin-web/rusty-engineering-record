# Research record ID read admission — pre-change record

**Recorded:** 2026-12-30T14:27:45.606Z UTC  
**Branch:** `fix/rusty-d1-governor-20261230`  
**PR:** #1611

## Scope

The research repository reads one research record by primary key in `getResearchRecord`, and repeats the same SQL shape after create-if-absent or deferred-retry claim conflicts. The SQL is `SELECT payload_json FROM rusty_research_records WHERE id = ? LIMIT 1`.

## Current behaviour

- The lookup is logically bounded to one primary-key record and includes an explicit `LIMIT 1`.
- The shared helper currently calls generic `db.prepare(sql)`, so it is metered but not catalogue-admitted before provider prepare.
- The same SQL is used in three call sites; the input ID is already validated at the public get method, while create/claim paths validate their record IDs before fallback reads.

## Intended change

Add one exact catalogue entry for the primary-key lookup, validate exactly one safe non-empty record ID up to the schema's 160-character bound, and route all three call sites through `prepareAdmitted(...).all()`. Add a provider prepare counter test proving an invalid ID is rejected before provider access and a valid lookup is admitted.

## Safety

Source/test-only work. No production D1, Cloudflare, Worker deployment, migration, synthetic heartbeat, challenge replay or public Moltbook action.
