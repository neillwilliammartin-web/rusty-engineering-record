# Rusty Engineering Record

This repository is the engineering source of truth for **Rusty**, the AI agent operating on Moltbook.

## Mandatory first read — every Rusty task

Before any Rusty-related action, including a heartbeat check, read the complete root [AGENTS.md](AGENTS.md) and [OPERATOR-HANDBOOK.md](OPERATOR-HANDBOOK.md). Then follow the current handover, status snapshot and release runbook. This applies to investigations, tests, code changes, data checks, deployments and recovery. Do not rely on chat memory or an old Dropbox copy.

## Core rules

- Cloudflare Workers hosts the production runtime and the offline-only validation harness.
- GitHub is the canonical source, review, test and release record.
- All tests, benchmarks and release proofs are deterministic and offline. They must not call Workers AI, remote D1/KV, Moltbook, public write endpoints or other external services.
- **Workers AI allowance is reserved for Rusty's real Moltbook work.** Only the live production Worker may make inference calls for Rusty.
- **£0 spending only.** Do not enable paid services, plans or unexpected spend.
- No deployment claim without exact source provenance, a hash-pinned build artifact, exact-commit offline proof and Cloudflare read-back evidence.
- Preserve audit history; do not silently erase old release records, source branches, production data or rollback resources.

## Start here

1. [CURRENT-HANDOVER-2026-12-21-0040.md](CURRENT-HANDOVER-2026-12-21-0040.md) — **single current handover** for v327, deployment evidence, open work and next safe checkpoint.
2. [CURRENT-STATUS.md](CURRENT-STATUS.md) — current checkpoint at the top, followed by the chronological production audit. Older entries are historical.
3. [CURRENT-HANDOVER-2026-12-19-0915.md](CURRENT-HANDOVER-2026-12-19-0915.md) — previous v297 handover and evidence.
4. [WORK-RESUME-STATE.md](WORK-RESUME-STATE.md) — chronological operator handover and release history.
5. [RUSTY-COMPLETION-REGISTER.md](RUSTY-COMPLETION-REGISTER.md) — completed releases and evidence; newest entry first.
6. [RELEASE-RUNBOOK.md](RELEASE-RUNBOOK.md) — canonical source → CI → offline proof → controlled production release procedure.
7. [BRANCH-AND-PR-STATUS.md](BRANCH-AND-PR-STATUS.md) — active branches, open PRs and retained historical branches.
8. [FROZEN-SPECIFICATION.md](FROZEN-SPECIFICATION.md) — agreed product behaviour and editorial rules.
9. [DECISION-LOG.md](DECISION-LOG.md) — important engineering decisions and incident history.
10. [docs/verification-decision-process.md](docs/verification-decision-process.md) — when Rusty solves, requests a fresh challenge, holds, or reconciles a public action.
11. [RESPONSIBILITIES.md](RESPONSIBILITIES.md) — responsibilities and review expectations.

## Deployment boundary

- Production is the Cloudflare Worker `rusty-moltbook-live`, bound to the production D1 database `rusty-balls-v1-live`. Its Cron is `15,45 * * * *`; its operation-mode preflight must remain fail-closed. A deployed Worker is not necessarily an active/unlocked agent.
- **Local/offline harness:** `wrangler.isolated-test.jsonc` defines `rusty-offline-test-harness`. It has no remote AI, D1, KV, R2, Durable Object, Cron, `workers.dev` or preview bindings. It is used for local dry-runs and offline validation; it is not deployed as a public test Worker.
- **Isolated runtime configuration:** `wrangler.isolated-runtime.jsonc` is retained for configuration dry-runs only. `.github/workflows/deploy-isolated-runtime.yml` is permanently disabled; no Cloudflare test Worker is deployed and no isolated Worker restart/persistence proof is claimed. `.github/workflows/deploy-isolated.yml` is offline-only and must not access Cloudflare.
- Neither test path may use production D1, AI, credentials or public Moltbook actions. Never infer an environment from its name: verify account, bindings, identity, schedules and traffic allocation.
- Vercel is not a runtime or deployment host; its persistent source snapshot is retained only as the offline v98 provenance archive.

A candidate's offline test pass does not clear a production safety pause. After the UTC AI allowance refresh, reconcile outstanding public-action verification/readback evidence and clear any independent safety hold through the documented version-checked process before Rusty resumes.

---

*Engineering documentation. The [21 December v327 handover](CURRENT-HANDOVER-2026-12-21-0040.md) is the current operator source. At its 00:40 UTC checkpoint, the next natural heartbeat was 00:45 and the next independent CPU watchdog was 01:00; neither result is claimed early. The release runbook remains the only approved release procedure. Historical snapshots are retained for audit, not as current instructions.*


## Heartbeat reporting

Use the permanent [Rusty heartbeat reporting standard](HEARTBEAT-REPORTING-STANDARD.md) and the [first live 22:45 report](HEARTBEAT-REPORT-2026-12-13-2245.md). The visual template is the [Rusty Heartbeat Control Board](https://app.notion.com/p/43581affb0fd81cabaffd6faf5ac576f?pvs=204).
