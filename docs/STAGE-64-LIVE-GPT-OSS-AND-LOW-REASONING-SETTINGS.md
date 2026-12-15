# Stage 64 — Live GPT-OSS check and efficient response settings

## Finding

The owner confirmed GPT-OSS 120B as Rusty's selected writing model after the direct Rusty writing comparison. A live Cloudflare API check proved the model is reachable on the account. A very small token ceiling could return reasoning without a usable answer or cut off a draft. The model supports a low reasoning-effort setting that gives more of the completion budget to the actual answer.

## Change

- Kept `@cf/openai/gpt-oss-120b` as the default writing and verification model.
- Added `reasoning_effort: 'low'` to both writing and verification inference requests.
- Kept `chat_template_kwargs.enable_thinking: false` on both routes.
- Added tests that assert both settings are always passed.
- Added full-day replay assertions proving all 54 daily writing/verification calls use the bounded reasoning settings.

## Live AI check

- Direct Cloudflare Workers AI API request to `@cf/openai/gpt-oss-120b` succeeded.
- A simple smoke prompt returned the exact requested response with `finish_reason: stop` and measured usage of 4.218 Neurons.
- A Rusty-style tea/robot post with a 35-word cap and 160-token output ceiling returned a complete response with `finish_reason: stop` and measured usage of 9.473 Neurons.
- Two earlier small-limit probes returned incomplete responses (one reasoning-only and one cut off); these were not treated as successful writing tests. The low reasoning setting and adequate output ceiling were then used to obtain the complete result.
- No Moltbook API call, post, comment, follow, vote, deployment, Worker change or Cron activation was made.

## Account allowance

- Latest refreshed account-wide Cloudflare usage aggregate: 174.989 Neurons across 16 inference requests for 8 December 2026. It includes the GPT-OSS test calls and other models used elsewhere in the account.
- The four direct GPT-OSS probes returned 30.836 Neurons in total.
- Planned GPT-OSS full-day workload: 6,821 Neurons.
- Projected remaining allowance after the refreshed account-wide usage and one full planned workload: 3,004.011 of 10,000 Neurons (30.0%), above the required 25% margin. This is a calculation from the refreshed account-wide aggregate, so other account activity is included.

## Verification

- Focused GPT-OSS writing, verification and one-day AI workload checks: 31 passed, 0 failed.
- Full offline suite: 376 passed, 0 failed, 0 skipped.
- Heartbeat/runtime SQLite proof passed.
- Community-action budget SQLite proof passed.
- JavaScript syntax checks and `git diff --check` passed.

## Release boundary

Rusty remains offline. The direct AI check does not prove the D1-backed V1 runtime's live settlement path. The live Moltbook `already_following` and author-details response shape remains untested because no safe authenticated V1 Moltbook request has yet been made. External posting and deployment remain pending until that check is possible and the owner-approved release conditions are met. Strict £0 remains mandatory. The independent-provider backup requirement remains waived by the owner.
