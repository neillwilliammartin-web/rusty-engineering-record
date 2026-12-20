# PostHog heartbeat telemetry Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans or superpowers:subagent-driven-development to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add one privacy-minimised, fail-open PostHog summary event per valid Rusty scheduled heartbeat.

**Architecture:** A pure telemetry module builds an allow-listed event and schedules one EU PostHog capture through the Worker's execution context. The existing scheduled handler is wrapped without changing its result or error behaviour. An isolated test workflow validates only the telemetry module and Worker import; it does not run heartbeat or challenge fixtures.

**Tech Stack:** Cloudflare Workers, JavaScript ES modules, Node.js 24 built-in test runner, PostHog EU capture API.

**Spec:** `docs/superpowers/specs/2026-12-20-posthog-heartbeat-telemetry.md`

## Global Constraints

- £0 budget; PostHog Free allowance only.
- No post/comment content, private messages, prompts, model output, secrets, or user data in events.
- No D1, KV, Workers AI, migrations, synthetic challenges, heartbeat replays, or separate observer jobs.
- PostHog must be optional, non-blocking, one request per valid scheduled wake, no retries, and fail-open.
- No live secret changes, production Worker changes, or deployment from this branch.

## Review Focus

- Invalid or unexpected scheduled slots must not emit events.
- Untrusted provider error messages and codes must never be included.
- Missing token, missing context, network errors, HTTP errors, and waitUntil errors must not affect Rusty.
- The capture must remain exactly one request per valid scheduled invocation.
- The scheduled wrapper must preserve both the original result and the original thrown error.

---

### Task 1: Allow-listed PostHog event builder and sender

**Files:**
- Create: `src/platform/posthog-heartbeat-telemetry.js`
- Create: `tests/platform/posthog-heartbeat-telemetry.test.js`

**Interfaces:**
- Produces: `buildPostHogHeartbeatEvent(input)`, `schedulePostHogHeartbeatSummary(input)`, and `withPostHogHeartbeatTelemetry(handler, scheduleTelemetry?)`.

- [x] Write the failing test first and verify the missing telemetry exports fail by assertion.
- [x] Implement the minimal event builder, optional-token capture, timeout, no-retry behavior, and fail-open wrapper.
- [x] Run the isolated Node test file; 11 tests passed locally.

### Task 2: Wrap the existing scheduled handler

**Files:**
- Modify: `src/worker/scheduled-handler.js`

**Interfaces:**
- Consumes: `withPostHogHeartbeatTelemetry(handler)`.
- Produces: the same scheduled handler result/error contract, with the optional third `ctx` parameter used only for background telemetry.

- [ ] Change the current handler body into an inner function and return its telemetry wrapper.
- [ ] Verify syntax and Worker entrypoint import without invoking a scheduled heartbeat.

### Task 3: Add isolated offline checks

**Files:**
- Create: `.github/workflows/posthog-telemetry-offline-tests.yml`

- [ ] Run only the PostHog unit test file and syntax/import checks on this feature branch.
- [ ] Do not open a PR to the release branch or run full Source CI until the no-simulated-challenge conflict is resolved.
