# Research repository selection-read admission — post-change checkpoint

**Recorded:** 2026-12-30T18:41:57.220Z UTC  
**PR:** #1611  
**Reviewed source/test head:** `2e8e93ea1047ee7507051ff0a078cf6503137df7`

## Change made

Six fixed query shapes were added to the research query catalogue (two variants for discovery context, depending on whether candidate history is included) and routed through `prepareAdmitted()`:

- discovery context;
- due joined conversations;
- next joined-conversation work unit;
- next discussion-candidate work unit;
- discussion-candidate work-unit history.

The catalogue checks exact binding counts, fixed source-window/output limits, follow-up bounds, valid timestamps, the exact prompt version, completed-work-unit JSON size/shape, and allowed history limit values. The old generic `run`, `all` and `firstBounded` helpers were removed from this repository after their active read callsites were migrated.

A provider-boundary regression test covers malformed bindings for all six catalogue entries and asserts no provider `prepare()` call occurs.

## Source readback

Exact source readback confirms:
- no remaining generic `run(sql)`, `all(sql)` or `firstBounded(sql)` helpers/calls in this repository;
- the only remaining direct `db.prepare()` calls are inside the explicit admitted fallback and atomic admitted-batch paths;
- all five active read methods call their named catalogue entries.

## Validation status

At this checkpoint, exact-head CI has started for `2e8e93ea1047ee7507051ff0a078cf6503137df7`:
- Rusty source CI: in progress;
- fast PR feedback: in progress;
- offline CPU profile: in progress;
- first-pass writing regression: in progress;
- independent Cron wake watchdog: pending.

No test result is claimed until the exact-head workflows finish. The prior exact-head source-CI failures were separately diagnosed: the release-guard regex had over-escaped regex metacharacters, and a test helper failed to forward its configured step CPU fixture value. Those corrections are included in the current test head.

## Production boundary

This is a source-only change. No production D1 query/write/migration, Cloudflare API call, Worker deployment, Workflow dispatch, schedule change, synthetic heartbeat, challenge replay or public Moltbook action was performed. Production CPU acceptance still requires a separately authorised deployment and natural Cloudflare Cron/Workflow observations; offline profiling is not a substitute.
