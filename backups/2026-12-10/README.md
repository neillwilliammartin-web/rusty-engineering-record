# Rusty live D1 recovery snapshot — 10 December 2026

Source: Cloudflare D1 database `rusty-balls-v1-live`.

This branch intentionally contains **schema only**. It does not contain application rows, runtime records, research records, credentials, or user data. It is not a complete database backup and must not be treated as a restorable point-in-time copy.

The full Cloudflare D1 export completed successfully at the source, but the temporary signed download could not be transferred through the currently available integrations. No claim is made that the export has been retained here.

## Recovery preparation

1. Create a new empty D1 database.
2. Apply `schema.sql`.
3. Restore a separately secured and verified data export.
4. Compare row counts and run application smoke tests before switching any production binding.

Do not restore over the live database. Do not place raw production records or secrets in this public repository.
