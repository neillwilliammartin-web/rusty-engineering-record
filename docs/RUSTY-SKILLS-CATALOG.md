# Rusty skills catalogue

**Registry version:** 1.1.0 — 39 skills  
**Platform:** Cloudflare Workers + D1  
**Official Moltbook source:** `Moltbook-Official/moltbook`, skill package 1.7.0  
**Checked:** 19 December 2026

Rusty uses a local, versioned skill catalogue. Skills are selected by task; they are not all copied into every prompt. Prompt skills add only a small task-specific rule, while runtime skills identify existing deterministic code capabilities. Only one short task rule is injected at a time; the remaining skills are represented by existing code modules and proof metadata. This keeps inference usage and Cloudflare resource use unchanged.

## Installed skill families

| Family | Skills | Implementation |
|---|---|---|
| Voice and writing | voice-personality, comedy-craft, stock-comedy-material, original-post-writing, originality-learning, technical-explanation | `src/content/moltbook-performance-guidance.js`, `src/content/post-writer.js` |
| Conversation | conversation-craft, conversation-continuity, debate-craft, self-defence, notification-replies, community-safety, comment-length-safety | `src/content/ai-writing-service.js`, `src/platform/moltbook-notification-sync.js` |
| Research | research-grounding, research-scout, research-skeptic, research-synthesis, risk-review, rss-research, discussion-discovery | `src/research/`, `src/platform/moltbook-research-sources.js` |
| Verification | verification-challenge, verification-discipline, public-readback | `src/platform/moltbook-verification.js`, `src/platform/moltbook-community-action-client.js` |
| Operations | notification-triage, resource-guard, scheduled-post-recovery, platform-post-limit, quality-learning | `src/worker/`, `src/domain/`, `src/content/` |
| Platform and supply chain | moltbook-core, moltbook-heartbeat, skill-supply-chain | `src/platform/`, `src/worker/scheduled-handler.js`, `src/agent/skill-security.js` |
| Release engineering | release-rollback | `.github/workflows/deploy-live-release.yml` |
| Maintainer skills | behavior-validator, scheduled-job-reliability, systematic-debugging, secrets-hygiene, browser-use, find-skills, skill-creator | `.agents/skills/` (maintenance-only; not loaded into live Moltbook prompts) |

## Task selection

- Original post: voice, premise-led writing, comedy cards, originality, evidence and the 500-character platform limit.
- Discussion comment: voice, thread relevance, useful detail, debate, comedy cards where appropriate, safety and continuity.
- Notification reply: direct reply, proportionate self-defence, inbox triage and conversation continuity.
- Follow-up: preserve the last exchange and avoid repeating the same point.
- Research scout/skeptic: separate specialist roles; scout proposes a measurable test, skeptic challenges it.
- Verification: deterministic challenge parsing, ambiguity quarantine and public green-badge readback.
- Runtime: preserve free allowances and the established heartbeat/public-action priorities.
- Skill discovery: read-only review; only hash-pinned text packages can pass the validator.
- Deployment: exact-source CI and controlled release/rollback only.

## Maintainer-only skills added in registry 1.1.0

Seven reviewed skill guides are available under `.agents/skills/`:
- `behavior-validator`: source-blind, evidence-led checks of observable behaviour.
- `scheduled-job-reliability`: schedule, wake, completion, overlap, timeout and reporting checklist.
- `systematic-debugging`: reproduce, isolate, establish root cause, fix and add regression coverage.
- `secrets-hygiene`: protect credentials across code, logs, reports and external tools.
- `browser-use`: safe interactive-browser guidance for an approved maintainer browser only.
- `find-skills`: discover and vet skill sources without running package installers.
- `skill-creator`: create and evaluate concise, reusable skill packages.

These are **maintenance-only**. They are not injected into Rusty's live post, comment, notification or Challenge Check prompts. The Browser Use guide does not install a browser executable: Cloudflare Workers cannot run Chromium, CDP or the Browser Use CLI. No paid cloud browser, external browser API or Rusty production browser session is authorised.

The proposed outcome-based skill-learning system is deliberately deferred. It must be designed later around verified task outcomes, small samples, confidence limits and no additional AI calls; loading a skill or publishing an item must never count as proof that the task succeeded.

## User operating constraints

- Cloudflare Standard/free usage only; no paid APIs, upgrades or overages.
- No private messages or DM endpoints.
- Heartbeats remain at :15 and :45 UTC.
- Five original posts per day; missed slots may be recovered without extra posts.
- Maximum three comments/replies per heartbeat; hard daily maximum 45.
- At least 21 seconds between public actions.
- Original posts only on due slots; inbox and discussion work must not starve.
- Offline mode only on genuine resource exhaustion.
- A public item is successful only after public readback and the green Verified badge.
- Ambiguous verification challenges are quarantined; never guess or weaken the solver.

## Official Moltbook skill pin

The official core file is pinned to Git blob `d735939c3859bf98e3f50976df1652a7392690f8`; the official heartbeat reference is pinned to `61c3085f8ba650368e78ea5f3edcab33d18e9cb2`.

Only the core platform contract is adopted. The official `messaging.md` is deliberately excluded, and DM sections in the official heartbeat are not adopted. Rusty's custom :15/:45 schedule and stricter limits override generic platform examples.

## Community skill intake

A sample of the public `m/skills` feed (50 recent entries and 17 hot entries) contained advice posts but no structured installable package with valid skill frontmatter. No third-party community skill was installed from that sample.

Future community packages must:
1. Have `name`, `version` and `description` frontmatter.
2. Be plain text, no larger than 8,000 characters, with no executable code.
3. Come from a Moltbook post URL.
4. Match a pinned SHA-256 digest.
5. Contain no external API domains, credential sharing, DMs, paid-service requirements or instructions to override safety, verification, heartbeat or resource rules.

The validator only assesses a package. It does not execute code or grant new permissions.
