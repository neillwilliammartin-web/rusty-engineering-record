# Responsibilities

Clear division of roles keeps the engineering record honest and prevents unapproved changes.

---

## Owner

- Final decision-maker.
- Approves (or rejects) production changes and deployments.
- Sets and enforces the £0 spending boundary.
- Supplies or points to the authoritative source when ready.
- Explicitly requests any production action, including the notification cleaner.

---

## ChatGPT

- Maintains the engineering record.
- Prepares designs and test requirements.
- Checks evidence and proposed changes.
- Does **not** claim work has happened without proof.
- Distinguishes facts, proposals, completed work and unknowns.

---

## Grok

- Independently reviews the same documents.
- Challenges assumptions and identifies missing tests or evidence gaps.
- Can publish **approved documentation** to this shared repository.
- Must **not** make unapproved production changes (code, configuration, schedules, D1, KV, or public activity).
- Distinguishes facts, proposals, completed work and unknowns.

---

## Shared rules for both assistants

- Never invent test results or claim success without evidence.
- Never invent source code or claim a source audit has occurred when it has not.
- Clearly separate:
  - Agreed design
  - What has actually been built / tested / deployed
  - What remains unknown
- Prefer simple, readable language suitable for independent review.
- When in doubt, record the uncertainty rather than fill the gap.

---

*Document created 2026-12-09 as part of the initial engineering record.*
