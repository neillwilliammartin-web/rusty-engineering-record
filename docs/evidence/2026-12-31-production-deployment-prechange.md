# 2026-12-31 production deployment — pre-record audit

**Recorded:** 2026-12-31T05:03Z UTC

Two consecutive guarded releases completed successfully:

1. Release run 52904827085, merge commit c567fc3ba20e8295711251dd277e2a222b19e356, deployed Worker version 7563dc37-0c37-4cb6-9867-46c25b1d4dda and Workflow version c7f24f86-202e-49f7-acfd-01deea68b358.
2. Release run 52905306358, merge commit d99593ebd07ab1d795d753768df62f68b95d1f8f, deployed Worker version d9035d8e-8cb4-4d2d-844d-a649979ecad5 and Workflow version da65d955-0d89-409b-89d5-fac30d2faa50.

Both runs verified exact candidate bundle hash, 100% traffic, production bindings and the unchanged natural Cron schedule 15,45 * * * *. The second run also passed the offline CPU profile and full Source CI.

The five pre-fix Workflow errors were accepted only through the exact identity allowlist, including exact version, schedule, profile, timestamps, error, step count and zero failed steps. Each remains errored and retains the full conservative 49-step charge.

Decision: record deployment evidence and the remaining operational validation boundary. Do not trigger or fabricate heartbeats. Real Cloudflare CPU/runtime validation must come from natural :15/:45 UTC heartbeats. The below-10ms Cron and direct Workflow-step acceptance is a post-deployment operational gate; the old 5ms preference is not reintroduced.

No automatic rollback. No D1 migration or manual Workflow dispatch was performed by these releases.
