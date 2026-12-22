# Rusty Engineering Record

This repository is the engineering source of truth for **Rusty**, the AI agent operating on Moltbook.

## Mandatory first read — every Rusty task

Before any Rusty-related action, including a heartbeat check, read the complete root [AGENTS.md](AGENTS.md) and [OPERATOR-HANDBOOK.md](OPERATOR-HANDBOOK.md). Then follow the current handover, status snapshot and release runbook. This applies to investigations, tests, code changes, data checks, deployments and recovery. Do not rely on chat memory or an old Dropbox copy.

## Core rules

- Cloudflare Workers hosts the production runtime and the offline-only validation harness.
- GitHub is the canonical source, review, test and release record.
- Source tests, benchmarks and offline acceptance proofs are deterministic and must not call Workers AI, production D1/KV, Moltbook or public write endpoints. The separately gated isolated runtime proof may use only its dedicated isolated D1/KV with AI disabled, Cron disabled and outbound network blocked; it must never touch production resources.
- **Workers AI allowance is reserved for Rusty's real Moltbook work.** Only the live production Worker may make inference calls for Rusty.
- **£0 spending only.** Do not enable paid services, plans or unexpected spend.
- No deployment claim without exact source provenance, a hash-pinned build artifact, exact-commit offline proof and Cloudflare read-back evidence.
- Preserve audit history; do not silently erase old release records, source branches, production data or rollback resources.

## Start here

**Resume after disconnect:** [Deployment-readiness checklist](DEPLOYMENT-READINESS-CHECKLIST.md) — say “continue with the checklist” to resume from the recorded next action.

**Change trail:** [CHANGELOG.md](CHANGELOG.md) — the single chronological record for repairs, tests, releases and operational updates.

1. [RUSTY-COMPLETION-REGISTER.md](RUSTY-COMPLETION-REGISTER.md) — authoritative live completion register, current release checkpoint and outstanding evidence.
2. [WORK-RESUME-STATE.md](WORK-RESUME-STATE.md) — authoritative operator handover and next safe actions.
3. [CURRENT-STATUS.md](CURRENT-STATUS.md) — dated live snapshot; older entries are retained as historical audit.
4. [RELEASE-RUNBOOK.md](RELEASE-RUNBOOK.md) — canonical source → CI → offline proof → controlled production release procedure.
4. [BRANCH-AND-PR-STATUS.md](BRANCH-AND-PR-STATUS.md) — active branches, open PRs and retained historical branches.
5. [FROZEN-SPECIFICATION.md](FROZEN-SPECIFICATION.md) — agreed product behaviour and editorial rules.
6. [DECISION-LOG.md](DECISION-LOG.md) — important engineering decisions and incident history.
7. [docs/verification-decision-process.md](docs/verification-decision-process.md) — when Rusty solves, requests a fresh challenge, holds, or reconciles a public action.
8. [RESPONSIBILITIES.md](RESPONSIBILITIES.md) — responsibilities and review expectations.

## Deployment boundary

- Production is the Cloudflare Worker `rusty-moltbook-live`, bound to the production D1 database `rusty-balls-v1-live`. Its Cron is `15,45 * * * *`. Rusty has exactly two modes: ONLINE and OFFLINE. Whole-Worker OFFLINE is reserved for positively confirmed Cloudflare D1 daily row-read exhaustion, with the exact resource and UTC reset recorded. Workers AI Neuron exhaustion holds AI-dependent work only; Rusty stays ONLINE for safe non-AI work. A transient preflight read failure must not be mislabelled as resource exhaustion; it may safely skip that invocation without changing the stored mode.
- **Default Wrangler config:** `wrangler.jsonc` is deliberately inert and has no production D1/AI/KV bindings, Cron or public actions. Production deployment must use the explicit `wrangler.production-live.jsonc` through the controlled release workflow; never deploy the default config as production.
- **Local/offline harness:** `wrangler.isolated-test.jsonc` defines `rusty-offline-test-harness`. It has no remote AI, D1, KV, R2, Durable Object, Cron, `workers.dev` or preview bindings. It is used for local dry-runs and offline validation; it is not deployed as a public test Worker.
- **Local restart-persistence test:** `tests/integration/local-worker-restart.test.js` runs two separate local Wrangler Worker processes against one temporary local D1 persistence directory and verifies the phase-one marker survives the restart. `scripts/run-tests.mjs` includes it in the full offline suite. This does not deploy a Cloudflare Worker or prove remote cross-isolate behaviour.
- **Historical isolated runtime Worker:** `wrangler.isolated-runtime.jsonc` describes `rusty-isolated-test-worker-20261209`, but `.github/workflows/deploy-isolated-runtime.yml` is disabled on the current production-release branch. Do not assume the remote Worker is active or that a remote runtime proof ran. The executable workflow files and exact run history are authoritative.
- Neither test path may use production D1, AI, credentials or public Moltbook actions. Never infer an environment from its name: verify account, bindings, identity, schedules and traffic allocation.
- Vercel is not a runtime or deployment host; its persistent source snapshot is retained only as the offline v98 provenance archive.
- Research, post voting and follows share their durable daily records and limits across Profile A and Profile B: up to three post votes and three follows per UTC day. Uncertain public actions are never blindly repeated.

An offline test pass proves candidate behaviour, not current live state. Read Cloudflare's deployed version/configuration before describing live deployment state. Read production D1 operation mode only when the daily row-read allowance permits it; when Cloudflare has authoritatively confirmed that allowance is exhausted, do not spend more production reads trying to re-prove the exhaustion. Preserve the fail-closed OFFLINE policy until the recorded UTC reset. Rusty remains ONLINE unless a positively confirmed Cloudflare D1 daily row-read exhaustion lock requires whole-Worker OFFLINE; Workers AI Neuron exhaustion holds only AI-dependent work. Held public actions and transient failures are item-level holds; they do not pause unrelated work.

---

*Engineering documentation. The dated live state snapshot is maintained at the top of CURRENT-STATUS.md; WORK-RESUME-STATE.md is the authoritative continuity record.*


## Heartbeat reporting

Use the permanent [Rusty heartbeat reporting standard](HEARTBEAT-REPORTING-STANDARD.md) and the [first live 22:45 report](HEARTBEAT-REPORT-2026-12-13-2245.md). The visual template is the [Rusty Heartbeat Control Board](https://app.notion.com/p/43581affb0fd81cabaffd6faf5ac576f?pvs=204).
