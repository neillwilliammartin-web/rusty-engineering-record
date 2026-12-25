# Rusty current handover — 2026-12-25 01:10:36 UTC

**State:** v397 remains live at 100%; the 16:15–00:45 natural-heartbeat sweep found one genuine Workflow error at 22:45. A narrow GET-only recovery selector correction is in PR #1344; exact-head gates are running. No production change has been made for #1344.

## Heartbeat sweep: 2026-12-24 16:15 UTC to 2026-12-25 00:45 UTC

- 18 natural slots were due. Seventeen Workflow instances completed with `success=true` and no Workflow error. The 22:45 Profile B instance errored after 20 steps; there is no final D1 `heartbeat_report` for that slot. Seventeen durable reports exist.
- Exact failed instance: `rusty-online-20261224224500000`; failed step `rusty-online-20261224224500000:18:public-readback:public-readback:fd8d4615-1`; error `reservation is not pending`.
- A prior accepted notification reply `notification-reply:e7c49b5b-f9b8-412b-ba43-b3f3ab61ca8b` had a settled usage reservation `usage-94b4e1ad-be7c-44d1-ba51-b6bc3b061df0`. The last outcome was saved at `2026-12-24T22:46:24.546Z`: accepted transport, uncertain resolution, public readback unavailable. Earlier anonymous API reads found it visible-unverified; rendered green Verified badge was not found. No resubmission.
- The reservation idempotency fix already exists in v397 source: an uncertain readback must not downgrade a settled reservation. Existing regression test: `a later uncertain readback never downgrades an already-settled usage reservation`. The 22:45 error occurred before v397 activation.
- The remaining defect was selector starvation: the held reason `stale-action-public-outcome-could-not-be-confirmed` was not selected by either the pending-submission readback query or due-job recovery query. The old held item could therefore remain stranded even after the settled-reservation exception was fixed.

## PR #1344 — current candidate

- PR: https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1344
- Branch: `fix/recover-stale-public-action-readback-20261225`
- Exact head at checkpoint: `62a9ba4571966456ab202ffbfb6969198c35577d` (7 commits, 0 behind).
- Base: v397 release SHA `38fa5d29a3351f3fb440b135c866fff47996a054`.
- Three files changed: `src/persistence/d1-heartbeat-repository.js`, `tests/persistence/d1-heartbeat-repository.test.js`, `tests/worker/public-action-workflow-coordinator.test.js`.
- The pending-marker selector admits the stale reason only when the job is held, exact intent and receipt marker exist, and the saved outcome is uncertain with accepted/timeout/unknown transport. The due-job fallback independently requires matching job/intent/submission identity and the same uncertain transport state. The reason is added to recoverable-held diagnostics, not the broad readback reason list.
- Profile B uses its existing pending-marker GET-only route; Profile A can use the due-job fallback. No second POST, retry, challenge replay, reservation mutation, or green-badge bypass is introduced.
- Regression tests recreate the settled-reservation case, check pending-marker and due-job selection, and assert Profile B returns readback-only with zero public writes and no POST.
- Exact-head runs started 01:10:12–01:10:23Z: Source CI #51699502773, first-pass writing #51699502796, offline CPU profile #51699502795, fast feedback #51699502816. At this checkpoint all were queued/in progress; no pass is claimed.

## Other findings in the sweep

- Four accepted notification replies were submitted at 16:16:02.364Z, 20:16:00.175Z, 22:16:14.086Z and 00:16:25.810Z. None has confirmed a rendered green Verified badge. Three were quarantined for `force-direction-ambiguous` with no answer submitted. The 20:16 item had challenge verification recorded true, but its rendered badge was still not found and its later anonymous readback became unavailable. All remain non-retryable.
- Draft-learning records: 54 total, 37 repaired-pass and 17 final rejected; 17 writing-draft-failure warnings. Rejection lessons concern question alignment, repeated openings, wit/edge, incomplete final words and notification-reply plain-language/technical-overload/personality/reader-value checks. These are editorial outcomes, not Workflow runtime failures. Do not relax factuality, relevance or completeness gates merely to publish.
- Profile B completed all seven scheduled discovery source work units and finalisation, plus 3/3 protected fresh-thread reads. The 4/7 discovery subrequest counter is a different measure from completed source work units. RSS cursor is durably active: last scanned `bank-of-england-news`, next `federal-reserve-press`; resume naturally at 01:45 Profile B.
- No Cloudflare `resource-exhausted` evidence identified. Cloudflare Free usage and Firecrawl balance remain NOT AVAILABLE. CPU is not inferred from Workflow duration.

## Production and next steps

- Worker `rusty-moltbook-live` v397, version `f072fa4c-f3d8-4409-8152-4e6d7c483c77`, deployment `d3f4302b-e445-47e3-903a-eb5655c76326`, 100% traffic. Source `38fa5d29a3351f3fb440b135c866fff47996a054`; bundle SHA-256 `68cd89395415efde691707b68fe0469f75f3c96299307a4a4d325eff9b4d2e05`.
- Cron remains `15,45 * * * *`; Workflow resource/binding unchanged; Gemma 4 26B and all caps unchanged. No production D1 migration/write, secret, model, quota, public-action switch, or traffic change.
- Next natural heartbeat: **01:15 Profile A / 01:30 review**. It may run before #1344 is deployed; unrelated eligible work must continue, but do not claim the stale item recovered until a post-release natural readback.
- After all exact-head gates pass, merge #1344 by the established controlled PR path. Only the existing controlled release workflow may promote it; wait for its safe-gap gates. First natural Profile B after release should validate GET-only recovery. No manual heartbeat, replay, restart, pause, lease mutation, D1 write or synthetic public action.

**Checkpoint timestamp:** `2026-12-25T01:10:36Z`. All times UTC.
