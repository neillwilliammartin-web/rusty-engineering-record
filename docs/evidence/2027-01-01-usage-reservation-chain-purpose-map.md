# D1 usage-reservation chain and purpose map — 2027-01-01

Timestamp: 2027-01-01T21:18:09.193Z UTC  
Candidate: PR #1675, draft/open/unmerged/undeployed  
Reviewed code head: 8715997c18237fc53c4f5eda92e54c58b2b301a4  
Scope: repository source inspection only; no production queries or writes.

## Source-of-truth locations

- Resource hierarchy and reservation chain construction: src/worker/runtime-factory.js createLimits(); src/domain/limits.js createLimitTable(); src/domain/resource-ledger.js chainFor(); src/persistence/d1-heartbeat-repository.js reserveUsage().
- AI writer purpose-to-bucket selection: src/content/ai-writing-service.js createAccountedAiWritingService().
- Accounted non-writing AI purpose-to-bucket selection: src/content/ai-writing-service.js createAccountedAiRunner().
- Daily workload and per-lane estimates: src/worker/runtime-factory.js AI_DAILY_WORKLOAD and calculateAiDailyBudget().
- Source D1 reservation identity: src/persistence/d1-heartbeat-repository.js stableAiUsageReservationId().
- Target AI purpose derivation and reservation fields: src/activity-control/state-machine.js reserveUsage(); adapter contract: src/activity-control/ai-accounting-adapter.js.
- Public-action usage owner evidence: src/activity-control/d1-community-seed-adapter.js readPublicActionUsageReservationOwnerInventory(); source validation: src/activity-control/d1-activity-snapshot.js validateUsageReservations().

## Resource hierarchy

D1 constructs a reservation chain by starting at the requested bucket and following each configured parent until null. The stored order is leaf first, then each parent.

| D1 bucket | Exact configured chain | Meaning |
|---|---|---|
| aiScheduledPosts | aiScheduledPosts → aiNeurons | Scheduled-post lane charged against the global Neuron pool. |
| aiWritingCritiques | aiWritingCritiques → aiNeurons | Independent writing-critic lane charged against the global pool. |
| aiCommunityComments | aiCommunityComments → aiCommunityWriting → aiNeurons | Community first-draft child of the shared ordinary-community pool. |
| aiCommunityCommentRepairs | aiCommunityCommentRepairs → aiCommunityWriting → aiNeurons | Community repair child of the same shared pool. |
| aiConversationReturns | aiConversationReturns → aiCommunityWriting → aiNeurons | Conversation follow-up child of the same shared pool. |
| aiInitialDiscussionComments | aiInitialDiscussionComments → aiCommunityWriting → aiNeurons | Initial discussion child of the same shared pool. |
| aiCommunityWriting | aiCommunityWriting → aiNeurons | Aggregate parent for the four ordinary community child lanes; not the normal leaf selected by the writer. |
| aiNotificationReplies | aiNotificationReplies → aiNeurons | Protected notification-reply lane. |
| aiNotificationReplyRepairs | aiNotificationReplyRepairs → aiNeurons | Protected notification-reply repair lane. |
| aiVerificationChecks | aiVerificationChecks → aiNeurons | Challenge/verification reader and solver lane. |
| aiResearchRecommendations | aiResearchRecommendations → aiNeurons | Protected research debate/recommendation lane. |
| aiCalls | aiCalls | Root bucket with no configured parent; no direct caller was identified in the inspected runtime paths. Do not infer its purpose or activate it from the name alone. |
| ordinaryComments | ordinaryComments → commentReplyAttempts | Ordinary public comments share the account-wide comment/reply parent cap. |
| notificationReplies | notificationReplies → commentReplyAttempts | Notification replies share the same parent cap and retain their own child limit. |
| commentReplyAttempts | commentReplyAttempts | Aggregate parent for public comment/reply attempts. |

The Activity-Control AI ledger does not persist this generic chain array. Its current implementation has an explicit parent aggregation for the four ordinary community child buckets through aiCommunityWriting; the global Neuron daily/working limits act as the root ceiling for all AI reservations. That is a different representation from D1's stored chain and must be proven by exact per-bucket reconciliation, not assumed from matching bucket names.

## AI purpose-to-bucket map

### Accounted AI writing service

| Reservation purpose | D1 leaf bucket | Reservation identity prefix |
|---|---|---|
| scheduled-post | aiScheduledPosts | ai-writing:scheduled-post: |
| community-comment | aiCommunityComments | ai-writing:community-comment: |
| community-comment-repair | aiCommunityCommentRepairs | ai-writing:community-comment-repair: |
| conversation-follow-up | aiConversationReturns | ai-writing:conversation-follow-up: |
| initial-discussion-comment | aiInitialDiscussionComments | ai-writing:initial-discussion-comment: |
| notification-reply | aiNotificationReplies | ai-writing:notification-reply: |
| notification-reply (repair override) | aiNotificationReplyRepairs | ai-writing:notification-reply: |
| research-recommendation | aiResearchRecommendations | ai-writing:research-recommendation: |
| research-scout | aiResearchRecommendations | ai-writing:research-scout: |
| research-skeptic | aiResearchRecommendations | ai-writing:research-skeptic: |
| research-synthesizer | aiResearchRecommendations | ai-writing:research-synthesizer: |
| writing-critic | aiWritingCritiques | ai-writing-critic: |

The model assignment table also contains labels such as scheduled-post-repair, conversation-follow-up-repair, initial-discussion-comment-repair and notification-reply-repair. Those labels do not necessarily become the reservation purpose in the actual repair call. The draft function retains the original purpose for most repairs; community comment repair explicitly changes the reservation purpose to community-comment-repair. Notification reply repair retains notification-reply but supplies aiNotificationReplyRepairs as reservationBucketOverride. Therefore a purpose-to-bucket evaluator must allow notification-reply with either aiNotificationReplies or aiNotificationReplyRepairs, and must not invent distinct reservation purposes from model labels alone.

### Accounted non-writing AI runner

- purpose notification-reply selects aiNotificationReplies.
- Other purposes in this runner select aiVerificationChecks.
- The challenge solver is instantiated with purpose verification and stable reservation IDs.
- Its reservation ID prefix is ai-verification:; the target AI ledger derives purpose from the reservation ID prefix.

## Source identity

For D1 AI reservations, the source repository derives the D1 row id as usage-ai- plus SHA-256(job_id), while retaining the original caller identity in job_id. The Activity-Control AI writer accepts a reservationId and derives its purpose from that ID. For AI-writing IDs, the purpose is the segment immediately after ai-writing:. For other ai- IDs, it is the segment after ai- and before the next colon.

Therefore job_id is a candidate source for target purpose/identity reconstruction, while D1 id is a separate stable source-row identity. Neither identifier may be silently substituted for the other; both must remain preserved in historical evidence.

## Public-action usage lanes

ordinaryComments and notificationReplies are not AI Neuron purposes. They are resource-ledger reservations tied to public action jobs:

- ordinaryComments must belong to an ordinary-comment job.
- notificationReplies must belong to a notification-reply job.
- The D1 snapshot verifier requires an action intent and submission, exact usageReservationId linkage and the expected bucket in the chain.
- The seed adapter reads unresolved pending/unknown public-action usage reservations, checks unique job ownership and public-action intent/submission/outcome history, and returns those owner inventories separately.
- seedDay rejects non-empty pending/unknown public-action usage-owner inventories. These unresolved rows cannot be imported as claimable work.
- The seed adapter does not transfer settled/released public-action usage rows into the AI reservation ledger. Their public action/count evidence must be reconciled through the separate daily-count and action-state proof.

The existing verifier currently requires the public bucket to appear in chain_json, but does not require the entire array to equal the exact two-element chain shown above. Tightening that check is a potential safe source-validation improvement; do not alter it without regression fixtures for both valid chains and extra/reordered parent entries.

## Remaining mapping blockers

1. Generic D1 usage chain semantics are not universally checked against the runtime limit hierarchy. The snapshot verifier bounds and parses every chain; public-action buckets receive additional membership/lifecycle checks. Exact per-bucket equality for AI and any other bucket remains unproven.
2. D1 source rows do not contain provider/model attribution. The target AI adapter requires provider cloudflare-workers-ai and a valid provider model for new reservations. A model assignment inferred from current code is not historical provider evidence.
3. D1 estimate/actual are REAL values; the target AI ledger stores integer Neuron values. Never round or coerce a fractional source value. Require exact integer proof for an AI operational mapping, otherwise keep history-only.
4. D1 statuses pending, unknown, settled and released do not match the target AI ledger's pending/settled-only state set. Unknown and released cannot be converted to pending, settled or a new allowance.
5. The target AI ledger has no D1 job_id or chain_json fields. Any future mapping must preserve both as separate durable owner/lineage evidence, not discard them.
6. The aiCalls root bucket has no direct caller identified in the inspected runtime paths. Keep it unmapped until a concrete callsite and purpose contract are found.
7. Public-action usage reservations are tied to action_submission and public outcome evidence, not AI provider purpose. Keep this path separate from AI reservation import.

## Decision

The history-only importer remains the correct safe representation for all source rows. It preserves rows without pretending that provider/model, chain, owner, purpose or lifecycle semantics have been migrated into operational AI/community ledgers.

Do not change the projection planner to ready. The next proof should add exact chain validation for known public-action lanes and a deterministic, explicit AI per-bucket mapper that rejects missing provider attribution, fractional Neuron values, unknown/released states, missing job lineage and unsupported buckets. The mapper must be pure/offline and must not seed allowance or create claims.

No production D1/DO/KV/AI/Workflow/Worker, migration, deployment, heartbeat, public Moltbook action or Barry Onions resource was accessed or changed.


## Exact public-action chain parity check — 2027-01-01T21:21:59.297Z UTC

The snapshot verifier now requires exact ordered chain equality for both public-action usage buckets:

- ordinaryComments: [ordinaryComments, commentReplyAttempts]
- notificationReplies: [notificationReplies, commentReplyAttempts]

A row with an inserted extra bucket or reordered parent is rejected as public-usage-reservation-chain-mismatch. This closes the earlier gap where the verifier only required the leaf bucket to appear somewhere in the chain.

Regression and exact-head validation:
- Code commits: 3d2a1cfb50cb4132de65a3d29380e20fe6ceac43, 5461cbf949029c6e55f76c4ff58c95d210f9ab99.
- Exact PR head: b39e3ca463ead46412f44bf744a774b7b36ca802.
- All five workflows passed: fast feedback 3,217/3,217; Full Source CI 3,217/3,217; offline verification, first-pass writing and offline CPU profile passed.

This validates the public-action chain contract only. Generic non-public AI chains still lack a shared canonical runtime hierarchy validator; the AI purpose/provider/model, integer Neuron, lifecycle and source-owner mapping blockers remain.
