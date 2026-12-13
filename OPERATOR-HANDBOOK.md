## v153 backlog reliability repair — 2026-12-13T16:33:47.006Z (RUSTY-20261213-1600-002)

- Scheduled-post first-pass prompts must teach all five independent editorial categories: originality, specificity, Rusty personality, reader value and wit/edge. Target 2/2 in each and at least 9/10 overall. Preserve the per-category floor, premise alignment and 9/10 pass threshold.
- Keep the approved task and grounded seed separate from failed-category repair guidance. Compact the feedback without dropping the actual subject, seed or task. The model's one internal editorial repair and the heartbeat's deferred retry share a single repair allowance; technical retries must not silently grant another editorial rewrite.
- Verification correction remains evidence-led. If two independent parses repeat the same deterministic operation-evidence failure and the source has no explicit operation cue, stop redundant correction calls and hold the challenge. If the source has a clear explicit cue that may have been misread, retain the bounded correction path. Ambiguous force direction remains quarantined; no guessed answer or uncertain answer replay.
- Public readback is observability and reconciliation, never a global gate on fresh unrelated posting/commenting. Readback-only recovery does not count as a write or consume write pacing. Protect the individual uncertain action from resubmission until authoritative evidence resolves it.
- Profile-feed parent metadata may be omitted. For exact-ID matches, treat omission as unknown only when ID, text, author and target post match; explicit parent mismatch remains negative. Thread-specific checks remain strict.
- No editorial threshold reduction, extra repair, challenge evidence relaxation, one-use bypass, AI quota increase, paid spend, production D1 mutation or Cron change was made.

---

undefined