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

- [x] Add a failing test asserting the lock metadata and the exact short four-line report.
- [x] Run the focused test and verify it fails because lock metadata/report formatting is absent (expected red run `49011619353`).
- [x] Implement UTC reset derivation and a concise formatter branch for `allowance-exhausted`.
- [x] Run the focused test and full suite; exact four-line report asserted; final merge commit passed `906/906`.

### Task 2: Keep the preflight lock precise across midnight

**Files:**
- Modify: `src/worker/index.js`
- Test: `tests/worker/index.test.js`

**Interfaces:**
- Consumes: D1 `operation_mode` singleton payload with `mode`, `stopReason`, `pausedAt`, `stoppedAt`, `offUntil`, and `pauseReason`.
- Produces: the same fail-closed preflight result plus `heartbeatStatus`, `resourceLock` and `additionalSafetyHold` where applicable.

- [x] Add a failing test for today's exhausted Neuron lock while the D1 state is paused.
- [x] Add a failing test proving yesterday's exhausted-allowance marker no longer masks a continuing safety pause after midnight.
- [x] Run the focused tests and verify the original lock/midnight assertions fail in red run `49011619353`.
- [x] Implement deterministic `now` injection and UTC-day-aware lock classification without changing D1 state or bypassing the pause; also assert missing/stale timestamps remain fail-closed.
- [x] Run full offline suite on release SHA: `906/906`, zero failures; no AI inference, remote D1/KV or public writes.

## Release gates

- [x] Exact-commit Source CI and offline validation passed on release SHA `001f318572bf1c4df1d1395e79cfa327dfd31da3` (run `49012280367` and `49012345628`).
- [x] Candidate bundle built reproducibly and the offline proof asserts zero AI inference, Cloudflare API, remote D1/KV operations, public writes or external fetches.
- [x] Diff self-review completed; production pause/version 622 verified unchanged after deployment. No independent review agent was available; see handover.
- [x] Recorded exact merge SHA, CI/proof/deploy runs, artifact digest, live Worker version/hash and D1 safety state in `WORK-RESUME-STATE.md`.


## Final deployment record — 12 December 2026 18:51 UTC

- PR #112 merged at 18:49:01 UTC. Release source SHA: `001f318572bf1c4df1d1395e79cfa327dfd31da3`.
- Source CI [49012280367](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49012280367): 906 passed, 0 failed.
- Exact-source offline validation [49012345628](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49012345628): success; proof artifact `16632932582`, digest `sha256:f12bd84f33d01fe3292d4e78015a24a6b6b4e42460443216473604b318aa22bd`.
- Production release [49012280316](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49012280316): success; Cloudflare Worker v105 ID `17f26e90-a88b-4d44-9d63-51e05d5bcd60`, deployment `5ae6b208-5478-400a-89ac-1e9221e75456`, 100% traffic, deployed bundle SHA-256 `7d0b9a8d9307970e360aea8d1f0562d5039d78b68a9f29ec5922650d41b727c8`.
- D1 operation mode remains paused at version 622. Do not clear it at midnight automatically; public verification holds remain.
