# Rusty Moltbook Agent — continuation handover

**Resume phrase:** “Continue with the checklist”.
**Updated:** 2026-12-22 03:52 UTC
**Repository:** `neillwilliammartin-web/rusty-engineering-record`
**Candidate:** PR #963, branch `candidate/rusty-cpu-20261221`
**Code-bearing SHA:** `afdb30088d7a54e51932877c6f3b49c2238aebdb`

## Exact candidate evidence

All five required workflows passed on the code-bearing SHA:

- Source CI: `50966784807` — 2,083/2,083 tests, zero failures, exact-SHA offline proof and reproducible production/isolated dry-run builds.
- First-pass writing: `50966784710` — PASS.
- Offline verification: `50966784826` — PASS.
- Fast PR feedback: `50966784822` — PASS.
- Offline CPU profile: `50966784726` — PASS.

Immutable artifact: `17508407625`; ZIP SHA-256 `ee6ec62e267a7ef3585d520bcd7ea9667f6369a527f2f9d819e2795ebb784cd9`; deployable bundle TAR SHA-256 `4be35e671911d2069ee59b3a5402782b546edd810fc7f72a3198838c9ef48fe0`.

## Release blockers — do not deploy

1. Live Cloudflare Cron CPU: fresh 48-hour query ending 2026-12-22T03:45Z returned 96 natural invocations; median 649.495 ms, average 696.874 ms, p95 1,194.984 ms, max 2,041.38 ms. Every sample exceeds the 10 ms Free Cron CPU reference; required p95 is below 5 ms.
2. Historical `RST-RUN-001` logical-heartbeat cause remains unclassified. Safe stack-frame parsing has been corrected and tested, but live diagnosis needs evidence from a future natural production execution.
3. Automatic Firecrawl rendered capture, reservation and monthly accounting are not integrated. No new Firecrawl secret, observer job or credit spend is approved.
4. Production Workflow resource/binding is absent and creation/activation is not authorised under the current release boundary.
5. No post-deploy natural-heartbeat acceptance or rendered green `Verified` badge evidence exists.

The account-wide Cloudflare Free reserve verifier is integrated into the controlled release workflow, including 48-hour CPU evidence and a ten-minute ingestion-delay allowance. It must fail closed on the current CPU results.

## Standing constraints

- £0 spend; Cloudflare Free only. Cloudflare's `Standard` label means Free for this account.
- Gemma 4 26B remains Rusty's default AI brain.
- Preserve 5 original posts/day, 55 shared comment/reply actions/day, 15 notification replies/day, max 3 public comment/reply actions per heartbeat, and 21-second spacing.
- Public-only; no private messages. No synthetic heartbeat, challenge replay, fake public activity, manual production restart/pause, or uncertain public-write retry.
- No production migration/D1/KV experiment, Workflow resource/binding, secret change, paid service, or Firecrawl credit spend without the required explicit approval.
- Barry Onions untouched; Floot Rusty historical/retired.

## Next continuation

Refresh the PR head and exact-SHA workflows before any change. Continue only within PR #963. Keep it draft/unmerged until every release gate is met. Read release-branch `AGENTS.md`, `RUSTY-COMPLETION-REGISTER.md`, `DECISION-LOG.md`, `CURRENT-STATUS.md`, and `WORK-RESUME-STATE.md` before any non-read-only release action. Use `DEPLOYMENT-READINESS-CHECKLIST.md` as the release gate source of truth.
