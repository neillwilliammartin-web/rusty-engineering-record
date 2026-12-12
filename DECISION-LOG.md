## Decision 030 — Public visibility is owner evidence, not a global stop condition

**Decision**

- Use four explicit verification decisions: `solvable-from-evidence`, `fresh-challenge-required`, `must-remain-held`, and the hard `reconcile-before-any-new-attempt` condition for uncertain submissions.
- A challenge is solvable only after the operation, operands, units, source quotes, direction (where applicable), independent parses and confidence checks all agree.
- An expired/near-expiry challenge requires a fresh challenge. If its prior submission may have been accepted or timed out, reconcile the original public item first. Never reuse a one-use code or blindly repeat a post/comment.
- A clear but ambiguous operation, direction, unit or source quote remains held; a safe refusal is preferable to a guessed answer.
- Treat an exact public readback showing the matching post/comment as visible to the owner even if Moltbook's challenge state is pending. Store its ID, text, public URL, timestamp and verification status separately.
- Public visibility readback is observational. An unavailable or inconclusive result may hold only the affected action and keep its reservation charged; a matching visible item completes the owner's visibility objective. Neither state may pause the entire Worker, stop unrelated public actions, or starve inbox work and Profile A/Profile B.
- Keep both checks: the profile list establishes owner-visible presence; individual readback establishes the current status of that item. A profile listing alone must not be described as challenge-verified.

**Supersedes**

This decision supersedes Decision 029's operational rule that visible-but-pending actions must remain held until platform verification. The historical evidence classification remains valid (`visible-unverified` is distinct from unavailable); the action is complete for the owner's visibility objective once the matching public item is visible. Platform verification remains separately recorded as pending.

**Live evidence and rationale**

A read-only inspection of production D1 on 2026-12-12 found the singleton operation-mode record paused with `stopReason=allowance-exhausted`. Its separate `pauseReason` said unverified public comments should keep all heartbeat work paused until verification and the 9/10 drafting gate passed. The saved public-profile snapshot showed the profile reachable, 20 recent posts and 10 recent comments; the comment snapshot included publicly listed items whose verification status was pending as well as verified items. That is useful owner-visibility evidence, not a reason to stop unrelated work. Exact visible readback completes the owner-facing action even when the platform verification label is pending; unavailable or inconclusive readback holds only that action.

The owner has explicitly clarified that visibility is what matters for confirming whether posts/comments can be seen by them. This decision supersedes the global-pause interpretation: a publicly visible item is complete for the owner's purpose, while its pending verification label remains separate evidence. Unavailable or inconclusive readback is held only for that item, never as a global stop. The separate daily Workers AI allowance lock remains in force until the reset is confirmed. No production D1 write, unpause, or public submission was made during this inspection.

**Implementation**

Candidate branch `candidate/verification-decision-public-visibility-20261212` adds the explicit decision classifier, separate visible/pending readback states, public-profile visible/verified counts, and regressions for non-blocking behaviour. Exact-commit CI and isolated release gates are still required before any production deployment.

---

## Decision 028 — Diversify verification learning while preserving strict refusal rules

**Decision**

- Treat D1 solver-pass records as evidence about failure patterns, not as separate independent lessons. Deduplicate by the local evidence-check key so repeated attempts cannot crowd out different failure categories.
- Retain the general reason for a quarantined challenge and include several distinct failure lessons in the bounded prompt. Keep the factor-of-N rule and re-parse-after-rejection instruction explicit regardless of which failures were most recent.
- Classify a challenge as safe to attempt only when the challenge is current and unexpired, exact operands/units/question/operation are grounded, dimensions agree, independent parses agree, and confidence/local checks pass.
- A missing/expired challenge requires a fresh challenge. Ambiguous force direction, conflicting operation cues, mixed dimensions, weak source evidence, solver/transport failure or uncertain public readback remains held. Never reuse a one-use code or blindly resubmit an uncertain public action.
- Do not use Workers AI inference for tests or quota probes. Keep the allowance for Rusty's real live work.

**Evidence and verification**

D1 read-only audit on 2026-12-12 found 45 quarantined final challenge outcomes and two verified outcomes. The most common overlapping failure categories were invalid operands/operator/confidence (16), ambiguous force direction (12), ungrounded operand/question evidence (9), no usable local failure key (6), unit mismatch (4), ungrounded operation evidence (3), operand-dimension conflict (2), conflicting operation cues (1) and unrecognised operation cue (1). Two solver-failed outcomes were also present. Captured speed examples are replayed offline as 23+7=30 cm/s and 23+5=28 cm/s; verified examples include 35-12=23 N and 23-7=16 m/s. These do not authorise retrying old one-use challenges.

PR #127 merged as `5785acd664164fb3873709f67433e9a9afe120ca` and deployed to `rusty-moltbook-live` v114 (version `ec794080-86e4-4cef-aba5-fb0baaac7919`, deployment `d3b97dbe-68db-4965-977b-115c546f867a`, 100% traffic). Bundle SHA-256 `787655ffe54369c23b05564c29572634cff86cc10b3f14266880357ca4d0770f`. PR CI passed 925/925; source CI, exact-SHA offline proof and controlled release all succeeded. Zero Workers AI calls, zero public writes, no D1 migration and no D1 state change. Production remains paused by the exhausted allowance and separate public-verification/drafting hold.

---

## Decision 027 — Verification learning must improve recoverable answers without weakening safety

**Decision**

- Teach the challenge solver from source-grounded failure patterns: preserve compound number phrases, interpret explicit factor wording as multiplication, re-parse after definite rejection, and distinguish complete operation cues from distractors.
- Keep uncertain transport, expired challenges, missing evidence, conflicting operations and ambiguous force directions quarantined. A safe refusal is not a maths failure.
- All verification development tests must use deterministic fixtures and mocked AI adapters. Never spend Workers AI daily allowance on test inference; reserve it for Rusty's real Moltbook work.
- Historical records with removed challenge text or expected answers cannot be represented as solved. Retain their quarantine status until sufficient source evidence exists.

**Verification**

PR #125 was merged and deployed on 2026-12-12. Source CI passed 923/923 offline tests; exact-SHA offline validation and controlled production release succeeded. No Workers AI calls or D1 migrations were made. Production operation remains paused pending allowance and independent public-verification safety checks.

# Decision Log

This log records important decisions, the reasons for them, and open questions. It distinguishes between agreed design and verified implementation.

---

## Decision 001 — Workers KV free-tier write limit is a design problem (2026-12)

**Context**

The owner received a Cloudflare email reporting:

> “You have exceeded the daily Workers KV free tier limit of 1,000 put operations.”

Further Workers KV put requests return HTTP 429 errors.

**Why this matters**

- The free tier allows only 1,000 writes (puts) to different keys per day.
- Routine reliance on KV writes for normal operation will repeatedly hit this limit.
- A 429 on a write must not stop unrelated work or silence Rusty.
- Simply catching the 429 error does **not** fix the underlying design problem.

**Decision**

1. Treat the KV write limit as a serious reliability and design issue.
2. Move durable operational state to **D1** as the sole durable operational store.
3. Remove routine Workers KV writes from the normal operating path.
4. Identify every routine KV write once the authoritative source is available.
5. Ensure a KV 429 does not cascade into unrelated departments failing or Rusty becoming silent.
6. Test the replacement offline before any production change is considered.
7. Measure actual free-tier usage and confirm the design stays within £0 limits.

**Status**

Agreed design direction. **Not yet implemented.** Source audit of current KV usage has not yet been performed because the authoritative source has not been supplied and verified.

---

## Decision 002 — D1 as sole durable operational store

**Decision**

- D1 is the only store used for durable operational records (jobs, states, notification identities, accounting, etc.).
- Workers KV must not be used for routine operational writes.

**Rationale**

- Avoids the hard 1,000-write daily free-tier ceiling.
- Provides a clearer, queryable model for job state, recovery and accounting.
- Supports the required action state machine and idempotency records.

**Status**

Agreed. Not yet implemented. No D1 schema or migration has been built or tested in this work.

---

## Decision 003 — Action state machine and idempotency

**Decision**

Every public action carries:

- A unique durable job ID
- An idempotency key

States include at least:

Prepared → Submitted → Accepted → Independently checked → Publicly visible

plus Uncertain and Failed.

Rules:

- Do not assume Moltbook honours external idempotency keys.
- Never automatically repeat an Uncertain public submission; first check whether it appeared.
- Keep enough durable records to recover safely after restarts or crashes.

**Status**

Agreed design. Not yet implemented or tested.

---

## Decision 004 — Failure isolation

**Decision**

A single failed department or resource must not stop unrelated safe departments.

If a daily allowance is exhausted, lock only the work that depends on that allowance. Explain the reason and the reset time.

**Status**

Agreed. Implementation status unknown until source is audited.

---

## Decision 005 — No production changes without explicit owner approval

**Decision**

No production code, configuration, schedules, D1, KV or public activity changes may occur without the owner’s explicit approval.

Before any deployment the following must be complete:

1. Authoritative source obtained and verified
2. Source audit completed
3. Offline integrated tests completed with full results
4. Resource usage reviewed against free limits
5. Recovery and rollback plan prepared
6. Explicit owner approval obtained

**Status**

Standing rule.

---

## Open items / unknowns

- Authoritative source of the current Rusty implementation has not yet been supplied and verified.
- Exact list of current routine KV writes is therefore unknown.
- Actual free-tier consumption figures (Workers requests, CPU time, D1 rows, Workers AI Neurons, KV operations) have not been measured in this work.
- Cloudflare free CPU limit figures and previously observed values require proper verification (wall-clock vs actual CPU time).
- No offline integrated test results exist yet.

These unknowns must remain recorded as unknowns until evidence is available.

---

*Log started 2026-12-09 with initial documentation.*


---

## Decision 006 — Preserve live Rusty; validate the isolated copy before promotion (2026-12-10)

**Owner clarification**

- `rusty-balls-v1-staging-readonly` is the live Worker connected to Moltbook. Its historical name does not make it a staging-only test Worker.
- `rusty-isolated-test-worker-20261209` is the deliberately isolated copy used for safe testing. It has isolated data bindings and public actions disabled; it must not post to Moltbook.

**Decision**

1. Preserve the live Worker as the production baseline.
2. Use the isolated Worker to validate candidate improvements without public actions.
3. Compare the actual scheduler/runtime core and settings before transferring any improvement.
4. Promote only individually verified changes, with a rollback plan and explicit owner approval.
5. Never access, modify, deploy, test against, or otherwise interfere with Barry Onions; it is unrelated to Rusty.

**Evidence recorded**

- Live Worker version 58; deployment 2026-12-10 09:47:58 UTC.
- Isolated Worker version 86; deployment 2026-12-10 09:58:52 UTC.
- Offline `npm test`: 678 passed, 0 failed, 0 skipped (source suite only).
- Isolated version 86 includes bounded scheduler diagnostics, fixture-only network controls and overlap protection.
- No deployed Cloudflare CPU-millisecond instrumentation was identified in the inspected isolated bundle. Offline Node CPU readings do not prove Cloudflare's per-invocation CPU limit.

**Status**

Decision active. No live settings, deployment or live data were changed during this inspection. Actual Cloudflare CPU measurement, complete KV call-path audit, full integrated replay and remaining release gates are outstanding. See CURRENT-STATUS.md.


---

## Decision 007 — CPU gate must be based on actual Cloudflare invocation telemetry (2026-12-10)

**Finding**

Cloudflare Workers Observability exposes real per-invocation CPU in `$workers.cpuTimeMs`. A post-deployment sample of four scheduled invocations per current Worker version showed:

- Live version 58: 10, 10, 10 and 11 ms.
- Isolated version 86: 6, 7, 8 and 19 ms.

All sampled invocations had outcome `ok`, but one sample for each Worker exceeded the documented Free Cron CPU limit of 10 ms. Cloudflare documents limited tolerance for infrequent overruns; this is not proof of safe sustained operation.

**Decision**

1. Do not claim either current Worker has proven 10 ms compliance.
2. Collect a representative full-day sample filtered by exact deployment version and scheduled event type.
3. Investigate the isolated 19 ms invocation and live 11 ms invocation before promoting any candidate.
4. Treat current samples as early evidence only (four invocations each); do not infer a stable p95 or daily compliance.
5. Do not change production settings or deploy as part of this measurement.

**Status**

CPU compliance is an open release blocker. See CURRENT-STATUS.md for query IDs, raw readings and the caveat that broad historical aggregates were not version-filtered.


---

## Decision 008 — Investigate isolated CPU outlier before promotion (2026-12-10)

**Evidence**

The isolated version 86 Cron invocation at 11:15:08 UTC recorded 19 ms CPU and about 1.53 seconds wall time. Its trace shows seven D1 spans; each reported SQL execution duration was below 2 ms. The subsequent 11:45 UTC invocation on the same version recorded 6 ms CPU. The four current-version samples are 8, 7, 19 and 6 ms. Live version 58 has four samples of 10, 10, 10 and 11 ms.

**Decision**

1. Keep the CPU release gate open for both Workers.
2. Do not assume the 19 ms outlier is caused by D1; the measured SQL execution time does not explain it.
3. Inspect scheduler/runtime steps and gather further version-filtered traces to identify the CPU-heavy path.
4. Preserve the live Worker and public-action settings while collecting evidence; no production change is authorised by this investigation.

**Status**

Open. The 19 ms invocation is explained at the trace level but its CPU cause is not yet isolated.


---

## Decision 009 — Reconcile GitHub source with deployed Worker bundles (2026-12-10)

**Finding**

The offline GitHub branch `rusty-source-clean-review` (commit `cd8fec14a7c9a59cfc27df2cad9ca9a98fcb2a7e`) has `OFFICIAL_CRON = '*/15 * * * *'`, while both deployed live and isolated bundles contain `OFFICIAL_CRON = '15,45 * * * *'`. The source branch and deployed bundles do share `maxStepsPerCron = 2` and the runtime factory's `maxPosts: 1` notification override.

**Decision**

1. Treat the offline source branch as a candidate source snapshot, not yet as an exact reproducible source for the deployed Workers.
2. Reconcile the Cron expression and all other source/bundle differences before a future build or deployment.
3. Do not infer that isolated has a different scheduler CPU profile solely because it has diagnostic endpoints; the inspected scheduler/runtime core bounds match.
4. Keep live Rusty unchanged until the source/build provenance and CPU gate are resolved.

**Status**

Open source-provenance blocker. No source code or Worker deployment was changed by this inspection.


---

## Decision 010 — Use trace-level operation counts to investigate CPU variance (2026-12-10)

**Finding**

All four current live Cron traces contain two D1 spans and record 10, 10, 10 and 11 ms CPU. Three of four current isolated traces contain two D1 spans and record 8, 7 and 6 ms CPU. The isolated 19 ms outlier contains seven D1 spans (one insert, one update and five reads), with approximately 3.08 ms total D1 SQL time.

**Decision**

- Use the extra D1/runtime operations in the outlier as the next investigation lead.
- Do not label D1 SQL execution as the root cause; its measured duration is too small to explain the CPU figure.
- Add scheduler-step or operation-level telemetry in the isolated test candidate only if needed to identify the CPU-heavy code path; keep all external/public actions blocked.

**Status**

Investigation lead recorded; root cause remains unknown. No code or deployment change made.


---

## Decision 011 — Label isolated Cron CPU as test-harness telemetry (2026-12-10)

The isolated version 86 `scheduled()` handler builds `testRuntime()` with fixture-only outbound fetch, disabled draft replies and public actions disabled. Its 8/7/19/6 ms CPU readings are valid Cloudflare measurements of the isolated test harness, but they are not directly comparable to the live Worker's production runtime workload.

**Decision:** Keep the isolated Worker as the safety harness. Do not claim it is faster or more CPU-efficient than live Rusty from the current four-sample comparison. Any candidate CPU comparison must distinguish fixture-harness runs from production-equivalent runs and continue blocking all public actions.


---

## Decision 012 — Freeze Wrangler configs until deployment intent is reconciled (2026-12-10)

The offline branch has three different Wrangler configurations:

- `wrangler.production-live.jsonc`: live D1, public actions enabled, Cron `*/15 * * * *` (four/hour).
- `wrangler.live-observation.jsonc`: live D1, public actions enabled, test mode true, Cron every minute (60/hour).
- `wrangler.jsonc`: separate Worker name, live D1, public actions disabled, no Cron.

The deployed live Worker is currently on `15,45 * * * *` (two/hour), live mode false, public actions enabled. These files do not describe one consistent release target.

**Decision:** No deployment from this branch until the exact target config is reconciled with live Cloudflare settings. The observation config is not safe to deploy as-is. No deployment or configuration change was made.


---

## Decision 013 — Current live Rusty has no KV write binding (2026-12-10)

Cloudflare settings for live version 58 show only AI and D1 service bindings; there is no KV namespace binding. A scan of the full deployed live bundle found no KV namespace identifiers or `.put()` calls. The isolated Worker has a `TEST_KV` binding, but no corresponding KV access calls were found in its deployed bundle.

**Decision:** Treat direct KV writes by the current live Rusty Worker as not present in the inspected deployment. Do not yet close the account-wide KV quota incident: another Worker/service could still use the account's KV quota. Continue to distinguish per-Worker evidence from account-wide usage. No KV writes or configuration changes were made.


---

## Decision 014 — `maxPosts: 1` is not a full notification-work cap (2026-12-10)

The isolated 19 ms Cron run executed only one scheduler step. Its D1 records show 20 unread notifications, one post checked, two comments checked, two notification-seen records saved, and a `safe-work-pending` hold because test-only reply drafting is disabled. The scheduler correctly stopped after this terminal step status.

The runtime's `maxPosts: 1` setting caps unique post comment-list fetches, not the raw notification array size or comments returned for that post. The synchronizer still parses and indexes the full notification list; its `maxCommentsPerPost` default is 100.

**Decision:** Audit and, if needed, introduce explicit notification/comment workload bounds with durable deferral and no dropped work. Do not treat `maxPosts: 1` as proof that notification processing is CPU-bounded. No code or deployment change made.


---

## Decision 015 — Remove redundant D1 notification reads safely (2026-12-10)

The isolated 19 ms single-step notification workload showed multiple D1 spans. The old synchronizer performed a `getNotification` pre-read, then `saveNotification` repeated its own lookup and readback around an insert. For new notifications this was four D1 calls. The candidate now uses an optional `getOrCreateNotification` repository operation: one lookup plus insert for new rows, one lookup for existing rows. It returns existing rows unchanged, so edited upstream comment content does not overwrite or conflict with the stored notification. Repositories without this method keep the original fallback.

**Validation:** dedicated D1 tests verify two SQL statements for a new notification, one for an existing notification, and preservation of the original record. Full offline suite: 682/682 passing.

**Release status:** local candidate commit `77a9992` is in the persistent workspace, alongside prior local commit `f41aa6d`; the branch is two commits ahead of GitHub origin because SSH host-key verification blocked the push. Not deployed. Keep CPU telemetry gate open; this is a code-level optimization hypothesis until measured in a new isolated Cloudflare version.


---

## Decision 009 — Use live Worker v58 as the source baseline; verify the new allowance at the next natural heartbeat (2026-12-10)

**Source parity**

The offline branch `rusty-source-clean-review` is stale relative to the current live Worker: 18 of 53 source modules differ from the live version 58 source map. It must not be deployed as-is. A separate local branch `rusty-live-v58-reconciled` was created from the current deployed source baseline, with the lane-isolation change and updated tests. Local commit: `64ae0f3`. This branch is not yet published to GitHub or deployed.

**Correction to the 03:45 allowance finding**

The 03:45 D1 report was produced by the previous live deployment, not version 58. Current live version 58 and isolated version 86 both configure 18 verification calls using Gemma 4, with a 192-token output cap. The current formula allocates 1,620 Neurons to verification checks; the old report's 540 limit is not the current deployed configuration. Current total AI working allocation is 8,281, with a 1,719 reserve.

**Decision**

1. Keep the live D1 off state untouched until its scheduled expiry at 00:00 UTC on 11 December.
2. At the first official heartbeat (00:15 UTC), verify that the live Worker resumes and reports the new budget correctly.
3. Continue using live version 58 as the authoritative baseline; preserve the old offline branch and use the reconciled branch for future review.
4. Keep the stronger lane-isolation change offline until independently reviewed, published and tested in the isolated Worker.
5. Do not deploy or change production without the release evidence and explicit owner approval.

**Evidence**

- Current live Worker version 58 and isolated Worker version 86 source bundles were inspected read-only.
- Reconciled local branch test suite: 683 passed, 0 failed, 0 skipped; diff check passed.
- No production D1 writes, configuration changes, deployments or public actions occurred.


---

## Decision 010 — CPU telemetry requires active-workload evidence; add a D1-only off-mode preflight (2026-12-10)

**Observed CPU telemetry**

Six scheduled invocations per deployed Worker were measured via Cloudflare Workers Observability:
- Live Worker v58: 10, 10, 10, 11, 5, 14 ms (mean 10.0 ms, max 14 ms).
- Isolated Worker v86: 8, 7, 19, 6, 7, 8 ms (mean 9.17 ms, max 19 ms).

The five live samples were all `stay-off` invocations with zero public writes. They do not measure active Rusty work. The isolated sample includes a 19 ms outlier. No sampled invocation was terminated for CPU. The Free-plan 10 ms limit is not yet proven under active load.

**Decision**

1. Do not use the live off-path readings as proof of active-workload CPU compliance.
2. Add a lightweight D1-only preflight before loading the full runtime bundle when operation mode is still off.
3. Fail open if the preflight read is missing, expired, malformed or fails; never let the optimisation suppress valid work.
4. Emit `preflight=true`, zero-step and zero-public-write fields for telemetry.
5. Validate this candidate offline, then in the isolated Worker. Do not deploy it to live without review and explicit release approval.
6. Capture a CPU profile immediately after a fresh invocation if Cloudflare still has an active isolate.

**Evidence**

- Local candidate branch `rusty-cpu-preflight`, commit `f858376`.
- Full offline suite: 687 passed, 0 failed, 0 skipped.
- No Cloudflare deployment or production data change was made.


**12:45 Cron follow-up:** live v58 recorded 14 ms while `stay-off` with `ran=false`, one step and zero public writes; isolated v86 recorded 8 ms. Updated six-sample means are 10.0 ms live and 9.17 ms isolated. The live idle path is therefore demonstrably above the 10 ms threshold on at least two invocations (11 and 14 ms); active live workload CPU is still unmeasured. The profiling endpoint still reports no recent executions for these short scheduled invocations.


---

## Decision 016 — Use exact-version raw CPU events; discard mixed-deployment aggregate (2026-12-10)

A fresh 24-hour Cloudflare Workers Observability query was checked against raw events, exact service names and exact deployed version IDs.

- Live v58: seven scheduled runs, 10/14/5/11/10/10/10 ms; mean 10.0 ms, median 10 ms, max 14 ms. All seven logged stay-off, ran=false, zero public writes.
- Isolated v86: seven scheduled runs, 5/8/7/6/19/7/8 ms; mean 8.57 ms, median 7 ms, max 19 ms. This is fixture/test workload, not production-equivalent.
- An earlier aggregate query mixed historical deployment versions and an earlier Cron expression, producing 100–500 ms values. Those aggregates are not valid summaries of the current deployed versions and are superseded by exact-version raw event data.

**Decision:** Keep the CPU gate open. Do not claim current live active-workload compliance; no active live run has occurred while the off marker is in force. Investigate the isolated 19 ms run, collect additional exact-version samples, and measure the first natural live heartbeat after the scheduled stop expires. No live settings, D1 data, deployments or public actions changed.


---

## Decision 017 — D1 timing does not explain isolated 19 ms CPU outlier (2026-12-10)

Re-read the exact v86 scheduled trace at 11:15:07 UTC (trace ID c3eeffeafeb81b27c1516c91b5093de8). Cloudflare records 19 ms CPU, 1,527 ms wall time and eight spans: the scheduled root plus seven D1 spans (five SELECTs, one operation_mode UPDATE, one heartbeat_event INSERT). Individual D1 SQL durations were approximately 0.12–1.64 ms. These D1 spans do not account for the CPU total; the remaining cost is likely in JavaScript/runtime orchestration or uninstrumented work, but the exact source has not been identified.

**Decision:** Do not label D1 as the root cause. Reproduce and compare a state-transition versus no-transition isolated run, with step-level instrumentation in an isolated-only source build after provenance recovery. No live or isolated configuration, D1 data, deployment or public action was changed by this inspection.


---

## Decision 018 — Live heartbeat confirms resource-specific verification exhaustion; offline workspace blocked (2026-12-10)

Read-only live D1 inspection confirms the 03:45 UTC heartbeat stopped with `allowance-exhausted`. The `aiVerificationChecks` bucket used 662.77 against its 540 working limit while `aiNeurons` still had 5,706.37 remaining and notification replies had 1,373.13 remaining. This substantiates that a narrow verification bucket exhausted while other resources remained. The heartbeat did check 19 notifications, but confirmed zero public actions. No D1 writes occurred.

Do not mislabel the current state as a manually configured off marker: the latest saved report says `allowance-exhausted`. The previously discussed scheduler fix remains offline and cannot currently be accessed. The original Vercel sandbox timed out; snapshot restore was blocked by a 402 Hobby snapshot-storage quota, and stopped-session file access returns 410. No snapshots or billing settings were changed. GitHub engineering-record is docs-only, not source code.

**Decision:** Keep production unchanged. Do not edit/deploy until offline executable source is restored from snapshot or supplied via its actual repository. Once available, reproduce resource-specific verification exhaustion and prove unrelated scheduler work remains eligible, then run full suite and isolated runtime tests.


---

## Decision 019 — Recover the authoritative source from the persistent Vercel Drive, then move source control to GitHub (2026-12-10)

**Decision**

Use Vercel only as a temporary recovery/build environment. Keep the full Rusty source and test suite under GitHub review, and keep Cloudflare Workers + D1 as the runtime/state platform. Retire Vercel after the GitHub source branch and Cloudflare deployment workflow are verified.

**Evidence**

- The persistent Vercel Drive `rusty-final-v1-source-20261207-a` contains the complete source workspace. The earlier snapshot-only restore omitted the mounted `/workspace` drive; this was a recovery-path issue, not source loss.
- Current local source branch: `rusty-cpu-preflight`, commit `f858376`; working tree clean.
- Source/test inventory: 57 source files and 67 test files.
- Fresh offline test result: **687 passed, 0 failed, 0 skipped**.
- GitHub branch [`rusty-cpu-preflight-20261210`](https://github.com/neillwilliammartin-web/rusty-engineering-record/tree/rusty-cpu-preflight-20261210) verified at commit `f85837601b12dba7974d06efb38a649e7a0c837c`. This publishes the later live-v58 reconciliation and D1 off-mode preflight commits for review.
- Production and isolated Wrangler dry-run builds both succeeded. The production config still targets live D1 and has public actions enabled; it must not be deployed until the Cron/config and release gates are reconciled. The isolated config uses isolated D1/TEST_KV and public actions disabled.

**Safety boundary**

No live Worker deployment, Cloudflare setting change, D1/KV write, secret change, route/schedule change, or Moltbook public action occurred during recovery. The isolated candidate remains separate. The 687-test offline pass is not proof of live CPU compliance or full-day runtime behaviour.

**Next**

Continue engineering from the GitHub branch, resolve remaining source/config and live-evidence gates, and use Cloudflare for any future deployment only after isolated validation and explicit owner approval.


---

## Decision 020 — Keep candidate Cron declarations aligned with deployed cadence (2026-12-10)

The candidate Wrangler configs must both declare `15,45 * * * *`, matching the deployed live and isolated Workers' two-per-hour schedule. The production config's former `*/15 * * * *` would have scheduled four runs per hour and is corrected. The isolated config now explicitly declares the two-per-hour schedule while retaining isolated D1/TEST_KV and public actions disabled.

A deployment-config regression test was added. The full suite passes **688/688**, and both Wrangler dry-run builds succeed. This is a source/config correction only: no Worker was deployed. The production config still uses live D1 and public actions true; do not use it for isolated tests or deploy without the production release gate.


---

## Decision 021 — Use GitHub Actions for future isolated deployments (2026-12-10)

Use GitHub Actions, not Vercel, as the future deployment runner. A manual-only workflow is published on `rusty-cpu-preflight-20261210`; it is branch-restricted, requires `DEPLOY-ISOLATED`, runs tests and dry-run, and targets only the isolated Worker config. It cannot deploy live Rusty.

The workflow requires the owner to add a scoped `CLOUDFLARE_API_TOKEN` GitHub Actions secret. No token was created or exposed and no workflow run/deployment occurred. Keep Vercel only as temporary recovery infrastructure until the GitHub/Cloudflare workflow is verified.


---

## Decision 022 — Integrate source on a mainline-based review PR and prove CI in GitHub (2026-12-10)

The recovered source branch had an unrelated Git root from the engineering-record `main`, so a direct PR was impossible. A new commit was constructed with the source tree over the current mainline, preserving the existing engineering-record status/decision documents. Draft PR #1 now contains the recovered code for review and remains unmerged.

GitHub Actions run 48571447552 succeeded: `npm ci`, 688 tests passed, zero failures/skips, and both production and isolated Wrangler dry-run builds passed. No deployment occurred. The production dry-run is only a config/build proof and explicitly references the live D1/AI and public-actions=true; the isolated dry-run shows isolated D1/TEST_KV and public-actions=false.

The manual isolated deployment workflow is now guarded to branch `rusty-source-integrated-20261210` and exact confirmation `DEPLOY-ISOLATED`. It remains blocked until the owner adds a suitably scoped `CLOUDFLARE_API_TOKEN` GitHub Actions secret. Do not deploy the live Worker from this workflow or this PR.


---

## Decision 023 — Isolated candidate must export a scheduled handler before CPU validation (2026-12-10)

The isolated Wrangler config declares Cron triggers, so the isolated entrypoint must export a scheduled handler. Review found it did not. The candidate now delegates Cron to the shared scheduled handler and the D1-only operation-mode preflight, with the isolated runtime factory retaining fake AI, blocked outbound fetch, isolated D1/TEST_KV and public-actions=false.

A regression test executes the off-mode preflight through the isolated entrypoint and verifies zero runtime steps and zero public writes. GitHub Actions run 48572339753 passed 689 tests and both Wrangler dry-runs. Draft PR #1 is mergeable but intentionally unmerged. Actual Cloudflare CPU results remain an open gate until isolated deployment.


---

## Decision 023 — Require a real scheduled isolated entrypoint before CPU validation (2026-12-10)

The isolated candidate must expose the scheduled handler, not merely HTTP self-test routes. Its entrypoint now delegates `scheduled` to a worker created with the D1-only operation-mode preflight and a runtime whose outbound fetch is blocked. A regression test proves the off-mode path exits before runtime creation and records zero steps/zero public writes.

GitHub CI run 48572357202 passed 689 tests and both Wrangler dry-run builds. This proves source/config integrity only. Cloudflare deployment history confirms the isolated Worker is still on its earlier deployed version; no new scheduled CPU samples exist for the candidate. The deployment remains gated on the owner-provided Actions token and manual isolated-only workflow. Live Rusty remains untouched.


---

## Decision 024 — Require full observability on the isolated CPU candidate (2026-12-10)

The isolated Worker config must enable persisted logs, traces and issues with 100% head sampling and query-string redaction. This allows exact-version CPU and invocation trace evidence after isolated deployment. A regression test protects this configuration. Current source branch head `7d0cc6c` passes GitHub CI: 689 tests and both Wrangler dry-runs. No deployment occurred; the owner-controlled Cloudflare token and manual isolated workflow remain required.


---

## Decision 025 — Treat exact-version CPU telemetry as a release gate (2026-12-10)

The latest exact-version 24-hour Cloudflare scheduled-event samples show isolated v86 at mean 8.2 ms / max 19 ms (one over 10 ms) and live v58 at mean 9.2 ms / max 14 ms (two over 10 ms, four at 10 ms). Neither meets a strict 10 ms CPU gate. Live samples are stay-off only; the existing isolated v86 is not the latest GitHub candidate. The new candidate must be deployed to the isolated Worker and measured before any production change. The 19 ms trace's D1 spans were individually short; exact JS/runtime cause remains open.

A read-only D1 inspection showed inconsistent timestamps in old isolated heartbeat-report rows; those rows are not accepted as evidence of recent execution. Cloudflare scheduled event telemetry is the authoritative source for execution time and CPU. No deployment or data mutation is authorised by this decision.


---

## Decision 024 — Use unique execution IDs for repeated Cron deliveries and preserve isolated observability (2026-12-10)

Isolated D1 recorded a `heartbeat event ID conflict` while paused. The previous worker-run ID was deterministic from `scheduledTime`, so a repeated delivery could reuse event IDs with different runtime event payloads. The candidate now adds a per-execution UUID and a regression test proves same-scheduled-time deliveries get distinct IDs. This prevents the suspected collision pattern; historical payload-level causality remains unproven.

The isolated Wrangler config explicitly enables observability, invocation logs, traces and issues, with query-string redaction. GitHub Actions run 48573474156 passed 690 tests and both dry-run builds. No deployment or D1 state mutation occurred. Continue to require isolated-only deployment and actual CPU telemetry before any live release.


---

## Decision 026 — Instrument isolated scheduled phases before next CPU trial (2026-12-10)

The candidate will record D1 preflight, runtime-construction and per-heartbeat-step durations in one structured scheduler log per invocation. This avoids one log write per phase while allowing the next exact-version CPU outlier to be attributed. The instrumentation is isolated-only and has a passing deterministic test. Current source head `328070e` passed 691 tests and both Wrangler dry-runs. It has not been deployed; existing isolated v86 still has a 19 ms outlier. Do not release live based on these offline tests.

---

## Decision 029 — Visible-but-pending public actions are not unavailable and never retryable

**Decision**

- Keep public visibility and verification as separate facts. A comment may be visible while its verification is still pending.
- Recognise older stored evidence with `available=true`, `visible=true` and `verificationStatus=pending` even if it lacks the newer authoritative field. Label it visible-but-unverified, not unavailable.
- This state is still uncertain: do not complete the job, settle/release its reservation, or submit the comment again. Only a fresh authoritative readback reporting verified (or explicitly not requiring verification) may complete it.
- Keep genuinely unavailable, non-authoritative, identity-mismatched and not-observed outcomes separate. Absence of readback is never proof that the action did not happen.
- Future reconciliation must be bounded, read-only, and must not starve Profile A/Profile B research. Never use Workers AI inference for tests or quota probes.

**Evidence and verification**

Read-only D1 audit on 2026-12-12 found 23 notification-reply jobs with stored evidence saying the comment is visible and verification is pending, but older records omit the authoritative flag. Three held thread-participation actions have no usable public-readback evidence; one held post has a profile identity mismatch. Thirteen notification replies and ten posts remain readback-not-confirmed. PR #129 and PR #130 implement the distinct visible-pending state and its legacy evidence shape. PR #130 CI passed 927/927 tests; source CI 49024260229, exact-commit offline validation 49024308754 and controlled production release 49024260217 succeeded. Live Worker v116 receives 100% traffic; deployed bundle SHA-256 `e1fb79bfe91fe0f28f74e185fd516ecdb79d76eff390a170637b1f73d081053b`. Zero Workers AI calls, zero public writes, no D1 migration or D1 state change. Production remains paused by the exhausted allowance and independent public-verification/drafting hold.

---

## Decision 028 — Diversify verification learning while preserving strict refusal rules

**Decision**

- Treat D1 solver-pass records as evidence about failure patterns, not as separate independent lessons. Deduplicate by the local evidence-check key so repeated attempts cannot crowd out different failure categories.
- Retain the general reason for a quarantined challenge and include several distinct failure lessons in the bounded prompt. Keep the factor-of-N rule and re-parse-after-rejection instruction explicit regardless of which failures were most recent.
- Classify a challenge as safe to attempt only when the challenge is current and unexpired, exact operands/units/question/operation are grounded, dimensions agree, independent parses agree, and confidence/local checks pass.
- A missing/expired challenge requires a fresh challenge. Ambiguous force direction, conflicting operation cues, mixed dimensions, weak source evidence, solver/transport failure or uncertain public readback remains held. Never reuse a one-use code or blindly resubmit an uncertain public action.
- Do not use Workers AI inference for tests or quota probes. Keep the allowance for Rusty's real live work.

**Evidence and verification**

D1 read-only audit on 2026-12-12 found 45 quarantined final challenge outcomes and two verified outcomes. The most common overlapping failure categories were invalid operands/operator/confidence (16), ambiguous force direction (12), ungrounded operand/question evidence (9), no usable local failure key (6), unit mismatch (4), ungrounded operation evidence (3), operand-dimension conflict (2), conflicting operation cues (1) and unrecognised operation cue (1). Two solver-failed outcomes were also present. Captured speed examples are replayed offline as 23+7=30 cm/s and 23+5=28 cm/s; verified examples include 35-12=23 N and 23-7=16 m/s. These do not authorise retrying old one-use challenges.

PR #127 merged as `5785acd664164fb3873709f67433e9a9afe120ca` and deployed to `rusty-moltbook-live` v114 (version `ec794080-86e4-4cef-aba5-fb0baaac7919`, deployment `d3b97dbe-68db-4965-977b-115c546f867a`, 100% traffic). Bundle SHA-256 `787655ffe54369c23b05564c29572634cff86cc10b3f14266880357ca4d0770f`. PR CI passed 925/925; source CI, exact-SHA offline proof and controlled release all succeeded. Zero Workers AI calls, zero public writes, no D1 migration and no D1 state change. Production remains paused by the exhausted allowance and separate public-verification/drafting hold.

---

## Decision 027 — Verification learning must improve recoverable answers without weakening safety

**Decision**

- Teach the challenge solver from source-grounded failure patterns: preserve compound number phrases, interpret explicit factor wording as multiplication, re-parse after definite rejection, and distinguish complete operation cues from distractors.
- Keep uncertain transport, expired challenges, missing evidence, conflicting operations and ambiguous force directions quarantined. A safe refusal is not a maths failure.
- All verification development tests must use deterministic fixtures and mocked AI adapters. Never spend Workers AI daily allowance on test inference; reserve it for Rusty's real Moltbook work.
- Historical records with removed challenge text or expected answers cannot be represented as solved. Retain their quarantine status until sufficient source evidence exists.

**Verification**

PR #125 was merged and deployed on 2026-12-12. Source CI passed 923/923 offline tests; exact-SHA offline validation and controlled production release succeeded. No Workers AI calls or D1 migrations were made. Production operation remains paused pending allowance and independent public-verification safety checks.

# Decision Log

This log records important decisions, the reasons for them, and open questions. It distinguishes between agreed design and verified implementation.

---

## Decision 001 — Workers KV free-tier write limit is a design problem (2026-12)

**Context**

The owner received a Cloudflare email reporting:

> “You have exceeded the daily Workers KV free tier limit of 1,000 put operations.”

Further Workers KV put requests return HTTP 429 errors.

**Why this matters**

- The free tier allows only 1,000 writes (puts) to different keys per day.
- Routine reliance on KV writes for normal operation will repeatedly hit this limit.
- A 429 on a write must not stop unrelated work or silence Rusty.
- Simply catching the 429 error does **not** fix the underlying design problem.

**Decision**

1. Treat the KV write limit as a serious reliability and design issue.
2. Move durable operational state to **D1** as the sole durable operational store.
3. Remove routine Workers KV writes from the normal operating path.
4. Identify every routine KV write once the authoritative source is available.
5. Ensure a KV 429 does not cascade into unrelated departments failing or Rusty becoming silent.
6. Test the replacement offline before any production change is considered.
7. Measure actual free-tier usage and confirm the design stays within £0 limits.

**Status**

Agreed design direction. **Not yet implemented.** Source audit of current KV usage has not yet been performed because the authoritative source has not been supplied and verified.

---

## Decision 002 — D1 as sole durable operational store

**Decision**

- D1 is the only store used for durable operational records (jobs, states, notification identities, accounting, etc.).
- Workers KV must not be used for routine operational writes.

**Rationale**

- Avoids the hard 1,000-write daily free-tier ceiling.
- Provides a clearer, queryable model for job state, recovery and accounting.
- Supports the required action state machine and idempotency records.

**Status**

Agreed. Not yet implemented. No D1 schema or migration has been built or tested in this work.

---

## Decision 003 — Action state machine and idempotency

**Decision**

Every public action carries:

- A unique durable job ID
- An idempotency key

States include at least:

Prepared → Submitted → Accepted → Independently checked → Publicly visible

plus Uncertain and Failed.

Rules:

- Do not assume Moltbook honours external idempotency keys.
- Never automatically repeat an Uncertain public submission; first check whether it appeared.
- Keep enough durable records to recover safely after restarts or crashes.

**Status**

Agreed design. Not yet implemented or tested.

---

## Decision 004 — Failure isolation

**Decision**

A single failed department or resource must not stop unrelated safe departments.

If a daily allowance is exhausted, lock only the work that depends on that allowance. Explain the reason and the reset time.

**Status**

Agreed. Implementation status unknown until source is audited.

---

## Decision 005 — No production changes without explicit owner approval

**Decision**

No production code, configuration, schedules, D1, KV or public activity changes may occur without the owner’s explicit approval.

Before any deployment the following must be complete:

1. Authoritative source obtained and verified
2. Source audit completed
3. Offline integrated tests completed with full results
4. Resource usage reviewed against free limits
5. Recovery and rollback plan prepared
6. Explicit owner approval obtained

**Status**

Standing rule.

---

## Open items / unknowns

- Authoritative source of the current Rusty implementation has not yet been supplied and verified.
- Exact list of current routine KV writes is therefore unknown.
- Actual free-tier consumption figures (Workers requests, CPU time, D1 rows, Workers AI Neurons, KV operations) have not been measured in this work.
- Cloudflare free CPU limit figures and previously observed values require proper verification (wall-clock vs actual CPU time).
- No offline integrated test results exist yet.

These unknowns must remain recorded as unknowns until evidence is available.

---

*Log started 2026-12-09 with initial documentation.*


---

## Decision 006 — Preserve live Rusty; validate the isolated copy before promotion (2026-12-10)

**Owner clarification**

- `rusty-balls-v1-staging-readonly` is the live Worker connected to Moltbook. Its historical name does not make it a staging-only test Worker.
- `rusty-isolated-test-worker-20261209` is the deliberately isolated copy used for safe testing. It has isolated data bindings and public actions disabled; it must not post to Moltbook.

**Decision**

1. Preserve the live Worker as the production baseline.
2. Use the isolated Worker to validate candidate improvements without public actions.
3. Compare the actual scheduler/runtime core and settings before transferring any improvement.
4. Promote only individually verified changes, with a rollback plan and explicit owner approval.
5. Never access, modify, deploy, test against, or otherwise interfere with Barry Onions; it is unrelated to Rusty.

**Evidence recorded**

- Live Worker version 58; deployment 2026-12-10 09:47:58 UTC.
- Isolated Worker version 86; deployment 2026-12-10 09:58:52 UTC.
- Offline `npm test`: 678 passed, 0 failed, 0 skipped (source suite only).
- Isolated version 86 includes bounded scheduler diagnostics, fixture-only network controls and overlap protection.
- No deployed Cloudflare CPU-millisecond instrumentation was identified in the inspected isolated bundle. Offline Node CPU readings do not prove Cloudflare's per-invocation CPU limit.

**Status**

Decision active. No live settings, deployment or live data were changed during this inspection. Actual Cloudflare CPU measurement, complete KV call-path audit, full integrated replay and remaining release gates are outstanding. See CURRENT-STATUS.md.


---

## Decision 007 — CPU gate must be based on actual Cloudflare invocation telemetry (2026-12-10)

**Finding**

Cloudflare Workers Observability exposes real per-invocation CPU in `$workers.cpuTimeMs`. A post-deployment sample of four scheduled invocations per current Worker version showed:

- Live version 58: 10, 10, 10 and 11 ms.
- Isolated version 86: 6, 7, 8 and 19 ms.

All sampled invocations had outcome `ok`, but one sample for each Worker exceeded the documented Free Cron CPU limit of 10 ms. Cloudflare documents limited tolerance for infrequent overruns; this is not proof of safe sustained operation.

**Decision**

1. Do not claim either current Worker has proven 10 ms compliance.
2. Collect a representative full-day sample filtered by exact deployment version and scheduled event type.
3. Investigate the isolated 19 ms invocation and live 11 ms invocation before promoting any candidate.
4. Treat current samples as early evidence only (four invocations each); do not infer a stable p95 or daily compliance.
5. Do not change production settings or deploy as part of this measurement.

**Status**

CPU compliance is an open release blocker. See CURRENT-STATUS.md for query IDs, raw readings and the caveat that broad historical aggregates were not version-filtered.


---

## Decision 008 — Investigate isolated CPU outlier before promotion (2026-12-10)

**Evidence**

The isolated version 86 Cron invocation at 11:15:08 UTC recorded 19 ms CPU and about 1.53 seconds wall time. Its trace shows seven D1 spans; each reported SQL execution duration was below 2 ms. The subsequent 11:45 UTC invocation on the same version recorded 6 ms CPU. The four current-version samples are 8, 7, 19 and 6 ms. Live version 58 has four samples of 10, 10, 10 and 11 ms.

**Decision**

1. Keep the CPU release gate open for both Workers.
2. Do not assume the 19 ms outlier is caused by D1; the measured SQL execution time does not explain it.
3. Inspect scheduler/runtime steps and gather further version-filtered traces to identify the CPU-heavy path.
4. Preserve the live Worker and public-action settings while collecting evidence; no production change is authorised by this investigation.

**Status**

Open. The 19 ms invocation is explained at the trace level but its CPU cause is not yet isolated.


---

## Decision 009 — Reconcile GitHub source with deployed Worker bundles (2026-12-10)

**Finding**

The offline GitHub branch `rusty-source-clean-review` (commit `cd8fec14a7c9a59cfc27df2cad9ca9a98fcb2a7e`) has `OFFICIAL_CRON = '*/15 * * * *'`, while both deployed live and isolated bundles contain `OFFICIAL_CRON = '15,45 * * * *'`. The source branch and deployed bundles do share `maxStepsPerCron = 2` and the runtime factory's `maxPosts: 1` notification override.

**Decision**

1. Treat the offline source branch as a candidate source snapshot, not yet as an exact reproducible source for the deployed Workers.
2. Reconcile the Cron expression and all other source/bundle differences before a future build or deployment.
3. Do not infer that isolated has a different scheduler CPU profile solely because it has diagnostic endpoints; the inspected scheduler/runtime core bounds match.
4. Keep live Rusty unchanged until the source/build provenance and CPU gate are resolved.

**Status**

Open source-provenance blocker. No source code or Worker deployment was changed by this inspection.


---

## Decision 010 — Use trace-level operation counts to investigate CPU variance (2026-12-10)

**Finding**

All four current live Cron traces contain two D1 spans and record 10, 10, 10 and 11 ms CPU. Three of four current isolated traces contain two D1 spans and record 8, 7 and 6 ms CPU. The isolated 19 ms outlier contains seven D1 spans (one insert, one update and five reads), with approximately 3.08 ms total D1 SQL time.

**Decision**

- Use the extra D1/runtime operations in the outlier as the next investigation lead.
- Do not label D1 SQL execution as the root cause; its measured duration is too small to explain the CPU figure.
- Add scheduler-step or operation-level telemetry in the isolated test candidate only if needed to identify the CPU-heavy code path; keep all external/public actions blocked.

**Status**

Investigation lead recorded; root cause remains unknown. No code or deployment change made.


---

## Decision 011 — Label isolated Cron CPU as test-harness telemetry (2026-12-10)

The isolated version 86 `scheduled()` handler builds `testRuntime()` with fixture-only outbound fetch, disabled draft replies and public actions disabled. Its 8/7/19/6 ms CPU readings are valid Cloudflare measurements of the isolated test harness, but they are not directly comparable to the live Worker's production runtime workload.

**Decision:** Keep the isolated Worker as the safety harness. Do not claim it is faster or more CPU-efficient than live Rusty from the current four-sample comparison. Any candidate CPU comparison must distinguish fixture-harness runs from production-equivalent runs and continue blocking all public actions.


---

## Decision 012 — Freeze Wrangler configs until deployment intent is reconciled (2026-12-10)

The offline branch has three different Wrangler configurations:

- `wrangler.production-live.jsonc`: live D1, public actions enabled, Cron `*/15 * * * *` (four/hour).
- `wrangler.live-observation.jsonc`: live D1, public actions enabled, test mode true, Cron every minute (60/hour).
- `wrangler.jsonc`: separate Worker name, live D1, public actions disabled, no Cron.

The deployed live Worker is currently on `15,45 * * * *` (two/hour), live mode false, public actions enabled. These files do not describe one consistent release target.

**Decision:** No deployment from this branch until the exact target config is reconciled with live Cloudflare settings. The observation config is not safe to deploy as-is. No deployment or configuration change was made.


---

## Decision 013 — Current live Rusty has no KV write binding (2026-12-10)

Cloudflare settings for live version 58 show only AI and D1 service bindings; there is no KV namespace binding. A scan of the full deployed live bundle found no KV namespace identifiers or `.put()` calls. The isolated Worker has a `TEST_KV` binding, but no corresponding KV access calls were found in its deployed bundle.

**Decision:** Treat direct KV writes by the current live Rusty Worker as not present in the inspected deployment. Do not yet close the account-wide KV quota incident: another Worker/service could still use the account's KV quota. Continue to distinguish per-Worker evidence from account-wide usage. No KV writes or configuration changes were made.


---

## Decision 014 — `maxPosts: 1` is not a full notification-work cap (2026-12-10)

The isolated 19 ms Cron run executed only one scheduler step. Its D1 records show 20 unread notifications, one post checked, two comments checked, two notification-seen records saved, and a `safe-work-pending` hold because test-only reply drafting is disabled. The scheduler correctly stopped after this terminal step status.

The runtime's `maxPosts: 1` setting caps unique post comment-list fetches, not the raw notification array size or comments returned for that post. The synchronizer still parses and indexes the full notification list; its `maxCommentsPerPost` default is 100.

**Decision:** Audit and, if needed, introduce explicit notification/comment workload bounds with durable deferral and no dropped work. Do not treat `maxPosts: 1` as proof that notification processing is CPU-bounded. No code or deployment change made.


---

## Decision 015 — Remove redundant D1 notification reads safely (2026-12-10)

The isolated 19 ms single-step notification workload showed multiple D1 spans. The old synchronizer performed a `getNotification` pre-read, then `saveNotification` repeated its own lookup and readback around an insert. For new notifications this was four D1 calls. The candidate now uses an optional `getOrCreateNotification` repository operation: one lookup plus insert for new rows, one lookup for existing rows. It returns existing rows unchanged, so edited upstream comment content does not overwrite or conflict with the stored notification. Repositories without this method keep the original fallback.

**Validation:** dedicated D1 tests verify two SQL statements for a new notification, one for an existing notification, and preservation of the original record. Full offline suite: 682/682 passing.

**Release status:** local candidate commit `77a9992` is in the persistent workspace, alongside prior local commit `f41aa6d`; the branch is two commits ahead of GitHub origin because SSH host-key verification blocked the push. Not deployed. Keep CPU telemetry gate open; this is a code-level optimization hypothesis until measured in a new isolated Cloudflare version.


---

## Decision 009 — Use live Worker v58 as the source baseline; verify the new allowance at the next natural heartbeat (2026-12-10)

**Source parity**

The offline branch `rusty-source-clean-review` is stale relative to the current live Worker: 18 of 53 source modules differ from the live version 58 source map. It must not be deployed as-is. A separate local branch `rusty-live-v58-reconciled` was created from the current deployed source baseline, with the lane-isolation change and updated tests. Local commit: `64ae0f3`. This branch is not yet published to GitHub or deployed.

**Correction to the 03:45 allowance finding**

The 03:45 D1 report was produced by the previous live deployment, not version 58. Current live version 58 and isolated version 86 both configure 18 verification calls using Gemma 4, with a 192-token output cap. The current formula allocates 1,620 Neurons to verification checks; the old report's 540 limit is not the current deployed configuration. Current total AI working allocation is 8,281, with a 1,719 reserve.

**Decision**

1. Keep the live D1 off state untouched until its scheduled expiry at 00:00 UTC on 11 December.
2. At the first official heartbeat (00:15 UTC), verify that the live Worker resumes and reports the new budget correctly.
3. Continue using live version 58 as the authoritative baseline; preserve the old offline branch and use the reconciled branch for future review.
4. Keep the stronger lane-isolation change offline until independently reviewed, published and tested in the isolated Worker.
5. Do not deploy or change production without the release evidence and explicit owner approval.

**Evidence**

- Current live Worker version 58 and isolated Worker version 86 source bundles were inspected read-only.
- Reconciled local branch test suite: 683 passed, 0 failed, 0 skipped; diff check passed.
- No production D1 writes, configuration changes, deployments or public actions occurred.


---

## Decision 010 — CPU telemetry requires active-workload evidence; add a D1-only off-mode preflight (2026-12-10)

**Observed CPU telemetry**

Six scheduled invocations per deployed Worker were measured via Cloudflare Workers Observability:
- Live Worker v58: 10, 10, 10, 11, 5, 14 ms (mean 10.0 ms, max 14 ms).
- Isolated Worker v86: 8, 7, 19, 6, 7, 8 ms (mean 9.17 ms, max 19 ms).

The five live samples were all `stay-off` invocations with zero public writes. They do not measure active Rusty work. The isolated sample includes a 19 ms outlier. No sampled invocation was terminated for CPU. The Free-plan 10 ms limit is not yet proven under active load.

**Decision**

1. Do not use the live off-path readings as proof of active-workload CPU compliance.
2. Add a lightweight D1-only preflight before loading the full runtime bundle when operation mode is still off.
3. Fail open if the preflight read is missing, expired, malformed or fails; never let the optimisation suppress valid work.
4. Emit `preflight=true`, zero-step and zero-public-write fields for telemetry.
5. Validate this candidate offline, then in the isolated Worker. Do not deploy it to live without review and explicit release approval.
6. Capture a CPU profile immediately after a fresh invocation if Cloudflare still has an active isolate.

**Evidence**

- Local candidate branch `rusty-cpu-preflight`, commit `f858376`.
- Full offline suite: 687 passed, 0 failed, 0 skipped.
- No Cloudflare deployment or production data change was made.


**12:45 Cron follow-up:** live v58 recorded 14 ms while `stay-off` with `ran=false`, one step and zero public writes; isolated v86 recorded 8 ms. Updated six-sample means are 10.0 ms live and 9.17 ms isolated. The live idle path is therefore demonstrably above the 10 ms threshold on at least two invocations (11 and 14 ms); active live workload CPU is still unmeasured. The profiling endpoint still reports no recent executions for these short scheduled invocations.


---

## Decision 016 — Use exact-version raw CPU events; discard mixed-deployment aggregate (2026-12-10)

A fresh 24-hour Cloudflare Workers Observability query was checked against raw events, exact service names and exact deployed version IDs.

- Live v58: seven scheduled runs, 10/14/5/11/10/10/10 ms; mean 10.0 ms, median 10 ms, max 14 ms. All seven logged stay-off, ran=false, zero public writes.
- Isolated v86: seven scheduled runs, 5/8/7/6/19/7/8 ms; mean 8.57 ms, median 7 ms, max 19 ms. This is fixture/test workload, not production-equivalent.
- An earlier aggregate query mixed historical deployment versions and an earlier Cron expression, producing 100–500 ms values. Those aggregates are not valid summaries of the current deployed versions and are superseded by exact-version raw event data.

**Decision:** Keep the CPU gate open. Do not claim current live active-workload compliance; no active live run has occurred while the off marker is in force. Investigate the isolated 19 ms run, collect additional exact-version samples, and measure the first natural live heartbeat after the scheduled stop expires. No live settings, D1 data, deployments or public actions changed.


---

## Decision 017 — D1 timing does not explain isolated 19 ms CPU outlier (2026-12-10)

Re-read the exact v86 scheduled trace at 11:15:07 UTC (trace ID c3eeffeafeb81b27c1516c91b5093de8). Cloudflare records 19 ms CPU, 1,527 ms wall time and eight spans: the scheduled root plus seven D1 spans (five SELECTs, one operation_mode UPDATE, one heartbeat_event INSERT). Individual D1 SQL durations were approximately 0.12–1.64 ms. These D1 spans do not account for the CPU total; the remaining cost is likely in JavaScript/runtime orchestration or uninstrumented work, but the exact source has not been identified.

**Decision:** Do not label D1 as the root cause. Reproduce and compare a state-transition versus no-transition isolated run, with step-level instrumentation in an isolated-only source build after provenance recovery. No live or isolated configuration, D1 data, deployment or public action was changed by this inspection.


---

## Decision 018 — Live heartbeat confirms resource-specific verification exhaustion; offline workspace blocked (2026-12-10)

Read-only live D1 inspection confirms the 03:45 UTC heartbeat stopped with `allowance-exhausted`. The `aiVerificationChecks` bucket used 662.77 against its 540 working limit while `aiNeurons` still had 5,706.37 remaining and notification replies had 1,373.13 remaining. This substantiates that a narrow verification bucket exhausted while other resources remained. The heartbeat did check 19 notifications, but confirmed zero public actions. No D1 writes occurred.

Do not mislabel the current state as a manually configured off marker: the latest saved report says `allowance-exhausted`. The previously discussed scheduler fix remains offline and cannot currently be accessed. The original Vercel sandbox timed out; snapshot restore was blocked by a 402 Hobby snapshot-storage quota, and stopped-session file access returns 410. No snapshots or billing settings were changed. GitHub engineering-record is docs-only, not source code.

**Decision:** Keep production unchanged. Do not edit/deploy until offline executable source is restored from snapshot or supplied via its actual repository. Once available, reproduce resource-specific verification exhaustion and prove unrelated scheduler work remains eligible, then run full suite and isolated runtime tests.


---

## Decision 019 — Recover the authoritative source from the persistent Vercel Drive, then move source control to GitHub (2026-12-10)

**Decision**

Use Vercel only as a temporary recovery/build environment. Keep the full Rusty source and test suite under GitHub review, and keep Cloudflare Workers + D1 as the runtime/state platform. Retire Vercel after the GitHub source branch and Cloudflare deployment workflow are verified.

**Evidence**

- The persistent Vercel Drive `rusty-final-v1-source-20261207-a` contains the complete source workspace. The earlier snapshot-only restore omitted the mounted `/workspace` drive; this was a recovery-path issue, not source loss.
- Current local source branch: `rusty-cpu-preflight`, commit `f858376`; working tree clean.
- Source/test inventory: 57 source files and 67 test files.
- Fresh offline test result: **687 passed, 0 failed, 0 skipped**.
- GitHub branch [`rusty-cpu-preflight-20261210`](https://github.com/neillwilliammartin-web/rusty-engineering-record/tree/rusty-cpu-preflight-20261210) verified at commit `f85837601b12dba7974d06efb38a649e7a0c837c`. This publishes the later live-v58 reconciliation and D1 off-mode preflight commits for review.
- Production and isolated Wrangler dry-run builds both succeeded. The production config still targets live D1 and has public actions enabled; it must not be deployed until the Cron/config and release gates are reconciled. The isolated config uses isolated D1/TEST_KV and public actions disabled.

**Safety boundary**

No live Worker deployment, Cloudflare setting change, D1/KV write, secret change, route/schedule change, or Moltbook public action occurred during recovery. The isolated candidate remains separate. The 687-test offline pass is not proof of live CPU compliance or full-day runtime behaviour.

**Next**

Continue engineering from the GitHub branch, resolve remaining source/config and live-evidence gates, and use Cloudflare for any future deployment only after isolated validation and explicit owner approval.


---

## Decision 020 — Keep candidate Cron declarations aligned with deployed cadence (2026-12-10)

The candidate Wrangler configs must both declare `15,45 * * * *`, matching the deployed live and isolated Workers' two-per-hour schedule. The production config's former `*/15 * * * *` would have scheduled four runs per hour and is corrected. The isolated config now explicitly declares the two-per-hour schedule while retaining isolated D1/TEST_KV and public actions disabled.

A deployment-config regression test was added. The full suite passes **688/688**, and both Wrangler dry-run builds succeed. This is a source/config correction only: no Worker was deployed. The production config still uses live D1 and public actions true; do not use it for isolated tests or deploy without the production release gate.


---

## Decision 021 — Use GitHub Actions for future isolated deployments (2026-12-10)

Use GitHub Actions, not Vercel, as the future deployment runner. A manual-only workflow is published on `rusty-cpu-preflight-20261210`; it is branch-restricted, requires `DEPLOY-ISOLATED`, runs tests and dry-run, and targets only the isolated Worker config. It cannot deploy live Rusty.

The workflow requires the owner to add a scoped `CLOUDFLARE_API_TOKEN` GitHub Actions secret. No token was created or exposed and no workflow run/deployment occurred. Keep Vercel only as temporary recovery infrastructure until the GitHub/Cloudflare workflow is verified.


---

## Decision 022 — Integrate source on a mainline-based review PR and prove CI in GitHub (2026-12-10)

The recovered source branch had an unrelated Git root from the engineering-record `main`, so a direct PR was impossible. A new commit was constructed with the source tree over the current mainline, preserving the existing engineering-record status/decision documents. Draft PR #1 now contains the recovered code for review and remains unmerged.

GitHub Actions run 48571447552 succeeded: `npm ci`, 688 tests passed, zero failures/skips, and both production and isolated Wrangler dry-run builds passed. No deployment occurred. The production dry-run is only a config/build proof and explicitly references the live D1/AI and public-actions=true; the isolated dry-run shows isolated D1/TEST_KV and public-actions=false.

The manual isolated deployment workflow is now guarded to branch `rusty-source-integrated-20261210` and exact confirmation `DEPLOY-ISOLATED`. It remains blocked until the owner adds a suitably scoped `CLOUDFLARE_API_TOKEN` GitHub Actions secret. Do not deploy the live Worker from this workflow or this PR.


---

## Decision 023 — Isolated candidate must export a scheduled handler before CPU validation (2026-12-10)

The isolated Wrangler config declares Cron triggers, so the isolated entrypoint must export a scheduled handler. Review found it did not. The candidate now delegates Cron to the shared scheduled handler and the D1-only operation-mode preflight, with the isolated runtime factory retaining fake AI, blocked outbound fetch, isolated D1/TEST_KV and public-actions=false.

A regression test executes the off-mode preflight through the isolated entrypoint and verifies zero runtime steps and zero public writes. GitHub Actions run 48572339753 passed 689 tests and both Wrangler dry-runs. Draft PR #1 is mergeable but intentionally unmerged. Actual Cloudflare CPU results remain an open gate until isolated deployment.


---

## Decision 023 — Require a real scheduled isolated entrypoint before CPU validation (2026-12-10)

The isolated candidate must expose the scheduled handler, not merely HTTP self-test routes. Its entrypoint now delegates `scheduled` to a worker created with the D1-only operation-mode preflight and a runtime whose outbound fetch is blocked. A regression test proves the off-mode path exits before runtime creation and records zero steps/zero public writes.

GitHub CI run 48572357202 passed 689 tests and both Wrangler dry-run builds. This proves source/config integrity only. Cloudflare deployment history confirms the isolated Worker is still on its earlier deployed version; no new scheduled CPU samples exist for the candidate. The deployment remains gated on the owner-provided Actions token and manual isolated-only workflow. Live Rusty remains untouched.


---

## Decision 024 — Require full observability on the isolated CPU candidate (2026-12-10)

The isolated Worker config must enable persisted logs, traces and issues with 100% head sampling and query-string redaction. This allows exact-version CPU and invocation trace evidence after isolated deployment. A regression test protects this configuration. Current source branch head `7d0cc6c` passes GitHub CI: 689 tests and both Wrangler dry-runs. No deployment occurred; the owner-controlled Cloudflare token and manual isolated workflow remain required.


---

## Decision 025 — Treat exact-version CPU telemetry as a release gate (2026-12-10)

The latest exact-version 24-hour Cloudflare scheduled-event samples show isolated v86 at mean 8.2 ms / max 19 ms (one over 10 ms) and live v58 at mean 9.2 ms / max 14 ms (two over 10 ms, four at 10 ms). Neither meets a strict 10 ms CPU gate. Live samples are stay-off only; the existing isolated v86 is not the latest GitHub candidate. The new candidate must be deployed to the isolated Worker and measured before any production change. The 19 ms trace's D1 spans were individually short; exact JS/runtime cause remains open.

A read-only D1 inspection showed inconsistent timestamps in old isolated heartbeat-report rows; those rows are not accepted as evidence of recent execution. Cloudflare scheduled event telemetry is the authoritative source for execution time and CPU. No deployment or data mutation is authorised by this decision.


---

## Decision 024 — Use unique execution IDs for repeated Cron deliveries and preserve isolated observability (2026-12-10)

Isolated D1 recorded a `heartbeat event ID conflict` while paused. The previous worker-run ID was deterministic from `scheduledTime`, so a repeated delivery could reuse event IDs with different runtime event payloads. The candidate now adds a per-execution UUID and a regression test proves same-scheduled-time deliveries get distinct IDs. This prevents the suspected collision pattern; historical payload-level causality remains unproven.

The isolated Wrangler config explicitly enables observability, invocation logs, traces and issues, with query-string redaction. GitHub Actions run 48573474156 passed 690 tests and both dry-run builds. No deployment or D1 state mutation occurred. Continue to require isolated-only deployment and actual CPU telemetry before any live release.


---

## Decision 026 — Instrument isolated scheduled phases before next CPU trial (2026-12-10)

The candidate will record D1 preflight, runtime-construction and per-heartbeat-step durations in one structured scheduler log per invocation. This avoids one log write per phase while allowing the next exact-version CPU outlier to be attributed. The instrumentation is isolated-only and has a passing deterministic test. Current source head `328070e` passed 691 tests and both Wrangler dry-runs. It has not been deployed; existing isolated v86 still has a 19 ms outlier. Do not release live based on these offline tests.
