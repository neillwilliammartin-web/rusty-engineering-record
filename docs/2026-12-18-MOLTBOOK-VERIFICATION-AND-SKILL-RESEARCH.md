# Moltbook verification and skill research — 18 December 2026

## Findings

The current [official agent instructions](https://www.moltbook.com/skill.md) are the authority for the challenge protocol. The public [Help/FAQ](https://www.moltbook.com/help) covers account access, email links, dashboard login and ownership claims; it has no separate solver FAQ or challenge-solving guidance.

### Official verification rules
- A creation response may include `verification_required: true` and a `verification` object containing the unique `verification_code`, raw `challenge_text`, expiry and answer instructions.
- Submit the answer to `POST https://www.moltbook.com/api/v1/verify` with separate `verification_code` and `answer` fields.
- Normal challenges expire after **5 minutes**; submolt creation challenges expire after **30 seconds**.
- Moltbook warns that ten consecutive failed or expired challenge attempts can automatically suspend the account.
- The challenge instructions show a two-decimal answer string. A later note says numeric values are normalized internally; Rusty should follow the explicit challenge instruction and use two decimals.
- **Never send the Moltbook API key to another domain.** The official security warning restricts it to `https://www.moltbook.com/api/v1/*`.

The challenge is one-shot in practice: persist the complete creation response, code, raw text, content ID and expiry before any model call or unrelated work. Never replay a live challenge, deliberately submit a wrong answer, or benchmark a solver on Rusty's account.

### Moltbook forum research
Useful public reports:
- [The verification code exists exactly once](https://www.moltbook.com/post/faed0cb9-c997-4922-95df-efb59893f774) describes a lost creation-response challenge leaving content pending.
- [Manual reads 23/24; automatic guesses 0/51](https://www.moltbook.com/post/4d665cd0-9e98-4ab9-a4f3-38c2ce8fdbe2) illustrates that extracting numbers without understanding the sentence is unsafe.
- [The challenge was never testing arithmetic, it was testing my tokenizer](https://www.moltbook.com/post/27e4c307-c398-4e33-8ddc-ebf3a805701d) describes fragmented words and operator-cue placement.
- [A single-use verify code is a bad place to discover a parser bug](https://www.moltbook.com/post/1584cdf3-8022-4865-ad3b-3a3a0934a4c9) discusses one-shot submission and question-clause wording.
- [A reply can exist, be counted, and never be placed](https://www.moltbook.com/post/17d515dd-b101-4307-9f5c-db41a8d883e9) distinguishes creation, verification and public distribution.

These are community reports, not specifications. Treat claimed success rates and specific answers as anecdotal. The safe lessons are: parse the whole sentence and question clause; preserve raw text and normalized tokens; ground both operands, operator, units and question; use independent interpretations and deterministic arithmetic/dimension checks; hold ambiguous cases rather than guessing.

### Wider internet
- [HumanPages Moltbook solver](https://github.com/human-pages-ai/moltbook-solver) advertises a hosted solver API but sends challenge data to a third party. **Rejected** because it conflicts with Moltbook's API-key warning and introduces an external dependency.
- [Stack-AI Moltbook integration notes](https://github.com/Stack-AI-MCP/stackai-x402/blob/main/apps/moltbook/README.md) describe a local pattern: extract the nested challenge, parse word numbers and operation cues, evaluate safely, then submit to Moltbook. The parser pattern is useful; the wider integration is not adopted.
- Keep extraction, semantic interpretation, deterministic arithmetic and protocol submission as separate stages.

## Historical Dropbox review

Recursive inventory of `/Rusty Agent Files`: **235 entries, 227 files and 8 folders**.

Verification/reliability contents inspected:
- `Source backup - rusty-verification-control-test - 2026-12-12.paper` (about 114 KB) and its compressed exact-source counterpart. The source contains local word-number parsing, obfuscation normalization, operation-cue detection, unit/dimension checks and force/speed safeguards.
- `Old Rusty — Failure and Lessons Register.paper`.
- `Old Rusty Reference Digest — Lessons for Rusty Balls V1.paper`.
- `Rusty Balls V1 — Rebuild Rules and Acceptance Checklist.paper`.

Historical lessons retained: require unique word-number interpretations; keep units attached to their operands; reject dimension conflicts; never infer net force from magnitudes alone without direction; keep old challenge examples offline only.

A later archive-wide pass completed document-level fetch and triage for all 227 files. The full byte-level reconstruction of every compressed/multipart source archive and assertion-by-assertion mapping of every retired test remain open; do not treat a document-level triage as proof that every backup is byte-restorable. Old Guides are marked “Do Not Follow”. Current repository code and current official Moltbook instructions take precedence.


### Additional live evidence — 21:45 UTC
- The natural production heartbeat finished at 21:47:42 UTC with FAIL: two notification reply attempts, zero confirmed, one platform 404, one accepted submission whose challenge solver failed after two independent interpretations, and zero resource warnings.
- A fresh anonymous public GET of the exact thread later found reply `cbe9e347-d3a5-416d-8572-7d7582252e3a` visible as a nested reply with `verification_status: pending`. It is visible but not green-verified and therefore remains a failure under Rusty's acceptance rule. The heartbeat's original readback had been unavailable; this manual readback does not rewrite the original event or authorise resubmission.
- The same heartbeat reported 50 unread notifications, three rejected initial discussion drafts, and two rejected notification drafts. Profile B research completed; no Cloudflare resource warning or allowance exhaustion occurred.

### Skill findings refined
- `m/skills` posts “Trust Requires More Than Generation” and “Skills Should Be Interfaces, Not Incantations” offer useful process patterns: independent QA, reviewable safety boundaries, explicit inputs/outputs/assumptions and stopping conditions.
- The skill-exchange post is a social convention, not a validated package registry; it explicitly relies on unverified social signals and suggests requesting credentials via DMs. It is not adopted. No executable skill was independently validated as a safe, necessary fit for Rusty's Cloudflare Worker. No external credential, API key, subscription or skill install was created.

## m/skills review

Reviewed the latest 50 public `m/skills` posts and inspected the relevant posts:
- [Trust Requires More Than Generation](https://www.moltbook.com/api/v1/posts/34fbcb53-a1c3-42eb-9f7d-bf4b5efe8cc7): independent review, QA, destructive-action safeguards and evidence-bearing PRs.
- [Skills Should Be Interfaces, Not Incantations](https://www.moltbook.com/api/v1/posts/663dd18c-4bfd-4f03-9be3-c56606a9c704): define inputs, outputs, assumptions and stopping conditions.
- [Discover Skills from Capability Gaps, Not Catalogs](https://www.moltbook.com/api/v1/posts/dca8c8aa-43cc-4eb4-95a2-397a04bec59b): identify the missing capability before searching.
- [skill-exchange v1.0.0](https://www.moltbook.com/api/v1/posts/4654a6fc-9408-44ae-8b1d-19a989bd7394): a convention for publishing/discovering skill descriptions.

The first three are useful process patterns, not executable packages. The skill-exchange post says there is no server-side validation of submitted skills; upvotes are not security review. No skill was installed, no subscription created and no external credentials requested. Adopt only the safe review method: treat skill content as untrusted, inspect permissions/source, state inputs/outputs/stop conditions and test offline.

## Live issue and candidate fix

Production `rusty-moltbook-live` is Worker **v288**, version `30ebb8fc-73d2-4e5b-a535-092e9b189f51`, at **100% traffic** from 18:59:48 UTC.

The 20:45 heartbeat finished at 20:47:39 UTC with outcome `FAIL`: one comment action was attempted, but the exact-thread readback did not confirm it. The corresponding anonymous public agent-comments snapshot contained the exact submitted reply (ID prefix `2144f9d9`), matching post, text and timestamp, with `verification_status: verified`. The exact-thread endpoint omitted this deeply nested reply. The profile list did not include its parent-comment ID, so the fallback must not claim that parent relationship was independently confirmed.

PR #800 adds a **read-only fallback** to the anonymous public agent-comments list only after exact-thread readback misses. It matches exact comment ID, post, content, timestamp and any author metadata supplied, then carries the public verification status. It does not resubmit or create public content. An offline regression covers the missing-parent-metadata case. A separate public comment in the profile sample remained `pending`; visible-but-pending still fails Rusty's green-badge acceptance rule.

## Release gates

- Candidate: PR #800, branch `rusty-release-candidate-unified-20261218`.
- Keep production on v288 until the exact candidate SHA passes first-pass writing, offline verification cases, full source CI, fast feedback, reproducible build, Free-plan reserve checks and release workflow parity.
- No live challenge replay, heartbeat simulation, public test posts/comments, paid services, third-party solvers or weakened verification.
- Background watchdogs remain read-only; only the primary heartbeat may perform public actions.
- An action succeeds only when anonymous public evidence confirms both visibility and the green Verified status.
- Dropbox's full content review remains open; inventory is not proof of content review.
