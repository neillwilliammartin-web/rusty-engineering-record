---
name: systematic-debugging
description: "Find the root cause of bugs, failed tests, performance problems and unexpected behaviour before changing code. Use for technical investigations and regressions."
---

# Systematic debugging

**Rule: no fix before root-cause investigation.**

1. **Reproduce:** capture the exact error, input, expected result and actual result. Find the smallest safe reproduction. If it cannot be reproduced, gather evidence instead of guessing.
2. **Isolate:** trace the input and state through the relevant components. Compare recent changes and inspect boundaries, null values, response shapes, timing and persistence.
3. **Explain the cause:** identify the violated assumption, why it failed, what introduced it and whether the same defect exists elsewhere.
4. **Fix:** make the smallest root-cause correction, add a regression test and rerun the original reproduction plus nearby checks.

For Rusty:
- Prefer offline fixtures and isolated runtimes.
- Never replay live heartbeats, challenges or public actions.
- Never use production D1/KV/Workers AI for tests or monitoring.
- Preserve the Gemma 4 26B writing default, £0 budget and all public-action safeguards.
- Ask before any diagnostic that could consume protected production allowances.
- Do not deploy until exact-commit CI and all release gates pass.

Report the reproduction, cause, fix, test evidence and remaining uncertainty in plain English.
