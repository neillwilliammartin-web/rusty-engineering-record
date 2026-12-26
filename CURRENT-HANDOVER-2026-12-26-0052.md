# Current handover — 26 December 2026, 00:52 UTC

This is a timestamped CPU-evidence correction to [the 00:49 release and research handover](CURRENT-HANDOVER-2026-12-26-0049.md). PR #1369 remains released as Worker v423 at 100%; its exact code, artifact, tests, and 00:45 Profile B research outcome are recorded in that handover.

## Exact CPU readback

Cloudflare GraphQL `workersInvocationsScheduled.cpuTimeUs`:
- 23:15 — 3,956 µs / 3.956 ms, PASS.
- 23:45 — 13,802 µs / 13.802 ms, FAIL.
- 00:15 — 7,015 µs / 7.015 ms, PASS.
- 00:45 — 10,100 µs / 10.100 ms, FAIL.

The 00:45 scheduled event ran on Worker v423, request `d342712a2710123bba4f853750494329`, trace `def1e0b3bb3b65f1c9b6a00c3534b2bb`. Cloudflare trace summary reports four spans, no errors, 1,656ms duration, but no function-level CPU breakdown. The 23:45 breach predates PR #1369; no causal attribution to the research fix is established. Release preflight's 48-hour p95 10.622ms / max 13.802ms was explicitly baseline-only, not a CPU PASS.

## Next

- Continue natural scheduled CPU sampling; next samples 01:15 Profile A and 01:45 Profile B.
- Review 01:15 Profile A at 01:30 for direct validation of optional research borrowing. Profile B 00:45 had optional1/1 already exhausted, so it did not exercise borrowing.
- Do not weaken strict <10ms, infer root cause from one sample, or deploy a speculative CPU change.
- Preserve uncertain public replies; no manual heartbeat, replay, restart or pause.
