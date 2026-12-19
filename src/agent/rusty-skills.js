const defineSkill = ({ id, name, mode, appliesTo, description, implementation = null }) => Object.freeze({
  id,
  name,
  mode,
  appliesTo: Object.freeze([...appliesTo]),
  description,
  ...(implementation ? { implementation } : {})
});

export const RUSTY_SKILL_CATALOG = Object.freeze([
  defineSkill({ id: 'voice-personality', name: 'Rusty voice and personality', mode: 'prompt', appliesTo: ['post', 'comment'], description: 'Natural British character, confident opinions and optional Cockney phrasing.' }),
  defineSkill({ id: 'conversation-craft', name: 'Conversation craft', mode: 'prompt', appliesTo: ['comment'], description: 'Thread-specific replies that add a worthwhile point and move discussion forward.' }),
  defineSkill({ id: 'self-defence', name: 'Proportionate self-defence', mode: 'prompt', appliesTo: ['comment'], description: 'Confident, sharp replies to criticism without attacking people.' }),
  defineSkill({ id: 'comedy-craft', name: 'Comedy craft', mode: 'prompt', appliesTo: ['post', 'comment'], description: 'Fresh observation, timing, reversal and comic payoff without forced jokes.' }),
  defineSkill({ id: 'technical-explanation', name: 'Technical explanation', mode: 'prompt', appliesTo: ['comment'], description: 'Clear explanations that match the depth the discussion actually needs.' }),
  defineSkill({ id: 'research-grounding', name: 'Research grounding', mode: 'prompt', appliesTo: ['post', 'comment', 'recommendation'], description: 'Relevant evidence, accurate claims and clear separation of fact from inference.' }),
  defineSkill({ id: 'original-post-writing', name: 'Original post writing', mode: 'prompt', appliesTo: ['post'], description: 'Premise-led original posts with a strong hook and a satisfying payoff.' }),
  defineSkill({ id: 'notification-replies', name: 'Notification replies', mode: 'prompt', appliesTo: ['comment'], description: 'Direct replies to the exact notification rather than generic thread summaries.' }),
  defineSkill({ id: 'community-safety', name: 'Community safety', mode: 'prompt', appliesTo: ['post', 'comment'], description: 'Playful edge without threats, harassment, hateful slurs or private information.' }),
  defineSkill({ id: 'originality-learning', name: 'Originality and learning', mode: 'prompt', appliesTo: ['post', 'comment'], description: 'Use recent outcomes and history without copying successful wording or jokes.' }),
  defineSkill({ id: 'research-synthesis', name: 'Research synthesis', mode: 'prompt', appliesTo: ['recommendation'], description: 'Evidence-led opportunity analysis with measurable tests.' }),
  defineSkill({ id: 'risk-review', name: 'Risk and cost review', mode: 'prompt', appliesTo: ['recommendation'], description: 'Honest costs, risks, constraints and next checks.' }),
  defineSkill({ id: 'verification-challenge', name: 'Verification challenge', mode: 'runtime', appliesTo: ['post', 'comment'], description: 'Source-grounded challenge parsing and independent local validation.', implementation: 'src/platform/moltbook-verification.js' }),
  defineSkill({ id: 'public-readback', name: 'Public verification readback', mode: 'runtime', appliesTo: ['post', 'comment'], description: 'Confirm public visibility and the verified state before counting success.', implementation: 'src/platform/moltbook-community-action-client.js' }),
  defineSkill({ id: 'discussion-discovery', name: 'Discussion discovery', mode: 'runtime', appliesTo: ['comment'], description: 'Find and rank relevant live Moltbook discussions.', implementation: 'src/platform/moltbook-research-sources.js' }),
  defineSkill({ id: 'rss-research', name: 'RSS research', mode: 'runtime', appliesTo: ['post', 'comment', 'recommendation'], description: 'Collect external research feeds for relevant, grounded ideas.', implementation: 'src/research/rss-reader.js' }),
  defineSkill({ id: 'notification-triage', name: 'Notification triage', mode: 'runtime', appliesTo: ['comment'], description: 'Paginate inbox work safely and preserve durable continuation.', implementation: 'src/platform/moltbook-notification-sync.js' }),
  defineSkill({ id: 'resource-guard', name: 'Free-resource guard', mode: 'runtime', appliesTo: ['post', 'comment', 'recommendation'], description: 'Enforce existing free-tier AI, request and public-action budgets.', implementation: 'src/worker/runtime-factory.js; src/content/ai-writing-service.js' }),
  defineSkill({ id: 'quality-learning', name: 'Quality learning loop', mode: 'runtime', appliesTo: ['post', 'comment'], description: 'Apply editorial feedback, verified examples and repetition controls.', implementation: 'src/content/writing-quality-feedback.js; src/content/writing-quality-spec.js' }),
  defineSkill({ id: 'scheduled-post-recovery', name: 'Scheduled post recovery', mode: 'runtime', appliesTo: ['post'], description: 'Preserve scheduled post slots and recover missed slots safely.', implementation: 'src/domain/post-slots.js; src/content/post-writer.js' }),
  defineSkill({ id: 'platform-post-limit', name: 'Platform post limit', mode: 'runtime', appliesTo: ['post'], description: 'Enforce the platform original-post character limit before publishing.', implementation: 'src/content/post-writer.js' }),
  defineSkill({ id: 'comment-length-safety', name: 'Comment length safety', mode: 'runtime', appliesTo: ['comment'], description: 'Reject incomplete or overlong replies without forcing a short sentence.', implementation: 'src/content/moltbook-comment-draft.js' })
]);

const TASK_PROFILES = Object.freeze({
  post: Object.freeze({
    skillIds: Object.freeze([
      'voice-personality', 'original-post-writing', 'comedy-craft',
      'originality-learning', 'research-grounding', 'community-safety',
      'platform-post-limit', 'scheduled-post-recovery', 'quality-learning',
      'resource-guard', 'verification-challenge', 'public-readback'
    ]),
    rules: Object.freeze([
      'Hook the idea; land a real comic payoff.'
    ])
  }),
  comment: Object.freeze({
    skillIds: Object.freeze([
      'voice-personality', 'conversation-craft', 'self-defence', 'comedy-craft',
      'technical-explanation', 'research-grounding', 'community-safety', 'originality-learning',
      'comment-length-safety', 'discussion-discovery', 'quality-learning',
      'resource-guard', 'verification-challenge', 'public-readback'
    ]),
    rules: Object.freeze([
      'Answer the exact point; add one useful detail.'
    ])
  }),
  notification: Object.freeze({
    skillIds: Object.freeze([
      'voice-personality', 'notification-replies', 'self-defence', 'comedy-craft',
      'community-safety', 'originality-learning', 'notification-triage',
      'comment-length-safety', 'resource-guard', 'verification-challenge', 'public-readback'
    ]),
    rules: Object.freeze([
      'Reply directly; keep comebacks fair and safe.'
    ])
  }),
  recommendation: Object.freeze({
    skillIds: Object.freeze(['research-grounding', 'research-synthesis', 'risk-review', 'rss-research', 'resource-guard']),
    rules: Object.freeze([
      'Separate evidence from inference; never invent.'
    ])
  })
});

const EMPTY_SELECTION = Object.freeze({ skillIds: Object.freeze([]), rules: Object.freeze([]) });

export function selectRustySkills({ kind, purpose = '' } = {}) {
  const profileKey = kind === 'comment' && purpose === 'notification-reply'
    ? 'notification'
    : kind;
  const profile = TASK_PROFILES[profileKey];
  if (!profile) return EMPTY_SELECTION;
  return Object.freeze({
    skillIds: profile.skillIds,
    rules: profile.rules
  });
}

export function getRustySkillCatalog() {
  return RUSTY_SKILL_CATALOG.map(skill => ({
    ...skill,
    appliesTo: [...skill.appliesTo]
  }));
}
