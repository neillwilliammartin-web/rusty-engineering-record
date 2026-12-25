# Rusty current handover — 2026-12-25 01:22:36 UTC

**State:** PR #1345 has been squash-merged to the protected production release branch. The controlled release workflow is running. v397 remains the live Worker at 100% until promotion and post-deploy verification are proven.

## Completed heartbeat audit

- Window 2026-12-24 16:15 UTC to 2026-12-25 00:45 UTC: 18 natural slots; 17 Workflow instances completed successfully, one failed at 22:45 Profile B after 20 steps with `reservation is not pending`. Seventeen durable reports exist; 22:45 has no final `heartbeat_report`.
- Failure action: `notification-reply:e7c49b5b-f9b8-412b-ba43-b3f3ab61ca8b`; reservation `usage-94b4e1ad-be7c-44d1-ba51-b6bc3b061df0` was already settled. Last action outcome updated `2026-12-24T22:46:24.546Z`: accepted transport, uncertain resolution, readback unavailable. Earlier anonymous API read showed visible-unverified; rendered green badge not found. No resubmission.
- v397 source already includes idempotent handling for a later uncertain readback against a settled reservation. The remaining bug was that the stale held reason `stale-action-public-outcome-could-not-be-confirmed` was absent from the bounded due-job recovery selector.
- Four notification replies were accepted in the sweep; none has confirmed a rendered green Verified badge. Three challenge outcomes were quarantined for `force-direction-ambiguous` with no answer submitted. The 20:16 item had challenge verification recorded true but no rendered badge, then later readback unavailable. No retry.
- Writing learning outcomes in the sweep: 54 records, 37 repaired-pass, 17 final rejected. Rejections concern question alignment, repeated openings, wit/edge, incomplete final words and notification-reply plain-language/technical-overload/personality/reader-value checks. These are editorial outcomes, not runtime exceptions.
- Profile B completed seven scheduled discovery sources and finalisation plus 3/3 protected reads. The 4/7 discovery subrequest counter is a different measure from seven completed source work units. RSS cursor is durable: last `bank-of-england-news`, next `federal-reserve-press`.
- 01:15 Profile A completed on v397: 31 final Workflow steps, 30 work steps in envelope/D1 report, no failed steps. Ten notifications persisted, three discussion jobs created, one new reply draft queued and one previously queued reply submitted. Its anonymous thread readback was visible, but rendered green badge was not found; profile listing/parent relation also not confirmed. Challenge solver reported verified, but this is not the rendered badge. Status visible-unverified.
- Post-v397 Cron CPU sample at `2026-12-25T01:15:46Z`: 3,606µs / 3.606ms, 1 request, 1 subrequest, 0 errors. Separate Workflow RPC sample at 01:15:47Z: 409,567µs / 409.567ms, 28 subrequests, 0 errors. Cron sample is below internal 5ms target and Cloudflare 10ms limit; keep monitoring.

## Consolidated release

- PR #1345: https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1345
- Squash merge at `2026-12-25T01:22:04Z`; exact release commit `9847a8593fc58a39bab1b0b5ca43e314b42c2222`; base branch `rusty-production-release-20261211`.
- PR #1345 consolidates:
  1. Exact-identity bounded due-job recovery of saved accepted/uncertain actions through GET-only readback. It does not enter the pending-marker shortcut, so unrelated eligible work remains in the same runner. Profile B remains read-only.
  2. Same-wake versus prior-wake public attempt accounting: charge one attempt only when the original submission marker started in the current natural wake; prior-wake readback is zero new attempts/writes; same-wake POST+GET remains one attempt.
  3. `readbackOnlyRecovery` is mutually exclusive with a new attempt, correcting the misleading 01:15 classification.
  4. Subject-led comment repair: removes the fixed 4–25-word/one-sentence repair rule; length and structure follow the actual subject/question. One controlled repair only; provider errors, credential detections, skips and budget denials are not retried.
- Exact merged head before squash: `983f38b90524cd91cc38ca1e1af02811a2bbf9f6`.
- Exact-head PR checks passed: Source CI **2,375/2,375 tests, 0 failures**; fast feedback PASS; first-pass writing PASS; offline CPU profile PASS. Merge-SHA CI/first-pass and controlled release workflow reruns still pending at checkpoint.
- PR #1344 was closed as superseded (not merged); its branch is retained for exact-SHA archive after release verification.

## Release run and safeguards

- Controlled release run #51701071536 started `2026-12-25T01:22:07Z`.
- `supersede-stale-promotion` passed; offline CPU profile was queued at `01:22:15Z`. Merge-SHA Source CI #51701071476 and first-pass writing #51701071518 were running.
- v397 still live at 100% at checkpoint; version `f072fa4c-f3d8-4409-8152-4e6d7c483c77`, deployment `d3f4302b-e445-47e3-903a-eb5655c76326`, source `38fa5d29a3351f3fb440b135c866fff47996a054`, bundle SHA-256 `68cd89395415efde691707b68fe0469f75f3c96299307a4a4d325eff9b4d2e05`.
- Cron remains `15,45 * * * *`; Workflow resource/binding unchanged. Gemma 4 26B and all limits unchanged. No D1 production writes/migrations, manual heartbeat/replay/restart/pause, lease mutation, public retry, challenge replay, paid service or secret exposure.
- No Cloudflare `resource-exhausted` evidence identified. Cloudflare Free usage and Firecrawl balance remain NOT AVAILABLE. Never infer CPU from Workflow duration.

## Next steps

1. Follow controlled release run #51701071536 and merge-SHA CI #51701071476 / first-pass run #51701071518. Do not claim deployment until the release run confirms exact bundle hash, Free-tier reserves, no migration/D1 writes, and 100% promotion.
2. Confirm v398/current deployed Worker version and Cron schedule from Cloudflare.
3. First natural Profile A after release should reselect the 22:45 held action through bounded due-job recovery, alongside unrelated eligible work; prove GET-only, zero new POST/attempt, settled reservation unchanged.
4. Natural Profile B remains read-only. Resume the RSS cursor at the next scheduled Profile B. Confirm no cursor skips and no repeated discovery work.
5. Require the green rendered Moltbook Verified badge for public-success PASS. Visible/API/challenge verification alone is insufficient.
6. After release verification, archive the exact merged source branch and the superseded #1344 branch to the recycling-bin refs; retain original source refs and record exact SHAs. Do not delete or rewrite originals.

**Checkpoint:** `2026-12-25T01:22:36Z`. All timestamps UTC.
