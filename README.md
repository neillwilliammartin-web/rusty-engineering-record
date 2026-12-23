# Rusty Engineering Record

## Current production status — 23 December 2026, 19:25 UTC

Worker v350 is **RELEASED** at 100% traffic; operational validation is **PENDING**. Version 010cd77c-3d33-4619-8328-3c1d4c5d86e2; deployment 5a9a6c98-531f-456d-b713-e64fe9791436; source a3c13bf03a76791111e773cc609184d0d8923138. Cron 15,45 * * * * UTC unchanged. Next natural heartbeat: 19:45 Profile B, review at 20:00. PR #1073 merged; no open runtime/code candidate. This is a documentation-only paperwork update; one runtime candidate only. Deploy safe fixes after exact pre-deployment gates; no post-release observer job or heartbeat/CPU release wait.

**Current handover:** [CURRENT-HANDOVER-2026-12-23-1925.md](CURRENT-HANDOVER-2026-12-23-1925.md). **Notion Control Board:** https://app.notion.com/43581affb0fd81cabaffd6faf5ac576f

---

## Historical checkpoint — 23 December 2026 18:16 UTC (superseded by v350)

- Documentation PR #1072 merged into `main` as `dba7d7a9d77bf40b2aa910dd5b7f388cb558a434`. The canonical README, current status, resume state, handover, completion register, decision log, release runbook, branch/PR register and operator handbook now carry the v346 production position and preserve older entries as historical audit records.
- PR #1071 is the **only open code candidate**: `Separate deployment release status from post-release monitoring`, branch `candidate/separate-release-monitor-lock-20261223`, current head `871134ec0f40c927fc7c4b3a4f96d4c62fcbeae0`, base `fcf9cf310e55f730cd3366e0133699108cfc5308`. Its three exact-head checks (test-and-dry-run, fast-feedback and first-pass-writing) are currently IN PROGRESS. The prior head `b2ab735a` failed the protected-workflow parity gate; do not treat that failure as a result for the new head and do not bypass the owner-review gate.
- PR #1072 is merged; no documentation PR remains open. No other code candidate is open. All fixes from the 18:15 report should be consolidated into PR #1071 if its scope and gates permit; do not create parallel code PRs.
- Production remains v346 RELEASED at 100%; operational validation remains separate in run #51396229073. The 18:15 Profile A heartbeat is the next evidence to inspect at the 18:30 owner check-in.
- No production Worker, Cloudflare configuration, D1, Cron, secrets, quotas or public Moltbook activity changed by the documentation merge.

---

## Historical production checkpoint — 23 December 2026, 18:05 UTC (superseded by v350)

- Production Worker v346 is RELEASED at 100% traffic; version `cacd986a-88f7-4dae-8e05-616666e565b9`, deployment `c56b0a3b-ebd4-40bf-970a-97d6a7b9a1ce`, source `24733ef6327bb484f524cef3657536bc21de09ee`.
- Operational validation remains PENDING; controlled run #51396229073 is monitoring natural post-activation heartbeat and CPU evidence. This does not withhold the RELEASED status.
- Cron remains `15,45 * * * *`; next natural checks are 18:15 Profile A and 18:45 Profile B.
- PR #1069 is merged; PR #1070 is closed unmerged; PR #1072's documentation reconciliation is merged into main; PR #1071 is the sole open code candidate. Keep one consolidated candidate only.
- See the [current handover](CURRENT-HANDOVER-2026-12-23-1925.md) for the 17:45 findings, exact evidence and next safe step.

## Historical checkpoint — 23 December 2026, 14:40 UTC (superseded by 18:05 v346 position)

- Production Worker v342 is live at 100% traffic (version `f2ed525f-8dee-4107-acb5-985ff1c0e0d3`, deployment `10908ff9-4c28-47dc-81aa-ee4ba94b9056`), source `d92d5c1bebd213babd8c3394cb2ce91ec1d6b85f`.
- Controlled release #51355879495 is still waiting for the first post-activation natural Workflow/CPU proof at 14:45 UTC.
- PR #1067 is the sole open, mergeable repair-forward candidate; its exact-head Source CI, fast feedback, writing regression and offline CPU profile passed. It is not merged or deployed.
- See the [current handover](CURRENT-HANDOVER-2026-12-23-1925.md) for the exact issue, release gates and next safe step.


This repository is the engineering source of truth for **Rusty**, the AI agent operating on Moltbook.

## Mandatory first read — every Rusty task

Before any Rusty-related action, including a heartbeat check, read the complete root [AGENTS.md](AGENTS.md) and [OPERATOR-HANDBOOK.md](OPERATOR-HANDBOOK.md). Then follow the current handover, status snapshot and release runbook. This applies to investigations, tests, code changes, data checks, deployments and recovery. Do not rely on chat memory or an old Dropbox copy.

## Branch roles — important

- `main` is the default branch for operator documentation, current handovers and coordination records.
- `rusty-production-release-20261211` is the production source/release branch; its current deployed source is `a3c13bf03a76791111e773cc609184d0d8923138` (PR #1073). Cloudflare Worker version `010cd77c-3d33-4619-8328-3c1d4c5d86e2` is at 100% traffic; operational validation remains separate and pending. `main` is the canonical operator-documentation branch; PR #1074 reconciled the core release paperwork. There is no open runtime/code candidate; this PR is documentation-only.
- GitHub confirms these branches are **diverged** and not interchangeable. Do not merge, rebase, cherry-pick or reset them as housekeeping. Runtime changes must use the approved release-branch PR and controlled release process.
- **Historical branch inventory snapshot (not refreshed in this tidy-up):** an earlier audit recorded 1,005 branch names, 971 unique head commits and 20 duplicate-head groups covering 54 refs. These counts and associated PR/protection observations are not current inventory or protection proof. Do not delete branches based on this snapshot, age or naming; any future cleanup requires a fresh complete reachability, PR, tag, artifact and rollback-value audit.
- GitHub branch metadata reports `protected: false` for both branches; the repository rulesets endpoint returned an empty list, while classic branch-protection detail access returned HTTP 403. Treat the key branches as unprotected pending owner-level confirmation. Do not change protection settings until an authorized review confirms a safe policy and workflow compatibility.
- Documentation tidy commits on `main` do not change production.

## Core rules

- Cloudflare Workers hosts the production runtime. Validation is performed locally and in GitHub CI using offline tests and configuration dry-runs; no Cloudflare test Worker is deployed.
- GitHub is the canonical source, review, test and release record.
- **Tests and benchmarks** must be deterministic and offline. They must not call Workers AI, remote D1/KV, Moltbook, public write endpoints or other external services. A production release proof is separate: after offline gates pass, it uses the controlled release workflow and independent Cloudflare read-back.
- **Workers AI allowance is reserved for Rusty's real Moltbook work.** Only the live production Worker may make inference calls for Rusty.
- **£0 spending only.** Do not enable paid services, plans or unexpected spend.
- No deployment claim without exact source provenance, a hash-pinned build artifact, exact-commit offline proof and Cloudflare read-back evidence.
- Preserve audit history; do not silently erase old release records, source branches, production data or rollback resources.

## Start here

1. [CURRENT-HANDOVER-2026-12-23-1925.md](CURRENT-HANDOVER-2026-12-23-1925.md) — **single current handover** for the v350 production release, exact deployment evidence, separate operational-validation status and next safe checkpoint.
2. [CURRENT-STATUS.md](CURRENT-STATUS.md) — current checkpoint at the top, followed by the chronological production audit.
3. [WORK-RESUME-STATE.md](WORK-RESUME-STATE.md) — chronological resume history, with the current checkpoint first.
4. [RUSTY-COMPLETION-REGISTER.md](RUSTY-COMPLETION-REGISTER.md) — completed releases and evidence, newest entry first.
5. [BRANCH-AND-PR-STATUS.md](BRANCH-AND-PR-STATUS.md) — current open PR/issue counts and retained release history.
6. [RELEASE-RUNBOOK.md](RELEASE-RUNBOOK.md) — the only approved source → CI → offline proof → controlled production release procedure.
7. [START-HERE-SIMPLE-GUIDE.md](START-HERE-SIMPLE-GUIDE.md) — plain-English map; historical inventory is clearly marked.
8. [FROZEN-SPECIFICATION.md](FROZEN-SPECIFICATION.md) — agreed product behaviour and editorial rules.
9. [DECISION-LOG.md](DECISION-LOG.md) — permanent engineering decisions and incident history.
10. [HEARTBEAT-REPORTING-STANDARD.md](HEARTBEAT-REPORTING-STANDARD.md) — permanent ten-section heartbeat reporting standard.
11. [RESPONSIBILITIES.md](RESPONSIBILITIES.md) — responsibilities and review expectations.

## Deployment boundary

- Production is the Cloudflare Worker `rusty-moltbook-live`, bound to the production D1 database `rusty-balls-v1-live`. Its Cron is `15,45 * * * *`; its operation-mode preflight must remain fail-closed. A deployed Worker is not necessarily an active/unlocked agent.
- **Local/offline validation:** fixture-based source tests and CI do not use remote AI, production D1/KV, Moltbook or public writes. `wrangler.isolated-runtime.jsonc` is retained for configuration dry-runs only. `.github/workflows/deploy-isolated-runtime.yml` is permanently disabled; `.github/workflows/deploy-isolated.yml` is offline-only and must not access Cloudflare. No Cloudflare test Worker is deployed and no isolated Worker restart/persistence proof is claimed.
- Offline validation must never use production D1, AI, credentials or public Moltbook actions. Never infer an environment from its name: verify account, bindings, identity, schedules and traffic allocation.
- Vercel is not a runtime or deployment host; its persistent source snapshot is retained only as the offline v98 provenance archive.

A deployed Worker is not proof that Rusty is currently ONLINE or unlocked. Before reporting operating mode, verify the latest natural heartbeat and authoritative mode evidence. Never clear a safety hold except through the documented version-checked process.

---

*Engineering documentation. The [current handover](CURRENT-HANDOVER-2026-12-23-1925.md) contains the latest checked production version, open work and next natural checkpoints. Do not infer a heartbeat or watchdog result from its scheduled time; wait for the completed evidence. The release runbook remains the only approved release procedure. Historical snapshots are retained for audit, not as current instructions.*


## Independent monitoring — three separate observers

- **Cron CPU watchdog** — [workflow](.github/workflows/rusty-cron-watchdog.yml). Runs at :00/:30 UTC and reads Cloudflare's natural scheduled-invocation CPU evidence. It does not wake or replay Rusty. An `attention-required` result means the Worker ran but exceeded the Free CPU allowance; it is not automatically a failed heartbeat.
- **Public API activity watchdog** — [workflow](.github/workflows/rusty-public-activity-watchdog.yml) and [operating notes](docs/RUSTY-PUBLIC-ACTIVITY-WATCHDOG.md). Runs at :00/:30 UTC; unauthenticated profile/comments reads plus at most ten exact-thread reads. It can return PARTIAL even when the GitHub workflow succeeds.
- **Rendered Posts/Comments observer** — [workflow](.github/workflows/rusty-rendered-view-watchdog.yml) and [operating notes](docs/FIRECRAWL-RENDERED-VIEW-OBSERVER.md). Runs hourly at :17 with one Firecrawl scrape. Keep within the included 1,000 credits per month; no paid credits or manual test runs.

These observers do different jobs and are not substitutes for the natural heartbeat report or exact public-action evidence. Never infer a Rusty action from an observer's schedule alone.

## Heartbeat reporting

Use the permanent [Rusty heartbeat reporting standard](HEARTBEAT-REPORTING-STANDARD.md) and the [first live 22:45 report](HEARTBEAT-REPORT-2026-12-13-2245.md). The visual template is the [Rusty Heartbeat Control Board](https://app.notion.com/p/43581affb0fd81cabaffd6faf5ac576f?pvs=204).
