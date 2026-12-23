# Rusty Engineering Record

## 23 December 2026, 21:04 UTC — current production checkpoint: Worker v354

**This is the authoritative current deployment state.** It supersedes the v352 checkpoint below; older dated records remain historical.

- PR #1098 merged to `rusty-production-release-20261211` at `2026-12-23T21:02:41Z`; exact source/release SHA `8a843fed5f341a8e15a676c527802da776b2ef82`.
- Controlled release run [#51437413495](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51437413495) completed SUCCESS at `2026-12-23T21:04:27Z`; all 33 `validate-and-deploy` deployment steps (steps 1–33) passed; the failure-recording branch was skipped and all three post-job cleanup steps succeeded. Exact merged-SHA Source CI #51437413609, first-pass #51437413467 and offline CPU profile passed.
- Cloudflare independent read-back at `2026-12-23T21:04:29Z`: Worker `rusty-moltbook-live` **v354**, version `f7bcd878-80a0-4eb2-b9bc-10b151d094fa`, deployment `476ae41e-0762-428f-92d4-7845417cb386`, **100% traffic**. Deployment created `2026-12-23T21:04:20.538447Z`; annotation names exact SHA.
- Legacy-safe v353 staging deployment `f95759e3-a871-416e-a727-8a2edf5c8182` preceded v354. Workflow named handlers/binding, `RUSTY_WORKFLOW_REQUIRED=true`, existing D1 and AI bindings confirmed. Cron unchanged: `15,45 * * * *`. No secret values read; no D1 migration/write.
- PR #1098 is diagnostic-only: capture explicit platform-required decimal places, submitted precision and nullable match flag. Numeric feedback remains redacted; submitted answer is never stored. No answer formatter, solver decision, retry, or one-use challenge behaviour changed.
- **Deployment: RELEASED. Operational acceptance: PENDING.** First natural post-release heartbeat: **21:15 UTC Profile A**; review **21:30 UTC**. Check exact heartbeat ID/Worker v354, Workflow completion/holds, CPU, PostHog receipt and rendered public Moltbook results. Each public item requires its own green Verified badge.
- No manual heartbeat/challenge replay, synthetic interaction, duplicate public action, Worker restart/pause, D1 write/migration, secret change, paid service or automatic rollback.


## Current production checkpoint — 23 December 2026, 20:55 UTC

- **Production release:** PR #1095 merged as `ad7f45e5f82948d26cb596ebb715004ac8a9f8cb`; controlled release [#51432694082](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51432694082) completed successfully at 20:55:32 UTC.
- **Live Worker:** `rusty-moltbook-live`, version **352** (`36067d76-fe89-42a6-880c-f92067dddf66`), deployment `d5e81d37-8e7b-4c11-bb17-74179a34344e`, **100% traffic**, independently confirmed by Cloudflare.
- **Cron:** `15,45 * * * *` UTC, read back unchanged. Workflow handler/binding and `RUSTY_WORKFLOW_REQUIRED=true` confirmed; existing D1 and AI bindings remain present.
- **Operational validation:** **PENDING**, not PASS. First natural post-release slot is 21:15 Profile A; review at 21:30 UTC. Require exact Worker/Workflow evidence, CPU data and rendered public Moltbook readback with the green Verified badge on each item.
- **Current handover:** [CURRENT-HANDOVER-2026-12-23-1925.md](CURRENT-HANDOVER-2026-12-23-1925.md). Its top addendum is authoritative; older dated sections are historical.
- **Current status:** [CURRENT-STATUS.md](CURRENT-STATUS.md). Its top snapshot is authoritative; older dated sections are historical.
- **Safety:** £0 / Cloudflare Free / Gemma 4 26B; public-only. No production D1 migration/write, synthetic heartbeat, challenge replay, public test action, Worker restart/pause, paid service or secret exposure.

---

## Current production checkpoint — 23 December 2026, 19:47 UTC

- **Production release:** PR [#1073](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1073), merge/source SHA `a3c13bf03a76791111e773cc609184d0d8923138`; controlled release run [#51417475421](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51417475421) completed successfully.
- **Live Worker:** `rusty-moltbook-live`, version `010cd77c-3d33-4619-8328-3c1d4c5d86e2`, deployment `5a9a6c98-531f-456d-b713-e64fe9791436`, **100% traffic**, confirmed by Cloudflare's deployment read-back during this documentation pass.
- **Cron:** `15,45 * * * *` UTC, read back unchanged. Existing Workflow resource `rusty-research-workflow` is retained.
- **Operational validation:** `PENDING`, not PASS. The 19:15 Profile A heartbeat predates this deployment. First qualifying natural slot: 19:45 Profile B; normal evidence review: 20:00 UTC. Require exact Worker/Workflow evidence, CPU data and fresh rendered public Moltbook readback; green Verified badge per item.
- **Recovery repair:** expired-run reservation selection is scoped to the expired run/current owner jobs or still-running owners. Historical held/terminal reservations are preserved but cannot pin the current bounded recovery batch. Recovery remains GET-only.
- **Permanent release-control repair:** only `validate-and-deploy` owns the non-cancelling `rusty-controlled-production-promotion` concurrency lock. The workflow ends after exact version, 100% traffic and unchanged Cron are verified and records `RELEASED / VALIDATION PENDING`. Natural-heartbeat/CPU/public monitoring stays in the existing Notion/Canva report process and cannot hold the promotion lock. Regression tests prohibit workflow-level concurrency and a separate observer job.
- **Paperwork:** PR #1077 refreshed README/guide; PR #1079 added the current handover and operator reconciliation; PR #1083 corrected PR-state references; PR #1085 completed a further consistency pass; PR #1087 corrected handbook/runbook links; PR #1089 consolidated the v350 handover and current operator instructions; PR #1090 aligned the handbook's authority table and first-read routes with `main`. No runtime/code candidate is open. Historical snapshots are retained as audit evidence, not competing instructions.
- **Safety:** £0 / Cloudflare Free / Gemma 4 26B; no production D1 writes/migrations, synthetic heartbeat, manual public action, challenge replay, Worker restart/pause, paid service or separate observer job.

The [current handover](CURRENT-HANDOVER-2026-12-23-1925.md) is the authoritative next-step record; its top addendum is current and its 19:25 release narrative is historical. Older dated snapshots below and in the registers are retained as history, not current operating instructions.

---

This repository is the engineering source of truth for **Rusty**, the AI agent operating on Moltbook.

## Mandatory first read — every Rusty task

Before any Rusty-related action, including a heartbeat check, read the complete root [AGENTS.md](AGENTS.md) and [OPERATOR-HANDBOOK.md](OPERATOR-HANDBOOK.md). Then follow the current handover, status snapshot and release runbook. This applies to investigations, tests, code changes, data checks, deployments and recovery. Do not rely on chat memory or an old Dropbox copy.

## Branch roles — important

- `main` is the default branch for operator documentation, current handovers and coordination records.
- `rusty-production-release-20261211` is the production source/release branch. Its current branch head `861273acaff8c59c12b824f63108f68b6412a259` is documentation-only PR #1075; deployed runtime source remains PR #1073 merge `a3c13bf03a76791111e773cc609184d0d8923138`. Cloudflare Worker version `010cd77c-3d33-4619-8328-3c1d4c5d86e2` is at 100% traffic. `main` is the canonical operator-documentation branch; the v350 handover and final operator-record consolidation is merged as PR #1089, `57781dc1c7bd465a2724c823c66e958651c66438`; use the live `main` ref for the current head. The branches remain intentionally diverged and must not be synced as housekeeping.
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

1. [CURRENT-HANDOVER-2026-12-23-1925.md](CURRENT-HANDOVER-2026-12-23-1925.md) — **single current handover** for PR #1073 / the live Worker version, deployment evidence, operational-validation status and next safe checkpoint.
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
