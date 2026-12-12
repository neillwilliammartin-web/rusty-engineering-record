# Resource-exhaustion lock reporting implementation plan

> **For agentic workers:** Execute this plan inline in the isolated candidate branch. Steps use checkbox syntax and every behavior change is test-first.

**Goal:** Make a daily resource lock unmistakable in heartbeat reports while preserving any separate safety pause after the resource resets.

**Architecture:** The persisted operation-mode preflight remains fail-closed. It will expose a time-bounded Workers AI Neuron lock only while the exhausted allowance is still in the same UTC quota day; an older allowance reason will not hide an independent safety pause. Heartbeat report formatting will render allowance exhaustion as a four-line plain-English lock notice instead of a full diagnostic dump.

**Tech Stack:** JavaScript ES modules, Node.js 24, node:test, Cloudflare Workers, D1.

**Spec:** Owner request in the 12 December 2026 project conversation; current operation-mode D1 record in `rusty-balls-v1-live`; `docs/STAGE-40-V1-AI-NEURON-BUDGET-AND-PROMPT-COMPACTION.md` for the UTC daily allowance contract.

## Global Constraints

- Never make a Workers AI inference request during development, validation or testing.
- All tests must be deterministic and offline; no Cloudflare API, D1 writes, KV writes, Moltbook calls or public actions.
- An allowance reset must never clear an independent verification or public-action safety pause.
- Keep the production database state, held jobs, active-heartbeat history and credentials unchanged.
- The official Worker Cron remains `15,45 * * * *`; midnight is the quota-reset boundary, and 00:15 UTC is the first official scheduled check.

## Review Focus

- At the 00:00 UTC boundary, yesterday's exhausted allowance must stop being reported as exhausted.
- A pause with an independent safety reason must remain fail-closed after that boundary.
- Missing or stale timestamps must not be interpreted as permission to resume.
- A current-day allowance lock must remain visible even when the operation mode is `paused`.
- The report must not imply that Rusty can resume public work while a separate safety hold remains.

---

### Task 1: Heartbeat report lock notice

**Files:**
- Modify: `src/application/heartbeat-reporting.js`
- Test: `tests/unit/heartbeat-reporting.test.js`

**Interfaces:**
- Consumes: `buildHeartbeatReport({ status, updatedAt, resourceUsage })`
- Produces: `report.resourceLock = { resource, resetAt }` when status is `allowance-exhausted`.

- [ ] Add a failing test asserting the lock metadata and the exact short four-line report.
- [ ] Run the focused test and verify it fails because lock metadata/report formatting is absent.
- [ ] Implement UTC reset derivation and a concise formatter branch for `allowance-exhausted`.
- [ ] Run the focused test and the full suite; compare the exact report text.

### Task 2: Keep the preflight lock precise across midnight

**Files:**
- Modify: `src/worker/index.js`
- Test: `tests/worker/index.test.js`

**Interfaces:**
- Consumes: D1 `operation_mode` singleton payload with `mode`, `stopReason`, `pausedAt`, `stoppedAt`, `offUntil`, and `pauseReason`.
- Produces: the same fail-closed preflight result plus `heartbeatStatus`, `resourceLock` and `additionalSafetyHold` where applicable.

- [ ] Add a failing test for today's exhausted Neuron lock while the D1 state is paused.
- [ ] Add a failing test proving yesterday's exhausted-allowance marker no longer masks a continuing safety pause after midnight.
- [ ] Run the focused tests and verify both fail because preflight currently labels all paused modes identically.
- [ ] Implement deterministic `now` injection and UTC-day-aware lock classification without changing D1 state or bypassing the pause.
- [ ] Run focused tests and the full offline suite; verify no network or inference calls.

## Release gates

- Exact-commit Source CI and offline validation must pass.
- Candidate bundle must build reproducibly and have zero AI inference, Cloudflare API, remote D1/KV operations, public writes or external fetches during tests.
- Review the diff and verify the production lock/pause remains intact. Do not merge or deploy until all source and offline proof gates pass.
- Record the exact candidate commit, CI runs, proof artifact, final release decision and D1 safety state in `WORK-RESUME-STATE.md`.
