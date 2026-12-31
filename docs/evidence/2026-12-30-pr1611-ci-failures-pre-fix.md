# PR #1611 CI failures — pre-fix audit

**Recorded:** 2026-12-30T18:37:00Z UTC  
**Reviewed head:** `585f2ac069d870463e0a160037427f0cc9b3432c`

## Exact-head CI findings

The full offline source suite failed two newly introduced assertions:

1. `tests/release-workflow-staging.test.mjs`: the release-guard test searched for a literal backslash-n sequence, while the workflow contains a real newline. Source inspection confirms both guard scripts already use the intended :15/:45 Worker heartbeat boundaries.
2. `tests/scripts/verify-rusty-cloudflare-free-reserve.test.js`: the test passed `stepCpuMs: 10` to `graphqlResponse()`, but that helper does not accept or forward this option to `buildWorkflowStepEvents()`. The generated fixture therefore retained its default 1 ms step CPU, while the assertion expected 10 ms.

## Planned test-only correction

- Replace the fragile literal-newline string checks with explicit regular-expression assertions against the actual shell block.
- Add a `stepCpuMs` option to the test helper and pass it through to the Workflow event fixture builder.
- Keep the production CPU evaluator and the release workflow unchanged; this correction makes the tests exercise the intended inputs rather than weakening assertions.

No production API call, D1 operation, deployment, Workflow dispatch or public Moltbook action was performed.
