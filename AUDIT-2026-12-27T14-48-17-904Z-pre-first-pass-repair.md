# Rusty first-pass and queue repair — pre-change audit

- timestamp_utc: 2026-12-27T14:48:17.904Z
- event_type: implementation decision / pre-patch audit
- source: read-only Cloudflare v477 source map; release branch source modules matched byte-for-byte for the runtime files inspected.
- target candidate: PR #1503, branch release/after-d1-reset-20261228; current head 11ebd0d562bff73eab5f6235ba6a4bb542633283; remains draft.
- production baseline: rusty-moltbook-live v477, version fcb82935-5c09-46a4-a92e-ee68d69c2a08, 100% traffic.
- confirmed code paths: public comment and post writers have internal repair budgets; research candidates can be retried on later natural wakes; notification replies have draft retry and queue-depth gates; challenge solver performs fallback and correction passes; discussion expiry only handles thread-participation jobs with source-date evidence.
- planned candidate changes:
  1. Enforce zero editorial rewrite attempts at the production writing adapter for public posts/comments/replies; retain research-only recommendation behaviour.
  2. Keep the two independent first-pass challenge interpretations as a confidence check, but remove all solver fallback and correction passes. If they do not both pass local checks and agree, quarantine the challenge and move on. Never repeat a public verification submission.
  3. Remove the notification queue-depth gate and its full open-job scan from draft budgeting; keep the one-notification-draft-per-heartbeat cap and rely on the shared public-action ledger and per-heartbeat executor cap.
  4. Make failed notification drafts terminal, with no next-wake retry. Keep in-progress attempt markers only while the current draft call is active.
  5. Remove the subtraction of all old open comment/reply jobs from current daily capacity. Use only authoritative remaining shared daily capacity.
  6. Make failed research drafts terminal rather than scheduling another natural-wake attempt.
  7. Disable scheduled-post editorial repair/deferred-recovery paths; keep readback-only recovery for any public intent or uncertain submission.
  8. Expand bounded stale unsubmitted comment/reply expiry to all public comment/reply job kinds, but only where no public-action intent or reservation exists. Unknown/missing timestamps remain protected; no bulk deletion or direct D1 cleanup.
- preserved invariants: £0 budget; Cloudflare Free only; Gemma 4 26B; public-only/no DMs; 50 shared published comments/replies per UTC day; max 3 public comment/reply actions per heartbeat; 21-second spacing; no synthetic heartbeats/challenge replays/public tests; no manual Worker upload or live Workflow manipulation; rendered green Moltbook Verified badge required for PASS; uncertain public outcomes remain readback-only/quarantined.
- D1: latest known 3,765,789 reads / 8,347 writes; protected working ceiling 3,750,000 reads / 75,000 writes breached by 15,789 reads; hard limit not exhausted. No further broad D1 scans or direct D1 writes/migrations.
- deployment: no production changes in this step. Candidate must pass exact-head CI and controlled release gates after the 2026-12-28 UTC reset. Do not merge PR #1503 early.
