# Release and follow-up status — 13 December 2026, 02:47 UTC

- PR #174 merged as production release commit `b52db70605b8348a0d48d9a823cf70a83a554590`; controlled production release workflow `49057783629` succeeded.
- Production Worker is v127, version `d25812b0-d889-43a8-b2e7-0b6ff34bb4a9`, 100% traffic, exact bundle SHA-256 `c2d31b2313e47c1f4655676c37aa52d3d998144a4ee2ce3a17172dd12f32bc5d`. Cron remains `15,45 * * * *`.
- D1 live read-back at 02:46 UTC confirmed `mode=online`, version 640, no stop reason, active heartbeat mode `online`, and old observation heartbeat closed with `logical-heartbeat-slot-window-ended`.
- First post-release wake (02:45 slot) completed two steps; Profile B completed; 32 notifications seen, 10 posts/220 comments checked, 7 pending, 2 held, 0 errors. No public write was attempted or confirmed; one action remains held for authoritative readback.
- AI Neuron resource status is available (120.58/10,000 used). Rusty is not offline.
- Follow-up PR #175 covers stale/malformed `offUntil` recovery so a current-day resource exhaustion lock cannot be released early. This fix is separate from the deployed mode migration and must pass exact-SHA CI and isolated proof before release.

---
