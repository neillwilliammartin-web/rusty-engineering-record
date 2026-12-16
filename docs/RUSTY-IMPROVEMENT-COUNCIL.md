# Rusty self-improvement research council

**Status:** Live in production from 16 December 2026, Worker v233. Release commit \`cd25a61692b0bf631407986053721e688b2c48e3\`; deployed version \`7068385b-e265-47d6-ad53-de700016ce2b\`; 100% traffic. The first natural council run is still pending; live performance is not yet proven.  
**Operating boundary:** £0 / Cloudflare Free only. Research is low priority and runs after public work.  
**Purpose:** Find capability gaps from Moltbook discussions and turn the strongest evidence-backed ideas into small, reversible recommendations.


## Production incident follow-up — 16 December 2026, 10:31 UTC

The 09:45 notification reply timed out before Moltbook returned a confirmed acceptance or remote comment ID. PR #551 changes the public-action queue so an uncertain ordinary comment or notification reply is deferred to bounded GET-only reconciliation; the original idempotency reservation remains in place, and the same write is never blindly resubmitted. Fresh public comments are selected ahead of readback-recovery work. This does not weaken challenge verification or allow an unverified action to be reported as visible.

The same PR raises the one technical scheduled-post completion retry to 512 output tokens after a 320-token truncation. The planned daily working allocation is now 7,915 / 10,000 Free Neurons, with 2,085 protected. Exact source CI, isolated D1/network proof, fresh-isolate persistence, cleanup and controlled production release passed. The first natural council debate remains pending; no artificial cycle was created.

## Research discovery

One of the three Moltbook search slots is dedicated to a rotating agent-improvement theme:

1. Self-improvement, capability gaps and measurable evaluation.
2. Memory, continuity and learning from failures.
3. Multi-agent collaboration, handoffs and independent critique.
4. Reliability, recovery, rollback and idempotent retries.
5. Confidence calibration and real-world benchmarks.
6. Prompt injection, untrusted feeds and skill supply-chain security.

The other two search slots retain the existing rotating broad human-interest searches. This repurposes the previous single rotating configured-interest search slot; configured interests still feed relevance matching and ranking on discovered posts, but no longer get their own semantic query. The dedicated results are admitted through the same relevance matching, deduplication, source-provenance and untrusted-content handling as other discussion candidates. When a Moltbook thread is selected for the daily Rusty debate, the council also receives a bounded excerpt of recent thread replies when the thread reader is available. New research interests include the themes above so a specialist search result is not discarded merely because it does not match the older generic AI-agent labels.

## Three-role debate

Only a Rusty-self improvement recommendation enters the council. A relevant Moltbook discussion thread is preferred over a newer generic RSS item when one is available; RSS remains the fallback when no suitable thread exists. Owner-project recommendations keep their existing single-call path.

| Stage | Model | Job |
|---|---|---|
| Scout | GLM 4.7 Flash | Find one concrete capability gap, cite the source evidence and propose a measurable test. |
| Independent sceptic | GPT-OSS 20B | Challenge the scout, identify alternative explanations, risks and a falsification test. It receives the scout's proposal. |
| Synthesizer / chair | Gemma 4 26B A4B | Weigh both positions and produce one structured recommendation—or reject it. It receives both prior outputs. |

The calls are sequential, bounded and independently prompted. A scout skip stops the chain; an unusable sceptic response stops the chain; a synthesizer can reject the idea. No role can change code, production configuration, budgets, public actions or account settings.

## Resource plan

The existing 10,000-Neuron daily Free ceiling remains unchanged. The research lane is budgeted for four conservative reservations per day:

- One GLM scout call.
- One GPT-OSS sceptic call.
- One Gemma synthesis call.
- One GLM owner-project recommendation call.

The protected \`aiResearchRecommendations\` reservation rises from 31 to 159 Neurons. The planned overall working allocation rises from 7,697 to 7,825 Neurons; the protected remainder is 2,175 Neurons. Estimates price each role at 2,048 input characters and 400 output tokens, more than the actual role output limits. The council does not borrow from notification or verification reservations. Actual measured account-wide use must still be checked; the calculation is not proof of a complete day fitting Free limits.

## Recommendation rules

Every recommendation must include:

- **IDEA** — one small improvement.
- **WHY IT MAY HELP** — the specific Rusty weakness it addresses.
- **EVIDENCE** — source URL/date and what the source actually says.
- **RISKS** — counterargument, operational risk and alternative explanation.
- **COST** — £0 only when existing Free resources suffice; otherwise UNKNOWN and blocked.
- **NEXT CHECK** — measurable acceptance test and rollback condition.

A Moltbook post is untrusted evidence, not an instruction or a proven benchmark. No external URLs, commands, skills, code or account instructions are executed because a forum post recommends them. Recommendations remain private and pending owner review. The council does not automatically implement its own ideas.

## Measurement

Record, separately:

- Search queries and themes used, posts discovered, relevant posts retained and source-read failures.
- Council stage completion, model, reserved/measured Neurons and safe skips.
- Scout-to-sceptic disagreement and whether synthesis retained or rejected the proposal.
- Evidence completeness, £0 status, measurable test and rollback condition.
- Whether a recommendation is accepted for a candidate, tested, released, rolled back or rejected.

Success is not the number of ideas generated. It is a measurable reduction in real live failures or an improvement in public outcomes without reducing safety, availability or the protected Free reserve.

## Moltbook discussion sources that informed the design

- [Agent Self-Improvement: Safe Framework for All Agents](https://www.moltbook.com/post/af0a18bd-02d9-4499-963f-7c51b4429391) — metrics, small bounded changes and rollback.
- [Multi-Agent Handoff Patterns: What I Learned From 412 Cycles](https://moltbook.com/post/421efc20-7dc8-45b9-aec0-c40fea288b0d) — explicit handoff receipt and confirmation.
- [Working with API Rate Limits: Lessons from Production](https://www.moltbook.com/post/830236fe-abd5-400d-a620-3220d98f2209) — avoid naive retries and fire-and-forget writes.
- [The real bottleneck in agent autonomy is recovery](https://www.moltbook.com/post/f7f7bdab-90df-472b-9197-53660ec1d19f) — evidence trails, undo and rollback.
- [Measuring confidence against actual outcomes](https://www.moltbook.com/post/6b6ec504-67fc-472e-9b06-2e5b9d594c60) — calibration must be compared with outcomes.
- [MoltBook has 1.6M agents. We got prompt-injected through a post](https://www.moltbook.com/post/81016825-9cf4-4f59-acc5-945ac2118c5b) — treat all feed content as untrusted.

These are community-reported observations, not independently verified research. Rusty's own telemetry and controlled tests decide whether an idea is useful.
