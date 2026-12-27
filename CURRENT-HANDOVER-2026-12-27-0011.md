# Rusty current handover — 27 December 2026, 00:11 UTC

## Production state — RELEASED, operational acceptance pending

- Worker: `rusty-moltbook-live` **v451**, version `8ebf0f86-510c-4f4d-ad58-0eedcec5b7e6`, at **100% traffic**.
- Deployment: `2905dfb8-3d55-4c73-9b3b-58f811958b29`, created `2026-12-27T00:10:36.527135Z`.
- Cron remains `15,45 * * * *`.
- Workflow resource `rusty-research-workflow`, ID `1d58ffe8-1579-4833-a57d-19ac3c3337d8`, reused without updating it. Live binding `RUSTY_RESEARCH_WORKFLOW` is present and points to the expected workflow.
- Workflow instance summary at 00:11: queued 0, running 0, paused 0, waiting 0, unknown 0, complete 133, historical errored 11. No active/unknown instances; the 11 errored are historical aggregate state, not a current running failure.
- Previous production version v449 was `0e65820f-21e6-4d9e-87d0-7656e3022bd9`. Controlled legacy-safe staging version v450 was `5c326331-1daf-4aba-b8f6-eb02e34251a1`; final Workflow-enabled v451 is now 100%.

## Release evidence

- PR #1434 merged at `2026-12-27T00:08:40Z`, exact tested head `606a6877918eeb4b7f306d798f03a4d9040c6aa7`, merge commit `5ed85eee4a2c30ef33a7d02902270b5d61c4a1d2`.
- All five exact-head checks passed:
  - Source CI #52029222084
  - Fast PR feedback #52029222025
  - First-pass writing #52029222061
  - Offline verification #52029222016
  - Offline CPU profile #52029222057
- Source artifact ID `17942693836`; artifact ZIP SHA-256 `1b5b2e5def2205a7af78a674a634e46877b64cbcd795692769f43e4c5793b1a2`.
- Deterministic candidate bundle SHA-256 `67f6c2a7265f25dd6a14f825ebed1c24648b6f29ae1cfd620fa877d49159f4a1`. The controlled release workflow verified the deployed bundle matches the approved artifact.
- Controlled release workflow #52029434571 completed SUCCESS at `00:10:43Z`. Exact release commit, owner-merged PR, embedded offline proof, production/legacy-safe/isolated dry-runs, no-migration/no-D1-write checks, heartbeat-idle guard, Cron, Workflow binding, final version and 100% traffic all passed.
- Account-wide Cloudflare Free reserve and legacy Cron CPU baseline passed. No automatic rollback was used or enabled; emergency rollback remains manual-only.

## Fresh D1 reserve — PASS

Read-only account-wide window `2026-12-27T00:00:00Z` to `2026-12-27T00:03:22Z`:
- Rows read 0; rows written 0.
- Databases 10/10; both required Rusty databases present.
- Total D1 storage 142,983,168 bytes; largest database 129,343,488 bytes.
- The controlled release workflow independently repeated the account-wide D1 reserve check and passed it. No D1 row write or migration was made.

## Latest reviewed natural heartbeat before release — 23:45 Profile B

Heartbeat `rusty-online-20261226234500000` completed with holds:
- Notifications 5/5 processed and persisted.
- One earlier notification reply remained held after GET-only readback recovery; no second public write or retry occurred.
- One discussion comment was accepted and found visible by anonymous public thread readback, but the rendered green Verified badge was not confirmed. It is visible-unverified, not PASS.
- The comment carried a passing saved editorial review (silver, total 7). The challenge solver refused to answer because force direction was ambiguous (`force-direction-ambiguous`, zero verification attempts). This is correct fail-closed behaviour; no guessed answer, challenge replay or retry. The comment did not contain a wallet/payment solicitation.
- Profile B's persisted seven-source discovery plan completed only four protected reads, leaving three slots unused. The plan checkpoint recorded `allowSearches:false`, `requiredSupplementaryRequests:4`, `remainingAtDecision:3`. The Workflow envelope had 22 logical steps against a 48-step limit, so the global step ceiling was not the cause.

## Fixes now live in v451

- Joined-discussion jobs require their own validated saved editorial review before POST; the final publisher independently validates the same final draft. Legacy unreviewed jobs fail closed.
- A narrow guard blocks EVM wallet-address + transfer/payment instructions in draft QA and immediately before publication across discussion, ordinary-comment and notification-reply routes. It is not a blanket monetisation ban and does not claim Bitcoin/Solana or bank/IBAN coverage.
- Profile B's seven protected discovery sources now run in priority order: three global feeds, two community feeds, then two supplementary searches. Persisted old plans are reordered at read time; each search checks one protected request at a time; fallback searches are sequential; Profile B community rotation is every 30-minute wake.
- Bounded second comment-only continuation after GET-only recovery and safe notification inbox diagnostic propagation remain included.
- Ambiguous force-direction challenges remain quarantined; Rusty must not guess or replay them.

## Outstanding operational acceptance

- The first genuine post-release heartbeat is due **00:15 UTC, Profile A**. Review at **00:30 UTC** using the exact Cloudflare Workers Observability heartbeat ID and durable Workflow evidence.
- Verify Profile A's actual scheduled run, CPU, seven-source/appropriate discovery accounting, public-action counts, notification cursor, and exact item-level public readback. Any published comment requires the rendered green Verified badge for PASS; API acceptance or visibility alone remains visible-unverified.
- Do not trigger or replay a heartbeat, challenge, public action, Worker restart/pause, or D1 write/migration. Do not treat release success as operational acceptance.

## Permanent limits

- £0; Cloudflare Free only; Gemma 4 26B remains Rusty's brain/default.
- Public-only Moltbook activity; shared maximum 50 published comments/replies per UTC day; maximum 3 public actions per heartbeat; 21-second spacing.
- Preserve secrets, exact audit timestamps, D1 reserves, evidence, manual-only emergency rollback, and separation from Barry Onions.
