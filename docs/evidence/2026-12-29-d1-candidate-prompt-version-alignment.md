# D1 discussion-candidate prompt revision alignment

**Recorded:** 2026-12-29T22:13:20.046Z UTC  
**Reviewed and fixed on branch:** `fix/rusty-d1-daily-pacing-20261229`  
**Latest source/test commit at time of writing:** `fdbfc9ff3693dbadcefc1ce41ea9f5480f21d860`

## Finding

The D1 candidate selector contained a literal comparison against prompt version `rusty-final-v5-edge-aligned-first-pass-2026-12-19`. The shared policy in `src/research/discussion-candidate-policy.js` defines the current version as `rusty-final-v6-question-first-pass-2026-12-26`.

For an `ai-skipped` candidate rejected for `writing-quality-rejected` with a prior QA attempt and no more than one draft attempt, the shared policy allows a prompt-revision retry only when the candidate's saved prompt version differs from the current version. The stale SQL literal inverted the practical result:
- A v5 candidate was treated as terminal by SQL even though the shared policy considers it eligible for a v6 retry.
- A v6 candidate was treated as retryable by SQL even though the shared policy considers a rejection under the current prompt terminal.

This was a real selector/policy disagreement, not a query-performance inference.

## Fix

- `src/research/d1-research-repository.js` now imports and binds `INITIAL_DISCUSSION_PROMPT_VERSION` from the shared candidate policy instead of hard-coding v5.
- `tests/research/d1-research-repository.test.js` adds a real SQLite/D1-adapter regression with both a higher-scoring current-v6 rejection and a lower-scoring v5 rejection; the v5 candidate must be selected and the current-v6 rejection excluded.
- `tests/research/d1-repository.test.js` now asserts the shared current prompt constant instead of the stale literal.

## Verification

At the time of this record:
- Targeted research/editorial regression step on latest commit: PASS.
- Full offline test suite on latest commit: PASS.
- Exact-commit offline acceptance proof generation: PASS.
- Production build dry-run and byte-for-byte reproducibility: PASS.
- Isolated build and isolated runtime build with isolated D1/KV bindings: PASS.
- Offline verification regression checks: PASS.
- First-pass writing regression: PASS.
- Offline candidate CPU profile: PASS.
- Fast PR feedback was still running at the time of this record; no result is claimed for it here.

An earlier run on the intermediate commit failed because `tests/research/d1-repository.test.js` still expected the obsolete v5 parameter. That stale expectation was corrected in the latest commit, and the latest full source CI passed.

## Scope and safety

The fix aligns an existing D1 selector with its already-authoritative shared policy. It does not change the policy, public action limits, posting/comment behaviour, schemas or migrations. No Cloudflare/D1/KV production calls, Worker/Workflow actions, Moltbook interactions or deployments occurred. PR #1587 remains open and draft pending all remaining checks and review.