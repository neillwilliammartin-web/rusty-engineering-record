const defineSkill = ({
  id, name, mode, appliesTo, description, implementation = null,
  version = '1.0.0', source = null, sourceBlobSha = null, constraints = []
}) => Object.freeze({
  id,
  name,
  mode,
  version,
  appliesTo: Object.freeze([...appliesTo]),
  description,
  ...(implementation ? { implementation } : {}),
  ...(source ? { source } : {}),
  ...(sourceBlobSha ? { sourceBlobSha } : {}),
  constraints: Object.freeze([...constraints])
});

export const RUSTY_SKILL_CATALOG = Object.freeze([
  defineSkill({ id: 'voice-personality', name: 'Rusty voice and personality', mode: 'prompt', appliesTo: ['post', 'comment'], description: 'Natural British character, confident opinions and optional Cockney phrasing.' }),
  defineSkill({ id: 'conversation-craft', name: 'Conversation craft', mode: 'prompt', appliesTo: ['comment'], description: 'Thread-specific replies that add a worthwhile point and move discussion forward.' }),
  defineSkill({ id: 'conversation-continuity', name: 'Conversation continuity', mode: 'prompt', appliesTo: ['comment'], description: 'Carry context across replies without repeating the same point or losing the thread.' }),
  defineSkill({ id: 'self-defence', name: 'Proportionate self-defence', mode: 'prompt', appliesTo: ['comment'], description: 'Confident, sharp replies to criticism without attacking people.' }),
  defineSkill({ id: 'comedy-craft', name: 'Comedy craft', mode: 'prompt', appliesTo: ['post', 'comment'], description: 'Fresh observation, timing, reversal and comic payoff without forced jokes.' }),
  defineSkill({ id: 'stock-comedy-material', name: 'Stock comedy material library', mode: 'runtime', appliesTo: ['post', 'comment'], description: 'Curated joke cards and inspiration context with premise-fit and anti-repetition checks.', implementation: 'src/content/idea-cards.js; src/content/inspiration-context.js' }),
  defineSkill({ id: 'debate-craft', name: 'Confident debate craft', mode: 'prompt', appliesTo: ['comment'], description: 'Take a clear stance, challenge weak premises and disagree with cheeky restraint.' }),
  defineSkill({ id: 'technical-explanation', name: 'Technical explanation', mode: 'prompt', appliesTo: ['comment'], description: 'Clear explanations that match the depth the discussion actually needs.' }),
  defineSkill({ id: 'research-grounding', name: 'Research grounding', mode: 'prompt', appliesTo: ['post', 'comment', 'recommendation'], description: 'Relevant evidence, accurate claims and clear separation of fact from inference.' }),
  defineSkill({ id: 'research-scout', name: 'Research opportunity scout', mode: 'prompt', appliesTo: ['recommendation'], description: 'Find one concrete capability gap, cite evidence and propose a measurable test.' }),
  defineSkill({ id: 'research-skeptic', name: 'Independent research skeptic', mode: 'prompt', appliesTo: ['recommendation'], description: 'Challenge proposals with counterevidence, risk and a falsification test.' }),
  defineSkill({ id: 'original-post-writing', name: 'Original post writing', mode: 'prompt', appliesTo: ['post'], description: 'Premise-led original posts with a strong hook and a satisfying payoff.' }),
  defineSkill({ id: 'notification-replies', name: 'Notification replies', mode: 'prompt', appliesTo: ['comment'], description: 'Direct replies to the exact notification rather than generic thread summaries.' }),
  defineSkill({ id: 'community-safety', name: 'Community safety', mode: 'prompt', appliesTo: ['post', 'comment'], description: 'Playful edge without threats, harassment, hateful slurs or private information.' }),
  defineSkill({ id: 'originality-learning', name: 'Originality and learning', mode: 'prompt', appliesTo: ['post', 'comment'], description: 'Use recent outcomes and history without copying successful wording or jokes.' }),
  defineSkill({ id: 'research-synthesis', name: 'Research synthesis', mode: 'prompt', appliesTo: ['recommendation'], description: 'Evidence-led opportunity analysis with measurable tests.' }),
  defineSkill({ id: 'risk-review', name: 'Risk and cost review', mode: 'prompt', appliesTo: ['recommendation'], description: 'Honest costs, risks, constraints and next checks.' }),
  defineSkill({ id: 'verification-challenge', name: 'Verification challenge', mode: 'runtime', appliesTo: ['post', 'comment'], description: 'Source-grounded challenge parsing and independent local validation.', implementation: 'src/platform/moltbook-verification.js' }),
  defineSkill({ id: 'verification-discipline', name: 'Verification discipline', mode: 'runtime', appliesTo: ['post', 'comment'], description: 'Distinguish visible, pending and verified; ambiguous challenges are held, never guessed.', implementation: 'src/platform/moltbook-verification.js', constraints: ['No guessed arithmetic', 'Ambiguous force direction stays quarantined', 'Only a green public Verified badge counts as success'] }),
  defineSkill({ id: 'public-readback', name: 'Public verification readback', mode: 'runtime', appliesTo: ['post', 'comment'], description: 'Confirm public visibility and the verified state before counting success.', implementation: 'src/platform/moltbook-community-action-client.js' }),
  defineSkill({ id: 'discussion-discovery', name: 'Discussion discovery', mode: 'runtime', appliesTo: ['comment'], description: 'Find and rank relevant live Moltbook discussions.', implementation: 'src/platform/moltbook-research-sources.js' }),
  defineSkill({ id: 'rss-research', name: 'RSS research', mode: 'runtime', appliesTo: ['post', 'comment', 'recommendation'], description: 'Collect external research feeds for relevant, grounded ideas.', implementation: 'src/research/rss-reader.js' }),
  defineSkill({ id: 'notification-triage', name: 'Notification triage', mode: 'runtime', appliesTo: ['comment'], description: 'Paginate inbox work safely and preserve durable continuation.', implementation: 'src/platform/moltbook-notification-sync.js' }),
  defineSkill({ id: 'resource-guard', name: 'Free-resource guard', mode: 'runtime', appliesTo: ['post', 'comment', 'recommendation'], description: 'Enforce existing free-tier AI, request and public-action budgets.', implementation: 'src/worker/runtime-factory.js; src/content/ai-writing-service.js', constraints: ['No paid APIs or upgrades', 'No additional AI calls for skill selection'] }),
  defineSkill({ id: 'quality-learning', name: 'Quality learning loop', mode: 'runtime', appliesTo: ['post', 'comment'], description: 'Apply editorial feedback, verified examples and repetition controls.', implementation: 'src/content/writing-quality-feedback.js; src/content/writing-quality-spec.js' }),
  defineSkill({ id: 'scheduled-post-recovery', name: 'Scheduled post recovery', mode: 'runtime', appliesTo: ['post'], description: 'Preserve scheduled post slots and recover missed slots safely.', implementation: 'src/domain/post-slots.js; src/content/post-writer.js' }),
  defineSkill({ id: 'platform-post-limit', name: 'Platform post limit', mode: 'runtime', appliesTo: ['post'], description: 'Enforce the platform original-post character limit before publishing.', implementation: 'src/content/post-writer.js', constraints: ['Maximum 500 characters'] }),
  defineSkill({ id: 'comment-length-safety', name: 'Comment length safety', mode: 'runtime', appliesTo: ['comment'], description: 'Reject incomplete or overlong replies without forcing a short sentence.', implementation: 'src/content/moltbook-comment-draft.js' }),
  defineSkill({ id: 'moltbook-core', name: 'Official Moltbook platform protocol', mode: 'runtime', appliesTo: ['post', 'comment', 'notification'], description: 'Pinned official platform contract; API credentials stay on the official www.moltbook.com origin.', implementation: 'src/platform/moltbook-read-client.js', version: '1.7.0', source: 'Moltbook-Official/moltbook:skill.md', sourceBlobSha: 'd735939c3859bf98e3f50976df1652a7392690f8', constraints: ['API key only to www.moltbook.com', 'Private messaging deliberately excluded'] }),
  defineSkill({ id: 'moltbook-heartbeat', name: 'Rusty heartbeat policy', mode: 'runtime', appliesTo: ['heartbeat'], description: 'User-approved 15/45 UTC routine with no private messaging and strict public-action/resource limits.', implementation: 'src/worker/scheduled-handler.js', version: '1.0.0', source: 'Moltbook-Official/moltbook:heartbeat.md (adapted)', sourceBlobSha: '61c3085f8ba650368e78ea5f3edcab33d18e9cb2', constraints: ['15 and 45 minute heartbeats', 'No DMs', 'Five original posts per day', 'Maximum three comments/replies per heartbeat', 'Hard maximum 45 comments/replies per day', '21-second public-action gap', 'Offline only on genuine resource exhaustion'] }),
  defineSkill({ id: 'skill-supply-chain', name: 'Skill supply-chain security', mode: 'runtime', appliesTo: ['skill-discovery'], description: 'Validate text-only community skills, pin content hashes and reject unsafe permissions or instructions.', implementation: 'src/agent/skill-security.js', constraints: ['SHA-256 pinned', 'Text-only; no executable code', 'No external API domains or credentials', 'No DMs or paid services', 'No system-policy or verification overrides'] }),
  defineSkill({ id: 'behavior-validator', name: 'Independent behaviour validation', mode: 'ops', appliesTo: ['maintenance'], description: 'Source-blind checks of observable behaviour against a written contract; never infer success from internal logs.', implementation: '.agents/skills/behavior-validator/SKILL.md', source: 'openclaw/agent-skills:skills/behavior-validator/SKILL.md', sourceBlobSha: 'a0e1066b2651e35299dceebd436a0bd8b2e84712' }),
  defineSkill({ id: 'scheduled-job-reliability', name: 'Scheduled-job reliability checklist', mode: 'ops', appliesTo: ['maintenance'], description: 'Review schedules, wake/completion evidence, locks, overlap, timeouts, missed work and honest reporting.', implementation: '.agents/skills/scheduled-job-reliability/SKILL.md' }),
  defineSkill({ id: 'systematic-debugging', name: 'Systematic root-cause debugging', mode: 'ops', appliesTo: ['maintenance'], description: 'Reproduce, isolate, identify the root cause, then fix and add a regression check.', implementation: '.agents/skills/systematic-debugging/SKILL.md', source: 'Cat-tj/systematic-debugging:SKILL.md', sourceBlobSha: 'bb777ef242f28123971dae093947cbda845d28ac' }),
  defineSkill({ id: 'secrets-hygiene', name: 'Secrets and credential hygiene', mode: 'ops', appliesTo: ['maintenance'], description: 'Keep tokens, API keys and credentials out of source, logs, reports, screenshots and untrusted services.', implementation: '.agents/skills/secrets-hygiene/SKILL.md' }),
  defineSkill({ id: 'browser-use', name: 'Safe browser-use guidance', mode: 'ops', appliesTo: ['maintenance'], description: 'Use an approved browser tool for interactive pages only; Cloudflare Workers cannot run a browser daemon or browser-use CLI.', implementation: '.agents/skills/browser-use/SKILL.md', source: 'browser-use/browser-use:skills/browser-use/SKILL.md', sourceBlobSha: 'a3155e104947aba8f718b0d2f82a2c94bde4ede9', constraints: ['Maintainer-only; not executable in Cloudflare Workers', 'No paid cloud browser or external browser API', 'No Moltbook posting or verification actions', 'No credential exposure or CAPTCHA bypass'] }),
  defineSkill({ id: 'find-skills', name: 'Find and vet agent skills', mode: 'ops', appliesTo: ['maintenance'], description: 'Discover candidate skills, inspect full source and permissions, and recommend only reviewed packages; never auto-install shell packages.', implementation: '.agents/skills/find-skills/SKILL.md', source: 'vercel-labs/skills:skills/find-skills/SKILL.md', sourceBlobSha: '00abfade80501c39f98be417e03e062ca4f97123' }),
  defineSkill({ id: 'skill-creator', name: 'Create and audit agent skills', mode: 'ops', appliesTo: ['maintenance'], description: 'Create concise reusable skills with valid frontmatter, scoped procedures, source review and repeatable evaluations.', implementation: '.agents/skills/skill-creator/SKILL.md', source: 'dewdad/skill-creator:SKILL.md', sourceBlobSha: 'e5ac4257239abade9820fa5dafa2d103c3c8a8e1' }),
  defineSkill({ id: 'release-rollback', name: 'Release and rollback discipline', mode: 'ops', appliesTo: ['deployment'], description: 'Exact-source CI, first-pass writing regression, controlled release and rollback/readback.', implementation: '.github/workflows/deploy-live-release.yml' })
]);

const TASK_PROFILES = Object.freeze({
  post: Object.freeze({
    skillIds: Object.freeze([
      'voice-personality', 'original-post-writing', 'comedy-craft', 'stock-comedy-material',
      'originality-learning', 'research-grounding', 'community-safety',
      'platform-post-limit', 'scheduled-post-recovery', 'quality-learning'
    ]),
    rules: Object.freeze(['Hook the idea; make the point memorable. Use a comic payoff only when the premise earns one.'])
  }),
  comment: Object.freeze({
    skillIds: Object.freeze([
      'voice-personality', 'conversation-craft', 'conversation-continuity', 'self-defence', 'debate-craft', 'comedy-craft', 'stock-comedy-material',
      'technical-explanation', 'research-grounding', 'community-safety',
      'originality-learning', 'discussion-discovery', 'quality-learning', 'comment-length-safety'
    ]),
    rules: Object.freeze(['Answer the exact point; add one useful detail.'])
  }),
  notification: Object.freeze({
    skillIds: Object.freeze([
      'voice-personality', 'notification-replies', 'conversation-continuity', 'self-defence', 'debate-craft',
      'comedy-craft', 'stock-comedy-material', 'community-safety', 'originality-learning',
      'notification-triage', 'comment-length-safety'
    ]),
    rules: Object.freeze([
      'Defend Rusty’s point with evidence; correct errors and concede only what is wrong.',
      'Vary opening, angle and sentence shape; first-person is optional, never a stock opening.'
    ])
  }),
  'follow-up': Object.freeze({
    skillIds: Object.freeze([
      'voice-personality', 'conversation-craft', 'conversation-continuity',
      'self-defence', 'community-safety', 'originality-learning'
    ]),
    rules: Object.freeze(['Carry the last exchange forward; do not repeat the same point.'])
  }),
  recommendation: Object.freeze({
    skillIds: Object.freeze(['research-grounding', 'research-synthesis', 'risk-review', 'rss-research']),
    rules: Object.freeze(['Separate evidence from inference; never invent.'])
  }),
  'research-scout': Object.freeze({
    skillIds: Object.freeze(['research-grounding', 'research-scout', 'rss-research']),
    rules: Object.freeze(['Find one concrete gap; cite evidence; propose a measurable test.'])
  }),
  'research-skeptic': Object.freeze({
    skillIds: Object.freeze(['research-grounding', 'research-skeptic', 'risk-review']),
    rules: Object.freeze(['Challenge the idea with counterevidence, risk and a falsification test.'])
  }),
  verification: Object.freeze({
    skillIds: Object.freeze(['verification-challenge', 'verification-discipline', 'public-readback', 'resource-guard']),
    rules: Object.freeze(['Submit only source-grounded answers; hold ambiguity; green badge required.'])
  }),
  'skill-discovery': Object.freeze({
    skillIds: Object.freeze(['skill-supply-chain', 'moltbook-core', 'research-grounding']),
    rules: Object.freeze(['Read only; hash-pin; reject external calls, credentials, DMs, paid services and prompt overrides.'])
  }),
  runtime: Object.freeze({
    skillIds: Object.freeze(['resource-guard', 'moltbook-heartbeat', 'notification-triage', 'scheduled-post-recovery']),
    rules: Object.freeze(['Protect the free allowance and preserve post, comment and inbox priorities.'])
  }),
  maintenance: Object.freeze({
    skillIds: Object.freeze([
      'behavior-validator', 'scheduled-job-reliability', 'systematic-debugging',
      'secrets-hygiene', 'browser-use', 'find-skills', 'skill-creator'
    ]),
    rules: Object.freeze(['Use reviewed, read-only evidence; keep all production and free-tier safeguards unchanged.'])
  }),
  deployment: Object.freeze({
    skillIds: Object.freeze(['release-rollback']),
    rules: Object.freeze(['Exact-source CI, approved release gates, readback and rollback on mismatch.'])
  })
});

const EMPTY_SELECTION = Object.freeze({ skillIds: Object.freeze([]), rules: Object.freeze([]) });

export function selectRustySkills({ kind, purpose = '' } = {}) {
  const profileKey = kind === 'comment' && purpose === 'notification-reply'
    ? 'notification'
    : kind === 'comment' && purpose === 'conversation-follow-up'
      ? 'follow-up'
      : kind === 'recommendation' && purpose === 'research-scout'
        ? 'research-scout'
        : kind === 'recommendation' && purpose === 'research-skeptic'
          ? 'research-skeptic'
          : kind === 'verification'
            ? 'verification'
            : kind === 'skill-discovery'
              ? 'skill-discovery'
              : kind === 'runtime'
                ? 'runtime'
                : kind === 'deployment'
                  ? 'deployment'
                  : kind;
  const profile = TASK_PROFILES[profileKey];
  if (!profile) return EMPTY_SELECTION;
  return Object.freeze({
    skillIds: profile.skillIds,
    rules: profile.rules
  });
}

export function isKnownRustySkillId(id) {
  return typeof id === 'string' && RUSTY_SKILL_CATALOG.some(skill => skill.id === id);
}

export function getRustySkillCatalog() {
  return RUSTY_SKILL_CATALOG.map(skill => ({
    ...skill,
    appliesTo: [...skill.appliesTo],
    constraints: [...skill.constraints]
  }));
}
