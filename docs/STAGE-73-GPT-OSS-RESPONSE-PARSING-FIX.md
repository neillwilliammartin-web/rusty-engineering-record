# Stage 73 — GPT-OSS response parsing fix

Date: 8 December 2026

## Finding

The V1 AI writing service previously recognised response text in response, result.response, choices[0].message.content and output_text. It did not recognise the typed output message content returned by the GPT-OSS Responses API.

Cloudflare's current GPT-OSS documentation shows that the Workers AI binding supports GPT-OSS and its Responses API format. The documented model can return response output as structured message content rather than the older single response string. This is the likely cause of the Stage 71 ai-response-empty result; the original live response shape was not retained in full, so this root cause is strongly supported by the documented API shape but is not yet confirmed by a successful repeat live call.

## Fix

Updated src/content/ai-writing-service.js to safely read:
- existing response and result.response strings
- OpenAI-compatible choices[0].message.content
- output_text
- GPT-OSS Responses API output[] message items with content[] text parts
- typed text parts in message content arrays

Reasoning items and non-text content are ignored. Only assistant message text is accepted as draft content. No raw model response or private prompt is written to logs.

Added two focused tests:
1. GPT-OSS Responses API output containing a reasoning item and an assistant output_text content item.
2. OpenAI-compatible typed message content containing a thinking item and a text item.

Both tests pass. Added a further full-runtime test using createRustyWorkerRuntime, a D1-backed repository and a mock Workers AI binding returning the GPT-OSS Responses API shape. It confirms the full runtime factory accepts the generated text and settles 12.75 measured Neurons in D1. The mock prevents this test from being mistaken for a new live Workers AI inference.

## Additional cleanup

Removed a duplicate getPublicActionIntent method declaration from src/persistence/d1-heartbeat-repository.js. It was an identical duplicate and the second declaration had been overriding the first. This removes the bundler warning without changing behaviour.

Updated the temporary integration harness to report only safe response-shape metadata (field names, item/content types and text lengths), never generated text or prompt contents.

## Verification

- Full offline test suite: 387 passed, 0 failed, 0 skipped
- Both SQLite proofs: passed
- JavaScript syntax checks under src, tests and staging: passed
- git diff --check: passed
- The isolated test D1 still has exactly three settled test rows: 27 estimated, 6.659069 measured and 11.599945 measured Neurons; no pending reservations.
- The Cloudflare account has 65 Worker scripts; the temporary integration Worker is not listed.

## Live re-test limitation

A temporary test Worker bundle was uploaded with the corrected parser, but the authenticated invocation was blocked by the execution safety layer. The temporary Worker was confirmed absent afterward; no additional inference or D1 write occurred. The earlier Stage 71 result therefore remains the only live Worker writer result: measured D1 settlement succeeded, but draft acceptance was false.

## Outstanding

- Repeat the authenticated Worker binding test when a safe invocation path is available, and confirm an accepted GPT-OSS draft plus measured D1 settlement through the real Cloudflare AI binding.
- Verify the complete createRustyWorkerRuntime binding path with env.AI and test D1.
- The Moltbook already_following POST response remains unverified because that request can change follow state.
- V1 runtime deployment, Cron activation and public actions remain off.
