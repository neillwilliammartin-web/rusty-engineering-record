const transportOutcomes = new Set(['accepted', 'not-sent', 'rejected', 'timeout', 'disabled', 'unknown-before-recovery']);
const booleanFields = [
  'accepted', 'notSent', 'rateLimited', 'verified', 'published',
  'verificationRequired', 'answerSubmissionAttempted', 'resumedChallenge',
  'verificationLearningRecordSaved'
];

function safeText(value, maximum = 240) {
  return value
    .replace(/Bearer\s+[^\s,;]+/giu, 'Bearer [redacted]')
    .replace(/(?:moltbook[_ -]?api[_ -]?key|api[_ -]?key)\s*[:=]\s*[^\s,;]+/giu, 'API key [redacted]')
    .replace(/\s+/gu, ' ')
    .trim()
    .slice(0, maximum);
}

function safeFeedback(value) {
  if (typeof value === 'string') return safeText(value);
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const feedback = {};
  if (Number.isInteger(value.statusCode) && value.statusCode >= 100 && value.statusCode <= 599) {
    feedback.statusCode = value.statusCode;
  }
  for (const key of ['error', 'hint', 'message']) {
    if (typeof value[key] === 'string' && value[key].trim()) {
      feedback[key] = safeText(value[key], key === 'hint' ? 240 : 160);
    }
  }
  return Object.keys(feedback).length ? Object.freeze(feedback) : null;
}

export function safePublicSubmissionResult(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const safe = {};
  for (const key of booleanFields) {
    if (typeof value[key] === 'boolean') safe[key] = value[key];
  }
  if (Number.isInteger(value.status) && value.status >= 100 && value.status <= 599) {
    safe.status = value.status;
  }
  if (Number.isFinite(value.retryAfterSeconds) && value.retryAfterSeconds > 0) {
    safe.retryAfterSeconds = Math.min(86_400, Math.floor(value.retryAfterSeconds));
  }
  if (Number.isInteger(value.verificationAttemptCount) && value.verificationAttemptCount >= 0) {
    safe.verificationAttemptCount = Math.min(20, value.verificationAttemptCount);
  }
  if (Array.isArray(value.verificationFailureCodes)) {
    const codes = [...new Set(value.verificationFailureCodes.filter(code =>
      typeof code === 'string' && /^[a-z0-9][a-z0-9_-]{0,63}$/u.test(code)))].slice(0, 8);
    if (codes.length) safe.verificationFailureCodes = codes;
  }
  if (typeof value.remoteId === 'string' && /^[A-Za-z0-9_-]{1,128}$/u.test(value.remoteId)) {
    safe.remoteId = value.remoteId;
  }
  if (typeof value.remoteKind === 'string' && ['post', 'comment'].includes(value.remoteKind)) {
    safe.remoteKind = value.remoteKind;
  }
  if (typeof value.submittedAt === 'string' && Number.isFinite(Date.parse(value.submittedAt))) {
    safe.submittedAt = new Date(Date.parse(value.submittedAt)).toISOString();
  }
  if (typeof value.verificationStatus === 'string') {
    safe.verificationStatus = value.verificationStatus.slice(0, 48);
  }
  for (const key of ['reason', 'verificationReason']) {
    if (typeof value[key] === 'string' && value[key].trim()) {
      safe[key] = safeText(value[key]);
    }
  }
  const feedback = safeFeedback(value.verificationFeedback);
  if (feedback) safe.verificationFeedback = feedback;
  return Object.freeze(safe);
}

/**
 * Whitelist the small transport receipt that may cross a durable Workflow
 * boundary. Challenge text, answers, solver attempts, response bodies and arbitrary
 * platform fields are discarded; only bounded local-check failure codes may be retained.
 */
export function createPublicActionSubmissionReceipt({ transportOutcome, submissionResult = null } = {}) {
  if (!transportOutcomes.has(transportOutcome)) {
    throw new TypeError('public action submission receipt has an invalid transport outcome');
  }
  const safe = safePublicSubmissionResult(submissionResult);
  const receipt = Object.freeze({
    transportOutcome,
    submissionResult: safe
  });
  if (JSON.stringify(receipt).length > 4096) {
    throw new RangeError('public action submission receipt exceeds its storage limit');
  }
  return receipt;
}
