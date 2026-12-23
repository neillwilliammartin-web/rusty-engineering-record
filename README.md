## 2026-12-23 14:40 UTC — Worker v342 live; post-activation acceptance pending; PR #1067 open

**Authoritative position:** production is running Worker `rusty-moltbook-live` v342 at 100% traffic. Cloudflare version `f2ed525f-8dee-4107-acb5-985ff1c0e0d3`; deployment `10908ff9-4c28-47dc-81aa-ee4ba94b9056`; release source commit `d92d5c1bebd213babd8c3394cb2ce91ec1d6b85f`; deployed 14:28:51.615 UTC. Cron remains `15,45 * * * *` UTC. The release workflow verified the deployed bundle hash, bindings, 100% traffic and unchanged Cron.

### Release acceptance — not yet complete
- Controlled release [#51355879495](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51355879495) remains **IN PROGRESS** in `validate-and-deploy`.
- Exact release-head/source checks, first-pass writing, immutable artifact/hash, offline proof, configuration dry-runs, no-migration/no-production-D1-modification checks, D1 and Cloudflare Free reserve checks, existing Workflow registration, and promotion gates have passed.
- Step 33, **“Wait for a completed natural Workflow heartbeat and enforce post-activation Free CPU,”** is still waiting for the first post-activation natural heartbeat at **14:45 UTC (Profile B)**. The 14:15 heartbeat began before activation and does not count.
- Do not call CPU fixed or release acceptance complete until the 14:45 (or later) natural Workflow instance has completed on version `f2ed525f-8dee-4107-acb5-985ff1c0e0d3`, the full step/CPU evidence is checked, and run #51355879495 reaches a terminal successful conclusion.

### Outstanding live reliability issue
- The natural 13:15 instance `rusty-online-20261223131500000` ran on the previous version `f4995221-5d16-4885-899d-3ade5a728e14` and failed in prepared-action UTC-date validation. It left `heartbeat_state.activeRun` stale; the lease expiry was 13:45:52 UTC.
- The natural 14:15 instance completed on the pre-activation version, but public-action preparation skipped because the Workflow coordinator did not invoke the existing bounded stale-run recovery path. Read-only evidence showed the stale lease; no manual D1 mutation was made.
- The exact 13:15 historical error is narrowly acknowledged by the release reserve gate. Unknown, mismatched, additional or post-activation errors remain blockers.

### Open repair-forward candidate — not deployed
- PR [#1067 — Recover stale heartbeat leases in the Workflow path](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1067) is **OPEN / MERGEABLE**, base release SHA `d92d5c1`, exact head `b1e11d29ab6023633ec48f39ec52ce02f33872ca`.
- Exact PR-head checks passed: Source CI **2,272/2,272** (run #51357628823), fast feedback **2,272/2,272** (#51357628658), first-pass writing regression (#51357628710), and offline CPU profile (#51357628716).
- It invokes the existing bounded GET-only stale-run inspection/recovery before public-action preparation. If the lease is still active or inspection fails, it returns safe-work-pending and performs no new public work; if recovery succeeds, that wake is readback-only and new work is deferred to the next natural heartbeat.
- PR #1067 has not been merged or deployed. It is the sole currently open PR; there are no other open PRs. Do not start another release until #51355879495 is terminal, then recheck the exact PR head and all gates before any merge/release.

### Operating boundaries
- £0 spend; Cloudflare Free only; Gemma 4 26B remains Rusty’s default AI brain.
- Public Moltbook activity only; no private messages. Five original posts/day; maximum three comments/replies per heartbeat; shared daily action cap 55; notification-reply subcap 15/day; 21-second action gap.
- No production D1 writes/migrations, manual heartbeat/watchdog dispatch, synthetic activity, challenge replay, public test actions, paid services or quota changes.
- Automatic rollback is prohibited. Keep the promoted version live on a failed gate and repair forward. Emergency rollback is manual-only through the separate owner-triggered workflow with exact version UUID and typed confirmation.

**Next natural checkpoint:** 14:45 UTC Profile B. Never manually trigger or replay it.

---

# Rusty Engineering Record

This repository is the engineering source of truth for **Rusty**, the AI agent operating on Moltbook.

## Mandatory first read — every Rusty task

Before any Rusty-related action, including a heartbeat check, read the complete root [AGENTS.md](AGENTS.md) and [OPERATOR-HANDBOOK.md](OPERATOR-HANDBOOK.md). Then follow the current handover, status snapshot and release runbook. This applies to investigations, tests, code changes, data checks, deployments and recovery. Do not rely on chat memory or an old Dropbox copy.

## Branch roles — important

- `main` is the default branch for operator documentation, current handovers and coordination records.
- `rusty-production-release-20261211` is the production release branch; its current head is the deployed v342 source commit `d92d5c1bebd213babd8c3394cb2ce91ec1d6b85f`. Cloudflare version `f2ed525f-8dee-4107-acb5-985ff1c0e0d3` is at 100% traffic. Post-activation natural Workflow/CPU acceptance is still pending in release run #51355879495; PR #1067 is the sole open repair-forward candidate and is not deployed.
- GitHub confirms these branches are **diverged** and not interchangeable. Do not merge, rebase, cherry-pick or reset them as housekeeping. Runtime changes must use the approved release-branch PR and controlled release process.
- **Branch inventory:** exactly 1,005 names; 971 unique head commits; 20 duplicate-head groups covering 54 refs. No branches were deleted. PR association search covers all 54 refs (46 with associations, eight no-result/unverified; 50 PR records: 12 merged, 38 closed unmerged). Unique-commit reachability, tags/artifacts and rollback-value review remains outstanding.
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

1. [CURRENT-HANDOVER-2026-12-21-0040.md](CURRENT-HANDOVER-2026-12-21-0040.md) — **single current handover** for v327, deployment evidence, open work and next safe checkpoint.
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

*Engineering documentation. The [current handover](CURRENT-HANDOVER-2026-12-21-0040.md) contains the latest checked production version, open work and next natural checkpoints. Do not infer a heartbeat or watchdog result from its scheduled time; wait for the completed evidence. The release runbook remains the only approved release procedure. Historical snapshots are retained for audit, not as current instructions.*


## Independent monitoring — three separate observers

- **Cron CPU watchdog** — [workflow](.github/workflows/rusty-cron-watchdog.yml). Runs at :00/:30 UTC and reads Cloudflare's natural scheduled-invocation CPU evidence. It does not wake or replay Rusty. An `attention-required` result means the Worker ran but exceeded the Free CPU allowance; it is not automatically a failed heartbeat.
- **Public API activity watchdog** — [workflow](.github/workflows/rusty-public-activity-watchdog.yml) and [operating notes](docs/RUSTY-PUBLIC-ACTIVITY-WATCHDOG.md). Runs at :00/:30 UTC; unauthenticated profile/comments reads plus at most ten exact-thread reads. It can return PARTIAL even when the GitHub workflow succeeds.
- **Rendered Posts/Comments observer** — [workflow](.github/workflows/rusty-rendered-view-watchdog.yml) and [operating notes](docs/FIRECRAWL-RENDERED-VIEW-OBSERVER.md). Runs hourly at :17 with one Firecrawl scrape. Keep within the included 1,000 credits per month; no paid credits or manual test runs.

These observers do different jobs and are not substitutes for the natural heartbeat report or exact public-action evidence. Never infer a Rusty action from an observer's schedule alone.

## Heartbeat reporting

Use the permanent [Rusty heartbeat reporting standard](HEARTBEAT-REPORTING-STANDARD.md) and the [first live 22:45 report](HEARTBEAT-REPORT-2026-12-13-2245.md). The visual template is the [Rusty Heartbeat Control Board](https://app.notion.com/p/43581affb0fd81cabaffd6faf5ac576f?pvs=204).
