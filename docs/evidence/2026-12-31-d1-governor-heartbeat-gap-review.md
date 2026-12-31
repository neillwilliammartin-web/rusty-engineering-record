# 2026-12-31 D1 governor heartbeat-gap review

## Scope and outcome

This review correlates the natural Worker heartbeat events, exact Workflow instance lookups, scheduled Worker CPU analytics, and the GitHub Actions D1 usage reconciliation runs. It uses read-only production evidence only.

The existing D1 snapshot freshness guard remains fail-closed at 35 minutes. No Worker Cron, D1 budget, reservation, lease, retry, binding, model, or public-action safeguard was changed.

## Five exact pre-Workflow deferrals

Each of these natural Worker Cron invocations completed successfully, was explicitly deferred by the existing D1 snapshot freshness guard before Workflow creation, recorded zero Workflow steps and zero public writes, and has an exact Workflow instance lookup returning 404 / `workflows.api.error.instance_not_found`.

| Slot UTC | Event ID | Worker CPU | Request ID |
|---|---|---:|---|
| 05:15 | `01MB58D5V30000000000000007` | 7.00 ms | `316ccda1f459a78f9ed0802de11e7b9f` |
| 06:15 | `01MB5BV0PY0000000000000007` | 8.98 ms | `82fe81cee2e2a417a63159e198f2f20b` |
| 07:15 | `01MB5F8X3N0000000000000007` | 8.09 ms | `5f5f28421b83fab5c078807666c3c052` |
| 07:45 | `01MB5GZT640000000000000007` | 7.901 ms | `a873a0ebc741cecc5077f83277fc7ab0` |
| 08:45 | `01MB5MDPGF0000000000000007` | 8.354 ms | `b5d1211a96099192fccb686f37f0cb68` |

All five events have:
- Status `d1-budget-deferred`
- Reason `d1-account-usage-snapshot-stale`
- Error code `RST-RES-006`
- Preflight `true`, ran `false`
- Workflow step count `0`
- Public writes `0`
- Worker version `d9035d8e-8cb4-4d2d-844d-a649979ecad5`
- Cron `15,45 * * * *`

The individual 05:15 and 06:15 evidence is recorded in:
- `docs/evidence/2026-12-31-exact-pre-workflow-d1-deferral.md`
- `docs/evidence/2026-12-31-exact-pre-workflow-d1-deferral-0615.md`

## D1 reconciliation timing

The GitHub Actions reconciliation workflow is active and configured for `10,40 * * * *`. The successful scheduled runs observed during the affected period were late relative to the heartbeat slots:

| Workflow run | Actual start UTC | Snapshot retrievedAt UTC | Poller calls today |
|---|---|---|---:|
| #27 (`52908867963`) | 05:29:31 | 05:29:40.454 | 6 |
| #28 (`52915985442`) | 06:28:11 | 06:28:21.292 | 7 |
| #29 (`52926165871`) | 07:48:08 | 07:48:17.824 | 8 |
| #30 (`52934876335`) | 08:53:27 | 08:53:40.218 | 9 |

Each reconciliation run completed successfully, but its start time arrived after one or more natural heartbeat slots. The snapshot query window ends five minutes before `retrievedAt`; therefore a late or missed reconciliation can leave the latest account-wide snapshot older than the 35-minute freshness limit at the next heartbeat. This matches the five exact deferrals above.

The evidence does not justify relaxing the 35-minute freshness limit. Changing the poller schedule would be a Cron change and is not included in this release candidate.

## Four historical Workflow initialisation failures

Four natural Workflow instances on Workflow version `da65d955-0d89-409b-89d5-fac30d2faa50` failed at the D1 initialization step before the current classifier repair could reach production:

- `rusty-online-20261231054500000`
- `rusty-online-20261231064500000`
- `rusty-online-20261231081500000`
- `rusty-online-20261231091500000`

Each has the exact error:
- Outer error: `D1DailyGovernorError: Rusty deferred this Workflow step to protect the account-wide D1 Free allowance.`
- Failed step error name: `D1DailyGovernorError`
- Failed step name: `rusty-research:<heartbeatId>:initialize-1`
- Four steps in the retained failed instance.

The first three are already in the exact historical error allowlist from PR #1668. The 09:15 instance occurred after that PR merged but before any deployment; it is now added as a fourth exact historical record. The later `heartbeat-lease-not-owned-or-expired` diagnostic is secondary because initialization did not complete.

PR #1668's source fix recognises the exact three-part initialization step name, so future natural Workflow initializations will not hit this old classifier defect. All four historical errors remain conservatively charged at the 49-step reserve.

## 09:15 natural heartbeat

The 09:15 natural Worker invocation completed successfully at 20.324 ms CPU. Its fresh preflight snapshot was retrieved at 08:53:40.218 UTC, but the Workflow failed at initialization on the still-live old Worker version. The exact instance is now included in the historical failure allowlist. No synthetic heartbeat or replay was used.

## Release treatment

The current verifier candidate accounts for only:
- Five exact, independently verified pre-Workflow D1 deferrals.
- Four exact historical D1 initialization failures.

Every other missing Workflow instance remains a hard blocker. A contradictory Workflow event for a deferred ID remains a hard failure. Missing Workflow CPU remains unavailable, never a CPU PASS.

## Production safety

The failed controlled release did not stage or deploy. Read-only Cloudflare recheck confirmed the original Worker version still served 100% traffic, Cron remained `15,45 * * * *`, and the existing Workflow resource/version were unchanged. No D1 rows were read or written by this review; no migration, Worker/Workflow mutation, synthetic heartbeat, challenge replay, or public Moltbook action was performed.
