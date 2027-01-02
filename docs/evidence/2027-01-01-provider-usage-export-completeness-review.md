# Provider usage export completeness review — 2027-01-01

Timestamp: 2027-01-01T22:09:03.988Z UTC  
PR: #1675, open/draft/unmerged/undeployed  
Code head reviewed: `3f908468389cdee8c88690680b8ac305953efe59`

## Scope and safety

This is a repository-evidence review only. No Cloudflare account API, production Worker, AI provider, D1, KV, Durable Object, Workflow or public Moltbook operation was called or changed.

## What the current proof evaluator demands

`src/activity-control/ai-workload-proof.js` requires a complete evidence bundle for one UTC day, captured within 15 minutes, with explicit coverage assertions for all inference paths, profiles/workflows, provider usage export and the durable reservation ledger.

For each invocation it requires:
- unique invocation, reservation and provider request IDs;
- exact provider `cloudflare-workers-ai` and model attribution;
- measured Neurons, settled state and valid timestamps;
- a one-to-one matching durable reservation record; and
- a one-to-one matching provider usage record, with matching provider request ID, model and measured Neurons.

The evaluator returns only `eligible-for-independent-review`; `productionGrantAllowed` remains false. It validates the supplied bundle's internal consistency. It does not itself retrieve, authenticate or prove the completeness of the upstream provider export. In particular, the boolean completeness flags and non-empty source reference are assertions supplied by the evidence producer, not independently verified export attestations.

## What retained account-level evidence can establish

The historical Workers AI reconciliation record for 12 December documents account-level aggregate usage with `requestSource=unknown` and empty tags. It records successful model/count/Neuron aggregates, but no calling Worker/script dimension and no supported join to a production reservation or invocation identity. The record explicitly concludes that a substantial GPT-OSS discrepancy remained unattributed and must not be relabelled as resolved.

The retained 31 December account-level snapshot in project context records 100 successful invocations (60 Gemma 4 26B and 40 GLM 4.7 Flash) and 607.20038557 Neurons, but `requestSource` is unknown and there is no Worker, heartbeat or reservation attribution. This is aggregate account usage evidence only; it does not establish the individual provider request IDs needed by the evaluator. No 1 January provider usage group was returned in the retained evidence; absence of a group is not evidence of zero use.

## Finding

**Provider usage export completeness is not demonstrated.** The retained aggregate analytics cannot be expanded into invocation-level identities or joined to the Activity-Control reservation ledger without inventing attribution. A count and Neuron total are not a one-to-one reconciliation.

The proof evaluator's structural checks are useful once a trustworthy invocation-level export exists, but passing a hand-assembled bundle with caller-supplied completeness flags would not independently prove the export's source completeness or account-wide coverage.

## Required evidence before the AI proof can pass

1. A documented provider export/readback that exposes every successful inference for the UTC day, with stable unique provider request identity, exact model, measured Neurons and timestamps (or an independently verifiable provider-side equivalent).
2. A documented completeness watermark/window and pagination or sampling semantics proving the export is complete, not sampled, partial or silently truncated.
3. An independently verifiable source/provenance mechanism for the export and coverage claims; do not accept free-form booleans or a non-empty reference as proof of authenticity.
4. Exact joins from every provider record to one invocation and one durable reservation, including duplicate, orphan and provider-only discrepancy detection.
5. Coverage of every Rusty profile, Worker/workflow path and any other account workload that can use the shared provider allowance. Unknown request source remains unattributed and blocks a grant.

If the provider cannot expose a stable request identity or complete per-invocation export, retain this as an unresolved account-level attribution gap. Do not synthesize identities from aggregate counts, apportion totals by model, or assume unknown requests belong to Rusty.

## Decision and release effect

- Keep production AI allowance seeding and grants hard-closed.
- Keep the D1/Activity-Control reconciliation read-only; it does not create authority.
- Keep PR #1675 draft and undeployed.
- Provider usage proof remains blocked pending independently verifiable complete export and exact reservation joins.
- Account-wide Durable Object headroom remains separately blocked by missing current-day requests, GB-seconds and SQLite read/write coverage; storage-only evidence cannot prove the other dimensions.

No production resources, deployments, migrations, bindings, live heartbeats, public actions, paid resources or Barry Onions resources were used or changed.
