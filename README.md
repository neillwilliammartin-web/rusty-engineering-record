# Rusty Engineering Record

## 23 December 2026, 21:35 UTC — current production checkpoint: Worker v356

**Deployment: RELEASED. Operational acceptance: PENDING.** This snapshot supersedes the v354 checkpoint below; older entries remain historical evidence.

- PR [#1110](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1110) merged to `rusty-production-release-20261211` at `2026-12-23T21:30:28Z`; exact PR head `687dc837840679ab048a9d7878d54607c2a1a316`, merge/release source SHA `f94cd92063b495abcfba29bb17c62fd1de51810f`.
- Controlled release [#51442661046](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51442661046) completed **SUCCESS** at `2026-12-23T21:32:38Z`. The `validate-and-deploy` job succeeded (36 successful steps; failure-recording step 34 skipped); offline CPU-profile job succeeded. Exact merged-SHA Source CI #51442660886 and first-pass writing #51442660826 succeeded. Exact PR-head Source CI #51442333331, first-pass writing #51442333253, fast feedback #51442333254 and offline CPU profile #51442333298 also succeeded.
- Cloudflare read-back: Worker `rusty-moltbook-live` **v356**, version `0a27e087-3b9d-4a73-8fce-e65a098245a2`, deployment `49ece730-cb84-46d8-bfd8-6c9e1960dc37`, **100% traffic**. Version created `2026-12-23T21:32:28.403870Z`; deployment created `2026-12-23T21:32:31.431167Z`; annotation names exact source SHA. Legacy-safe v355 staging version `f8cacd79-e039-4a41-8c18-68aa19e7db27`, deployment `c70ec02e-9c8d-4441-a373-3eed02fe7bb3`, preceded final promotion.
- Live schedule remains exactly `15,45 * * * *`. Existing Workflow binding/resource, D1 and AI bindings remain present; no secret values were read. No D1 migration/write, Cron, model, quota, secret, binding or public-action-limit change was part of this release.
- PR #1110 classifies only exact observed `new_follower` events as follower/no-reply-needed; safely retires compatible pending/unclassified follower rows with durable readback before inbox cursor advancement; keeps conflicting states and unknown types held and private messages excluded; records actual durable Workflow completion time; and marks public actions as requiring rendered verification even before challenge metadata. No follow-back, reply, public write, schema migration or solver/formatter change.
- **First qualifying post-v356 heartbeat:** natural **21:45 UTC Profile B**, reviewed at **22:00 UTC**. The 21:15 Profile A run was on v354 before v356 activated and is not v356 acceptance.
- The 21:15 run `rusty-online-20261223211500000` completed-with-holds on v354. Cron CPU 5 ms / wall 1,289 ms; Workflow CPU 360 ms / wall 70,990 ms; Workflow outcome `ok`, 51 RPC calls, no error-level events. D1 report finished at `21:16:46.655Z`, while the Cloudflare Workflow completion event was `21:17:00.024Z` (13.369 seconds later); v356 must be checked for corrected durable completion timing.
- **Follower evidence qualification:** D1 read-only evidence confirms two pending `new_follower` rows, `162dc4f8-0396-4b90-a2a4-7727851f3d6c` and `5788a555-7069-4975-8dd9-e47fd44ae01b`, both still `unclassified` with no reply/acknowledgement. However, both the 20:45 and 21:15 saved heartbeat reports show `socialPulse=not-checked` and `inboxChecks=0`; do not claim those reports prove the inbox page was processed or that the notices were held by those runs. The next natural inbox scan must show each row safely retired as category `follower` with D1 readback before this fix is accepted.
- The 21:15 run's public post `44c52dc2-ad01-4182-8a76-dc5c17572e2a` is visible but unverified: challenge result `force-direction-ambiguous`, zero answer attempts, and no rendered green Verified badge confirmed. Keep it held/readback-only; do not retry or duplicate. Existing comment `747c82fd-7940-48e3-bb4d-85f1aee22664` also remains held; do not retry.
- Rendered public Posts/Comments evidence and the independent PostHog receipt for the 21:15 run were not confirmed in this check. Firecrawl balance was last verified at 443/1,000 at 20:00 UTC; current balance is NOT AVAILABLE. Avoid duplicate scrapes.
- No manual heartbeat, challenge replay, synthetic/public test action, Worker restart/pause, production D1 write/migration, secret change, paid service or automatic rollback. Preserve £0 / Cloudflare Free / Gemma 4 26B / public-only safeguards.

**Evidence review timestamp:** `2026-12-23T21:35:41Z`.

---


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
