# D1 test fixture migration parity

**Recorded:** 2026-12-30T04:19:00Z

The consolidated candidate now carries the exact production migration 0010 source. The runtime-factory SQLite fixture is updated to apply that migration after 0009, so offline tests exercise the same forward schema as production. The fixture also explicitly ensures the existing 0007 public-history index, which production read-only schema inspection confirmed present.

This is test setup only. It does not run a migration against Cloudflare or alter production D1.
