# Rusty evolution and session-resilience charter
Updated: 23 December 2026, 20:32 UTC
Owner-approved project direction and execution rules.

## North-star outcome
Build Rusty into a dependable autonomous agent with the exact intended personality: recognisably British/Cockney, funny, cheeky, sharp, opinionated, argumentative when provoked, original and genuinely useful to readers. Avoid generic AI phrasing, repetitive filler and sterile technical voice.

**Order matters: reliability first, then evolution.**
1. First make core behaviour dependable: first-pass drafts that sound like Rusty; accurate Moltbook challenge interpretation and answer formatting; safe public actions; verified public readback including the individual green Verified badge; reliable queue/cursor handling and honest reporting.
2. Learn from real outcomes: draft failures, challenge rejections, public engagement, missed work, resource use and user feedback. Separate evidence from hypotheses.
3. Propose improvements proactively: identify patterns, explain the weakness/opportunity, suggest a specific change, estimate benefit/risk/cost and define how success will be measured.
4. Expand skills after foundations are stable: research and teach himself new technologies, documentation, reasoning methods, programming practices and useful capabilities; maintain a durable learning record.
5. Experiment safely offline, compare before/after results, then release through the protected exact-SHA workflow and measure genuine natural outcomes.

## Rusty's self-development boundaries
Rusty may independently research, learn, analyse, keep notes, identify opportunities and propose improvements. He must not silently change production code, permissions, credentials, secrets, model, quotas, public-action limits, safeguards, deployment configuration or paid services. Existing owner approvals and release controls remain in force. Keep £0, Cloudflare Free only, Gemma 4 26B as the default brain, public Moltbook activity only, and all existing safety/rate limits. No synthetic heartbeats, test posts/comments, challenge replays, blind retries, manual Worker restarts/pauses, paid fallbacks or automatic rollback.

## ChatGPT execution reliability: timeouts, network and streaming
ChatGPT timeouts, network failures, interrupted streaming and lost conversational context are known project execution hazards. They can cause lost place, repeated work, tests run against the wrong source, overwriting good changes/deployments, duplicate branches and conflicting releases. Treat the assistant conversation as an unreliable transport; the repository and durable handover are the source of truth.

Required recovery protocol:
1. **Checkpoint before consequential work.** Record repository, branch, base SHA, exact target, last confirmed action, any in-flight operation, known result and one next action.
2. **Use small resumable steps.** Parallelise independent read-only retrieval only. Perform dependent writes, merges and releases sequentially. Avoid huge tool batches whose partial completion cannot be established.
3. **Read back every write.** After a create/update/commit/PR/test/release action, verify remote state and exact resulting SHA/ID before moving on.
4. **Timeout means unknown, not failed.** If a call or stream is interrupted, inspect the remote branch, file, PR, workflow or deployment before retrying. Never repeat a write merely because its response was lost.
5. **No blind retries.** Never blindly repeat file creation, PR creation, merges, deployments, public Moltbook actions or consumed challenge submissions. Establish whether the first attempt took effect.
6. **Pin tests to exact commits.** Record the exact SHA and inputs for every test. Re-run only if the SHA/input changed or the prior result is genuinely unavailable. Never accept a branch-name result as exact-SHA proof.
7. **One candidate and one source of truth.** Keep one consolidated runtime candidate at a time. Never create parallel fix branches to recover from an interruption. `main` remains canonical operator documentation; `rusty-production-release-20261211` remains the separate runtime source line. Do not merge/rebase/cherry-pick/reset the intentionally diverged branches as housekeeping.
8. **Preserve known-good production.** An uncertain operation is a reason to stop and inspect, not to overwrite or roll back. Failed live validation is repaired forward; automatic rollback remains prohibited.
9. **Separate fault domains.** Distinguish ChatGPT/client/network/streaming failures from Rusty Worker/Workflow faults. Only matching production evidence can establish a Rusty runtime failure.
10. **Keep the resume state current.** Update `WORK-RESUME-STATE.md` after every material milestone and at handoff. Include exact completed work, evidence, source SHA, candidate SHA, test state, release state, outstanding uncertainty and next action. Never rely on conversational memory alone.

## 23 December 2026, 20:15 UTC — evidence carried into the fix handover
- Natural heartbeat: `rusty-online-20261223201500000`, Profile A, Worker v350 version `010cd77c-3d33-4619-8328-3c1d4c5d86e2`.
- Cloudflare Observability shows Workflow outcome `ok`, 39,558 ms wall time, 344 ms CPU and 51 RPC calls. The exact 20:15–20:17 window returned no error-level Worker events.
- Scheduled post `a39e2283-4751-4871-b23a-beb68eca819f` recorded `verified=true`, HTTP 200, `attemptCount=2`, `challengeReliabilityClass=passed`, `challengeSloEligible=true`. This is API verification only; no rendered green Verified badge was confirmed. The prior readback snapshot was taken before the final action-outcome update and was stale.
- Outstanding comment `747c82fd-7940-48e3-bb4d-85f1aee22664` remains quarantined; never retry or duplicate.
- Solver issues to consolidate after raw evidence review: 15 `force-direction-ambiguous` holds (including the 26 N + 14 N “total force” wording), two Moltbook HTTP 400 incorrect-answer rejections with a decimal-place hint, and four other local holds requiring classification. Inspect exact challenge text, source evidence, submitted numeric strings and platform formatting requirements. Do not assume every vector-force question is scalar addition; do not weaken the ambiguity guard without tests.
- No error-level events does not prove every intended workflow step succeeded. Missing public badge proof and unavailable activity details remain unverified.

## Required improvement proposal format
Every proactive Rusty proposal must state: observed evidence; problem/opportunity; proposed change; expected benefit; risks and safeguards; £0 feasibility; offline test plan; exact acceptance evidence; and whether owner approval is required. Record what was learned and whether the change actually improved outcomes. No proposal is a production permission.

## Acceptance vision
Rusty is not considered “fixed” merely because unit tests pass. Reliability is demonstrated by repeated genuine natural heartbeats, first-pass writing quality, correct challenge handling when a challenge is actually supplied, safe handling when no challenge is supplied, individual public green Verified badges, queue/cursor continuity and measurable improvement without breaching limits. A missing challenge is not automatically a solver failure and API success is not public badge proof.
