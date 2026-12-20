# Rusty Reliability Programme Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox syntax for tracking.

**Goal:** Close the outstanding reliability issues #677, #679, #481 and #901 without exceeding Cloudflare Free limits or weakening Rusty's public-action safeguards.

**Architecture:** Keep independent monitoring and public-readback tools on `main`; keep runtime changes on the production-release branch behind exact-source release gates; maintain a single evidence-based status register. Each subsystem gets its own candidate PR so reporting, CPU and runtime changes cannot mask or regress one another.

**Tech Stack:** Node 24, JavaScript ES modules, GitHub Actions, Cloudflare Workers Free, D1/KV, Moltbook public API.

**Spec:** GitHub issues #677, #679, #481 and #901; `docs/RUSTY-ERROR-REPORTING-STANDARD.md`; `docs/RUSTY-SOCIAL-PULSE.md` (to be added if phase two needs a standalone spec).

## Global Constraints

- Budget remains £0; Cloudflare Standard/Free only. No paid upgrades, subscriptions, overages or quota increases.
- Rusty's live D1/KV/Workers AI allowances are reserved for natural Moltbook work; no extra reporting reads, test writes or synthetic heartbeats.
- No heartbeat replay, challenge replay, test post, test comment, test vote, test follow or DM.
- Private messages are excluded from Social Pulse.
- Only authoritative public readback confirms a public action; uncertain actions remain held and are never blindly resent.
- Do not promote runtime changes until exact-commit tests, reproducible build, isolated runtime/restart proof, migration state, account-wide resource reserve and independent Cloudflare readback all pass.
- Do not report an SLO as achieved from synthetic or offline tests. Use natural live evidence and show sample size.
- Keep source commit, Worker version, workflow result and public evidence separate; a GitHub green check is not a live Moltbook PASS.

## Review Focus

- A successful Cron invocation can still exceed the Free CPU allowance; do not confuse successful status with safe CPU use.
- CPU metrics are microseconds at the Cloudflare GraphQL boundary and must be converted exactly once to milliseconds.
- A profile-level Verified badge without an exact-thread match is not exact-thread proof.
- Missing sender, message, follower or voter identity must remain unavailable, never inferred.
- Incomplete notification pagination must retain its cursor and be reported as partial.
- Generic D1 error 7500 is not proof of daily allowance exhaustion; only the exact daily read/write limit evidence permits a resource-lock classification.
- Raw exception messages and credentials must never be persisted in durable heartbeat events or reports.

---

### Task 1: Independent public watchdog accounting

**Files:**
- Modify: `scripts/rusty-public-activity-watchdog.mjs`
- Test: `tests/rusty-public-activity-watchdog.test.mjs`

**Interfaces:**
- Consumes: public profile badges, public agent-comments records and bounded exact-thread readbacks.
- Produces: separate counts for exact-thread verified, profile-only, thread-window mismatch, pending and unknown; coverage remains partial when mismatches exist.

- [x] Apply the mismatch accounting correction on `main` in PR #905.
- [x] Run the offline public-watchdog regression suite and exact-source CI.
- [x] Merge to `main` without touching the production Worker branch.
- [ ] Verify the next natural scheduled public-watchdog report shows the new mismatch field and does not count mismatches as verified.
- [ ] Close #679 only after a complete, successful evidence window and durable history are demonstrated.

**Current evidence:** PR #905 merged as `5f27c7c6f0480076f93ed55520c36e415e6f227b`. The previous live report was PARTIAL: 5 exact-thread verified, 48 profile-only and 60 pending.

### Task 2: Heartbeat Social Pulse — phase one

**Files:**
- Modify: `src/platform/moltbook-notification-sync.js`
- Modify: `src/persistence/d1-heartbeat-runtime.js`
- Modify: `src/application/heartbeat-reporting.js`
- Test: `tests/persistence/d1-heartbeat-runtime.test.js`
- Test: `tests/unit/heartbeat-reporting.test.js`

**Interfaces:**
- Consumes: existing public notification sync summaries, existing notification-seen/retired event rows and existing notification-reply-confirmed events.
- Produces: a per-heartbeat Social Pulse with actual message text, sender, source timestamp, target thread and reply status only when confirmed by public readback.

- [x] Add offline tests for full notification details, confirmed reply matching, follower notification identity, partial inbox coverage and missing identity/text.
- [x] Implement event-payload enrichment using existing event rows; add no new inbox request, D1 read, event row, KV access, AI inference or public action.
- [x] Run the full offline source suite and isolated build checks.
- [ ] Complete whole-branch review and keep the PR draft until CPU/resource/release gates permit promotion.
- [ ] Phase two: add aggregate follower/upvote count deltas only from paired successful independent public snapshots; add repeat-interaction history only when direct identity evidence exists.

**Current evidence:** draft PR #904; exact-head suite 1,638 passed / 0 failed; no production deployment. Voter identities and complete named follower lists remain unavailable.

### Task 3: Free-plan Cron CPU root-cause investigation

**Files:**
- Inspect: `scripts/rusty-cron-watchdog.mjs`
- Inspect: `.github/workflows/rusty-cron-watchdog.yml`
- Inspect: `.github/workflows/rusty-candidate-offline-cpu-profile.yml`
- Inspect: `src/persistence/d1-heartbeat-runtime.js`, `src/application/heartbeat-engine.js`, and the current exact-release source hot paths.
- Add tests only for a specific evidenced optimization.

**Interfaces:**
- Consumes: independent Cloudflare scheduled-invocation telemetry and offline exact-source CPU profiles.
- Produces: a demonstrated root cause and a bounded candidate optimization; only natural Cloudflare CPU telemetry can prove the live 10 ms Free limit is met.

- [ ] Obtain an exact-current-source offline profile or equivalent isolated profile. The retained 01:14 profile used base `97ba239e...`, 14 commits behind current release head `73ec6af8...`, and its largest costs were the Node fake-D1 test harness, cloning, parsing and report formatting.
- [ ] Identify the actual application-level hot path before changing code.
- [ ] Write a regression/performance test first and observe the expected failure or baseline.
- [ ] Implement one bounded optimization and compare the same 48-wake workload.
- [ ] Require all exact-source, restart/persistence and isolated gates.
- [ ] Wait for natural Cron telemetry to prove the CPU trend; never use a production replay or extra live invocation.

**Current evidence:** four consecutive successful invocations exceeded the Free 10 ms allowance: 1,550.295 ms, 898.854 ms, 683.871 ms and 1,142.741 ms. Watchdog alerts #677. The previous PR #869 Node profile improvement was about 30%, but it was not a Cloudflare CPU proof.

### Task 4: Error catalogue and durable failure evidence

**Files:**
- Modify: `src/application/heartbeat-reporting.js`
- Modify: `src/persistence/d1-heartbeat-runtime.js`
- Modify: `docs/RUSTY-ERROR-REPORTING-STANDARD.md`
- Test: `tests/unit/heartbeat-reporting.test.js`
- Test: `tests/persistence/d1-heartbeat-runtime.test.js`

**Interfaces:**
- Consumes: safe source error codes and nested transport causes.
- Produces: a stable RST code, plain-English description, category, severity, affected task and next step, with no raw exception text.

- [ ] Add an exhaustive catalogue mapping test and an unknown-code fallback test.
- [ ] Add a failing durable-runtime test proving raw exception and nested-cause text are not persisted.
- [ ] Classify only allow-listed top-level or nested source codes; map generic D1 error 7500 to storage, never to daily allowance exhaustion.
- [ ] Persist the safe classification in the existing event/report path; do not add an extra event row or D1 read.
- [ ] Add distinct stable codes for materially different transport and durable-storage failures.
- [ ] Run the full offline suite and exact-source release proof.
- [ ] Keep migration 0006 and historical backfill separate; do not run production D1 queries while the daily read allowance is exhausted.

**Current evidence:** draft PR #908 contains the failing tests and implementation candidate; exact-head CI must prove red-to-green before the issue can be closed.

### Task 5: Evidence register and completion record

**Files:**
- Modify: `docs/RUSTY-SYSTEM-IMPROVEMENT-REGISTER.md`
- Modify: `RUSTY-COMPLETION-REGISTER.md`
- Modify: `docs/RUSTY-ERROR-REPORTING-STANDARD.md`

- [ ] Record each subsystem with current source SHA, PR, exact test result, deployment state, natural live evidence and remaining gap.
- [ ] Keep live SLOs and offline regression scores in separate columns.
- [ ] Update the completion register after each verified change; never close an issue because a PR merely exists or CI is green.

---

## Release boundary

The release branch is deployment-triggering. Runtime PRs #904 and #908 remain drafts until CPU risk, resource reserve, migration state, exact-source tests, isolated runtime/restart proof and independent Cloudflare readback are all satisfied. Reporting-only changes belong on `main` or a docs-only branch when possible. No production promotion is part of this plan until those gates pass.
