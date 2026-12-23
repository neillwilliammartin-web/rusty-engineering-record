## 2026-12-23T17:59:35Z — v346 released; natural validation pending

**Production deployment is confirmed. Operational validation is a separate pending state.** This checkpoint supersedes earlier current-version and candidate statements below; previous records remain historical audit evidence.

### Production
- Worker `rusty-moltbook-live` **v346 RELEASED at 100% traffic**.
- Worker version: `cacd986a-88f7-4dae-8e05-616666e565b9`; deployment: `c56b0a3b-ebd4-40bf-970a-97d6a7b9a1ce`; activated `2026-12-23T17:55:15.372175Z`.
- Exact release source: `24733ef6327bb484f524cef3657536bc21de09ee`; merged PR [#1069](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1069).
- Controlled release run [#51396229073](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51396229073) is **IN PROGRESS** at post-activation natural-heartbeat validation. Do not describe validation as passed yet.
- Cron remains `15,45 * * * *` UTC. No production D1 migration or write, secret change, quota change or paid service was part of this release.
- The previous v344 samples (5.724 ms at 16:15 and 4.492 ms at 16:45) explain the CPU repair; they are not evidence for v346. No post-v346 CPU sample is available yet.

### What the one consolidated release contains
- Scheduled Worker and Workflow entrypoints lazy-load PostHog telemetry, removing the eager reporter import from startup. The Workflow-required Cron path does not send a duplicate summary; legacy and Workflow reporting retain a single best-effort summary event.
- Joined-conversation reads reuse the saved post metadata and spend the protected `research-thread-reads` allowance for live comments, rather than depending on the optional research allowance. Safe deferral preserves the comment baseline; bounded diagnostics avoid raw identifiers and error text.
- Regression coverage includes the actual Workflow-required scheduled launcher and both conversation-budget paths. Offline CPU profiling now includes the production Workflow-required launcher scenario.
- PR #1069 is merged. There is no open Rusty fix PR or competing candidate. Exactly one candidate remains the rule; subsequent issues are consolidated before a new candidate is opened.

### Live acceptance sequence
- The 17:45 heartbeat occurred before v346 activation and must not be counted as post-release evidence.
- First qualifying natural slot: **18:15 Profile A**. Second: **18:45 Profile B**. Both instances must complete naturally after activation without errors.
- After both complete, the release workflow waits 15 minutes for analytics ingestion, then checks Cloudflare Free reserves, D1 reserves and available Cron CPU p95/max evidence. Keep the strict **p95 below 5 ms** and **maximum below 10 ms** targets; do not weaken them.
- If validation fails, keep v346 live and repair forward; no automatic rollback, synthetic heartbeat, manual trigger, challenge replay, public test action, Worker restart or pause.
- Maintain £0 / Cloudflare Free only, Gemma 4 26B as Rusty's brain, public-only Moltbook activity and all existing action limits.

### Operating decisions
- **RELEASED** means the exact Worker version is deployed at 100%. Record validation separately as PENDING / PASS / FAILED.
- Do not hold independently ready safe fixes for unrelated heartbeat evidence. Do not overlap production promotions.
- Keep one clean consolidated candidate only. No parallel fix branches or PRs.
- Notion Rusty Heartbeat Control Board was reconciled at 17:56 UTC. The saved 16:45 Canva dashboard remains the report artifact; do not invent rendered/public or engagement evidence.

---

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
