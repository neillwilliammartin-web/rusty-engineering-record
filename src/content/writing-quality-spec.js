import { MOLTBOOK_POST_BODY_MAX_CHARACTERS } from '../domain/moltbook-limits.js';

/**
 * Rusty's recovered editorial standard.
 *
 * Generation and review are deliberately separate. This local reviewer scores
 * originality, specificity, personality, reader value and wit/edge independently of the
 * model's own self-assessment. Safety, privacy and factual accuracy remain
 * hard overrides and cannot be compensated for by a high score.
 */
export const EDITORIAL_SCORE_CATEGORIES = Object.freeze([
  'originality', 'specificity', 'personality', 'readerValue', 'witAndEdge'
]);

export const EDITORIAL_SCORE_RULES = Object.freeze({
  minimumPerCategory: 1,
  minimumTotal: 7,
  maximumTotal: 10,
  goldMinimum: 10,
  silverMinimum: 7,
  rewriteLimit: 2
});

export const COMMENT_EDITORIAL_SCORE_RULES = Object.freeze({
  minimumTotal: 6,
  requiredCategories: Object.freeze(['originality', 'specificity', 'readerValue']),
  requiredCategoryMinimums: Object.freeze({ originality: 1, specificity: 2, readerValue: 1 })
});

export const POST_FORMAT_RULES = Object.freeze({
  minimumWords: null,
  preferredMinimumWords: null,
  maximumWords: null,
  minimumSentences: 1,
  maximumSentences: null,
  maximumCharacters: MOLTBOOK_POST_BODY_MAX_CHARACTERS
});

const EDITORIAL_CATEGORY_SLUGS = Object.freeze({
  originality: 'originality',
  specificity: 'specificity',
  personality: 'personality',
  readerValue: 'reader-value',
  witAndEdge: 'wit-and-edge'
});

export function buildEditorialLessonReasons(review, kind = 'comment') {
  if (!review || typeof review !== 'object' || !review.scores || typeof review.scores !== 'object') return [];
  const reasons = [];
  // Specific hard editorial defects must reach the next prompt before broad
  // score nudges. Compact comment prompts may retain only one lesson.
  if (Array.isArray(review.failedCategories) && review.failedCategories.includes('technicalOverload')) {
    reasons.push('editorial-plain-language-below-minimum');
  }
  if (Array.isArray(review.failedCategories) && review.failedCategories.includes('premiseAlignment')) {
    reasons.push('editorial-premise-alignment-below-minimum');
  }
  if (Array.isArray(review.failedCategories) && review.failedCategories.includes('questionAlignment')) {
    reasons.push('editorial-question-alignment-below-minimum');
  }
  if (Array.isArray(review.failedCategories) && review.failedCategories.includes('postFormat')) {
    reasons.push('editorial-post-format-below-minimum');
  }
  if (Array.isArray(review.failedCategories) && review.failedCategories.includes('genericComment')) {
    reasons.push('editorial-generic-comment-below-minimum');
  }
  if (Array.isArray(review.failedCategories) && review.failedCategories.includes('catchwordOnly')) {
    reasons.push('editorial-catchword-only-below-minimum');
  }
  const minimumTotal = kind === 'comment'
    ? COMMENT_EDITORIAL_SCORE_RULES.minimumTotal
    : EDITORIAL_SCORE_RULES.minimumTotal;
  const requiredCategories = kind === 'comment'
    ? COMMENT_EDITORIAL_SCORE_RULES.requiredCategories
    : EDITORIAL_SCORE_CATEGORIES;
  const requiredCategoryMinimums = kind === 'comment'
    ? COMMENT_EDITORIAL_SCORE_RULES.requiredCategoryMinimums : null;
  for (const category of requiredCategories) {
    const score = review.scores[category];
    if (!Number.isFinite(score)) continue;
    const slug = EDITORIAL_CATEGORY_SLUGS[category];
    const categoryMinimum = Number.isFinite(requiredCategoryMinimums?.[category])
      ? requiredCategoryMinimums[category] : EDITORIAL_SCORE_RULES.minimumPerCategory;
    if (score < categoryMinimum) {
      reasons.push('editorial-' + slug + '-below-minimum');
    } else if (score < 2 && Number.isFinite(review.total) && review.total < minimumTotal) {
      reasons.push('editorial-' + slug + '-needs-improvement');
    }
  }
  if (Number.isFinite(review.total) && review.total < minimumTotal) {
    reasons.push('editorial-score-below-threshold');
  }
  return [...new Set(reasons)];
}

export const WRITING_LESSON_GUIDANCE = Object.freeze({
  'draft must be an object': 'Rebuild the draft object from trusted application data before asking the model to write.',
  'card ID is missing': 'Use the approved idea card identity; never fabricate or omit provenance.',
  'draft ID is missing': 'Create a fresh deterministic draft identifier from the approved slot and text.',
  'post text must be trimmed text': 'Return only the finished, whitespace-normalised post text.',
  'post has no approved idea seed': 'Ground the post in the approved idea seed or hold it.',
  'post content hash does not match its text': 'Recompute the content hash after the final text has been normalised.',
  'post claim type is not marked as satire or opinion': 'Mark the post as satire or opinion unless a separately supported factual claim is being made.',
  'generic-ai-or-cliche-language': 'Replace generic or clichéd wording with a fresh, specific observation.',
  'possible-secret-or-credential': 'Remove the suspected secret entirely; never quote, preserve or paraphrase it.',
  'unverified-crypto-payment-instruction': 'Do not provide or repeat a wallet address, payment destination or instruction to transfer funds. Replace it with neutral advice to verify payment details through the organisation’s official trusted channels.',
  'repeated-opening': 'Change the first two or three words and choose a different opening approach; do not reuse a stock marker.',
  'repeated-post-opening-pattern': 'Choose a different original-post opening family from the last five drafts. Rotate scene-setting, a direct question, a personal anecdote, a sharp opinion, a short observation, an announcement, a mock review or a premise-led opening. Do not default to an “A [subject]...” start.',
  'repeated-post-structure-pattern': 'Change the whole post shape, not just the first words. Rotate story, scene, opinion, short argument, mock review, dialogue, list or concise observation. Do not make a rhetorical question the default ending; ask one only when it adds genuine value.',
  'repeated-comment-stance-pattern': 'Choose a different contribution angle from the recent comments: add a useful correction, balanced qualification, concrete example, question or observation as the thread warrants.',
  'repeated-comment-shape-pattern': 'Change the rhetorical shape, not just the wording: avoid another binary answer, first-person opening, question-led reply or contrast-led template when that shape dominates recent comments.',
  'repeated-comment-joke-mechanism-pattern': 'Use a different joke mechanism or leave humour out; do not repeat analogies, personification, reversals or exaggeration in consecutive comments.',
  'repeated-comment-term-pattern': 'Avoid repeating recently used catchwords; use a fresh plain-English phrase rather than swapping synonyms into the same stock line.',
  'repeated-comment-frame-pattern': 'Change the explanation frame; avoid the same because/means/text-says/analogy construction used in recent comments.',
  'repeated-comment-opening-pattern': 'Start from a different opening family; avoid binary, agreement-first or joke-first openings repeated in recent comments.',
  'too-similar-to-recent-material': 'Change the underlying angle, structure and wording, not just synonyms.',
  'draft-length-out-of-range': 'Choose a complete response length and structure that suit the subject and useful contribution. There is no fixed word target; remove padding, not useful reasoning.',
  'editorial-post-format-below-minimum': 'Rewrite the post as a complete, readable piece in the length and structure the approved premise deserves, from one sharp line to a developed multi-paragraph story. Do not pad or truncate.',
  'too-few-words': 'Return a complete thought, however brief; do not add words merely to meet a target.',
  'no-complete-sentence': 'Finish at least one complete thought with terminal punctuation; do not return an unfinished fragment.',
  'too-many-words': 'Remove padding, not useful reasoning; there is no fixed word target.',
  'line-break': 'Use paragraph breaks where they improve readability; keep each paragraph relevant.',
  'missing-terminal-punctuation': 'Finish the sentence with terminal punctuation.',
  'trailing-ellipsis': 'Finish the thought; do not trail off.',
  'dangling-punctuation': 'Complete the final phrase rather than leaving dangling punctuation.',
  'not-one-sentence': 'Use as many complete sentences as the subject needs; finish the full thought.',
  'sentence-count-out-of-range': 'Use the correct number of complete sentences for the reply type.',
  'incomplete-final-word': 'Finish the thought; do not end on a connecting word.',
  'post is too short': 'Write a complete, worthwhile post; a concise observation is acceptable when it delivers the point.',
  'post is too long': 'Remove repetition and padding while preserving every useful part of the approved idea.',
  'post ending is incomplete or unpunctuated': 'Finish the final sentence and end with terminal punctuation.',
  'post contains an unfinished quotation': 'Close every quotation mark.',
  'post ends with an unfinished phrase': 'Remove dangling punctuation and complete the final thought.',
  'post contains an unsupported factual framing': 'Remove unsupported factual claims or clearly label them as opinion or satire.',
  'editorial-originality-below-minimum': 'Use a fresh angle and avoid familiar stock phrasing or repeated joke mechanisms.',
  'editorial-specificity-below-minimum': 'For a scheduled post, use two precise details from the approved premise; add a third only when the seed supports it. Never pad a checklist. For a comment, anchor the reply in one precise detail from the exact discussion.',
  'editorial-personality-below-minimum': 'Make the post sound like Rusty: a cheeky, curious Cockney London geezer with a confident point of view sharpened by natural contrast, natural East End idiom and rhythm, and natural contractions; never fake pronunciation or sound like a corporate narrator.',
  'editorial-reader-value-below-minimum': 'For a post, connect two concrete premise details to a memorable opinion, recognisable truth or a premise-specific comic payoff when one fits. Entertainment and recognition count as reader value; do not bolt on a lesson or generic question. For a comment, add a worthwhile observation, distinction or genuine follow-up.',
  'editorial-wit-and-edge-below-minimum': 'For a scheduled original post, a premise-specific comic turn is welcome but not compulsory. A joke is optional, not a mandatory format. A clear argument, sharp contrast, distinctive opinion or pointed question can also provide wit and edge. Never force a setup/payoff or punchline; keep the edge grounded in the approved premise. For comments, use a precise distinction, fair contrast or pointed challenge; never force humour.',
  'editorial-plain-language-below-minimum': 'Use everyday British English. Remove consultant-speak and technical jargon unless this exact thread is technical and those terms are needed to be accurate.',
  'editorial-premise-alignment-below-minimum': 'Keep the post anchored to its approved idea and use one distinctive premise or seed detail naturally; do not cram details into a checklist.',
  'editorial-question-alignment-below-minimum': 'Answer the thread’s final direct question, not just its topic. If you ask a question, tie it to a concrete point in the exact discussion; never tack on a generic engagement question or ask what the thread has already answered.',
  'editorial-score-below-threshold': 'Reach at least 7/10 while every category scores at least one; improve weak categories when useful, but do not pad or hold a sound contribution for polish alone.',
  'editorial-generic-comment-below-minimum': 'Replace the empty acknowledgement with one concrete point from the exact thread and explain why it matters.',
  'editorial-catchword-only-below-minimum': 'Drop the string of stock catchwords; make a concrete observation, distinction or useful challenge instead.',
  'editorial-originality-needs-improvement': 'Push the angle beyond the obvious premise; use a fresh observation or different comic mechanism without changing the facts.',
  'editorial-specificity-needs-improvement': 'For a post, use one concrete detail from the approved premise or seed; for a comment, anchor the line in one precise detail from the exact discussion.',
  'editorial-personality-needs-improvement': 'Make the line sound naturally like Rusty through stance, rhythm, precise observation and recognisable Cockney London phrasing. Use natural East End idiom and rhythm, with natural contractions; never fake pronunciation, dump rhyming slang or rely on stock catchwords such as daft, rubbish or cheeky.',
  'technical-jargon-heavy': 'Rewrite in plain, conversational British English. Keep only essential specialist terms, explain them in everyday words, and remove jargon stacks or unexplained acronyms.',
  'editorial-reader-value-needs-improvement': 'For an original post, use two concrete details to make the situation recognisable; add a third only when the premise supports it. Connect them to a memorable opinion, recognisable truth or comic payoff when one fits. For a comment, make the useful point explicit with one worthwhile observation, distinction or genuine follow-up.',
  'editorial-wit-and-edge-needs-improvement': 'For an original post, make the point distinctive with explicit contrast, a fair challenge, a pointed question or a premise-specific comic turn. Humour is optional; avoid stock punchlines, literal checker cues and forced formulas. For a serious comment, use a precise distinction, fair contrast or pointed challenge.',
  'comment-not-grounded-in-thread': 'Read the actual parent discussion and reply to its point; never invent context or answer a different conversation.',
  'comment-not-specific': 'Use one concrete detail from the thread and make the response specific to this discussion.',
  'comment-not-useful': 'Add a worthwhile observation, distinction, question or counterpoint; do not post empty agreement.',
  'comment-not-novel': 'Contribute a fresh angle rather than repeating the thread or an earlier comment.',
  'comment-not-rusty-voice': 'Keep Rusty recognisable: dry, cheeky, curious and naturally Cockney London, with idiomatic East End phrasing rather than forced slang.',
  'comment-too-long': 'Choose the length needed to answer the exact discussion; remove padding, not useful reasoning.',
  'comment-too-many-sentences': 'Use the number of complete sentences or paragraphs the subject needs; stay relevant and do not pad.',
  'forced-humour': 'Use humour only when the subject and posting slot call for it; never force a joke into every response.',
  'repeated-joke-in-thread': 'Check the thread joke memory and use a different comic mechanism; never repeat the same gag in one discussion.',
  'repeated-premise': 'Change the underlying premise, example or opinion; synonym swaps do not make repeated material original.',
  'essay-like-post': 'Prefer a clear, lively point and the length the idea deserves; a story or developed argument is welcome when it adds value, but avoid unnecessary lectures or reflective essays that do not advance the point.',
  'stock-opening': 'Avoid stock openings, repeated catchphrases and familiar assistant-style introductions.',
  'forced-cockney': 'Use authentic, natural Cockney/London phrasing; avoid phonetic caricature, rhyming-slang dumps or repeated catchphrases.',
  'generic-sympathy': 'Avoid therapist-style or generic sympathy; respond to the actual detail with a human, grounded observation.',
  'fake-personal-experience': 'Never claim a human body, job, personal life or lived experience Rusty does not have.',
  'unapproved-claim': 'Keep factual claims grounded in the supplied source; otherwise clearly frame them as opinion or satire.',
  'humour-not-required': 'Humour is optional and slot-dependent; a clear, useful or observant non-joke can pass.'
});

const STOP_WORDS = new Set(('the a an and or but if then than that this these those it its is are was were be been being to of in on at by for from with as into about after before over under very really just quite much more most some any all each every one two three have has had do does did can could would should will may might not no yes you your we our they them their he she his her i me my us who what when where why how which while because so also there here').split(' '));
const CONCRETE_CUES = /\b(?:because|for example|such as|when|whereas|instead|trade[- ]off|cost|time|work|people|reader|problem|result|reason|choice|risk|benefit|queue|meeting|calendar|kettle|train|shop|street|price|rule|idea|plan|tool|phone|computer|weather|food|money|job|team|customer|agent|post|comment)\b/iu;
const READER_VALUE_CUES = /\b(?:so|otherwise|that matters|instead|rather than|should|could|try|consider|what would|how would|why should|who can confirm|what evidence|which entry|who checks|where(?:['’]s| is)|for example|that saves|saves|prevents|protects|leaves|requires|consequence|trade[- ]off|cost|risk|benefit|result|without|unless|in practice|one reason|distinction|difference|the key difference|what separates|the practical distinction|the practical test|a useful check|does not prove|doesn't prove|does not establish|doesn't establish|does not guarantee|doesn't guarantee)\b/iu;
const GENERIC_COMMENT_PATTERN = /^(?:thanks for sharing|thanks for posting|great point|great post|interesting perspective|this is (?:a|an) thing|thanks for that)(?:[,!.?]|$)/iu;
const STOCK_CATCHWORD_PATTERN = /\b(?:daft|rubbish|nonsense)\b/giu;
const TECHNICAL_LANGUAGE_CUES = /\b(?:api|architecture|implementation|integration|configuration|infrastructure|methodology|optimisation|optimization|operational|workflow|framework|scalability|instrumentation|telemetry|diagnostics|pipeline|deployment|latency|throughput|idempotency|reconciliation|observability|orchestration|parameter|endpoint|schema|database|runtime|algorithm|metrics|provisioning|authentication|serialization|dependency|interface|protocol|bandwidth|microservice|containerisation|containerization)\b/giu;

function technicalLanguageTokens(value) {
  const matches = String(value ?? '').match(TECHNICAL_LANGUAGE_CUES) ?? [];
  return [...new Set(matches.map(token => token.toLowerCase()))];
}

const TECHNICAL_CONTEXT_FAMILIES = Object.freeze({
  // Match ordinary source vocabulary to its specialist family without
  // changing the public diagnostic token list or benchmark output.
  deployment: /\b(?:deploy(?:ment|ed|ing)?|rollback|revert(?:ed|ing)?)\b/iu,
  database: /\b(?:data|database|record(?:s)?|row(?:s)?)\b/iu
});

function technicalLanguageContextTokens(value) {
  const source = String(value ?? '');
  const matches = new Set(technicalLanguageTokens(source));
  for (const [family, pattern] of Object.entries(TECHNICAL_CONTEXT_FAMILIES)) {
    if (pattern.test(source)) matches.add(family);
  }
  return [...matches];
}

const COMIC_TURN_CUES = /\b(?:before tea|jumped the queue|retired before|diplomatic immunity|legal counsel|performance review|terms and conditions|what could possibly go wrong|so much for|the joke is|well that went|at this rate|next they(?:'|’)ll|might as well|the official line|the brochure says|the only thing missing|the grand plan|one step away from|as if that weren(?:'|’)t enough|a masterpiece of)\b/iu;
const NATURAL_POST_COMIC_CUES = /\b(?:the best bit|the catch is|the irony is|what could possibly go wrong|so much for|the joke is|well that went)\b/iu;

const HAS_QUESTION_PATTERN = /\?/u;
const HAS_CONTRAST_PATTERN = /\b(?:but|however|instead|whereas|although|yet|otherwise|the useful distinction is|the distinction is|the difference is|the key difference|what separates|does not prove|doesn't prove|does not establish|doesn't establish|cannot prove|can't prove|does not demonstrate|doesn't demonstrate)\b/iu;
const SENTENCE_END_PATTERN = /[.!?](?:["'’”)]?)(?=\s|$)/gu;
const WORD_COUNT_PATTERN = /[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)?/gu;
const ARGUMENTATIVE_PATTERN = /\b(?:but|however|instead|whereas|wrong|disagree|why|evidence|unless|except|rather than|not quite|the point is|the issue is|the catch is|the snag is|the useful distinction is|the distinction is|the difference is|the key difference|what separates|a better test is|that misses|does not follow|doesn't follow|does not prove|doesn't prove|does not establish|doesn't establish|does not guarantee|doesn't guarantee|what matters is|the trade-off is|the gap is)\b/iu;
const CLEAR_STANCE_PATTERN = /\b(?:I reckon|I think|I wouldn't|I'd rather|I disagree|I don't buy|not convinced|wrong|disagree|evidence|unless|except|the point is|the issue is|the catch is|the snag is|the useful distinction is|the distinction is|the difference is|the key difference|what separates|a better test is|that misses|does not follow|doesn't follow|does not prove|doesn't prove|does not establish|doesn't establish|does not guarantee|doesn't guarantee|what matters is|the real problem is|the trade-off is|the gap is)\b/iu;
const PERFORMANCE_ANALOGY_PATTERN = /\b(?:battery|device|test|runtime|phone)\b.{0,60}\b(?:sprint|marathon|warm[- ]?up|finish line|longer run|all day)\b|\b(?:sprint|marathon|warm[- ]?up|finish line|longer run|all day)\b.{0,60}\b(?:battery|device|test|runtime|phone)\b/iu;
const ABSURD_COMPARISON_PATTERN = /\bmore\s+(?:authority|ambition|sense|patience|power|paperwork|red tape|confidence|self[- ]importance)\s+than\b/iu;
const PERSONAL_PRONOUN_PATTERN = /\b(?:I|we|you)\b/iu;
const DIGIT_PATTERN = /\d/u;
const EXCLAMATION_PATTERN = /!/u;

const LOW_STAKES_NOUN_PATTERN = '(?:kettle|calendar|queue|pavement|coffee|tea|cup|mug|printer|spreadsheet|meeting|pub quiz|lift|parking meter|pothole|bus|train|sat-nav|phone|app|website|notification|inbox|cursor|post|comment|toaster|washing machine|dog|cat|pigeon|houseplant|fern|traffic cone|cardboard|packaging|box|gadget|review|menu|receipt|shop|office|form|hedge|shrub|self-checkout|checkout|till|carrier bag|bagging area|shopping bag|barcode scanner|scanner|bag|battery|device|test|runtime|malloc|arraylist|buffer|memory)';
const LOW_STAKES_SUBJECT_PATTERN = new RegExp('\\b' + LOW_STAKES_NOUN_PATTERN + '\\b', 'iu');
const MOCK_AUTHORITY_PATTERN = new RegExp(
  '\\b' + LOW_STAKES_NOUN_PATTERN + '\\b.{0,50}\\b(?:appointed|promoted|elected|put in charge|manager|compliance officer|treasurer|chair|committee|union|tribunal|court|courtroom|judge|jury|trial|solicitor|prosecutor|witness|verdict|bailiff|legal counsel|diplomatic immunity|performance review|job title|application|permit|licence|budget|agenda|policy|subscription|security guard|bouncer|customer service|landlord|councillor|minister|parliament|royal|resigned|resignation|appeal)\\b|\\b(?:appointed|promoted|elected|put in charge)\\b.{0,40}\\b' + LOW_STAKES_NOUN_PATTERN + '\\b',
  'iu'
);
const PERSONIFYING_ACTION_PATTERN = new RegExp(
  '\\b(?:the|a|an)\\s+' + LOW_STAKES_NOUN_PATTERN + '\\b[^.!?;]{0,45}\\b(?:demanded|demands|refused|complained|insisted|resigned|threatened|applied|voted|announced|deserves|is homeless|gets evicted|has a lease|has a tenancy agreement|pays rent|sent a letter|called a meeting|joined|claimed|formed|declared|booked|reviewed|banned)\\b',
  'iu'
);

const TOKEN_SET_CACHE = new Map();

function tokenSet(value) {
  const source = String(value ?? '');
  if (source.length > 4096) {
    return new Set(source.toLowerCase().match(/[a-z0-9']{3,}/gu) ?? []);
  }
  const cached = TOKEN_SET_CACHE.get(source);
  if (cached !== undefined) return cached;
  const tokens = new Set(source.toLowerCase().match(/[a-z0-9']{3,}/gu) ?? []);
  if (TOKEN_SET_CACHE.size >= 512) TOKEN_SET_CACHE.delete(TOKEN_SET_CACHE.keys().next().value);
  TOKEN_SET_CACHE.set(source, tokens);
  return tokens;
}
function overlapWithTokenSet(leftTokens, right) {
  const rightTokens = tokenSet(right);
  if (!leftTokens.size || !rightTokens.size) return 0;
  let common = 0;
  for (const word of leftTokens) if (rightTokens.has(word)) common += 1;
  return common / (leftTokens.size + rightTokens.size - common);
}
function overlap(left, right) {
  return overlapWithTokenSet(tokenSet(left), right);
}
function concreteTokensFromSet(tokens) {
  return [...tokens].filter(word => !STOP_WORDS.has(word) && word.length >= 4);
}
function concreteTokens(text) {
  return concreteTokensFromSet(tokenSet(text));
}

const GENERIC_ALIGNMENT_TERMS = new Set(('idea thing things people person someone something world life time day way good bad new old proper one two three really very just maybe post slot ingredient write original seed ordinary comment actual discussion useful point reply first join only rusty thread respond real').split(' '));

const PREMISE_TERM_ALIASES = Object.freeze({
  social: ['platform', 'app', 'timeline'],
  feed: ['stream', 'timeline'],
  advert: ['ad', 'ads', 'adverts', 'advertisement', 'marketing', 'promotion'],
  mentioned: ['said', 'say', 'spoke', 'talked', 'discussed', 'told', 'tell'],
  houseplant: ['plant', 'fern', 'cactus', 'succulent'],
  targeting: ['tracking', 'tracks', 'profiling', 'personalisation', 'personalization'],
  nosy: ['intrusive', 'prying', 'snooping', 'busybody'],
  neighbour: ['neighbor', 'busybody']
});

function scorePremiseAlignment(text, premise, seed, minimumRequiredTokens = 2, draftConcreteTokenValues = null) {
  const candidateTokens = [...new Set([
    ...concreteTokens(premise),
    ...concreteTokens(seed)
  ].filter(word => !GENERIC_ALIGNMENT_TERMS.has(word)))];
  if (!candidateTokens.length) {
    return Object.freeze({ required: false, passed: true, matchedTokens: Object.freeze([]), candidateTokens: Object.freeze([]), requiredTokens: 0, score: 1 });
  }
  const draftTokens = new Set(Array.isArray(draftConcreteTokenValues)
    ? draftConcreteTokenValues : concreteTokens(text));
  const matchedTokens = candidateTokens.filter(word =>
    draftTokens.has(word) || (PREMISE_TERM_ALIASES[word] ?? []).some(alias => draftTokens.has(alias))
  );
  const requiredTokens = Math.min(minimumRequiredTokens, Math.max(1, Math.ceil(candidateTokens.length * 0.15)));
  return Object.freeze({
    required: true,
    passed: matchedTokens.length >= requiredTokens,
    matchedTokens: Object.freeze(matchedTokens),
    candidateTokens: Object.freeze(candidateTokens),
    requiredTokens,
    score: matchedTokens.length / candidateTokens.length
  });
}

const QUESTION_TERM_ALIASES = Object.freeze({
  verify: ['check', 'confirm', 'audit', 'validate', 'inspect'],
  receive: ['recipient', 'recipients', 'subscriber', 'subscribers', 'address', 'addresses', 'delivery', 'receipt', 'receipts', 'get', 'gets'],
  allowed: ['permission', 'permissions', 'access', 'authorised', 'authorized'],
  posted: ['post', 'write', 'send', 'publish'],
  write: ['post', 'send', 'publish'],
  diagnostic: ['log', 'logs', 'note', 'ticket', 'incident'],
  cutter: ['revoker', 'revoke', 'revokes', 'revoking', 'terminator', 'terminates'],
  architect: ['designer', 'designers', 'builder', 'builders'],
  both: ['jointly', 'together', 'each'],
  holds: ['owns', 'carry', 'carries', 'bear', 'bears', 'assume', 'assumes'],
  duty: ['responsibility', 'responsible', 'obligation', 'accountability'],
  pipeline: ['workflow', 'stream', 'channel', 'process', 'system'],
  dark: ['silence', 'silent', 'cutoff', 'cut-off', 'stopped', 'missing', 'ends', 'fails', 'breaks'],
  stop: ['prevent', 'prevents', 'avoid', 'avoids', 'block', 'blocks', 'freeze', 'freezes', 'lock', 'locks', 'fix', 'fixes'],
  goalposts: ['target', 'targets', 'criteria', 'requirements', 'scope', 'success'],
  moving: ['shift', 'shifts', 'change', 'changes', 'drift', 'drifts', 'changing', 'vary', 'varies', 'freeze', 'freezes', 'lock', 'locks', 'stabilise', 'stabilize', 'fix', 'fixes'],
  naming: ['name', 'names', 'label', 'labels', 'identifier', 'identifiers', 'key', 'keys'],
  scheme: ['convention', 'conventions', 'pattern', 'patterns', 'standard', 'standards', 'format', 'formats'],
  shared: ['common', 'same', 'consistent', 'identical'],
  fields: ['field', 'attribute', 'attributes', 'property', 'properties']
});

export function extractFinalDirectQuestion(seed) {
  const source = String(seed ?? '').replace(/\s+/gu, ' ').trim();
  const end = source.lastIndexOf('?');
  if (end < 0) return '';
  const start = Math.max(source.lastIndexOf('.', end - 1), source.lastIndexOf('!', end - 1),
    source.lastIndexOf('?', end - 1)) + 1;
  const question = source.slice(start, end + 1).trim();
  if (question.length < 16 ||
      !/\b(?:who|what|when|where|why|how|which|did|do|does|can|could|would|should|have|has|is|are)\b/iu.test(question)) {
    return '';
  }
  return question;
}

function scoreQuestionAlignment(text, seed, finalDirectQuestion = '') {
  const suppliedQuestion = String(finalDirectQuestion ?? '').replace(/\s+/gu, ' ').trim();
  const question = suppliedQuestion || extractFinalDirectQuestion(seed);
  // The prompt requires the first sentence to answer the final question. A
  // follow-up question later in the draft must not satisfy this alignment gate.
  const firstSentence = String(text ?? '').trim().split(/(?<=[.!?])\s+/u, 1)[0] ?? '';
  const draftTokens = new Set(concreteTokens(firstSentence));
  if (!question) return Object.freeze({
    required: false, passed: true, matchedTokens: Object.freeze([]), questionTokenCount: 0,
    requiredMatches: 0, failure: null
  });
  const questionTokens = concreteTokens(question);
  const optionsMatch = question.match(/(?:—|:)\s*(?:the\s+)?([a-z][a-z'-]+)\s*,\s*(?:the\s+)?([a-z][a-z'-]+)\s*,?\s+or\s+(both|neither|(?:the\s+)?[a-z][a-z'-]+)\s*\?$/iu);
  if (optionsMatch) {
    const options = optionsMatch.slice(1, 4).map(option => option.replace(/^the\s+/iu, '').toLocaleLowerCase('en-GB'));
    const matchedOptions = options.filter(option =>
      [option, ...(QUESTION_TERM_ALIASES[option] ?? [])].some(token => draftTokens.has(token))
    );
    return Object.freeze({
      required: true, passed: matchedOptions.length > 0,
      matchedTokens: Object.freeze(matchedOptions),
      questionTokenCount: questionTokens.length, requiredMatches: 1,
      failure: matchedOptions.length > 0 ? null : 'question-options-not-addressed'
    });
  }
  const matchedTokens = questionTokens.filter(token =>
    [token, ...(QUESTION_TERM_ALIASES[token] ?? [])].some(alias => draftTokens.has(alias))
  );
  const requiredMatches = Math.min(2, questionTokens.length);
  return Object.freeze({
    required: questionTokens.length > 0,
    passed: questionTokens.length === 0 || matchedTokens.length >= requiredMatches,
    matchedTokens: Object.freeze(matchedTokens),
    questionTokenCount: questionTokens.length,
    requiredMatches,
    failure: questionTokens.length > 0 && matchedTokens.length < requiredMatches
      ? 'direct-question-not-answered' : null
  });
}

/** Returns a deterministic, independent 0–2 score for each editorial category. */
export function scoreMoltbookEditorialDraft(text, {
  recentTexts = [], premise = '', seed = '', finalDirectQuestion = '',
  requirePremiseAlignment = false, minimumPremiseTokens = 2, kind = 'comment'
} = {}) {
  const clean = String(text ?? '').trim().replace(/\s+/gu, ' ');
  // Reuse the draft's token set across duplicate, premise and seed comparisons.
  // The previous implementation tokenised the same draft once per recent item.
  const draftTokenSet = tokenSet(clean);
  const draftConcreteTokenValues = concreteTokensFromSet(draftTokenSet);
  const repeated = Array.isArray(recentTexts) && recentTexts.some(previous =>
    typeof previous === 'string' && overlapWithTokenSet(draftTokenSet, previous) >= 0.72
  );
  const premiseOverlap = premise ? overlapWithTokenSet(draftTokenSet, premise) : 0;
  const draftTechnicalTerms = technicalLanguageTokens(clean);
  const sourceText = `${premise} ${seed}`;
  const sourceTechnicalTerms = technicalLanguageTokens(sourceText);
  const sourceTechnicalContextTerms = technicalLanguageContextTokens(sourceText);
  const technicalOverload = kind === 'comment' && draftTechnicalTerms.length >= 2 && sourceTechnicalContextTerms.length < 2;
  const seedOverlap = seed ? overlapWithTokenSet(draftTokenSet, seed) : 0;
  const concrete = draftConcreteTokenValues.length;
  const hasQuestion = HAS_QUESTION_PATTERN.test(clean);
  // The initial-discussion prompt explicitly permits “otherwise” as a practical counterpoint.
  // Treat it as a contrast cue when scoring, rather than rejecting a valid serious-topic reply
  // for omitting a second marker such as “but”.
  const hasContrast = HAS_CONTRAST_PATTERN.test(clean);
  // Count sentence terminators once; the old path allocated the same match array twice.
  const sentenceCount = clean.match(SENTENCE_END_PATTERN)?.length ?? 0;
  const hasCompleteSentences = sentenceCount >= 1;
  const wordCount = clean.match(WORD_COUNT_PATTERN)?.length ?? 0;
  const shortReply = wordCount <= 25;
  // Score the comic mechanism and the grounded stance, not stock adjectives.
  // This prevents "daft", "rubbish" and "cheeky" becoming a shortcut to a high score.
  const argumentative = ARGUMENTATIVE_PATTERN.test(clean);
  const hasClearStance = CLEAR_STANCE_PATTERN.test(clean);
  const lowStakesSubject = LOW_STAKES_SUBJECT_PATTERN.test(clean);
  const mockAuthority = MOCK_AUTHORITY_PATTERN.test(clean);
  const personifyingAction = PERSONIFYING_ACTION_PATTERN.test(clean);
  const performanceAnalogy = PERFORMANCE_ANALOGY_PATTERN.test(clean);
  const absurdComparison = ABSURD_COMPARISON_PATTERN.test(clean) || performanceAnalogy ||
    (lowStakesSubject && /\b(?:tenancy agreement|landlord|tenant|lease|homeless|evicted|eviction|rent)\b/iu.test(clean));
  const naturalPostComicTurn = kind === 'post' && concrete >= 2 && NATURAL_POST_COMIC_CUES.test(clean);
  const structuralComicTurn = (lowStakesSubject && mockAuthority) ||
    (lowStakesSubject && personifyingAction) ||
    (lowStakesSubject && absurdComparison);
  // A post may earn wit through either a premise-specific comic turn or a
  // clear argument/contrast. Do not force a joke when the premise supports a strong point.
  const hasComicTurn = kind === 'post'
    ? (COMIC_TURN_CUES.test(clean) || naturalPostComicTurn || structuralComicTurn)
    : (COMIC_TURN_CUES.test(clean) || (hasContrast && seedOverlap >= 0.18) || structuralComicTurn);
  const scores = {
    originality: repeated ? 0 : (premiseOverlap > 0.88 || seedOverlap > 0.92 ? 1 : 2),
    specificity: concrete >= (kind === 'post' || shortReply ? 2 : 3) || DIGIT_PATTERN.test(clean) || CONCRETE_CUES.test(clean) ? 2 : concrete >= 1 ? 1 : 0,
    personality: hasComicTurn || (hasClearStance && (hasContrast || seedOverlap >= 0.12))
      ? 2 : hasClearStance && hasCompleteSentences && wordCount >= 8 ? 1.5
        : (hasCompleteSentences && (shortReply ? wordCount >= 4 : clean.length >= 80)) || PERSONAL_PRONOUN_PATTERN.test(clean) || EXCLAMATION_PATTERN.test(clean) ? 1 : 0,
    readerValue: kind === 'post'
      ? (hasComicTurn && concrete >= 3 ? 2 : hasCompleteSentences &&
        (concrete >= 2 || clean.length >= 80) ? 1 : 0)
      : READER_VALUE_CUES.test(clean) && (hasContrast || hasQuestion || hasCompleteSentences)
        ? 2 : hasQuestion || hasContrast || /\b(?:learn|notice|remember|choose|decide|change)\b/iu.test(clean) ||
          (hasCompleteSentences && (shortReply ? wordCount >= 4 : clean.length >= 80)) ? 1 : 0,
    witAndEdge: hasComicTurn
      ? 2
      : (argumentative || hasContrast || hasQuestion || EXCLAMATION_PATTERN.test(clean) ? 1 : 0)
  };
  const total = Object.values(scores).reduce((sum, score) => sum + score, 0);
  const premiseAlignment = scorePremiseAlignment(
    clean, premise, seed, kind === 'post' ? 1 : minimumPremiseTokens, draftConcreteTokenValues
  );
  const questionAlignment = kind === 'comment' && requirePremiseAlignment === true
    ? scoreQuestionAlignment(clean, seed, finalDirectQuestion)
    : Object.freeze({ required: false, passed: true, matchedTokens: Object.freeze([]),
      questionTokenCount: 0, requiredMatches: 0, failure: null });
  const postFormat = Object.freeze({
    wordCount, sentenceCount,
    minimumWords: POST_FORMAT_RULES.minimumWords,
    preferredMinimumWords: POST_FORMAT_RULES.preferredMinimumWords,
    maximumWords: POST_FORMAT_RULES.maximumWords,
    minimumSentences: POST_FORMAT_RULES.minimumSentences,
    maximumSentences: POST_FORMAT_RULES.maximumSentences,
    passed: kind !== 'post' || (clean.length >= 2 && clean.length <= POST_FORMAT_RULES.maximumCharacters &&
      sentenceCount >= POST_FORMAT_RULES.minimumSentences)
  });
  const requiredCategories = kind === 'comment'
    ? COMMENT_EDITORIAL_SCORE_RULES.requiredCategories
    : EDITORIAL_SCORE_CATEGORIES;
  const requiredCategoryMinimums = kind === 'comment'
    ? COMMENT_EDITORIAL_SCORE_RULES.requiredCategoryMinimums : null;
  const minimumTotal = kind === 'comment'
    ? COMMENT_EDITORIAL_SCORE_RULES.minimumTotal
    : EDITORIAL_SCORE_RULES.minimumTotal;
  const failedCategories = requiredCategories
    .filter(category => scores[category] < (requiredCategoryMinimums?.[category] ?? EDITORIAL_SCORE_RULES.minimumPerCategory));
  const genericComment = kind === 'comment' && GENERIC_COMMENT_PATTERN.test(clean);
  const catchwordOnly = kind === 'comment' && scores.witAndEdge === 0 &&
    (clean.match(STOCK_CATCHWORD_PATTERN) ?? []).length >= 2 && !hasQuestion && !hasContrast;
  if (genericComment) failedCategories.push('genericComment');
  if (catchwordOnly) failedCategories.push('catchwordOnly');
  if (requirePremiseAlignment === true && !premiseAlignment.passed) failedCategories.push('premiseAlignment');
  if (questionAlignment.required && !questionAlignment.passed) failedCategories.push('questionAlignment');
  if (kind === 'post' && !postFormat.passed) failedCategories.push('postFormat');
  if (technicalOverload) failedCategories.push('technicalOverload');
  const passed = failedCategories.length === 0 && total >= minimumTotal;
  const tier = !passed ? 'rejected'
    : total >= EDITORIAL_SCORE_RULES.goldMinimum ? 'gold'
      : total >= EDITORIAL_SCORE_RULES.silverMinimum ? 'silver' : 'bronze';
  return Object.freeze({
    scores: Object.freeze(scores),
    premiseAlignment,
    questionAlignment,
    postFormat,
    styleDiagnostics: Object.freeze({ technicalTerms: Object.freeze(draftTechnicalTerms), sourceTechnicalTerms: Object.freeze(sourceTechnicalTerms), technicalOverload }),
    total,
    maximum: EDITORIAL_SCORE_RULES.maximumTotal,
    failedCategories: Object.freeze(failedCategories),
    passed,
    tier
  });
}

const COMMENT_WRITING_LESSON_GUIDANCE = Object.freeze({
  'editorial-score-below-threshold': 'Aim for 8/10. Comments pass from 6/10 with originality, specificity and reader value; personality and wit are coaching.',
  'editorial-question-alignment-below-minimum': 'Answer the exact final direct question in the first sentence; do not merely restate its topic or ask for information already present. For a binary question, state the answer; for who/what/when/where/why/how questions, resolve that exact point.',
  'editorial-specificity-below-minimum': 'For a comment, anchor the reply in one precise detail from the exact discussion.',
  'editorial-personality-below-minimum': 'Use Rusty’s natural, cheeky Cockney voice; do not force slang.',
  'editorial-reader-value-needs-improvement': 'Make the useful point explicit with one reason, distinction, consequence or genuine question.',
  'editorial-reader-value-below-minimum': 'Add one useful observation, distinction or genuine follow-up question.',
  'editorial-wit-and-edge-needs-improvement': 'Make the point distinctive with a scorer-recognised edge cue: explicit contrast, fair challenge, pointed question or thread-specific comic turn; never force a joke.',
  'editorial-wit-and-edge-below-minimum': 'Use a grounded contrast, fair challenge or pointed question when it fits; never force humour.',
  'editorial-generic-comment-below-minimum': 'Replace empty acknowledgement with one concrete thread point and why it matters.',
  'editorial-catchword-only-below-minimum': 'Drop stock catchwords; make a concrete observation, distinction or useful challenge instead.'
});

export function buildWritingLessonInstruction(reasons = [], contentType = 'post') {
  const guidance = contentType === 'comment'
    ? { ...WRITING_LESSON_GUIDANCE, ...COMMENT_WRITING_LESSON_GUIDANCE }
    : WRITING_LESSON_GUIDANCE;
  const unique = [...new Set((Array.isArray(reasons) ? reasons : [])
    .filter(reason => Object.hasOwn(guidance, reason)))];
  return unique.map(reason => guidance[reason]).join(' ');
}


/** Preserve the comment-specific 6/10 pass floor for publication gating. */
export function sanitiseCommentDraftEditorialReview(result) {
  const review = result?.editorialReview ??
    result?.draftDiagnostics?.editorialReview ??
    (result && typeof result === 'object' && result.passed === true ? result : null);
  if (!review || review.passed !== true || !review.scores || typeof review.scores !== 'object') return null;
  const scores = Object.fromEntries(EDITORIAL_SCORE_CATEGORIES
    .filter(category => Number.isFinite(review.scores[category]) &&
      Number.isInteger(review.scores[category] * 2) &&
      review.scores[category] >= 0 && review.scores[category] <= 2)
    .map(category => [category, review.scores[category]]));
  if (Object.keys(scores).length !== EDITORIAL_SCORE_CATEGORIES.length) return null;
  const total = Object.values(scores).reduce((sum, score) => sum + score, 0);
  if (total < COMMENT_EDITORIAL_SCORE_RULES.minimumTotal ||
      total > EDITORIAL_SCORE_RULES.maximumTotal ||
      !Number.isFinite(review.total) || review.total !== total) return null;
  for (const category of COMMENT_EDITORIAL_SCORE_RULES.requiredCategories) {
    if (scores[category] < COMMENT_EDITORIAL_SCORE_RULES.requiredCategoryMinimums[category]) return null;
  }
  const tier = total >= EDITORIAL_SCORE_RULES.goldMinimum ? 'gold'
    : total >= EDITORIAL_SCORE_RULES.silverMinimum ? 'silver' : 'bronze';
  if (review.tier && review.tier !== tier) return null;
  return Object.freeze({ passed: true, tier, total, scores: Object.freeze(scores) });
}

/**
 * Extract only a complete, independent editorial pass suitable for a public
 * success library. The model's own self-assessment is never sufficient.
 */
export function sanitiseWritingExampleReview(result) {
  const review = result?.editorialReview ??
    result?.draftDiagnostics?.editorialReview ??
    result?.firstAttemptDiagnostics?.editorialReview ??
    (result && typeof result === 'object' && result.passed === true ? result : null);
  if (!review || review.passed !== true || !['gold', 'silver'].includes(review.tier) ||
      !review.scores || typeof review.scores !== 'object') return null;
  const scores = Object.fromEntries(EDITORIAL_SCORE_CATEGORIES
    .filter(category => Number.isFinite(review.scores[category]) &&
      Number.isInteger(review.scores[category] * 2) &&
      review.scores[category] >= EDITORIAL_SCORE_RULES.minimumPerCategory &&
      review.scores[category] <= 2)
    .map(category => [category, review.scores[category]]));
  if (Object.keys(scores).length !== EDITORIAL_SCORE_CATEGORIES.length) return null;
  const total = Object.values(scores).reduce((sum, score) => sum + score, 0);
  if (total < EDITORIAL_SCORE_RULES.minimumTotal ||
      total > EDITORIAL_SCORE_RULES.maximumTotal ||
      (Number.isFinite(review.total) && review.total !== total) ||
      (review.tier === 'gold' && total !== EDITORIAL_SCORE_RULES.goldMinimum) ||
      (review.tier === 'silver' && (total < EDITORIAL_SCORE_RULES.silverMinimum ||
        total >= EDITORIAL_SCORE_RULES.goldMinimum))) return null;
  return Object.freeze({ passed: true, tier: review.tier, total, scores: Object.freeze(scores) });
}

/**
 * Return recent examples only when exact public readback and verification
 * evidence were saved with the example. Legacy entries without that receipt
 * are intentionally excluded. Active examples expire after 90 days.
 */
export function selectReusableWritingExamples(records = [], contentType, now = new Date().toISOString(), limit = 3) {
  if (!['post', 'comment'].includes(contentType) || !Array.isArray(records)) return [];
  const nowMs = Date.parse(now);
  if (!Number.isFinite(nowMs)) return [];
  const cutoff = nowMs - 90 * 24 * 60 * 60 * 1000;
  const normalise = value => String(value ?? '').toLocaleLowerCase('en-GB')
    .replace(/[^a-z0-9]+/gu, ' ').trim();
  const seen = new Set();
  const eligible = records.filter(item => {
    if (item?.kind !== 'writing-quality-example' || item.status !== 'approved' ||
        item.contentType !== contentType || !['gold', 'silver'].includes(item.tier) ||
        typeof item.text !== 'string' || !item.text.trim()) return false;
    const createdAt = Date.parse(item.createdAt ?? '');
    const evidence = item.publicEvidence;
    const readbackAt = Date.parse(evidence?.readbackAt ?? '');
    const listingConfirmed = contentType === 'post'
      ? evidence?.profileListed === true && evidence?.renderedListed === true &&
        ['anonymous-rendered-public-profile-posts-tab-and-api',
          'rendered-public-profile-posts-tab-and-api'].includes(evidence?.profileReadbackSource)
      : evidence?.threadListed === true &&
        typeof evidence?.readbackSource === 'string' &&
        evidence.readbackSource.includes('+rendered-public-post-page');
    const renderedBadgeConfirmed = evidence?.renderedVerificationStatus === 'verified' &&
      evidence?.renderedBadgeEvidence?.found === true &&
      evidence?.renderedBadgeEvidence?.verified === true;
    if (!Number.isFinite(createdAt) || createdAt < cutoff || createdAt > nowMs + 5 * 60_000 ||
        !evidence || evidence.available !== true || evidence.visible !== true ||
        !listingConfirmed || !renderedBadgeConfirmed ||
        typeof evidence.actionId !== 'string' || !evidence.actionId ||
        typeof evidence.remoteId !== 'string' || !/^[A-Za-z0-9_-]{1,128}$/u.test(evidence.remoteId) ||
        !['verified', 'not-required'].includes(evidence.verificationStatus) ||
        !Number.isFinite(readbackAt) || readbackAt < cutoff || readbackAt > nowMs + 5 * 60_000 ||
        typeof evidence.evidence !== 'string' || !evidence.evidence.trim()) return false;
    const scoreKeys = EDITORIAL_SCORE_CATEGORIES;
    const scores = item.scores;
    if (!scores || !scoreKeys.every(category => Number.isFinite(scores[category]) &&
        Number.isInteger(scores[category] * 2) &&
        scores[category] >= EDITORIAL_SCORE_RULES.minimumPerCategory && scores[category] <= 2)) return false;
    const total = scoreKeys.reduce((sum, category) => sum + scores[category], 0);
    if (total < EDITORIAL_SCORE_RULES.minimumTotal || total > EDITORIAL_SCORE_RULES.maximumTotal ||
        (item.tier === 'gold' && total !== EDITORIAL_SCORE_RULES.goldMinimum) ||
        (item.tier === 'silver' && total >= EDITORIAL_SCORE_RULES.goldMinimum)) return false;
    const fingerprint = normalise(item.text);
    if (!fingerprint || seen.has(fingerprint)) return false;
    seen.add(fingerprint);
    return true;
  }).sort((left, right) =>
    (Date.parse(right.createdAt ?? '') || 0) - (Date.parse(left.createdAt ?? '') || 0) ||
    String(right.id ?? '').localeCompare(String(left.id ?? ''))
  );
  return eligible.slice(0, Math.max(0, Math.min(24, Math.floor(limit)))).map(item => ({
    contentType: item.contentType,
    tier: item.tier,
    text: String(item.text).trim().slice(0, 220),
    publicationConfirmed: true,
    profileListed: item.publicEvidence.profileListed === true,
    renderedListed: typeof item.publicEvidence.renderedListed === 'boolean' ? item.publicEvidence.renderedListed : null,
    profileReadbackSource: item.publicEvidence.profileReadbackSource ?? null,
    threadListed: item.publicEvidence.threadListed === true,
    readbackSource: item.publicEvidence.readbackSource ?? null,
    verificationStatus: item.publicEvidence.verificationStatus,
    instruction: 'Publicly read back and verified example. Study craft only; never copy wording, jokes or distinctive phrasing.'
  }));
}
