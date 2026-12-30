# D1 migration 0011 workflow expression correction

**Recorded:** 2026-12-30T04:24:30Z

The first guarded migration 0011 run failed before any Wrangler install or Cloudflare API request. Its secondary checkout received a literal backslash before the GitHub expression, producing an invalid Git refspec. The workflow source contained escaped `\${{` sequences rather than executable GitHub expressions.

Removed the backslashes from the actor guard, exact-commit checkout and secret references. Added a Node regression that rejects escaped expressions and requires the expected `github.sha` and Cloudflare secret bindings.

The failed run did not modify production D1. Migration 0011 remains unapplied until this corrected workflow is merged and its guarded run succeeds.
