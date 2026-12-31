## Individual-post recovery budget signal — post-change audit

**Recorded:** 2026-12-31T04:56Z UTC

- readPostById now propagates only WORKER_SUBREQUEST_BUDGET_EXHAUSTED with notSent=true during GET-only recovery.
- Added a regression proving a blocked individual-post GET reaches heartbeat-engine unchanged.
- Ordinary transport failures remain unavailable evidence; no extra request, retry or public write is introduced.
- The five exact historical incidents still require exact empty failed-step lists and retain the full 49-step charge. No lane/quota limit changed.
- No production action performed.
