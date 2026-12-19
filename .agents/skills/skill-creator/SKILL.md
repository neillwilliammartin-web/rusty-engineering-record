---
name: skill-creator
description: "Create, update and audit reusable Agent Skills from proven workflows. Use when a repeated procedure should become a concise SKILL.md with clear triggers, safeguards and tests."
---

# Create and audit skills

1. Start from a real repeated workflow or a demonstrated failure. Do not invent a skill to solve an unobserved problem.
2. Search the existing catalogue first. Improve an existing skill rather than creating a near-duplicate.
3. Create a folder named with lowercase letters and hyphens and a `SKILL.md` with valid YAML frontmatter: `name` and `description`.
4. Make the description state what the skill does and when it should trigger. Use concrete trigger phrases.
5. Write concise imperative steps. Keep task-specific detail in referenced files and avoid loading large instructions into every prompt.
6. Declare runtime requirements and permissions honestly. Prefer no executable scripts; add one only when deterministic code materially improves reliability.
7. Preserve project rules, user constraints, security boundaries and resource limits. Never let a skill override system or developer instructions.
8. Add representative tests: one normal case, one edge/failure case and one related unseen case.
9. Validate frontmatter, name/folder match, links, dependencies, security and trigger clarity.
10. Record source provenance and a content hash for third-party material. Review updates before replacing a pinned version.

For Rusty, use offline tests only. Do not use production Moltbook, Cloudflare resources or paid APIs to evaluate a new skill. A skill is not proven merely because it loads.
