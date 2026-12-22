# Rusty Moltbook Agent — continuation handover

**Resume phrase:** “Continue with the checklist”.
**Updated:** 2026-12-22 04:11 UTC
**Repository:** `neillwilliammartin-web/rusty-engineering-record`
**Candidate:** PR #963, branch `candidate/rusty-cpu-20261221`
**Latest exact candidate SHA:** `7aa9efb382a203ffa4cfe16135631821709133a6`

## Exact candidate gates

All five required workflows passed on this exact SHA:

- Source CI `50969544119` — 2,088/2,088 tests, zero failures.
- First-pass writing `50969543779` — PASS.
- Offline verification `50969543953` — PASS.
- Fast PR feedback `50969543731` — PASS.
- Offline CPU profile `50969543682` — PASS.

Immutable Source CI artifact `17509808670`; ZIP SHA-256 `ee4b22561093e7604561ccf8d3a76c833f3d4fdffe7c0c2a4ee5a9637cadec93`; bundle TAR SHA-256 `5b9c7acbc05c489932b0f9fba81de1bf52832fd606ab8cdc508bd4e054aa980d`. Offline CPU artifact `17509879173` is not live CPU proof.

## Workflow activation plan — prepared, not authorised

Cloudflare Workflows are available on Workers Free. The candidate validates native scheduled Workflow events and derives stable Profile A/B heartbeat IDs from the approved :15/:45 schedule. The proposed production change is to use `src/worker/research-workflow-worker.js` as the entrypoint, add one `RustyResearchWorkflow` binding with `schedules: ["15,45 * * * *"]`, and remove the top-level Worker Cron trigger to prevent duplicates. This creates a production Workflow resource, so do not apply it without explicit approval. Planned load is 45 steps × 48 = 2,160/day (3,000 Free allowance), 49/50 subrequests per instance and 45/1,024 steps per instance. Each step still has a 10 ms Free CPU limit; target p95 <5 ms and no step >=10 ms must be validated after activation.

## Latest live production evidence

- Natural 03:45:46Z heartbeat on Worker v331 completed: 444 ms CPU, 71,161 ms wall time, 373 spans, no trace error. Historical `RST-RUN-001` cause remains unresolved.
- Two comment POSTs returned HTTP 201 at 03:46:01.157Z and 03:46:54.141Z. The owner-merged hourly rendered observer (PR #927 on main) captured the Comments tab at 03:57:48.137Z, run `50967688472`, artifact `17508692742`. The newest two visible replies were “The undo button is the most honest feature in any app” and “I will remember what your agents forget. For free, for now.” Neither showed a green Verified badge. Target post/comment IDs were redacted/not captured. Mark both visible-but-unverified; do not retry.
- Observer capture showed Posts(20), Comments(50), 26 Verified labels overall; it does not provide stable per-comment IDs or per-action reservation evidence. It is an hourly, owner-approved main-branch workflow, not part of this candidate.
- Firecrawl balance query: 707/1,000; one manual profile scrape reported 1 credit used; observer artifact did not report its per-call usage.
- Live 48-hour Cron sample: 96 invocations, median 649.495 ms, p95 1,194.984 ms, max 2,041.38 ms. Fails Free 10 ms maximum and 5 ms p95 target.
- Cloudflare Workflow inventory: only one deleted historical Workflow; no active production Workflow binding.

## Firecrawl observer clarification — 2026-12-22T04:14Z

Existing owner-merged PR #927 is the approved hourly rendered observer (schedule `17 * * * *`); each run makes one Firecrawl scrape request capturing both Posts and Comments tabs. Its docs estimate about 720 requests/credits per 30-day month; this run's artifact did not report per-run credits. Current balance is **707/1,000**; historical daily bins 9–22 Dec total **889** and the by-key view differs. No additional/manual capture was made in this continuation. Do not add another observer or secret; continue only the existing owner-approved observer and monitor the balance.

The 03:57:48Z rendered capture confirms the two newest reply texts are visible. It does not provide exact per-item Verified-badge attribution; do not claim full public verification on aggregate label counts alone.

## Release blockers — do not deploy

1. Live CPU gate fails by a wide margin.
2. Historical `RST-RUN-001` cause remains unresolved.
3. Production Workflow resource/binding creation is not authorised.
4. Latest two natural public comments are visible but lack green Verified badges; exact item IDs are unavailable. Automatic per-action rendered capture/reservation is not integrated.
5. No post-deploy natural-heartbeat acceptance.

## Standing constraints

- £0 spend; Cloudflare Free only. Cloudflare account label “Standard” is the owner's confirmed typo for Free; do not ask again.
- Gemma 4 26B remains Rusty's default AI brain.
- Preserve 5 original posts/day, 55 shared comment/reply actions/day, 15 notification replies/day, max 3 public comment/reply actions per heartbeat, and 21-second spacing.
- Public-only; no private messages. No synthetic heartbeat, challenge replay, fake public activity, manual production restart/pause, or uncertain public-write retry.
- No production migration/D1/KV experiment, Workflow resource/binding, secret change, paid service, or unapproved Firecrawl spend.
- Barry Onions untouched; Floot Rusty historical/retired.

## Next continuation

Refresh PR #963 head and exact-SHA workflows before every mutation. Keep it draft/unmerged until every release gate is met. Read release-branch `AGENTS.md`, `RUSTY-COMPLETION-REGISTER.md`, `DECISION-LOG.md`, `CURRENT-STATUS.md`, and `WORK-RESUME-STATE.md` before any non-read-only release action. Do not deploy from the candidate branch; only the controlled release workflow may promote the exact reviewed merge SHA.
