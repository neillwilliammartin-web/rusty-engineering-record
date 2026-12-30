# Rusty post-00:15 release checkpoint — 2026-12-30 00:30 UTC

## Current release state

- Production Worker remains `a55a80c4-5d12-4a0d-9d2d-26b37be980b6` at 100% traffic; Cron remains `15,45 * * * *`.
- Workflow version remains `5e7d55d4-aac9-4cc3-be39-485006ffea09`.
- The natural 00:15 heartbeat failed with `TypeError: The RPC receiver does not implement the method "bind".` It completed only the PostHog summary step; no research, notifications or public actions are evidenced.
- PR #1594 merged at `b2fd1087cf9ea1f39157d5012416898bf839838f` and fixes RPC method forwarding without `.bind()`. Exact-merge Source CI passed.
- Controlled release run #785 failed at the Workflow inventory reconciliation gate before any Worker upload, staging or production mutation. All earlier exact-SHA source, writing, artifact, offline CPU and dry-run checks passed.
- Cloudflare aggregate inventory still reports one running Workflow, while status-filtered running/queued/waiting lists return zero and the current-day list contains only the exact allowlisted 00:15 errored instance.
- One candidate branch remains: `candidate/rusty-all-outstanding-20261230`. It now contains the RPC hotfix as inherited release-base content, a bounded stale-inventory reconciliation repair, tests and evidence. No parallel candidate or PR is being created.

## D1 findings

- 29 December D1 Insights returned 6,389,923 rows read and 1,917 rows written for `rusty-balls-v1-live`; read usage exceeded the 5,000,000 Free daily ceiling by 1,389,923.
- The account inventory contained 10 databases; Insights returned one usage record. Absence of other records is not assumed to prove zero unless endpoint semantics confirm it.
- Phase 1 Worker-bound D1 metering is deployed. Phase 2 account-wide governor remains unresolved; do not claim otherwise or bypass the existing account-wide safety policy.
- No D1 migration, ledger, write, quota change or paid fallback is included.

## CPU and operational evidence

- Natural 00:15 Cron CPU: 9 ms, below the 10 ms Free allowance. One sample does not close the sustained CPU acceptance issue.
- Workflow CPU: 55 ms, a separate measurement.
- The RPC failure occurred before research, notification or public activity. Do not report this heartbeat as complete.
- No synthetic/manual heartbeat, Workflow trigger, restart/pause, public action or automatic rollback has been used.

## Next safe steps

1. Run exact-SHA Source CI and offline regression on the candidate verifier repair.
2. If green, open the single owner-merged PR against `rusty-production-release-20261211`, with the release marker as the documented controlled-release trigger.
3. Let the protected workflow rerun every gate; do not skip or override any failure.
4. After deployment, independently verify exact Worker version, bundle, bindings, Cron and 100% traffic.
5. The next natural heartbeat must prove the RPC fix. Keep Phase 2 D1 and the other open acceptance issues visible until independently resolved.

---

# Rusty post-Phase-1 remaining-work checkpoint

**Recorded:** 2026-12-30T00:18:07.820Z UTC  
**Production base:** `4318f3ade838c05dd94c094b0a500f3a0d044e09`  
**Worker version:** `a55a80c4-5d12-4a0d-9d2d-26b37be980b6` (100% traffic, confirmed by release run #52643165550)  
**Candidate branch:** `candidate/rusty-all-outstanding-20261230`  
**Scope:** source/repository review only. No Cloudflare, D1, KV, Worker, Workflow, Moltbook or public-action calls were made.

## Current repository state

- Production release branch head is `4318f3ade838c05dd94c094b0a500f3a0d044e09`.
- There are no open pull requests.
- Five engineering issues remain open: #903, #677, #679, #481 and #901.
- The consolidated candidate branch has been created from the exact production head. No runtime file has been changed yet.

## Remaining work and evidence-based disposition

### 1. Account-wide D1 governor — critical, not implemented

Phase 1 now measures rows read/written and query metadata through Rusty's production Worker-bound D1 binding. The meter does not cover every D1 database or every account consumer.

The existing pure evaluator in `scripts/verify-rusty-d1-free-reserve.mjs` validates database inventory, account-wide rows, requested query-window bounds, result count and working ceilings. It consumes supplied JSON; it does not fetch D1 Insights or establish that the requested window is fully ingested.

Cloudflare's documented D1 Insights databases endpoint is the correct billing-matched source for account-wide rows read/written, including failed batches and imports/exports. Its `query_window` confirms requested bounds only. Cloudflare publishes a typical “few minutes” reporting delay, but no maximum delay or ingestion-complete watermark. The current evidence also does not prove every account consumer is covered.

**Decision:** do not invent a tail reserve, treat `query_window.to` as a completeness watermark, or claim Phase 1 solves account-wide pacing. Keep Phase 2 fail-closed until an authorised account inventory and a defensible tail policy exist. No new per-heartbeat poll, D1 ledger, migration or Cloudflare API call is part of this checkpoint.

### 2. Cron CPU compliance — open

The production release has passed the below-11-ms measured CPU acceptance rule at release time, but this does not replace post-release natural-heartbeat evidence. The exact production version needs natural :15/:45 CPU evidence and the complete Workflow evidence required by the guarded acceptance checks.

Offline Node/V8 profiles and SQLite VM-step benchmarks are supporting diagnostics only; they are not Cloudflare CPU or D1 billing measurements. Do not change code based on an unproven hot path, run a synthetic heartbeat, or raise Cloudflare's configured CPU allowance.

### 3. Exact public activity verification — open

The existing public observer code performs bounded public GET-only reads and distinguishes exact-thread checks from profile-only evidence, mismatches and unknown outcomes. However, the current Cron and public-activity watchdog workflow files have only manual dispatch and pull-request triggers. Their tests explicitly prevent scheduled collection.

A recent owner-authored programme checkpoint directs that a bounded, read-only scheduled observer be restored. The Cron watchdog calls Cloudflare GraphQL; the public observer reads Moltbook public endpoints. Enabling those schedules would start recurring live reads, so this source-only checkpoint does not activate them. The workflows need explicit opt-in, bounded request limits, safe checkpoint handling, rate-limit stop behaviour and a verified credential/permission path before activation.

PASS still requires rendered public evidence and the green Moltbook Verified badge. API-only, profile-only, partial, mismatched or uncertain results are not PASS.

### 4. Error catalogue and whole-system reliability — open

The deployed source contains a shared allow-listed error catalogue, bounded cause-chain extraction and owner-safe descriptions. It deliberately avoids persisting arbitrary exception text. The remaining acceptance gap is a complete source-emitter-to-catalogue audit and regression guard proving every genuine error-producing path is classified, while normal holds/deferred outcomes are not misreported as faults. Natural production evidence is still needed to validate new diagnostic fields.

### 5. Social Pulse — open

The deployed heartbeat report contains a Social Pulse section built from already-collected notification events. It can report only source-supplied actor, message and thread details. Repeat-actor claims must use stable account IDs and remain scoped to evidence actually collected. Paired complete public snapshots may support aggregate counter changes; named voters, complete follower lists and cross-heartbeat relationship trends must remain NOT AVAILABLE unless the source proves them.

Do not add extra inbox polling, D1/KV reads, Workers AI calls, public actions, DMs or another analytics event for this feature.

## Candidate delivery rules

- Keep all eligible fixes on this one candidate branch; do not create parallel candidate PRs.
- Preserve the production head and exact merged source history.
- No D1 migrations or production data changes in the Worker release.
- Use GitHub/local resources for engineering, tests, build and profiling.
- Do not run live Cloudflare diagnostics or D1 Insights calls without fresh explicit authorisation.
- Do not schedule live Cloudflare/Moltbook observers until their live-read activation is explicitly authorised and their opt-in/credential gates are tested.
- No synthetic heartbeats, challenge replays, fake public activity, manual Workflow triggers, or automatic rollback.
- Keep Gemma 4 26B, £0 spend, Cloudflare Free, the natural :15/:45 schedule, and all public-action limits unchanged.
- A release is not operationally accepted until genuine natural heartbeat evidence and exact public verification satisfy the applicable gates.

## Next engineering order

1. Obtain the missing authorised read-only account evidence needed to settle D1 database inventory and account-wide D1 usage; separately design the delayed-tail fail-closed policy.
2. Complete offline CPU source attribution and preserve the strict below-11-ms acceptance rule.
3. Finish the source-emitter/error-catalogue audit and add exhaustive regression coverage.
4. Complete Social Pulse evidence-contract and report tests without adding production reads.
5. Prepare bounded watchdog schedule changes behind an explicit disabled-by-default opt-in; do not activate live reads as part of ordinary CI.
6. Run all exact-head CI, offline regressions, reproducible build and release checks on this one candidate before any merge/deploy decision.

## 2026-12-30T00:51:17Z UTC — latest release and D1 source inventory

The latest production release is commit `e636d003f3150a20d87ce43f9a6ab65af2207f00`, Worker version `b03da82c-47c4-4219-b75d-0446c703272a` at 100% traffic, Workflow version `c6e6a3b4-ea06-4dcc-aa00-b38bab486e53`, with Cron unchanged. It includes the Workflow RPC forwarding repair and status-filtered Workflow inventory reconciliation.

The owner clarification in issue #679 at 00:40 UTC supersedes older badge-required wording: exact rendered public visibility to the owner is publication success; a green Verified badge is not required for PASS or daily capacity. Challenge reliability remains a separate metric. Exact item/thread identity and one-shot submission remain mandatory.

The repository-only D1 source/config audit is in `docs/evidence/2026-12-30-account-d1-source-consumer-inventory.md`. It found the production live/stage configs bind only the primary DB and the second DB appears only in a permanently disabled isolated-runtime config; the active offline harness has no resource bindings. All repository production D1 query paths route through Phase 1 metering. External Cloudflare account consumers remain unverified, so Phase 2 cannot yet claim account-wide coverage.

No live Cloudflare D1 inventory or current-day D1 Insights read was made. No D1 SQL, D1/KV write, migration, Worker/Workflow mutation, synthetic heartbeat, public action or observer schedule was triggered.
