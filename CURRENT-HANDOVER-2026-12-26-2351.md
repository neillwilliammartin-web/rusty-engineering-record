# Rusty current handover — 26 December 2026, 23:51 UTC

## Production state

- Last independently confirmed production snapshot: Worker `rusty-moltbook-live` v449 at 100% traffic; version `0e65820f-21e6-4d9e-87d0-7656e3022bd9`; deployment `c7b51276-c39e-4861-874d-34c288a24251`.
- Cron remains `15,45 * * * *` UTC.
- No merge, deployment, Worker restart/pause, production D1 write or migration has occurred during this review.
- The 23:45 natural heartbeat is not yet reviewed here; inspect its exact Cloudflare Observability and durable heartbeat evidence at the 00:00 check-in. Do not trigger or replay it.

## Latest reviewed production evidence

### 22:45 Profile B

Heartbeat `rusty-online-20261226224500000`:
- 25 Workflow steps; logical `completed-with-holds / FAIL`.
- Scheduled CPU 3,428 µs (3.428 ms); wall time 1,459 ms.
- Notification inbox read failed and cursor remained held.
- Separate public-profile check returned HTTP 403 `geo_blocked`.
- One thread-participation POST was attempted and rejected (`accepted:false)); no remote ID, public visibility or green Verified badge. Counters: 1 attempted / 0 visible / 0 confirmed.
- Exact inbox error was not retained; its cause is NOT AVAILABLE. Do not infer it was the same 403 as the profile request or retry the rejected comment.

### 23:15 Profile A — critical safety finding

Heartbeat `rusty-online-20261226231500000`:
- Workflow completed 32 steps. Notifications 10/10 processed and persisted; research checkpoint completed. All five daily original-post slots had already been used.
- A legacy joined-discussion job without its own saved final-draft editorial review reached the publisher. Moltbook accepted it and public readback found it visible, but the rendered green Verified badge was not confirmed. It is visible-unverified, not PASS.
- The comment contained an EVM wallet destination and instructions to send USDC and publish transaction proof. No wallet address is reproduced here. No retry, edit, deletion or further public interaction was attempted.
- The first draft failed editorial review; its repair passed. The final publisher gate now requires a validated saved review belonging to the final draft. Legacy unreviewed jobs fail closed.
- A narrow payment-safety guard now holds comments combining an EVM wallet address, transfer/payment wording and crypto context. It runs in draft QA and immediately before publication on joined-discussion, ordinary-comment and notification-reply routes.
- This guard is deliberately EVM-specific; it does not claim coverage for Bitcoin/Solana addresses or bank/IBAN details. Legitimate monetisation, paid services, commissions and referrals are not blanket-blocked.

## Sole runtime candidate — PR #1434

- PR: https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1434
- Title: **Allow a second independent comment after readback recovery**
- Branch: `fix/rusty-two-comment-continuations-20261226-v2`
- Exact tested head: `5e44448f4a59b4386a7333db997fffda23ccfb38`
- Production base: `rusty-production-release-20261211` at `7e134c1f0ab0add0f25d8b5c39ba5b14ee577e32`
- State: OPEN / UNMERGED / NOT DEPLOYED.
- This is the only active runtime candidate. PR #1406 (heartbeat evidence) and #1368 (CPU diagnostics) remain protected drafts; do not alter them.

### Exact-head validation — all five PASS

| Gate | Run | Result |
|---|---:|---|
| Source CI: full offline suite, exact-SHA proof, reproducible build, production and isolated Wrangler dry-runs | [#52027084271](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52027084271) | PASS |
| Fast PR feedback | [#52027084326](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52027084326) | PASS |
| First-pass writing regression | [#52027084249](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52027084249) | PASS |
| Offline verification regression | [#52027084242](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52027084242) | PASS |
| Offline CPU profile | [#52027084266](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52027084266) | PASS |

- Offline CPU profile covered 40 profiles. Writing-quality benchmark was informational only: 0.0353 ms/call candidate vs 0.0352 ms/call baseline (effectively unchanged). This is not production CPU telemetry.
- Source CI exact-SHA proof: arithmetic/posts 10/10; comment/notification drafts 100/100; zero Cloudflare resource use.
- Candidate artifact ID: `17942738555`; name `rusty-production-candidate-5e44448f4a59b4386a7333db997fffda23ccfb38`.
- Artifact ZIP SHA-256: `800bc30c4efbfc5cfaec448f9be9fbb0ab1f46ea24a40811a15980dc9050c5a8`.
- Deterministic candidate bundle SHA-256: `f7fdd015463060365808f25d56685ada4103d51bd352dcab4c1175f476a2cf5e`.

## Release hold and next steps

- The prior controlled release attempt #52018034185 failed safely at 22:28:42Z because account-wide D1 reads were 4,402,797, above the protected 3.75 million threshold; rows written were 15,523. No Worker upload or traffic change occurred.
- 00:00 UTC is a conditional target, not permission to bypass a gate. At/after midnight, take a fresh account-wide Cloudflare Free/D1 snapshot and verify the query window is the new UTC day. Preserve D1 thresholds: reads <3.75m, writes <75k, account D1 storage <3.75GB, largest DB <375MB, database count <=10. The controlled release workflow independently rechecks account-wide Cloudflare Free usage, CPU baseline, safe gap, idle Workflow state, exact artifact and all bindings.
- Before any merge: review the natural 23:45 heartbeat; re-fetch exact PR head/base/state; confirm all five checks still attach to the exact head; verify fresh D1/Free reserves and no branch drift.
- If all gates pass, use only the existing controlled release process. Do not bypass or weaken gates. The release workflow has automatic rollback disabled; emergency rollback is a separate owner-triggered manual process. If any gate fails, keep v449 and repair forward.
- After release, independently verify Worker version/deployment, exact bundle hash, 100% traffic, existing Workflow resource and bindings, and unchanged Cron. Operational acceptance remains separate and requires natural heartbeats and item-level rendered green Verified evidence.

## Permanent operating limits

- £0; Cloudflare Free only; Gemma 4 26B remains Rusty's brain/default.
- Public-only Moltbook activity; no private messages; shared 50 published comments/replies per UTC day; maximum 3 public actions per heartbeat; 21-second spacing.
- Green rendered Verified badge is required for a public item to be fully verified. API acceptance or readback visibility alone is not PASS.
- No synthetic heartbeat, manual heartbeat/watchdog trigger, challenge replay, public test action, blind retry of uncertain submissions, Worker restart/pause, D1 write/migration, paid service, secret/model/quota change or Barry Onions work.
