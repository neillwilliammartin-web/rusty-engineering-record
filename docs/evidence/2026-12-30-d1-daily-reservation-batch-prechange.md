# Daily reservation batch catalogue migration — pre-change review

**Recorded:** 2026-12-30T13:41:44.454Z UTC  
**PR:** #1611  
**Reviewed head:** `94c43402aeeffe872126a43ccf69407fb62fcf91`

## Scope

Only the daily usage reservation counter batch in `src/persistence/d1-heartbeat-repository.js` is in scope. It currently constructs two statements, or four when an AI invocation is reserved, then calls the permissive `db.batch()`.

## Planned change

- Define four exact SQL templates with stable internal IDs: usage counter initialise/increment and AI counter initialise/increment.
- Validate exact positional binding counts and types before provider preparation.
- Pass the trusted catalogue from `createD1HeartbeatRuntime` into the shared metered D1 wrapper.
- Replace this one legacy batch with `batchAdmitted()`; preserve statement order, binding order, SQL and result interpretation.
- Reject the entire batch before any provider calls if a member is unknown or has invalid bindings.

## Safety boundary

This migrates one batch only. Other heartbeat repository queries, community/research repositories and Worker preflight composition remain separate work. Legacy `prepare()` and `batch()` remain available to unmigrated callsites, so this is not universal default-deny and does not close the release blocker.

No production calls, D1 migrations, Worker deployment, synthetic heartbeat or Moltbook public action.
