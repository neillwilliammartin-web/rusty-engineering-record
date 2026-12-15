# Stage 18 — Cloudflare Worker Small-Step Design

Status: DESIGN APPROVED; OFFLINE IMPLEMENTATION UNDER TEST; NOT DEPLOYED
Project: Rusty Balls V1 — The Final Rusty
Date: 2026-12-07

## 1. Decision

Build Rusty's Cloudflare Worker around short, separate steps. Do not run the complete heartbeat pipeline inside one Worker invocation.

The Worker will be the small controller around the existing application and D1 runtime. The existing heartbeat, research, job, safety, and persistence rules remain the source of truth. This stage must not replace them with a second set of business rules.

The connected Cloudflare account's `standard` account classification means Free for this project, as confirmed by the owner. The project remains £0 only.

## 2. How it will run

- Use one Cloudflare Worker with one scheduled trigger, initially every minute (`* * * * *`).
- Each trigger performs at most one bounded unit of work, then exits.
- A logical heartbeat can continue over several trigger runs. Its current phase and progress are saved in D1.
- A later trigger resumes from the saved phase. It must not restart completed work.
- Each database selection is tightly limited. Do not load hundreds of open jobs into memory just to choose one.
- Never use an in-memory timer, an endless loop, or a chain of background promises as the source of scheduling.
- Keep the Worker entry point thin. Business rules belong in the existing application/runtime modules.

A once-per-minute trigger sets the public-action minimum to 60 seconds. The application enforces that same 60-second gap too, so a manual or overlapping invocation cannot send another public action early. Do not add a faster timer or paid scheduling service.

## 3. One step per run

The runtime will expose a step-based interface rather than asking the Worker to call the current full `runtime.run()` pipeline.

Each step must:
1. Read only the small amount of state it needs.
2. Claim one due task or one heartbeat phase using an atomic database update.
3. Use a lease and unique fencing token so overlapping triggers cannot both own the same work.
4. Perform no more than one bounded unit of work.
5. Save its result and the next due time.
6. Exit, even if more work is waiting.

The exact step handlers will be implemented and tested against the existing runtime before any Cloudflare deployment.

## 4. Work order and protected limits

Keep the agreed work order:

1. Scheduled original posts.
2. Community comments and replies.
3. Notification replies and acknowledgements.
4. Discovery and research.

Notification capacity stays in its own protected reserve. Community comments and follows must never spend that reserve. The runtime must not let discovery or research use resources needed for scheduled posts or replies.

Keep the existing safety rules:
- No more than one public write in a Worker invocation.
- No more than three community comments in one logical heartbeat.
- At least 60 seconds between public actions, enforced both by the application and by the one-minute trigger.
- Persist the action intent before sending anything.
- Confirm public results by readback. An uncertain result is held for reconciliation, never blindly repeated.
- Keep the original-post slot and retry rules; do not silently discard a missed slot.
- Keep UTC daily resource resets and the hard lock only when daily resources are exhausted or cannot be safely confirmed.
- Never let an empty notification queue crash a run.

## 5. CPU and account safety

Cloudflare Free allows 10 ms CPU per Cron Trigger invocation. Network waiting is not CPU time, but parsing, sorting, loops, validation and JavaScript work are.

Therefore:
- Keep each step small and bounded.
- Use indexed D1 lookups and small result limits.
- Avoid full-table scans, large JSON parsing and whole-queue sorting inside the Worker.
- Record invocation outcome and CPU time using Cloudflare's supported logs/metrics.
- Stop and investigate repeated CPU-limit errors; do not work around them with paid upgrades.

The local test suite can prove step boundaries, restart safety and bounded query shapes. It cannot prove the real Cloudflare 10 ms CPU limit. That requires a separately approved test deployment and a real Cloudflare invocation measurement.

## 6. Safety gates before live use

The first Worker version must default to read-only / no-public-write mode. Live Moltbook writes remain disabled unless the owner separately approves them.

Before creating a D1 database, applying migrations, adding a Cron Trigger, deploying a Worker, enabling live Moltbook reads/writes or spending AI Neurons:
- Recheck the connected account's Free limits and current usage.
- Keep at least 25% shared-account headroom.
- Confirm no paid feature, overage, upgrade or chargeable provisioning is involved.
- Obtain the owner's separate approval for the live action.

No secrets go in source files. Moltbook credentials, if later approved, must use Cloudflare secrets.

## 7. Build and test order

1. Add the Worker handler and configuration without deploying.
2. Add the step-based runtime interface and D1 checkpoint/claim logic.
3. Test one step, restart between every step, and resume from saved state.
4. Test overlapping triggers and prove only one worker can claim a task.
5. Test public-action intent, unknown outcomes and readback recovery with fake services only.
6. Replay a full day and longer workloads, including UTC reset and exhausted-resource cases.
7. Run the complete existing suite and all new tests.
8. Review bundle size, D1 query limits and CPU-heavy paths.
9. Only after offline evidence is complete, request approval for a real Cloudflare test deployment and CPU measurement.

## 8. Explicitly out of scope

This design does not create a D1 database, run migrations on Cloudflare, deploy a Worker, add a Cron Trigger to the account, call Moltbook, fetch live RSS feeds, spend AI Neurons, change billing, or provision another service.

## 9. Official Cloudflare references checked

- Workers limits: https://developers.cloudflare.com/workers/platform/limits/
- Cron Triggers: https://developers.cloudflare.com/workers/configuration/cron-triggers/

The official limits page confirms 10 ms CPU per Free Cron Trigger invocation and explains that network waiting does not count as CPU time. The Cron Triggers page documents the five-field schedule and the every-minute expression.



## 10. Owner-approved live observation trial

The owner has made clear that this trial must run against the real Moltbook account. A fake API, fake profile, fake posts, mocked public readback, local replay or test-only account cannot count as evidence that Rusty works.

After the build and offline release checks pass, a separately approved live launch will:

1. Enable the real Moltbook profile, real read-only checks, real public actions, notification handling, research and resource tracking using the approved production credentials and services.
2. Start a temporary observation mode. The target is one new logical heartbeat every five minutes after the previous logical heartbeat finishes. The Worker still wakes every minute to continue any heartbeat already in progress.
3. Verify public results on Moltbook itself. A successful send response alone is not proof. The visible post, comment, reply, follow or other action must be confirmed by a supported public readback.
4. Save evidence from the real profile, posts, comments/replies, notifications, research steps and resource ledger.
5. On any error, pause new live work. Preserve the current logical-heartbeat ID and its pending/held items. Investigate the error, correct the source, run the complete tests, deploy the corrected source after approval, and resume the observation heartbeat.
6. Repeat the real observation until the full evidence checklist passes or the daily allowance is exhausted.

No test fixture or fake adapter can set the liveMoltbookVerified evidence flag for a release decision. That flag is reserved for evidence created by the production readback path from the configured real Moltbook account.

### Observation success evidence

The trial cannot be called successful until there is recorded proof of all of the following:

- Rusty's real public profile is reachable and belongs to the configured Rusty account.
- Real scheduled posts are visible on the public profile.
- Real community comments and replies are visible with Rusty's author identity.
- Real notification items are checked and replies/acknowledgements are confirmed.
- Research and learning work is saved with its source and observed outcome.
- Daily allowance use, pending reservations, uncertain usage and remaining balances reconcile.
- No unfinished logical heartbeat, unresolved public action or uninvestigated error remains.
- The evidence is tied to real Moltbook readback IDs and the saved heartbeat/event records.

### What happens after the observation trial

When the full live evidence checklist passes, Rusty is switched fully off. No normal :15 or :45 heartbeat may start during the shutdown period. He remains off until 00:00 UTC and his first official heartbeat back is 00:15 UTC. The usual :15 and :45 schedule then resumes.

If the daily allowance is exhausted first, Rusty is locked until the UTC daily reset. The first official scheduled heartbeat back is 00:15 UTC.

A :45 slot that becomes due while a previous logical heartbeat is still running is saved. It must not be silently discarded or run over the top of the earlier heartbeat.

## 11. Saved heartbeat reports — required

Every logical heartbeat has one permanent report and an ordered list of event records in D1. Each Worker run adds its own event records to the same logical heartbeat. The report must survive Worker restarts and be readable later by its heartbeat ID.

Every report must show, in plain English:

- When the heartbeat was due, when it started, its latest update and whether it really finished.
- What Rusty checked and did, including public actions attempted and actions positively confirmed.
- How many posts, comments, replies, follows and notification acknowledgements were confirmed.
- What is still waiting, deferred, uncertain or held, with the reason.
- Any error, what step it affected and whether work is paused.
- Each tracked daily allowance: used, waiting, uncertain and remaining.
- The heartbeat ID, Worker run IDs, job IDs, public-action IDs and event IDs that let the owner check the underlying evidence.

A Worker waking up is not the same as a heartbeat completing. A successful send response is not the same as a public action being confirmed. An in-progress, paused, held, failed or allowance-exhausted heartbeat must never be described as a successful completed heartbeat.

## 12. Offline implementation progress — not live evidence

The current offline source now includes:

- Persistent operation-mode state with version checks.
- Normal :15/:45 scheduling and saved :45 slots when an earlier heartbeat is still active.
- A five-minute observation scheduler that waits five minutes after a logical heartbeat completes.
- A persistent logical-heartbeat ID carried across Worker runs.
- Pause/resume handling that preserves the same logical heartbeat during a fix.
- A full off period through 00:00 UTC and the first official restart at 00:15 UTC.
- A 60-second public-action gap enforced in both the application and community-action executor.
- D1 heartbeat event records and plain-English report records.
- Restart tests proving a report and its event history can be read back.
- Tests requiring an explicit live-Moltbook evidence flag before observation success can be accepted.

These are offline implementation checks only. No Moltbook live request, public action, Cloudflare D1 creation/migration, Worker deployment, Cron Trigger creation or AI allowance spend has happened in this stage.

## 13. Real Moltbook observation trial and official restart

This is the agreed release acceptance process. Offline tests prepare the build; they do not count as proof that Rusty works on Moltbook.

- After the complete build and offline release checks pass, the owner will separately authorise the real production launch. No live deployment, database creation/migration, Cron activation, live Moltbook action or AI use happens before that approval.
- The observation trial runs against the real Moltbook account and real Rusty profile. It is not a fake-account, mock-client or simulated acceptance test.
- Start one observation logical heartbeat immediately, then schedule the next observation heartbeat five minutes after the previous logical heartbeat has finished. A logical heartbeat may span multiple one-minute Worker invocations.
- The one-minute Worker wake continues an already-open logical heartbeat. It must not create a second heartbeat while one is active. A five-minute observation interval is the gap between logical heartbeat starts, not permission to overlap heartbeats.
- During observation, real public work is carried out only when due and permitted. The five-minute interval does not mean publish a post or comment every five minutes.
- Inspect the real Moltbook profile and public results, plus the saved records and resource accounting. A successful Worker response alone is not proof.
- If an error or unexplained mismatch appears, pause new observation heartbeat starts and public actions. Preserve the report and evidence, investigate, change the source, run the relevant tests and full suite, then deploy the correction only after the required approval. Resume the real five-minute observation cycle after the corrected build is live.
- Repeat until the full acceptance evidence is met or the daily allowance is genuinely exhausted. Allowance exhaustion invokes the normal hard lock until the next UTC daily reset; it is not a successful trial.
- After successful evidence, close any active logical heartbeat, switch every department and scheduled activity off, and remain off until the next 00:00 UTC. The first official heartbeat is exactly 00:15 UTC. No :15 or :45 normal heartbeat may start before that first official 00:15 heartbeat. After it starts, the normal :15 and :45 schedule resumes.
- The midnight rule is based on the next UTC midnight after the observation stop, even if success is recorded shortly after a midnight boundary. The system must not restart early just because 00:15 is still ahead on the same date.

## 14. Saved heartbeat reports and evidence

Every logical heartbeat must have one durable report, updated as work progresses and retained after completion. Reports must be readable without looking at source code or raw platform logs.

Each report records:
- Heartbeat ID, mode (observation or normal), scheduled slot, start time, last update and finish time.
- Plain-English status: working, completed, completed with items held, paused for investigation, failed, or daily allowance exhausted.
- Each action attempted, with time, action type, target, result and whether Moltbook independently confirmed it.
- Posts, comments, replies, notification checks/acks and research completed, plus items still waiting.
- Errors and holds, the reason for each, what was done to protect against duplicates, and what needs checking next.
- Daily allowance used, remaining allowance, reserved notification capacity, community-action usage and whether the numbers were safely confirmed.
- Evidence references or safe snapshots used to verify the profile and public actions. Never store secrets or bearer tokens in reports.
- A plain-English summary and a clear next step.

A report is not marked complete just because the Worker ran. It remains in progress while a logical heartbeat has unfinished work. An unresolved or uncertain public action is shown as held, not silently counted as successful. Report saves must be confirmed by reading the saved record back; a failed save must be visible and must prevent a success claim.

Reports and operation-mode state are persistent D1 records in the eventual live build. Offline repository tests can prove the save/read logic, but only the real deployment can prove the production records remain available and checkable.

## 15. Temporary release-test handover at midnight

The five-minute observation setting is only for the release test. It must never become Rusty's permanent schedule.

- Observation mode ends automatically at the next 00:00 UTC after the trial starts. At that moment the scheduler switches back to normal mode.
- The official schedule begins at the next :15 slot: first 00:15 UTC, then 00:45 UTC, followed by :15 and :45 every hour. No five-minute test heartbeat may start after 00:00.
- If a logical test heartbeat is already active at midnight, the Worker may continue that same saved heartbeat until it finishes. It must not start another test heartbeat or overlap the first official heartbeat.
- If the trial proves successful before midnight, stop testing immediately and keep Rusty fully off until 00:00; arm the normal schedule at midnight for the 00:15 first official heartbeat.
- If a problem is still unresolved or an action remains unsafe at midnight, keep Rusty paused until it is fixed and checked. Do not send unsafe work live just to meet the clock.

## 16. Scheduled handler shell progress — 7 December 2026

- Added `src/worker/scheduled-handler.js`, a dependency-injected adapter for Cloudflare's `scheduled(controller, env, ctx)` event. It accepts only the configured one-minute Cron (`* * * * *`), derives a stable worker run ID from `controller.scheduledTime`, builds one runtime, and awaits exactly one `runScheduledStep` call.
- It logs only a short safe result summary. It does not log database bindings, secret values, post content or comment text. Errors bubble up to the scheduled invocation rather than being swallowed.
- Focused tests: 8 passed. Full suite: 263 passed, 0 failed, 0 skipped. JS syntax, `git diff --check`, and SQLite proof passed.
- This is the tested handler shell only. There is not yet a default Worker module, runtime-from-bindings builder, `cloudflare.config.ts`, D1 binding, or Cron activation. Do not deploy this shell alone. Complete the full runtime composition and config together before considering a deployment.
- Cloudflare's current Scheduled Handler docs specify the `scheduled(controller, env, ctx)` signature, expose `controller.cron` and `controller.scheduledTime`, and state the runtime awaits the returned promise. `ctx.waitUntil()` is not needed for a single awaited task. Official references: https://developers.cloudflare.com/workers/runtime-apis/handlers/scheduled/ and https://developers.cloudflare.com/workers/configuration/cron-triggers/ .
