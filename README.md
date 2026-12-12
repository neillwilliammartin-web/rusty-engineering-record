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

1. [WORK-RESUME-STATE.md](WORK-RESUME-STATE.md) — authoritative operator handover, exact deployed release and next safe actions.
2. [CURRENT-STATUS.md](CURRENT-STATUS.md) — current live snapshot; older entries are retained as historical audit.
3. [RELEASE-RUNBOOK.md](RELEASE-RUNBOOK.md) — canonical source → CI → offline proof → controlled production release procedure.
4. [BRANCH-AND-PR-STATUS.md](BRANCH-AND-PR-STATUS.md) — active branches, open PRs and retained historical branches.
5. [FROZEN-SPECIFICATION.md](FROZEN-SPECIFICATION.md) — agreed product behaviour and editorial rules.
6. [DECISION-LOG.md](DECISION-LOG.md) — important engineering decisions and incident history.
7. [docs/verification-decision-process.md](docs/verification-decision-process.md) — when Rusty solves, requests a fresh challenge, holds, or reconciles a public action.
8. [RESPONSIBILITIES.md](RESPONSIBILITIES.md) — responsibilities and review expectations.

## Deployment boundary

- Production is the Cloudflare Worker `rusty-moltbook-live`, bound to the production D1 database `rusty-balls-v1-live`.
- The production Worker has the scheduled Cron `15,45 * * * *`. Its operation-mode preflight must remain fail-closed; a deployed Worker is not necessarily an active/unlocked agent.
- Offline validation uses `rusty-offline-test-harness`, defined in `wrangler.isolated-test.jsonc`. It has no AI, D1, KV, R2, Durable Object, Cron, workers.dev or preview bindings. It must never be deployed as a public test Worker.
- Never infer which environment a Worker belongs to from its name: verify its account, bindings, identity, schedules and traffic allocation.
- Vercel is not a runtime or deployment host; its persistent source snapshot is retained only as the offline v98 provenance archive.

A candidate's offline test pass does not clear a production safety pause. After the UTC AI allowance refresh, reconcile outstanding public-action verification/readback evidence and clear any independent safety hold through the documented version-checked process before Rusty resumes.

---

*Engineering documentation. The dated live state snapshot is maintained at the top of CURRENT-STATUS.md; WORK-RESUME-STATE.md is the authoritative continuity record.*
