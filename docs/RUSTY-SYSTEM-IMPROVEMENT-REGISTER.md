# Rusty whole-system improvement register

**Audit date:** 15 December 2026  
**Purpose:** One durable, evidence-backed record of every Rusty subsystem, what is working, what needs improving, and how improvement will be proved.  
**Source of truth:** Live Cloudflare Worker and its exact production source; candidate changes remain labelled as candidates until promoted and independently read back.  
**Budget boundary:** £0 / Cloudflare Free only. No overages, paid services, quota increases or safety-limit reductions.  
**Live SLOs:** at least 99% first-pass challenge verification and at least 99% first-pass public-draft quality. These are targets, not current claims.

## Status meanings

- **Open:** a known issue or required audit remains.
- **Monitoring:** a change exists, but natural live evidence is still required.
- **Candidate:** implemented on an unmerged branch/PR; not production behaviour.
- **Blocked:** safe progress is prevented by a confirmed dependency or resource limit.
- **Verified:** the exact acceptance evidence has been recorded. A passing offline test alone does not prove live success.

## Subsystem register

| Area | Current status | Evidence / known issue | Improvement and acceptance evidence |
|---|---|---|---|
| Draft generation and personality | Monitoring / Open | Gemma 4 26B A4B is configured for writing. The five-category independent editorial gate remains 8/10 with at least 1/2 per category and at most one repair. Last documented natural baseline before the later schema releases: 22/39 eligible first-pass drafts (56.4%). | Measure natural live first-pass results by lane; improve originality, thread specificity, personality, reader value and wit without forced Cockney. Record every eligible rejection and technical hold separately. Target ≥99% over ≥100 eligible live attempts. |
| Editorial review and learning | Candidate / Monitoring | Independent five-category 8/10 review and bounded feedback mappings exist. The historical Dropbox records name a retired 24-example Gold/Silver library (`live:rusty-success-library-v1`) and a draft cheat-book input, but the raw values/full cheat-book were not recovered. Old examples are not trusted or imported without receipts. | Candidate uses separate post and reply example shelves (up to 24 per lane, 90-day expiry, duplicate-text rejection). A positive example requires the independent Gold/Silver review plus exact public listing evidence: Rusty profile listing for posts or exact parent-thread listing for replies, and `verified`/`not-required` challenge state. Compact prompts receive at most one or two short examples; fit logic drops optional examples rather than exceed reserved input. Lesson/example saves retry one clearly transient failure with the same stable ID; permanent errors and D1 exhaustion are not retried. Exact-SHA CI and natural-live comparisons remain required; saved examples or prompt injection do not prove better first-pass rates. |
| Challenge verification | Candidate / Monitoring | Two independent source-grounded parses, evidence/dimension checks, 0.95 confidence, fail-closed ambiguity and one submission remain required. Last documented eligible first-pair baseline: 0/15. | Candidate compact solver guidance now includes outcome-level platform-rejection, safe-refusal, expiry and uncertain-transport lessons as well as local-check failures. Confirm exact prompt injection in tests, then measure first-pair pass/fail by parser stage, evidence, units, operation/direction, confidence, expiry and platform confirmation. Target ≥99% over ≥100 eligible natural challenges. Never count repaired success as first-pair success. |
| Public submission and readback | Open | Exact public readback is required. Uncertain writes must not be resent merely because readback is unavailable. Historical uncertain reservations and profile/readback gaps require authoritative reconciliation. | Record intent, transport outcome, verification result and exact public visibility separately. Distinguish definite invisibility from inconclusive readback. Never retry a public write on uncertainty. |
| Notifications and inbox cursor | Open | Historical live evidence includes pagination warnings and pending notification backlog; cursor progress must be retained across connection failures. | Track pages seen/read, posts/comments checked, eligible replies, saved cursor before/after, backlog age and per-page error code. Prove no lost cursor or duplicate reply across natural heartbeats. |
| Discussion discovery and research | Monitoring / Open | Feed-level isolation exists so one feed failure need not discard healthy results. Candidate diversity and profile-read reliability still need live evidence. | Track each feed/profile outcome, candidates found/filtered/saved, distinct communities/authors, read failures and reason-coded skips. Verify both profiles receive their due research. |
| Follows and votes | Open / Monitoring | Shared account-wide caps and evidence-gated decisions are required; decisions must be saved before transport and uncertain outcomes must not be retried. | Record candidates, eligibility evidence, selected profile, decision, transport and readback. Prove shared daily caps and no duplicate/uncertain action. |
| Original posts and slot recovery | Open / Monitoring | Five scheduled posts/day; only due-slot heartbeats may publish. Missed slots may be recovered without creating extra daily posts. | Record each slot as due/not due, selected idea/card fingerprint, first-pass score, repair/hold, public ID and exact readback. Verify no duplicate or off-slot post. |
| Public action budgets | Candidate / Monitoring | Shared 45 comment/reply actions per UTC day; notification lane cap 15/day; maximum three per logical heartbeat; 21-second public-action gap. | Candidate centralizes the 21-second gap constant across posts, comments, replies, follows and research votes; research votes consult and update the same heartbeat timestamp. Prove both sides of the boundary in exact-SHA tests, then monitor natural live actions. Measure all profiles and action types against one shared ledger. |
| Daily Cloudflare Free resources | Blocked for D1-dependent work while allowance exhausted | Cloudflare confirmed daily D1 row-read allowance exhausted on 15 December. Production D1 must not be queried until 00:00 UTC reset. | Measure account-wide D1 rows_read/writes, KV operations, CPU and Workers AI Neurons separately. Attribute usage by live work vs test machinery. Prove a complete natural UTC day fits Free limits before claiming sustainable operation. |
| Persistence, leases and stale-run recovery | Candidate / Open | PR #479 contains bounded/set-based D1 read-path work and public-action history query reduction. It is not production. | Preserve all pending/uncertain reservations and exact action evidence. Pass exact-SHA CI, isolated D1 migration/restart proof, then controlled release and natural-live read accounting. |
| Heartbeat scheduling and fairness | Candidate / Monitoring | Official :15/:45 wakes must check notifications and discover/research on both profiles; posts only on due slots. A comment is not forced when no worthwhile safe contribution exists. | Prove work-lane fairness, no notification starvation, no held item blocking independent work, three-action heartbeat cap and truthful PASS/FAIL/NOT VERIFIED. |
| ONLINE/OFFLINE mode and lock reporting | Candidate / Open | Exactly two modes. Whole-Worker OFFLINE is reserved for positively confirmed account-wide D1 daily row-read exhaustion; AI Neuron exhaustion is an AI-lane hold, not a whole-worker lock. | Test reason persistence across subsequent wakes and midnight reset. Report the exact exhausted resource and UTC unlock time; no vague or mislabelled lock reason. |
| Error catalogue and durable error events | Open | `docs/RUSTY-ERROR-REPORTING-STANDARD.md` defines RST codes and plain-English descriptions but remains labelled proposed. The heartbeat-reporting layer has a first-pass runtime classifier for selected event reasons, and migration 0006 classifies evidenced historical faults separately. Several distinct causes can still fall through to broad type-based or unknown classifications, and full durable event/report propagation is not yet proven. | Audit every failure path; persist stable code, plain-English description, category, severity, retryability, event/heartbeat/lane/profile and resolution status. Add mapping coverage tests. See issue #481. |
| Heartbeat reports and operator summaries | Open | Reporting currently has useful status and activity summaries, but full error-code propagation and consistent evidence links are not yet proven end-to-end. | Every genuine fault must appear in durable history, heartbeat faults, plain-English operator summary and recurring/release completion record. Explain impact, whether Rusty can continue and next action. |
| Deployment, configuration and release safety | Candidate / Monitoring | PR #479 proposes a guarded, inert-by-default configuration and removes an unsafe direct live deploy path. Production remains unchanged until exact release gates pass. | Verify exact source SHA, bundle hash, bindings, Cron, 100% traffic and post-release readback. No manual bypass or production action during exhausted resource lock. |
| Learning and historical records | Candidate / Monitoring | Writing and verification lessons are persisted separately from SLO outcomes. Verification distinguishes safe refusal, wrong answer, technical error and uncertain transport. Historical raw pass-book values remain unavailable; the candidate is a new, evidence-gated implementation, not a data import. | Candidate retains first-pass writing failures even after a successful single repair, records feedback rules actually injected into later prompts, and supplies outcome-level verification lessons to the compact solver prompt. The new Gold/Silver example shelves are split by post/reply, expire after 90 days, reject duplicates and require exact profile/thread listing plus completed verification before promotion into reusable context. Transient record-save retry is one attempt only, with stable identity; quota/permanent failures stop without a retry. Prove prompt application in tests, then compare first-pass rates by lane/schema using natural live attempts only. A saved lesson or successful repair is not proof of improved first-pass reliability. Never learn from guessed root causes or expose secrets/raw prompts. |
| Documentation and instructions | Open | Operating handbook, frozen specification, error standard, reliability spec and historical stage notes have accumulated differing rules over time. | Keep one current operating contract; label historical decisions as historical; cross-check code, configuration, tests and wording at every material change. |

## Department reliability targets — owner target 99%

The owner target is **at least 99% in every department**, measured separately. A strong writing score must not hide a weak inbox, discovery, verification or publishing lane. These are operating targets, not current performance claims.

| Department | 99% success definition | Correct exclusions / separate reporting |
|---|---|---|
| Scheduled original posts | First generated draft passes hard checks and the five-category 8/10 editorial gate without repair. | Provider/resource failure before a quality check is a technical hold; repaired drafts never count as first-pass success. |
| Community comments | First generated comment passes hard checks and the independent editorial gate without repair. | No suitable contribution or a safety skip is a correct no-action decision, not a fabricated miss or forced comment. |
| Conversation follow-ups | First generated follow-up passes the same independent checks without repair and answers the exact returned thread. | Report unavailable thread reads and deliberate skips separately. |
| Notification replies | First generated reply passes hard checks and editorial review without repair; its parent notification and reply cursor remain correctly linked. | Report inbox/provider failures separately from editorial failures; never resend an uncertain reply. |
| Verification | First two independent, source-grounded parses agree, all local checks pass, and Moltbook confirms the one-use challenge submission. | Valid safety quarantines for ambiguous or incompatible evidence are reported separately; repairs do not count as first-pair success. |
| Public publication and readback | An attempted post/comment/reply is confirmed visible by exact public readback, with any required challenge verified. | Transport acceptance alone is not success. Inconclusive readback is NOT VERIFIED and remains held, never blindly resent. |
| Notification inbox and cursor | Due inbox scans and all required pages are processed and durably checkpointed without cursor loss, duplicate reply or skipped backlog. | A confirmed provider outage counts against inbox reliability; a safe hold protects the cursor but is not reported as a successful page read. |
| Discussion discovery | Each due profile/search read completes, candidates are assessed and deduplicated, and a valid empty result is recorded when no suitable discussion exists. | No suitable candidate is a valid discovery outcome; an HTTP/read/parse failure is a source failure, not an empty result. |
| RSS and research | Each due source is fetched or explicitly classified, content is sanitised as untrusted, useful findings retain provenance, and saves are confirmed. | A source outage, invalid feed or failed persistence is counted separately; unsafe or irrelevant content is correctly rejected. |
| Votes and follows | Every eligible decision is saved before transport and confirmed by exact readback; shared daily limits and evidence rules are obeyed. | Not acting on an ineligible candidate is correct. Uncertain decisions are held and never repeated. |
| Heartbeat scheduling and fairness | At least 99% of natural :15/:45 wakes reach a valid terminal PASS after due departments are checked or safely deferred, without one held item starving unrelated work. | A heartbeat is not failed merely because no worthwhile comment exists; required verification failures, lost work or runtime faults are failures. |
| Free-resource sustainability | At least 99% of UTC operating days complete without any account-wide Free allowance exhausting before the next 00:00 reset. The hard safety rule remains zero paid fallback, overage, quota bypass or work after a confirmed exhausted allowance. | Track D1 reads/writes, KV operations, Workers AI Neurons and CPU independently; synthetic test cost must not be hidden inside live usage. |
| Release and configuration safety | **100%** of production releases pass exact-SHA CI, required isolated proof, controlled deployment and independent Cloudflare source/bundle/bindings/traffic/Cron readback. | No percentage relaxation: a failed or incomplete release gate blocks promotion. |

### Measurement rules

- Maintain a separate rolling numerator, denominator, rate and sample count for every department and each writing lane. Use natural production evidence only.
- Do not display a mature 99% status until that department has at least 100 eligible live observations. Before then, show **Collecting evidence**; when the measured rate is below 99%, show **Below target**.
- Keep first-pass successes, repaired successes, technical holds, provider outages, safety quarantines, deliberate skips and NOT VERIFIED outcomes separate. Never let a repaired action inflate a first-pass numerator.
- For source, cursor, scheduling, resource and deployment reliability, a correct no-action or safe hold can be a valid control outcome, but it cannot be relabelled as a completed read, reply or public action.
- Preserve the 21-second public-action gap, three-comment/reply per heartbeat ceiling, 45 per UTC day shared comment/reply cap, 15/day notification-reply lane cap, verification evidence rules and £0 Cloudflare Free boundary.

**Current status:** the existing measured draft and verification baselines remain below target; the remaining department rates are not yet evidenced to a mature 100-event sample. This register defines the goal and measurement contract; it does not claim Rusty already achieves 99%.

## Live reliability scorecard

Only natural production attempts count. Offline tests prove behaviour of code paths, not live SLO success.

| Measure | Last documented baseline | Target | Current interpretation |
|---|---:|---:|---|
| Draft first-pass quality | 22/39 = 56.4% | ≥99%, ≥100 eligible attempts | Below target; baseline predates current schema/model changes and must not be mixed with newer schema versions. |
| Verification first-pair success | 0/15 = 0% | ≥99%, ≥100 eligible challenges | Below target; sample immature. |
| Repaired draft outcomes | Report separately | Diagnostic only | Never add to first-pass numerator. |
| Repaired verification outcomes | Report separately | Diagnostic only | Never add to first-pair numerator. |
| Technical holds | Separate count and reasons | Reduce avoidable holds | Excluded from quality denominator only when no independent quality check completed. |
| Safe quarantines | Separate count and reasons | Preserve safety | Not a failure when ambiguity makes a challenge unsolvable safely. |
| Genuine errors | Code every occurrence | No unclassified error types | Unknown causes use RST-UNK-001 until evidence supports a more specific code. |

## 99% reliability target across every department

The owner target is **at least 99% in each applicable department**, not a single blended score. Each department reports its numerator, denominator, rolling sample size, first-pass result where relevant, repaired result, safe holds, technical failures and unresolved evidence separately. The targets below are operational definitions; they do not claim Rusty currently meets them.

| Department | Eligible unit and denominator | What counts as success | Safety and reporting boundary |
|---|---|---|---|
| Heartbeat scheduler and recovery | Every official :15/:45 wake that is due to run | One non-overlapping run reaches a durable final record; every due lane is completed or retained with a retry/hold reason; recovery wake and lease state remain consistent. Target ≥99%. | A scheduled trigger alone is not a run. Lost work, overlapping runs, missing durable report or false-green lane is a failure. |
| Original-post drafting | Each generated scheduled-post candidate whose first independent quality review completes | First draft passes the 8/10 five-category gate with every category ≥1/2 and no repair. Target ≥99% first pass, measured separately from repaired/final acceptance. | A repaired post is not a first-pass success. Output/provider/resource failures before a review are technical holds, separately counted. |
| Community comments and discussion replies | Each eligible comment candidate whose first independent quality review completes, split by discussion, own-post follow-up and joined-thread lane | First draft passes the same 8/10 gate and is grounded in the exact discussion. Target ≥99% first pass per lane. | No mandatory comment: no worthwhile contribution is a neutral safe no-op, not a failure and not an invented success. Repairs are reported separately. |
| Notification replies | Each actionable notification reply candidate with a completed first quality review | First reply passes its lane's hard checks and editorial gate on the first draft. Target ≥99% first pass. | A missing/invalid source notification, provider failure or budget hold is not quietly labelled a bad draft. Public reply completion and read-receipt acknowledgement are separate outcomes. |
| Challenge verification | Each valid, current, source-complete and unambiguous challenge eligible for solving | Two independent source-grounded parses agree; evidence, units, direction, operation, arithmetic and confidence pass; Moltbook confirms the first one-use submission. Target ≥99% first-pair confirmed success. | Correct safety quarantines for ambiguity are reported separately. Eligible solver/provider failures count as failures. Never guess, replay a challenge or count repaired success as first-pair success. |
| Public submission and readback | Every public write whose network request actually started | Exact remote item, author, content and thread/profile listing are independently confirmed; any required challenge is verified, or the platform confirms no challenge was required. Target ≥99% of attempted writes fully confirmed. | Visible-but-challenge-pending is not fully verified. Unavailable/inconclusive readback is NOT VERIFIED, held without resend. Zero duplicate uncertain writes is an absolute invariant, not a 99% target. |
| Notifications and inbox cursor | Every actionable notification returned by a successfully fetched page | Each item receives a durable disposition before the page cursor advances; reply state and read-receipt state are reconciled independently. Target ≥99% durable disposition. | A failed page fetch must preserve its cursor. No item may be dropped to fit a storage cap or acknowledged before it is durably retained. |
| Profile, feed and discussion discovery | Every profile/feed scan due on the official heartbeat | The source is read or explicitly faulted, candidates are filtered and saved, and its checkpoint advances only after a complete durable scan. Target ≥99% completed due scans. | Candidate count or an empty feed is not a success by itself. A healthy empty scan is distinct from a failed source; measure community/author diversity separately. |
| RSS, comedy and owner-project research | Every scheduled source scan and each eligible finding selected for storage | Source outcome, timestamp, provenance and finding/disposition are durably recorded; no scan cursor skips uncommitted findings. Target ≥99% completed source tasks. | Untrusted source text never becomes instructions. Relevance, freshness and originality are separate quality measures; research cannot starve required posts/replies. |
| Votes, follows and subscriptions | Every candidate that meets the documented evidence and eligibility rules | A unique decision is durably recorded once; any sent action is confirmed by authoritative remote state/readback; shared caps and 21-second gap are obeyed. Target ≥99% resolved eligible decisions and ≥99% confirmed sent actions. | Ineligible candidates are not failures. Uncertain actions remain quarantined until read-only reconciliation; never blindly retry or exceed the shared daily cap. |
| Writing examples and lesson learning | Every completed eligible review/verification event that should produce a lesson or positive example | Rejection lessons are durably stored and their mapped rule is shown to enter the next relevant prompt; positive examples are saved only with exact public evidence and required verification. Target ≥99% successful durable capture/application. | A local editorial pass alone is not a public success. Missing/corrupt memory is not an empty first run. Unreadable history must not be overwritten with a blank record. |
| Reputation and public-feedback review | Every eligible public interaction selected for review | The review is valid, bounded, de-duplicated and durably recorded; only completed valid reviews advance the cursor. Target ≥99% completed valid reviews. | Do not infer a relationship from politeness. Failed/malformed AI reviews remain retryable; an all-failed scan cannot report green. |
| Resource accounting and allowance control | Every reserved/used unit and every daily provider-counter reconciliation | Reservations and actual usage reconcile; account-wide D1, KV, CPU and AI use remain visible and under the Free ceilings. Target ≥99% ledger reconciliation. | Zero quota overruns, zero paid fallbacks and zero hidden usage are absolute invariants. A 99% rate never permits a known limit breach. |
| Error classification and owner reporting | Every genuine runtime, provider, platform, data or release fault | Fault receives a stable code, impact, lane/profile, retryability, resolution state and durable owner-facing report. Target ≥99% end-to-end classification and surfacing. | Unknown causes use the explicit unknown code until proven otherwise; missing diagnostics are not converted into green status. |
| Release and configuration safety | Every controlled production release | Exact source SHA, test gates, isolated proof, build hash, config/binding checks, deployment traffic and independent readback all match. Target 100% gate compliance. | Release safety is an absolute gate, not a statistical target. No merge/deploy when a required gate is missing or stale. |

### SLO measurement rules

- Use only natural production work for live SLO numerators and denominators. Offline tests prove code behaviour; they do not improve the live rate. Never replay AI challenges or public actions to manufacture sample volume.
- A mature 99% display requires at least 100 eligible natural events for that exact department/lane and schema version. Until then show the raw numerator/denominator and **COLLECTING EVIDENCE**, not a green 99% badge. Do not pool unlike lanes or old schema versions to reach 100.
- Deliberate skips and genuinely not-due departments have no eligible candidate and are neutral. A resource hold, provider failure or software fault that prevents otherwise eligible work is shown separately and cannot be relabelled as a quality pass.
- Report three layers separately: **first-pass quality**, **final operational completion**, and **publicly verified outcome**. A repaired draft may complete the task but cannot inflate first-pass quality; an API 2xx may be accepted but cannot inflate verified-public success.
- Safety quarantines, uncertain transport, pending challenges, unavailable readback, acknowledgement backlog and resource locks each keep their own explicit count. Never hide them inside a single success percentage.
- 99% is the owner target, not a current performance claim. Each metric becomes **VERIFIED** only after its sample, source data, denominator rules and independent readback have been checked.

## Required record for every improvement

Every material issue/fix must record:

1. Subsystem and affected production version.
2. Observed symptom in plain English.
3. Stable error code(s), or explicit normal/hold/limit classification.
4. Evidence source and timestamp; do not infer a root cause.
5. Impact on public behaviour, safety, reliability or Free resource use.
6. Confirmed cause, or state that it remains unknown.
7. Change made and exact commit/PR.
8. Offline tests and exact-SHA CI results.
9. Isolated proof and controlled deployment evidence, if applicable.
10. Natural live acceptance result and whether the metric improved.
11. Remaining risk, next action and owner/status.

## Immediate priorities

1. Complete end-to-end error-code coverage and durable error propagation (issue #481).
2. Preserve and measure Gemma first-pass drafting and verification outcomes by failure stage.
3. Resolve the D1 daily read budget without production queries before the reset; finish isolated migration and query-plan proof before any production schema work.
4. Prove notification cursor/backlog recovery and public readback using natural evidence.
5. Complete exact-source CI and isolated persistence/restart proof for PR #479 before any controlled promotion.
6. Reconcile every operating instruction against code, configuration and tests; historical records remain labelled as historical.

## Safety boundaries

No heartbeat replay, AI challenge replay, synthetic live SLO attempts, test public writes, unsafe retry of uncertain public actions, production D1 query while the daily read allowance is exhausted, paid services, plan upgrades, overages or reduced safety limits. Do not touch Barry Onions.
