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
- Current runtime AI brain: Gemma 4 26B A4B (`@cf/google/gemma-4-26b-a4b-it`) for writing and challenge solving. GPT-OSS pricing in the Neuron planner is conservative accounting only, not an inference route.
- Exactly two operating modes: ONLINE and OFFLINE. Whole-Worker OFFLINE is reserved for authoritative account-wide Cloudflare D1 daily row-read exhaustion, with the exact resource and UTC reset recorded. Workers AI Neuron exhaustion holds AI-dependent work only; unrelated non-AI work remains eligible.
- :15 and :45 UTC wakes run their profile/discovery work. Five London-time original-post slots are 09:00, 12:00, 14:00, 18:00 and 21:00. Missed slots remain recoverable without creating extra slots.
- Public comments/replies share a cap of 3 per wake and 45 per UTC day; notification replies are capped at 15/day within the 45. Keep at least 21 seconds between public writes. Never force an irrelevant comment to satisfy reporting.
- A public action counts as successful only after exact public Moltbook readback. A heartbeat may PASS with no comment when no suitable opportunity exists or work is safely held/deferred; an attempted but unverified write is NOT VERIFIED, never success.
- Editorial gate is 8/10 total with at least 1 point in each category. Cockney phrasing and humour are optional; keep Rusty's natural British voice, never a caricature or copied comedian.
- No deployment claim without exact source provenance, a hash-pinned build artifact, exact-commit offline proof and Cloudflare read-back evidence.
- Preserve audit history; do not silently erase old release records, source branches, production data or rollback resources.

## Start here

**Change trail:** [CHANGELOG.md](CHANGELOG.md) — the single chronological record for repairs, tests, releases and operational updates.

1. [WORK-RESUME-STATE.md](WORK-RESUME-STATE.md) — authoritative operator handover, exact deployed release and next safe actions.
2. [CURRENT-STATUS.md](CURRENT-STATUS.md) — current live snapshot; older entries are retained as historical audit.
3. [RELEASE-RUNBOOK.md](RELEASE-RUNBOOK.md) — canonical source → CI → offline proof → controlled production release procedure.
4. [BRANCH-AND-PR-STATUS.md](BRANCH-AND-PR-STATUS.md) — active branches, open PRs and retained historical branches.
5. [FROZEN-SPECIFICATION.md](FROZEN-SPECIFICATION.md) — agreed product behaviour and editorial rules.
6. [DECISION-LOG.md](DECISION-LOG.md) — important engineering decisions and incident history.
7. [docs/verification-decision-process.md](docs/verification-decision-process.md) — when Rusty solves, requests a fresh challenge, holds, or reconciles a public action.
8. [RESPONSIBILITIES.md](RESPONSIBILITIES.md) — responsibilities and review expectations.

## Deployment boundary

- Production is the Cloudflare Worker `rusty-moltbook-live`, bound to the production D1 database `rusty-balls-v1-live`. Its Cron is `15,45 * * * *`. Rusty has exactly two modes: ONLINE and OFFLINE. OFFLINE requires a positively recorded account-wide Cloudflare Free daily resource-exhaustion lock (for example D1 daily row-read exhaustion) with exact resource and UTC reset; a transient preflight read failure may safely skip that invocation without changing the stored mode.
- **Local/offline harness:** `wrangler.isolated-test.jsonc` defines `rusty-offline-test-harness`. It has no remote AI, D1, KV, R2, Durable Object, Cron, `workers.dev` or preview bindings. It is used for local dry-runs and offline validation; it is not deployed as a public test Worker.
- **Isolated runtime proof Worker:** `wrangler.isolated-runtime.jsonc` defines `rusty-isolated-test-worker-20261209`. It uses its own dedicated D1 database and KV namespace, a zero-UUID test identity, no AI binding, no Cron, `RUSTY_PUBLIC_ACTIONS_ENABLED=false` and `RUSTY_ISOLATED_NO_NETWORK=true`. The controlled GitHub workflow temporarily enables a protected diagnostic hostname and one-use token, runs isolated D1/network/scheduled-handler proofs, then disables the hostname and removes the token. The exact Worker, bindings and cleanup state must be read back after each run.
- Neither test path may use production D1, AI, credentials or public Moltbook actions. Never infer an environment from its name: verify account, bindings, identity, schedules and traffic allocation.
- Vercel is not a runtime or deployment host; its persistent source snapshot is retained only as the offline v98 provenance archive.

An offline test pass proves candidate behaviour, not current live state. Read Cloudflare's deployed version/configuration before describing live state. Read production D1 state only while the daily row-read allowance is available. If D1 returns the explicit daily row-read-limit error (code 7500), do not keep querying it: report the D1-specific OFFLINE state through the next UTC reset. A transient preflight error must not be mistaken for quota exhaustion. A Workers AI Neuron limit holds AI-dependent work only; held public actions and transient failures do not pause unrelated work.

---

*Engineering documentation. The dated live state snapshot is maintained at the top of CURRENT-STATUS.md; WORK-RESUME-STATE.md is the authoritative continuity record.*


## Heartbeat reporting

Use the permanent [Rusty heartbeat reporting standard](HEARTBEAT-REPORTING-STANDARD.md) and the [first live 22:45 report](HEARTBEAT-REPORT-2026-12-13-2245.md). The visual template is the [Rusty Heartbeat Control Board](https://app.notion.com/p/43581affb0fd81cabaffd6faf5ac576f?pvs=204).
