## 00:30 UTC — release-gate reconciliation repair

PR #1594 merged at `b2fd1087cf9ea1f39157d5012416898bf839838f`; exact-merge Source CI passed. Controlled release run #785 passed all build, artifact, source, writing, offline CPU and dry-run/no-D1-change gates, then failed at the Workflow inventory gate before any Worker upload or staging.

Fresh read-only Cloudflare evidence showed aggregate counts of running=1 but status-filtered lists of running=0, queued=0 and waiting=0. The only current-day instance is `rusty-online-20261230001500000`, status `errored`, already individually allowlisted. The discrepancy persisted after three aggregate/detail snapshot attempts.

The single candidate branch now contains a narrowly scoped verifier repair. After the existing bounded retries, it obtains complete status-filtered queued/running/waiting lists and requires exact ID/status equality with the complete current-day natural instance list. Only then may it reconcile stale aggregate counts. A real active instance missing from the current-day list still blocks release. Offline tests cover both cases.

This is a verifier-only change plus regression tests and evidence. It performs no Workflow control operation, heartbeat replay, D1 query/write, migration, public action or production mutation. The RPC source hotfix is already merged in the release base; it remains undeployed pending the guarded workflow. Phase 2 account-wide D1 governor remains open; this candidate does not claim it is solved.

---

# 30 December 2026 — 00:15 production heartbeat and D1 checkpoint

**Evidence captured:** 2026-12-30 00:23–00:24 UTC  
**Production Worker:** `rusty-moltbook-live`  
**Production Worker version:** `a55a80c4-5d12-4a0d-9d2d-26b37be980b6`  
**Production Workflow version:** `5e7d55d4-aac9-4cc3-be39-485006ffea09`  
**Heartbeat:** `rusty-online-20261230001500000`

## 00:15 heartbeat — failed

Cloudflare's Workflow instance record confirms:

- Triggered naturally at 00:15:49.170 UTC.
- Started at 00:15:49.275 UTC and ended at 00:15:50.362 UTC.
- Final status: `errored`.
- Error: `TypeError: The RPC receiver does not implement the method "bind".`
- Only one durable step was recorded: `posthog-summary-1`; it completed successfully and returned `{"reported":true}`.
- The persisted preflight D1 snapshot was complete: 1 row read, 0 written, 1 query, 0 unknown metadata.
- No research, notification, public-action or final heartbeat result is evidenced by this instance. Do not describe the heartbeat as completed.

The production Worker Observability event for the exact instance records the RPC method list including `do.bind`. Source inspection found that `src/worker/d1-metered-workflow-step.js` extracted and bound the remote Workflow `do` method, and its Proxy also bound other Workflow methods. This is incompatible with RPC method stubs that do not implement JavaScript `.bind()`.

## Corrective source change

On the single candidate branch `candidate/rusty-all-outstanding-20261230`:

1. Forward the durable `do` call through the original receiver (`step.do(...args)`) instead of extracting and binding the RPC method.
2. Forward other Workflow methods through the original receiver rather than calling `.bind()` on an RPC stub.
3. Add a regression test whose `do` and `sleep` methods are RPC-style function proxies that deliberately reject property access to `bind`.

This is an offline source fix and regression test only. It does not replay, retry or trigger the failed production heartbeat. Exact-SHA CI and controlled release gates remain required before promotion.

## CPU evidence for the same natural wake

The exact scheduled Worker invocation event reports:

- Cron: `15,45 * * * *`
- Scheduled event CPU: **9 ms**
- Scheduled event wall time: 1,650 ms
- Workflow execution CPU: **55 ms**
- Workflow execution wall time: 917 ms

The scheduled Cron CPU sample is below the documented 10 ms Free allowance. The 55 ms value belongs to the separate Workflow execution event and must not be substituted for the Cron CPU measurement. This is one natural sample, not proof of sustained compliance or closure of CPU issue #677.

## Account-wide D1 usage

Cloudflare's D1 database inventory returned 10 databases in the account. The account-wide D1 Insights request for 2026-12-29 returned one usage record:

| Database | Rows read | Rows written | Queries |
|---|---:|---:|---:|
| `rusty-balls-v1-live` | 6,389,923 | 1,917 | 1,959 |

Cloudflare's Workers Free pricing documentation states a daily allowance of **5,000,000 rows read** and 100,000 rows written. The returned read count is **1,389,923 above** the daily read allowance. This matches the known 29 December D1 daily-read-limit incident history.

The other nine databases were present in the account inventory but absent from this Insights usage result. Their absence is not treated as a proven zero unless Cloudflare documents that the endpoint omits zero-usage databases. No Barry Onions database was queried or modified directly.

For 2026-12-30 00:00–00:21:38 UTC, Insights returned 1 row read, 0 written and 1 query for the live Rusty database. This is a partial-day observation, not a full-day forecast.

**Important boundary:** Phase 1 meters D1 work performed through the Rusty Worker binding and carries usage through durable Workflow steps. It does not by itself reconcile every account database, external D1 consumer, delayed Insights reporting or the full account-wide allowance. The Phase 2 account-wide governor is therefore still open. Do not claim it is fixed or infer account-wide headroom from the Worker-local meter.

## Decisions and safety

- No synthetic heartbeat, manual Workflow trigger, retry, public Moltbook action, Worker restart, pause or production write was performed.
- Cloudflare checks were read-only; the natural 00:15 execution was not altered.
- The RPC forwarding fix and its regression test are on the existing single candidate branch.
- The release must remain blocked if exact-SHA checks fail or if the account-wide D1 reserve cannot be evidenced safely.
- Do not add a guessed daily reserve, new D1 ledger/migration, extra heartbeat polling or extra PostHog event as a shortcut.
- Continue with the remaining open programme work (#677 CPU, #679 exact public readback, #481 error-catalogue coverage, #901 Social Pulse) using offline/source evidence unless a separately approved read-only observer is available.


---

## 04:09 UTC — RPC bind repair confirmed by natural heartbeat

The earlier sections above record the failure and its then-pending repair status. That status is now superseded by production evidence:

- Hotfix PR #1594 merged at 00:21:12Z as `b2fd1087cf9ea1f39157d5012416898bf839838f`.
- The merged fix is an ancestor of the exact release commit `b5e0248095ff46fc4933b48b5b759b023c206d50`.
- Guarded release run #789 deployed Worker version `8f5275e9-20aa-4721-89b1-2a339e3a837c` and Workflow version `48986623-1e17-47c2-87a5-c4cc902e58e3` at 01:00 UTC.
- The next natural instance, `rusty-online-20261230011500000`, is confirmed by Cloudflare as `complete`, successful, and recorded 36 steps.

The 00:15 failure is therefore a resolved historical incident, not an unresolved current regression. It remains in the exact historical allowlist only because Cloudflare still reports the errored instance in aggregate Workflow history. No replay, retry, manual Workflow trigger or production mutation was used to establish this repair.
