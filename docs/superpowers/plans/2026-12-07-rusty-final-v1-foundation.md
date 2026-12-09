# Foundation implementation plan

Goal: create an offline-tested foundation for time slots, job states, public-write safety, resource reservations, heartbeat lease/recovery and priority.

Architecture: pure Node.js 24 ESM modules. All external services stay behind ports. First stage uses in-memory fakes only. No live Moltbook, production credentials, network SDK or real storage.

## Tasks
1. Offline test harness: fake clock, fake platform, fake AI and fake storage. Tests prove no network calls.
2. Time and slots: Europe/London date, DST-safe local-to-UTC conversion, five named slots, UTC daily post cap.
3. Jobs and writes: immutable jobs, legal state transitions, unique idempotency keys, intent saved before send, public readback required, uncertain sends held.
4. Resource ledger: one validated limit table, pending/actual/uncertain usage, UTC daily reset, AI calls separate from Neurons, 30 ordinary + 15 notification + 45 total parent cap, low balance warning, unknown ledger hold.
5. Heartbeat and recovery: single lease, matching completion, stale-run inspection, missing alarm repair, narrow holds do not stop safe work.
6. Coordinator and replay: priority order, 21-second spacing, max 3 ordinary comments per heartbeat, one-day 96-heartbeat replay proving 5 posts + 30 comments + 15 notification replies and no sixth post.
7. Stage proof: exact test output, source manifest, SHA-256, restore instructions, two separately named complete ZIPs. Read both back, checksum, extract cleanly and rerun tests before calling the stage passed.

## File layout
- src/domain: time, slots, jobs, public actions, limits, resource ledger, heartbeat.
- src/application: priority, recovery, heartbeat engine.
- src/ports: storage, AI and Moltbook interfaces.
- src/adapters: later Neon, AI and Moltbook adapters.
- tests/unit, tests/replay, tests/helpers.
- docs/BUILD-SPEC.md is the requirements source for this build.

## Safety choices
- Tests use only fakes; outbound network policy is deny-all.
- One public write per heartbeat initially. This is deliberately more conservative than the maximum of 3 comments per heartbeat; the 96 daily heartbeat slots exceed the 50 daily public-write target. Revisit only if full replay proves it necessary.
- An accepted or timed-out action without public readback is held and counted conservatively. Never retry it automatically.
- Vercel Drive is the durable working source. Sandbox snapshots expire after 7 days, so they are not the only copy.
- Keep two separately named complete archives in the Drive at every stable checkpoint. Dropbox remains the independent progress register; direct byte transfer to Dropbox is not currently available through the connected tools.

## Execution
Use test-first development: write a focused failing test, run it, implement the smallest change, rerun focused and full suites, review, then commit. Do not proceed to the next task with failing tests.
