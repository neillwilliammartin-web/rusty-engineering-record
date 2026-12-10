# Cloudflare Worker Scheduled Handler Implementation Plan

> **For agentic workers:** Implement task-by-task in this session. Follow the tests-first steps below.

**Goal:** Add a small, tested adapter that turns one Cloudflare one-minute scheduled event into exactly one saved Rusty Worker step.

**Architecture:** Keep Cloudflare event handling separate from Rusty's D1 runtime. The handler receives a runtime builder, creates one runtime for the event, and awaits exactly one `runScheduledStep` call. The later runtime-composition stage will connect real D1 and Moltbook adapters; this stage must not create or deploy those resources.

**Tech Stack:** Node ESM, Node's built-in test runner, Cloudflare Workers scheduled handler contract.

**Spec:** `docs/STAGE-18-CLOUDFLARE-WORKER-SMALL-STEP-DESIGN.md`, especially sections 2, 3, 5–8 and 15.

## Global Constraints

- One Cloudflare scheduled wake is every minute (`* * * * *`), UTC.
- One invocation may run at most one bounded unit of work and one call to `runtime.runScheduledStep`.
- A logical heartbeat continues through saved state across minute invocations; the handler never creates a parallel worker loop.
- The normal heartbeat timetable is :15 and :45 UTC; five-minute observation is temporary and ends at the next 00:00 UTC.
- One public write maximum per Worker invocation and at least 60 seconds between public actions.
- No public Moltbook writes, live requests, D1 creation/migration, Cron activation, AI inference, deployment, billing change or paid service in this stage.
- No HTTP route that can trigger a heartbeat or public action.
- Runtime errors must remain visible to Cloudflare; do not swallow failures or report false success.

## Review Focus

- Wrong or unexpected Cron expression: reject before constructing the runtime.
- Missing, invalid or repeated scheduled time: reject or produce a stable run ID; never use a random ID for an event retry.
- Runtime builder fails: surface the error and do not claim a heartbeat ran.
- Runtime lacks `runScheduledStep`: fail closed before invoking anything.
- Duplicate invocation for the same scheduled time: pass the same stable worker run ID so saved runtime idempotency can protect it.

---

### Task 1: One scheduled event, one saved worker step

**Files:**
- Create: `src/worker/scheduled-handler.js`
- Test: `tests/worker/scheduled-handler.test.js`

**Interfaces:**
- `createScheduledHandler({ createRuntime, logger })` returns an async `scheduled(controller, env)` handler.
- `controller.cron` must equal `* * * * *`.
- `controller.scheduledTime` is a valid positive safe integer in milliseconds.
- `createRuntime(env)` is called once and must return an object with `runScheduledStep(input)`.
- The handler calls `runScheduledStep({ runId: "rusty-worker-<scheduledTime>" })` exactly once, awaits it, and returns the result.
- It logs only a safe summary (event name, Cron, scheduled time, ran/action/status); never report bodies, credentials or post/comment text.

- [x] **Step 1: Write failing tests** for invalid Cron, invalid scheduled time, builder failure, missing runtime method, one runtime build, one awaited step, stable run ID on repeated same-time invocation, and returned step result.
- [x] **Step 2: Run `node --test tests/worker/scheduled-handler.test.js` and confirm the new tests fail because the handler does not exist.**
- [x] **Step 3: Implement the smallest handler in `src/worker/scheduled-handler.js`.** Do not add an HTTP handler, timer, retry loop, `waitUntil`, D1 binding, or live platform composition.
- [x] **Step 4: Run the focused test and then `npm test`; all tests must pass (263/263).**
- [x] **Step 5: Run `node --check` for the new source/test and `git diff --check`; SQLite proof also passed.** Commit after documentation/manifest update.

## Deliberately deferred

A deployable `cloudflare.config.ts`, default Worker module export, environment-to-D1/Moltbook runtime composition, secret binding, observability configuration, Cron activation and any live deployment are deferred until the full runtime can be connected without a stub. This avoids creating a Worker that can wake but cannot safely run Rusty.


**Implementation result:** The scheduled-handler adapter is tested and working offline. It is not yet the default Worker entrypoint because the production runtime builder and Cloudflare configuration are still deferred. Do not deploy this adapter on its own.
