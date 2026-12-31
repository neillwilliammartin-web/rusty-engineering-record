# D1 snapshot freshness cadence — post-change audit

- timestamp_utc: 2026-12-31T03:59:57Z
- event_type: post-change audit
- PR: #1611
- branch: `fix/rusty-d1-governor-20261230`
- pre-change candidate head: `a596405365a0f31b35fa066608036e53e8f5cb23`
- pre-change audit: `docs/evidence/2026-12-31-d1-snapshot-freshness-cadence-prechange.md`

## Change made

- Increased `D1_DAILY_GOVERNOR_LIMITS.snapshotMaxAgeMs` from 25 to 35 minutes.
- The existing estimate derives its tail horizon from this same setting plus the five-minute Insights end offset, so its conservative forecast horizon rises from 30 to 40 minutes.
- Added a boundary regression proving a snapshot exactly 35 minutes old is accepted and one millisecond beyond is rejected as stale.
- Added an assertion that the estimate horizon is exactly 40 minutes.
- Did not change the 30-minute poller schedule, Cloudflare request frequency, multiplier, working ceilings, 25% reserve, per-query bounds or fail-closed behaviour.

## Expected effect

A successful scheduled snapshot remains admissible across the full 30-minute poller interval, allowing for the five-minute Insights reporting-window offset. If a scheduled poll is missed or delayed beyond the 35-minute validation bound (including the window-end check), the governor still rejects it. The larger tail forecast makes the estimate more conservative during this longer acceptance window.

Illustrative calculation from the previously observed (stale) snapshot of 327,565 reads and 13,500 writes over 00:00–03:21:44.221Z:
- 30-minute tail: 616,164 extra reads and 4,016 extra writes.
- 40-minute tail: 821,552 extra reads and 5,354 extra writes.
These are not current headroom evidence and do not authorise production work.

## Validation

- Added focused unit coverage in `tests/persistence/d1-daily-governor.test.js`.
- Exact-head CI is triggered by the PR branch updates; record its actual result separately. Do not infer a pass from the test code or commit.
- Offline CPU remains diagnostic only.

## Safety

Repository-only candidate change. No Cloudflare API/D1 request, production migration, Worker deployment, Workflow dispatch, natural/synthetic heartbeat, public Moltbook action or production state change occurred.


## Exact-head CI checkpoint — 2026-12-31T04:02Z

Candidate head: `c78b3ac506074ea02d1f6a57fd1856b2b2daebd9`.

- Passed: independent Cron watchdog (run 52897949294).
- Passed: first-pass writing regression (run 52897949201).
- Passed: offline verification regression (run 52897949187).
- Passed: offline candidate CPU profile (run 52897949226; diagnostic only).
- In progress: full Rusty source CI (run 52897949204).
- Pending: fast PR feedback (run 52897949242).

Four of six required checks have passed. The source change is not yet fully validated; keep the PR draft and do not release.
