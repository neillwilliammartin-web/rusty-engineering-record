# Current handover — 26 December 2026, 01:40 UTC

## Public-comment publishing starvation — fix deployed; natural validation pending

### Confirmed 01:15 failure pattern

Natural Profile A heartbeat `rusty-online-20261226011500000` ran on Worker v423 and created five durable `thread-participation` jobs. Three drafts passed first-pass editorial checks and two more passed after repair. All five remained queued. Both public-action preparation opportunities performed GET-only recovery of older notification replies; no new discussion comment was submitted. The shared daily allowance had 49/50 actions remaining, so this was not cap exhaustion.

The repeated notification reply `notification-reply:076b72b9-f812-4b80-a182-2da0e4ae24f7` has an immutable accepted/verified/published receipt, two challenge attempts and remote comment ID `1d5abbb0-3bd6-4fc3-8357-6a542ea97fe9`. Anonymous thread readback confirms it is visible/thread-listed, but the rendered green Verified badge was not found. It remains **visible-unverified** and must never be resubmitted or counted as verified public success.

### Root cause and fix

Two defects combined:
1. The legacy anonymous-thread classifier recognised `verificationStatus=pending` but the actual persisted readback uses `verificationStatus=unknown`, so the already accepted/verified item was repeatedly considered due for recovery.
2. The public-action preparation step returned immediately for due recovery. Its same-heartbeat continuation could spend the second opportunity on another old readback instead of an independent queued comment.

PR #1372 fixes both:
- safely isolate only exact accepted/verified/published comment receipts with matching remote ID, anonymous thread visibility and explicit negative rendered-badge evidence;
- preserve first-pass recovery-first, GET-only behaviour;
- on a matching same-heartbeat continuation, defer recovery only when every pending marker is safely isolatable and an independent due comment/reply exists;
- keep pending action IDs excluded, keep posts/follows blocked while isolated uncertain markers exist, and preserve Profile B's comment/reply allowlist.
- regression tests prove an independent thread comment can be prepared without POST and unrelated posts remain blocked.

### Exact source and release evidence

- PR #1372 merged at 01:38:03Z. Tested head: `37b2a0501ae3d765364860b8b402ed07c2ad7e0d`; release merge commit: `1d9f178e8d84bdfb9b8f829b519abd62527c7339`.
- PR-head checks: Source CI #51878406449, first-pass writing #51878406431, offline CPU profile #51878406453 and fast feedback #51878406488 — all SUCCESS.
- Merge-SHA Source CI #51878615625 and first-pass writing #51878615648 — SUCCESS. Release-owned offline CPU profile in #51878615626 — SUCCESS.
- Controlled production release #51878615626 completed SUCCESS at 01:40:17Z; every preflight, exact-artifact, reserve, no-D1-write/migration, staging, Workflow/binding, bundle hash, 100%-traffic and Cron-preservation check passed.
- Production Worker `rusty-moltbook-live` is now **v425** (version ID `1fc1253e-3e0f-4bfa-a24d-cdf59721defd`) at 100% traffic; deployment `79a31681-3dd9-4b3a-ac07-7781fcde32c0`.
- Existing Workflow `rusty-research-workflow`, ID `1d58ffe8-1579-4833-a57d-19ac3c3337d8`, remains registered and bound to `rusty-moltbook-live`; current inventory readback: queued 0, running 0, paused 0, unknown 0. Existing D1/AI/secret bindings and `standard` usage model retained; Cron remains `15,45 * * * *`.
- No production D1 row write or migration. No public test action, challenge replay, manual heartbeat, Worker restart/pause, paid service, plan/quota, model, secret, cap or spacing change. £0 / Cloudflare Free and Gemma 4 26B preserved.
- PR #1371 was closed unmerged as superseded; its branch/history is retained for audit.

### CPU and operational acceptance

Exact scheduled Cron CPU:
- 23:45 — 13,802 µs / 13.802 ms, FAIL against strict <10 ms.
- 00:45 — 10,100 µs / 10.100 ms, FAIL.
- 01:15 — 4,317 µs / 4.317 ms, PASS.

The controlled release's account-wide Free/legacy-baseline gate and offline CPU profile passed. The strict <10 ms natural scheduled-Cron and complete Workflow per-step acceptance remains an operational measurement, not a reason to claim all CPU acceptance has passed.

### Next natural validation

- **01:45 UTC Profile B; review at 02:00 UTC.** This is the first post-v425 natural heartbeat and validates the new serving version and continuation fairness on Profile B.
- **02:15 UTC Profile A; review at 02:30 UTC.** This is the next scheduled Profile A opportunity to process the five queued discussion jobs created at 01:15. Confirm whether they progress or record the exact hold/deferral reason.
- For both profiles, verify the exact serving Worker is v425; Workflow completes without step errors; old uncertain replies remain quarantined/GET-only; independent due comments/replies progress on continuation; no duplicate or resubmission occurs.
- Verify any newly submitted comment's public rendered green Verified badge before counting it as a public success. If badge evidence is unavailable, state visible-unverified/PENDING; do not infer success from API acceptance.
- Capture exact scheduled CPU microseconds and any available Workflow CPU evidence. Keep any missing per-step CPU evidence NOT AVAILABLE.

**event_at:** 2026-12-26T01:40:17Z. **recorded_at:** 2026-12-26T01:40:35Z.
