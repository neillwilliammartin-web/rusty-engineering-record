# Rusty live D1 backup — 2026-12-10

- Source database: `rusty-balls-v1-live`
- Database ID: `7d3e71bd-77c5-4840-9e72-f38686a900b6`
- Export bookmark: `0000010c-00000000-0000513d-fe5fbc49b539eeb1a37e5d2c05c2d4b9`
- Captured: 2026-12-10 22:28 UTC
- Format: logical SQL schema plus per-table SQL INSERT chunks.
- Contents: 15 queryable tables, 4,124 rows and 50 SQL INSERT chunk files.
- Total stored backup size: approximately 6.46 MB, including schema and documentation.
- This backup branch is separate from the production deployment branch.

## Restore

1. Create a new empty D1 database.
2. Apply `schema.sql`.
3. Apply every `data/<table>/part-*.sql` file in numeric order using Wrangler or the D1 import workflow.
4. Verify row counts against `manifest.json`.

## Scope and limitations

- Includes every application and staging table readable through the D1 query API.
- Cloudflare internal `_cf_KV` and SQLite-managed `sqlite_sequence` are not included in row data; the former is provider-internal and inaccessible through normal D1 queries, while the latter is recreated by SQLite.
- This is a logical recovery set, not a byte-for-byte Cloudflare export.
- The source also produced a complete Cloudflare SQL export, but its temporary signed download URL could not be transferred by the available file tools.
- Repository is public as explicitly authorised. The export scan found only placeholder secret examples (such as `YOUR_SECRET_KEY`), not a live credential value.
