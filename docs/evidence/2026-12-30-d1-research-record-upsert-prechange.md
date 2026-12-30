# Research-record upsert admission — pre-change audit

**Recorded:** 2026-12-30T17:47:13.918Z
**PR:** #1611
**Reviewed head:** c92cb778c73a7a93dc5729321fa9b8af41880970
**Target:** src/research/d1-research-repository.js — saveResearchRecord

## Finding

saveResearchRecord currently executes a literal INSERT ... ON CONFLICT(id) DO UPDATE through the generic run(sql, ...values) helper. The SQL is a fixed seven-binding upsert, but it bypasses the closed D1 query catalogue and therefore is not rejected by the repository admission layer before provider prepare.

## Exact operation

`INSERT INTO rusty_research_records (id, kind, lane, subject_id, created_at, updated_at, payload_json) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET kind=excluded.kind, lane=excluded.lane, subject_id=excluded.subject_id, updated_at=excluded.updated_at, payload_json=excluded.payload_json`

Bindings are record.id, record.kind, record.lane defaulting to owner_other, record.subjectId defaulting to null, record.createdAt, clock-derived updatedAt, and JSON.stringify(saved).

## Safety and compatibility requirements

- Keep the exact SQL and seven-binding order; preserve ON CONFLICT update behaviour.
- Validate bounded safe identifiers, lane, nullable subject ID, canonical timestamps and payload identity before provider prepare.
- Preserve cache update behaviour and returned saved record.
- Add provider-boundary tests proving invalid inputs cause zero prepare calls and valid inputs use the exact admitted SQL once.
- Keep the generic helper for remaining unconverted callsites until each has its own reviewed catalogue entry; do not claim universal D1 admission is complete.
- Offline tests only. No live Cloudflare/D1 calls, migration, Worker deployment, Moltbook action or synthetic heartbeat.

## Source review

Reviewed the current research repository catalogue, generic D1 helpers, existing saveResearchRecord implementation and fake-D1 research repository tests. The next implementation is limited to this single fixed upsert.
