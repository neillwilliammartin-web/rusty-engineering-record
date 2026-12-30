# Public action history reads — pre-change audit

**Recorded:** 2026-12-30T19:07:12.975Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`  
**Reviewed exact candidate head:** `0844b54fa5eb6ecb26bd8fc8e3988d47a2490653`

## Finding

Two fixed, bounded public-action history reads in `src/persistence/d1-heartbeat-repository.js` still use the generic `all(sql,...values)` helper:

- `listPublicActionHistory(limit)`: reads from a CTE capped at 2,000 recent intents, joins the matching outcome, and returns at most 200 rows.
- `listRecentPublicComments(limit)`: reads from the same 2,000-intent window, filters to visible public comment outcomes, and returns at most 50 rows.

Both SQL statements are fixed templates with one caller-controlled limit. Their current caps and ordering can be retained exactly while moving them behind stable catalogue IDs and pre-provider binding checks.

## Planned correction

- Add one fixed catalogue entry per query.
- Validate the public-action history limit at 1–200 and recent-comment limit at 1–50 before provider prepare.
- Convert both call sites to `allAdmitted()`.
- Add provider-boundary tests proving invalid limits are rejected before provider prepare and valid query forms prepare once.

This is a narrow read-path correction. Other generic repository reads/writes and the ordinary metered `prepare(sql)` surface remain under review; universal D1 pre-execution admission is not complete.

No production D1 query, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed.
