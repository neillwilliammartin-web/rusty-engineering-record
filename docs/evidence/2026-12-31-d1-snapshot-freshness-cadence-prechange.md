# D1 snapshot freshness cadence — pre-change review

- timestamp_utc: 2026-12-31T03:59:30Z
- event_type: pre-change audit
- PR: #1611
- branch: `fix/rusty-d1-governor-20261230`
- reviewed source head: `a596405365a0f31b35fa066608036e53e8f5cb23`

## Sources read before change

- `src/persistence/d1-daily-governor.js`: freshness limit is 25 minutes; estimate tail horizon is Insights' five-minute end offset plus that freshness limit; both snapshot retrieval age and query-window-end age are checked.
- `.github/workflows/rusty-d1-account-usage-reconciliation.yml`: account-wide poller schedule is `10,40 * * * *` (every 30 minutes).
- `scripts/reconcile-rusty-d1-account-usage.mjs`: the five-minute Insights window offset is explicit; persisted snapshots remain `estimated` with no fabricated provider watermark.
- `tests/persistence/d1-daily-governor.test.js`: stale snapshots fail closed and estimate-only snapshots are recomputed and checked.
- `docs/evidence/2026-12-31-d1-query-cost-contract.md`, `docs/evidence/2026-12-31-d1-release-blocker-reassessment.md`, `WORK-RESUME-STATE.md` and `DECISION-LOG.md`.

## Finding

A successful poller is scheduled every 30 minutes, but the governor rejects a snapshot once its query-window end is more than 25 minutes old. The query window already ends five minutes before retrieval. Therefore, even with a successful poller on every scheduled slot, the governor can reject the previous snapshot before the next run has completed. This creates a predictable hold interval; it is not evidence of a poller failure.

## Proposed bounded correction

- Set `snapshotMaxAgeMs` to 35 minutes. Because the query window ends five minutes before retrieval, this permits a snapshot retrieved up to 30 minutes earlier, aligning with the 30-minute poller cadence. Any missed/delayed poll remains fail-closed once this bound is exceeded.
- The estimator derives its tail horizon from the same setting, so the projected future tail expands from 30 to 40 minutes. The multiplier remains 2 and the 25% provider reserve remains untouched. This is a more conservative estimate, not a relaxation of the resource budget.
- Add exact boundary tests: a snapshot at the 35-minute age boundary is accepted; one millisecond beyond is rejected; the estimate tail horizon is exactly 40 minutes.
- No schedule changes and no additional Cloudflare requests.

## Illustrative estimate impact using the last known (now stale) snapshot

At 03:26:44.221Z the poller reported 327,565 account-wide reads and 13,500 writes over the UTC window ending 03:21:44.221Z. Applying the existing x2 rate calculation:
- Existing 30-minute tail horizon: 616,164 read rows and 4,016 write rows.
- Proposed 40-minute tail horizon: 821,552 read rows and 5,354 write rows.
These are illustrative calculations from a stale snapshot, not current headroom or permission to admit production work.

## Safety boundary

This is a repository-only candidate change. No live Cloudflare request, D1 query/migration, Worker deployment, Workflow dispatch, heartbeat, Moltbook public action or production state change is authorised or performed by this change.
