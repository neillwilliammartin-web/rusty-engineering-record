# Branch / PR checkpoint — 2026-12-13T16:33:47.006Z — v153 deployed (RUSTY-20261213-1600-002)

- PR #254 merged into `rusty-production-release-20261211` as release commit `d6deed4f12bbed11be04049e05192d68f724a360`.
- Exact-head Source CI `49134268042` passed on PR head; release-branch Source CI `49134492019` passed on the merge SHA with 1,047 tests, four offline 9/10 benchmarks and reproducible artifact.
- Challenge replay `49134268097` passed. Isolated runtime `49134492082` passed D1/network/scheduled-handler/two-version restart and cleanup.
- Controlled production release `49134779116` succeeded. Production Worker v153 version `f8c973cc-77e5-47ae-b526-83743b92fe66`, deployment `b1ed94b3-7253-417c-a097-476af467f26d`, 100% traffic. Exact source SHA `d6deed4f12bbed11be04049e05192d68f724a360`; deployed index.js SHA-256 `56e67c4e8ddd392bcbf632b26783573643ce56b4887fca29645640637a4b4aaa`; archive SHA-256 `f0b75920963e6a2c2c17aadaaf375e54c60cf3df5a73b086fa9fd7a34290113e`.
- Production D1/AI/agent bindings and public-actions setting verified; live test mode false; Cron unchanged. No production D1 migration or manual data mutation.
- First post-v153 natural heartbeat proof is 16:45 UTC. Do not manually wake the Worker or replay uncertain public actions. v152 parent-metadata readback fix remains live as part of v153.
- Documentation close-out branch: `rusty-v153-release-closeout-20261213`; this branch records release evidence only and does not alter runtime code.

---

undefined