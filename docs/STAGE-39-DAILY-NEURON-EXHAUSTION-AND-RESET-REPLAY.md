> **Superseded by Stage 40:** the 9,000-Neuron working limit and 1,000-Neuron reserve recorded below belonged to the retired budget design. They are not the V1 budget and must not be reused. Stage 40 recalculates V1 from its actual route prompts, output limits and workload.

# Stage 39 — Full-day Neuron limit and UTC reset replay

Date: 8 December 2026

## Purpose

Strengthen the full-day workload test so it checks both a realistic mixed day and the point where the daily AI working allowance refuses further drafts.

## Mixed-day replay

The existing one-day replay uses the real accounted writing service and a fake Workers AI response. It covers five scheduled original posts, 25 ordinary community comments, three joined-conversation follow-ups, two first comments on new discussions, 15 notification replies, and four independent verification parses. It checks the usage totals by purpose, measured versus estimated usage, no pending or unverified charges, and the 9,000 working / 10,000 daily / 1,000 protected reserve limits.

## Exhaustion and reset replay

Added a second replay using a large but allowed writing context and a matching high measured Neuron cost. Nine drafts are accepted. The tenth reservation is refused before another AI call is made. The report confirms 8,190 Neurons used, 810 remaining in the working allowance, a 9,000 working limit, a 10,000 daily limit, and the separate 1,000 protected reserve. At 00:00 UTC the next day, a new scheduled-post draft is accepted and the daily report resets to 910 used and 8,090 remaining.

The replay deliberately matches the reported AI usage to a prompt large enough to justify that reservation; an earlier trial using a tiny prompt with an artificially inflated usage figure was discarded as an unrealistic mismatch.

## Priority and scope

The existing heartbeat test also verifies that a due original post is selected before a lower-priority comment. The mixed-day replay checks all major AI-writing purposes, while the separate conversation replay continues to cover return visits across 30 days.

## Verification

- Full offline test suite: 351 passed, 0 failed.
- `git diff --check`: passed.
- No network access, live Moltbook writes, deployment, or production heartbeat.
- No paid services, upgrades, or paid provisioning.

## Next work

Continue testing the full-day queue and recovery behaviour: ensure a held scheduled post remains queued for a later safe attempt, verify the notification and ordinary-comment limits stay separate, and test restart recovery without duplicate posts or replies. Keep production untouched.
