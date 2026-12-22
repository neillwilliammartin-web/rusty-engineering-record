## 2026-12-22T04:40Z — Workflow entrypoint canonicalisation and exact-SHA gates

**Current candidate:** PR #963 remains draft and unmerged. Exact head: `b24b6797be8be6acd9008063bf02c4efe9a325ad`.

All five required gates passed on that exact SHA:
- Source CI `50973740616`: **2,105/2,105 tests passed**, release/source workflow definitions match default branch, production dry-run succeeded twice byte-for-byte, canonical archive and immutable artifact generated, isolated dry-runs passed.
- First-pass writing `50973740759`; offline verification `50973740699`; fast PR feedback `50973740684`; offline CPU profile `50973740599`.

Immutable candidate artifact `17512505072`; ZIP SHA-256 `2f2d6bd72e166451de08fefd61552b568fb8f76dea53681904eacd130b1722da`; deployable TAR SHA-256 `29e219d0d7ca8d679db07ecdbea8d2404621635a7c387c67307ef7aaa434667f`; `index.js` SHA-256 `c52014f1c3983c4c9d1cd327b48e5ca4aab90838c465cba75c9f8518d703556e`; `index.js.map` SHA-256 `08d3705e7ca8e47bd85856eeeac5ad310a838c26e2fe38e6991f76ab1e0c2539`. The Workflow wrapper now lives at `src/worker/workflow/index.js`, keeping Wrangler's deployable entrypoint and source map on the release pipeline's canonical `index.js` names. The source CI workflow was restored to exact default-branch content; no CI policy was bypassed.

Offline CPU artifact `17511452016` (37 Node/V8 profiles): verification-candidate median **350.3 ms** vs baseline **449.1 ms** (**22.0% lower**); `normalizeEvidence` self time **47.6 ms** vs **145.0 ms** (**67.2% lower**). This is isolated Node/V8 profiling only, not Cloudflare CPU proof.

**Still not deploy-ready:**
1. Production Cron watchdog run `50973641929` reports `RST-WDG-006`: four consecutive successful invocations exceeded the Free 10 ms CPU reference — 02:45 **612.908 ms**, 03:15 **415.248 ms**, 03:45 **444.261 ms**, 04:15 **715.853 ms** UTC. Invocation status was successful; this is a repeated CPU overrun, not proof of a logical heartbeat failure.
2. `RST-RUN-001` / `unclassified-runtime-error` root cause remains unresolved; offline crash/replay tests do not establish live resolution.
3. The Workflow resource/binding is present only in the candidate config. Current read-only Cloudflare inventory shows **no active production Workflow binding or resource** (only a deleted historical diagnostic resource). Creating/activating it remains a separate explicit approval gate; do not deploy it under the standing conditional authorisation alone.
4. Exact per-action rendered Moltbook readback with a green **Verified** badge is still not proven. The approved hourly observer can capture Posts and Comments together, but its existing capture only proved text visibility; aggregate badge counts do not prove the badge for each exact reply. No additional Firecrawl capture or credits were used in this work.

Production remains untouched: no deployment, live Workflow resource, D1/KV operation, migration, secret/Cron/traffic change, public Moltbook write, synthetic heartbeat, manual restart, or paid resource. Keep PR #963 draft/unmerged. Resume by reading the release-branch instructions and this handover, then continue the single candidate.

---

## 2026-12-22T04:25Z — scheduled-time jitter and queued-intent crash coverage

All five exact-SHA gates passed on `810fbab564f38cb1396f28ab314eb69332616f11`: Source CI `50971394952` (**2,091/2,091 tests, zero failures**), first-pass writing `50971394818`, offline verification `50971394789`, fast PR feedback `50971394844`, offline CPU profile `50971395254`.
Immutable candidate artifact `17510493658`; ZIP SHA-256 `03a048ad700904f857d688f62ca4d067e0366633d11bf97e9b5e0aa742385917`; deployable bundle TAR SHA-256 `5b9c7acbc05c489932b0f9fba81de1bf52832fd606ab8cdc508bd4e054aa980d`; `index.js` SHA-256 `d9051447fea421a51cc755b5ed82fb6b5f9e6a6af18233022b34e887e2b9ea3e`. The Workflow source is candidate-only; no production Workflow binding is present.
Offline CPU profile artifact `17510317538` (ZIP SHA-256 `6e07cf5437606232ce66af97d0bc39380a4f302e0e4f6be3948db145a52ccb57`, 37 Node/V8 profiles): verification-candidate median **415.3 ms** vs baseline median **549.3 ms** (**24.4% lower**); `normalizeEvidenceUncached` self time **44.6 ms** vs **162.2 ms** (**72.5% lower**); `editDistanceWithin` self time 48.8 ms vs 67.6 ms (**27.8% lower**). Largest sampled single work-unit was runtime-post 5.4 ms; other single Workflow units were 1.1–3.2 ms. Offline only, not Cloudflare CPU proof.
Native Workflow schedule parsing now tolerates second-level delivery delay and normalises the timestamp to the UTC :15/:45 minute slot before deriving `scheduledAt` and stable heartbeat ID. Regression inputs use `20:15:46Z` and `20:45:46Z`; both map to the canonical minute slot. This matches the observed production Cron delivery timestamp `03:45:46Z` and avoids rejecting a valid delayed scheduled event.
RST-RUN-001 investigation: seven production step-batch failure events occurred from 2026-12-21 16:15 through 19:15 UTC. Each was step 1, `unclassified-runtime-error`, `errorName=Error`, generic description, no source frame; the sampled trace had 404 spans and zero recorded trace errors. The 03:45:46Z natural heartbeat later completed-with-holds with no trace-level error. Root cause remains unclassified. Candidate now records bounded sanitised `sourceErrorFrame` / `sourceErrorCode` for future failures; not deployed.
Existing owner-merged PR #927 is the approved hourly rendered observer (schedule `17 * * * *`), one Firecrawl request capturing both Posts and Comments tabs. The 03:57:48Z artifact showed both newest reply texts visible, but aggregate Verified-label counts do not prove a green badge for each exact reply. Per-run credits were not reported. Current balance 707/1,000; historical daily bins 889 and by-key view differs. No additional/manual capture; do not add another observer or secret.

---

# Rusty Moltbook Agent — continuation handover

**Resume phrase:** “Continue with the checklist”.
**Updated:** 2026-12-22 04:11 UTC
**Repository:** `neillwilliammartin-web/rusty-engineering-record`
**Candidate:** PR #963, branch `candidate/rusty-cpu-20261221`
**Latest exact candidate SHA:** `7aa9efb382a203ffa4cfe16135631821709133a6`

## Exact candidate gates

All five required workflows passed on this exact SHA:

- Source CI `50971394952` — 2,091/2,091 tests, zero failures.
- First-pass writing `50971394818` — PASS.
- Offline verification `50971394789` — PASS.
- Fast PR feedback `50971394844` — PASS.
- Offline CPU profile `50971395254` — PASS.

Immutable Source CI artifact `17510493658`; ZIP SHA-256 `03a048ad700904f857d688f62ca4d067e0366633d11bf97e9b5e0aa742385917`; bundle TAR SHA-256 `5b9c7acbc05c489932b0f9fba81de1bf52832fd606ab8cdc508bd4e054aa980d`. Offline CPU artifact `17510317538` is not live CPU proof.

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
