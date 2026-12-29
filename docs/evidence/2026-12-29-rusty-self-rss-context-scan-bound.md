# Offline scan-bound evidence: Rusty-owned RSS research context

**Recorded:** 2026-12-29T22:26:40Z UTC  
**Source audited:** `src/research/d1-research-repository.js:listResearchRecords` and `src/research/research-cycle.js:getRustyResearchContext`.  
**Existing schema:** migrations 0001 and 0007.  
**Method:** Local SQLite 3.46.1, synthetic research records only. No production data or Cloudflare services.

## Call path and existing behaviour

The research cycle lazily loads Rusty's own RSS research context with:

`listResearchRecords({ kind: 'rss-item', lane: 'rusty_self', limit: 100 })`.

The result is cached locally within that research-cycle call. The D1 repository also caches bounded `listResearchRecords` views by kind/lane and keeps the cache coherent when records are saved. Therefore, the 26 source call sites for `listResearchRecords` are not 26 separate D1 reads; this specific context lookup is at most one D1 query per repository instance/cache miss.

The current indexes include:
- `idx_rusty_research_kind_created_id(kind, created_at DESC, id DESC)`;
- `idx_rusty_research_lane_created(lane, created_at DESC)`.

For the parameterised query `WHERE kind=? AND lane=? ORDER BY created_at DESC,id DESC LIMIT ?`, SQLite selected the kind/created index to preserve ordering, then filtered lane. It did not choose the lane index, even after `ANALYZE`, because that index does not include the ID tie-breaker.

## Synthetic fixtures

A 50,000-record table contained 40,000 `rss-item` records, with the `rusty_self` lane deliberately sparse (1% of all records).

- **Sparse matches:** 500 Rusty-self RSS rows. Existing parameterised query: 40,330 SQLite VM steps. Candidate partial-index query: 620 steps. Both returned the same newest 100 rows in the same order (about 98.5% fewer VM steps).
- **No matches:** 50,000 records included no rows matching both `kind='rss-item'` and `lane='rusty_self'`. Existing query scanned the RSS kind range and used about 200,030 VM steps before returning empty. Candidate partial index used about 10 VM steps and returned the same empty result.
- The figures use a SQLite progress handler at a 10-instruction interval and are local work proxies, not D1 `rows_read`.

## Candidate index and query

Migration 0010 adds:

`idx_rusty_research_rss_self_created ON rusty_research_records(created_at DESC,id DESC) WHERE kind='rss-item' AND lane='rusty_self'`.

SQLite did not automatically select this partial index for the generic parameterised query. Forcing it with the parameterised predicate produced `no query solution`, because the planner could not prove the bound parameters imply the partial-index predicate. A dedicated exact-literal query with `INDEXED BY idx_rusty_research_rss_self_created` uses the index and preserves the original ordering and limit.

The repository now special-cases only the exact `kind === 'rss-item' && lane === 'rusty_self'` request. All other `listResearchRecords` calls retain the generic parameterised query. The existing in-memory cache behaviour is unchanged.

In the 50,000-record storage fixture, the narrow partial index added 40,960 bytes. A four-trial local insert timing sample was noisy and did not establish a reliable write penalty; no write-performance claim is made.

## Decision and remaining verification

Unlike the open-job selector's three partial indexes, this index is a small, top-level-column partial index dedicated to one exact context lookup. The local evidence supports keeping this candidate patch for exact-head CI and migration-compatibility testing. It does not establish production D1 savings or actual lane distribution.

No live D1 migration, Cloudflare operation, Worker deployment, Workflow trigger or public Moltbook action occurred. Migration 0010 must be applied before deploying code that references the forced index; no live migration is authorised here.
