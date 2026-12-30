# Research query admission regex failure — pre-change audit

**Recorded:** 2026-12-30T18:07:04.276Z UTC
**PR:** #1611
**Reviewed candidate head:** 066575ab8937c27db201921a221e95375cf10eb5
**Observed in:** Source CI run 52808830409 and offline CPU profile run 52808830312.

## Exact cause

The runtime failures report `d1-query-bindings-not-admitted:research-records-by-kind-lane-read` and `research-records-by-kind-read`. In `src/research/d1-research-repository.js`, the validators for `research-records-by-kind-read`, `research-records-by-lane-read` and `research-records-by-kind-lane-read` use an over-escaped control-character character class: the source pattern contains two literal backslashes before each `u` escape. It therefore treats ordinary characters such as `u` and digits in valid kinds/lanes as disallowed, rejecting valid bindings before provider prepare.

The adjacent upsert/create validators already use the correct control-character range and provide the safe pattern to follow.

## Planned correction

- Correct only the three read-validator character classes to the actual control range `[\u0000-\u001f]`.
- Preserve exact SQL templates, parameter counts, bounded limits, kind/lane validation and default-deny admission.
- Add focused valid/invalid catalogue binding tests if existing coverage does not prove both cases.
- Re-run exact-head Source CI and offline CPU profile.

No provider SQL was executed for these rejected reads. No live D1, Cloudflare, Worker, Workflow, poller or Moltbook action.
