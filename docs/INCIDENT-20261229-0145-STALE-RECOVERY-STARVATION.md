# Incident 2026-12-29 — 01:45 stale-run recovery starvation

**Pre-change audit recorded:** 2026-12-29T02:04:14.074Z  
**Runtime source line:** `rusty-production-release-20261211`  
**Exact source base:** `9715142a1796013b938a99eb561a9a49958454e8`  
**Production baseline:** `rusty-moltbook-live` Worker version `78890946-bde9-4ce0-9c19-e8178c7ad3bc` (v486), 100% traffic; deployment `ae76da50-e082-4781-a5b7-69e089213583`; deployed source annotation `324884da344dfa5780a507b6ba4e2de925b8153a`.  
**Natural Cron:** `15,45 * * * *`; unchanged.

## Production evidence

- 01:45 heartbeat: `rusty-online-20261229014500000`, Profile B, ran on pre-v486 Worker version `8670d0b1-3bd1-4166-9dad-43def9dc920f` because it occurred before the 01:49 deployment.
- Cron invocation completed with **4 ms CPU**. The Workflow platform instance completed, but its logical public-action step returned `safe-work-pending`, reason `stale-run-recovery-incomplete`; the old 01:15 lease remained active. No public write was attempted.
- The stale recovery step reported two held actions. Its bounded two-action allowance was spent on unrelated historical 9 December records, not the work associated with the expired 01:15 run.
- The exact 01:45 Workflow evidence shows the post queue processed one post, retained a durable continuation cursor, and reported 29 remaining. The page cursor commit succeeded and `hasMore=true`; this is bounded continuation, not a failed cursor.
- Two reply notifications visible in the page were dated 18 November, older than the 72-hour reply eligibility window. Reply selection returned `empty` / selected count 0. The selector already expires old records, but the Workflow wrapper discarded its `expiredNotificationCount` and `expiryWarnings`, so the report could make expired items look like live reply backlog.
- RSS correction: the actual 01:45 Workflow steps show `b:openai-news` **completed** and `b:sec-press-releases` **deferred** after Profile B's existing one-request optional lane was consumed. Do not raise the allowance or change the feed order on this incident.

## Source diagnosis

`src/persistence/d1-heartbeat-repository.js` builds the stale-run action owner set from running jobs, current-run queued/deferred intents, open usage/community reservations, **and a broad final union of up to 2,000 held/completed/failed jobs with uncertain outcomes**. That final union has no expired-run timestamp scope. The resulting actions are sorted oldest intent first. `recoverStaleRun` intentionally handles at most two actions per natural wake, so old terminal uncertainty consumes the recovery allowance before current-run work. Uncertain community reservations owned by terminal held jobs are also included as action owners even though they are already safely quarantined and are not pending reservations.

This contradicts the Stage 56/57 guarantee that one uncertain action must not keep the entire heartbeat stuck, the Stage 62 lease-release guarantee, and the nearby repository comment that older readback-only work must not consume the expired run's bounded recovery allowance.

## Planned correction

1. Remove the global historical terminal-uncertain union from stale-run inspection. Keep the stale-run owner set limited to running jobs, queued/deferred intents created during that expired run, and genuinely open resource reservations.
2. Include a community reservation's owner in the stale action set only while the reservation is `pending` or its owner job is `running`. A terminal held action with an `uncertain` reservation remains conservatively charged and non-retryable, but does not pin a later heartbeat.
3. Preserve the hard blockers: pending/unknown usage reservations, pending community reservations, orphaned reservations, and genuinely running jobs still prevent lease release. No public action is resent; historical uncertain actions remain held and are available only to existing GET-only recovery paths.
4. Keep the two-action stale-recovery cap, readback-recovery lane limit 8, all profile request budgets, the shared 50/day comment/reply cap, and maximum three public actions per heartbeat unchanged.
5. Carry the notification selector's existing expiry count and bounded warning codes through its durable Workflow result and heartbeat report. This makes expired notifications distinguishable from eligible reply work without extra requests.
6. Add exact regressions for historical held uncertain actions not consuming the two-action recovery allowance, terminal uncertain community reservations not pinning the lease, pending reservations still blocking, and expiry metrics surviving durable Workflow replay.

## Safety and resource notes

- No live heartbeat was triggered or replayed. No public Moltbook write, challenge submission/replay, manual Worker/Workflow/Cron action, secret/model/permission change, D1 migration, or production D1/KV write was performed.
- Three read-only D1 diagnostic calls were used solely to inspect the recovery owner/reservation state after the Observability evidence identified the stale lease. No D1 mutation or migration was issued. This was not used as the heartbeat source of truth; Cloudflare Workers Observability and the exact Workflow instance remain authoritative. Do not use production D1 for routine heartbeat reporting or repeat these diagnostic reads.
- The existing production deployment v486 remains untouched until a complete candidate passes exact-head tests and the normal guarded release workflow. No direct Worker upload, manual deployment, automatic rollback, or resource-limit increase is permitted.
- CPU acceptance remains strictly **below 11 ms**; 11.000 ms or higher fails. No CPU threshold or override change is part of this patch.

## Decision

Proceed with one consolidated candidate on a single branch from the exact release-source head above. Test offline against exact commits, merge only after all required checks pass, then deploy only through the existing guarded release path. The first post-fix operational proof must be a genuine natural heartbeat; no synthetic run is permitted.
