export const ERROR_CODE_CATALOGUE = Object.freeze({
  'FORBIDDEN': { errorCode: 'RST-PLAT-001', errorDescription: 'Moltbook refused this request because access is restricted. Rusty did not try to get around it.', errorCategory: 'platform-access' },
  'CONNECTION_FAILED': { errorCode: 'RST-NET-001', errorDescription: 'Rusty could not connect to Moltbook.', errorCategory: 'network' },
  'HTTP_ERROR': { errorCode: 'RST-NET-002', errorDescription: 'Moltbook sent back an error when Rusty asked for a page.', errorCategory: 'network' },
  'ETIMEDOUT': { errorCode: 'RST-NET-003', errorDescription: 'Moltbook took too long to answer Rusty.', errorCategory: 'network' },
  'ECONNRESET': { errorCode: 'RST-NET-005', errorDescription: 'Moltbook stopped answering before Rusty was finished.', errorCategory: 'network' },
  'EAI_AGAIN': { errorCode: 'RST-NET-006', errorDescription: 'Rusty could not find Moltbook when he tried to connect.', errorCategory: 'network' },
  'ai-provider-error': { errorCode: 'RST-AI-002', errorDescription: "Rusty's writing helper could not make the draft.", errorCategory: 'provider' },
  'ai-writing-pipeline-error': { errorCode: 'RST-WRITE-001', errorDescription: "Rusty's writing steps broke before the draft was ready.", errorCategory: 'writing-pipeline' },
  'ai-post-ai-writing-pipeline-error': { errorCode: 'RST-WRITE-001', errorDescription: "Rusty's writing steps broke before the draft was ready.", errorCategory: 'writing-pipeline' },
  'upstream-unavailable': { errorCode: 'RST-AI-001', errorDescription: "Rusty's writing helper was not available.", errorCategory: 'provider' },
  'invalid-ai-response': { errorCode: 'RST-AI-003', errorDescription: "Rusty's writing helper sent back an answer he could not use.", errorCategory: 'provider' },
  'public-readback-unavailable': { errorCode: 'RST-PUB-001', errorDescription: 'Rusty could not check whether his post or comment appeared.', errorCategory: 'public-readback' },
  'moltbook-home-read-failed': { errorCode: 'RST-NET-004', errorDescription: "Rusty could not open Moltbook's home page.", errorCategory: 'network' },
  'moltbook-home-response-did-not-confirm-rusty-or-notification-list': { errorCode: 'RST-NET-007', errorDescription: "Moltbook's home page did not show Rusty's account or messages.", errorCategory: 'network' },
  'profile-name-does-not-match-configured-rusty-account': { errorCode: 'RST-CFG-002', errorDescription: 'The profile name did not match the Rusty account.', errorCategory: 'configuration' },
  'rendered-profile-identity-mismatch': { errorCode: 'RST-CFG-003', errorDescription: 'The public profile did not belong to the expected Rusty account.', errorCategory: 'configuration' },
  'public-profile-identity-metadata-mismatch': { errorCode: 'RST-CFG-003', errorDescription: 'The public profile details did not match the Rusty account.', errorCategory: 'configuration' },
  'rendered-profile-posts-tab-missing': { errorCode: 'RST-PUB-003', errorDescription: "Rusty's public profile did not show his posts.", errorCategory: 'public-readback' },
  'invalid job state transition': { errorCode: 'RST-RUN-003', errorDescription: 'Rusty tried to move a job into a step that was not allowed.', errorCategory: 'runtime' },
  'unclassified-runtime-error': { errorCode: 'RST-RUN-001', errorDescription: "Rusty's scheduled work stopped because part of the Worker failed.", errorCategory: 'runtime' },
  'D1_ERROR': { errorCode: 'RST-DB-001', errorDescription: "Rusty could not read or save his saved work.", errorCategory: 'storage' },
  'heartbeat-event-save-failed': { errorCode: 'RST-DB-003', errorDescription: "Rusty could not save the record of what he did.", errorCategory: 'storage' },
  'heartbeat-report-save-failed': { errorCode: 'RST-DB-004', errorDescription: "Rusty could not save his heartbeat report.", errorCategory: 'storage' },
  'heartbeat-state-read-failed': { errorCode: 'RST-DB-002', errorDescription: "Rusty could not load the saved details he needs to carry on.", errorCategory: 'storage' },
  'WORKER_SUBREQUEST_BUDGET_EXHAUSTED': { errorCode: 'RST-RES-002', errorDescription: 'Rusty used all the website requests allowed for this work step.', errorCategory: 'resource', nextStep: 'Rusty will try again at his next heartbeat.' },
  'd1-governor-record-invalid': { errorCode: 'RST-RES-006', errorDescription: 'Rusty held this heartbeat because the account-wide D1 usage record could not be trusted.', errorCategory: 'resource', severity: 'warning', retryable: true, nextStep: 'Rusty will check the next fresh account-wide usage snapshot before continuing.' },
  'd1-governor-time-invalid': { errorCode: 'RST-RES-006', errorDescription: 'Rusty held this heartbeat because the account-wide D1 usage check could not be timed safely.', errorCategory: 'resource', severity: 'warning', retryable: true, nextStep: 'Rusty will check the next fresh account-wide usage snapshot before continuing.' },
  'd1-governor-slot-invalid': { errorCode: 'RST-RES-006', errorDescription: 'Rusty held this heartbeat because its natural UTC slot could not be confirmed.', errorCategory: 'resource', severity: 'warning', retryable: true, nextStep: 'Rusty will continue at the next confirmed natural slot.' },
  'd1-governor-day-invalid': { errorCode: 'RST-RES-006', errorDescription: 'Rusty held this heartbeat because the UTC D1 allowance day could not be confirmed.', errorCategory: 'resource', severity: 'warning', retryable: true, nextStep: 'Rusty will check the next fresh account-wide usage snapshot before continuing.' },
  'd1-account-usage-snapshot-unavailable': { errorCode: 'RST-RES-006', errorDescription: 'Rusty held this heartbeat because the account-wide D1 usage snapshot was missing or unsafe.', errorCategory: 'resource', severity: 'warning', retryable: true, nextStep: 'Rusty will check the next fresh account-wide usage snapshot before continuing.' },
  'd1-account-usage-snapshot-stale': { errorCode: 'RST-RES-006', errorDescription: 'Rusty held this heartbeat because the account-wide D1 usage snapshot was too old.', errorCategory: 'resource', severity: 'warning', retryable: true, nextStep: 'Rusty will continue after a fresh account-wide usage snapshot is available.' },
  'd1-account-usage-snapshot-invalid': { errorCode: 'RST-RES-006', errorDescription: 'Rusty held this heartbeat because the account-wide D1 usage figures did not reconcile.', errorCategory: 'resource', severity: 'warning', retryable: true, nextStep: 'Rusty will continue after a valid account-wide usage snapshot is available.' },
  'account-snapshot-regressed': { errorCode: 'RST-RES-006', errorDescription: 'Rusty held this heartbeat because the account-wide D1 usage snapshot moved backwards.', errorCategory: 'resource', severity: 'warning', retryable: true, nextStep: 'Rusty will continue after the account-wide usage snapshot is reconciled.' },
  'heartbeat-id-mismatch': { errorCode: 'RST-RES-006', errorDescription: 'Rusty held this heartbeat because the D1 reservation did not match its scheduled slot.', errorCategory: 'resource', severity: 'warning', retryable: true, nextStep: 'Rusty will continue at the next confirmed natural slot.' },
  'd1-governor-heartbeat-in-flight': { errorCode: 'RST-RES-006', errorDescription: 'Rusty held this heartbeat because the previous natural heartbeat still has an unsettled D1 reservation.', errorCategory: 'resource', severity: 'warning', retryable: true, nextStep: 'Rusty will continue after the earlier heartbeat usage has been settled.' },
  'd1-governor-reservation-unknown': { errorCode: 'RST-RES-006', errorDescription: 'Rusty held this heartbeat because an earlier D1 reservation remains unresolved.', errorCategory: 'resource', severity: 'warning', retryable: true, nextStep: 'Rusty will reconcile the earlier usage before starting more work.' },
  'd1-governor-state-unknown': { errorCode: 'RST-RES-006', errorDescription: 'Rusty held this heartbeat because the daily D1 governor state could not be trusted.', errorCategory: 'resource', severity: 'warning', retryable: true, nextStep: 'Rusty will reconcile the D1 usage state before continuing.' },
  'governor-state-unknown': { errorCode: 'RST-RES-006', errorDescription: 'Rusty held this heartbeat because the daily D1 governor state could not be trusted.', errorCategory: 'resource', severity: 'warning', retryable: true, nextStep: 'Rusty will reconcile the D1 usage state before continuing.' },
  'natural-slot-invalid': { errorCode: 'RST-RES-006', errorDescription: 'Rusty held this heartbeat because its natural UTC slot could not be confirmed.', errorCategory: 'resource', severity: 'warning', retryable: true, nextStep: 'Rusty will continue at the next confirmed natural slot.' },
  'daily-working-budget-exhausted': { errorCode: 'RST-RES-006', errorDescription: 'Rusty held this heartbeat to keep the account-wide D1 usage below the Free daily limit.', errorCategory: 'resource', severity: 'warning', retryable: true, nextStep: 'Rusty will resume when the next fresh usage snapshot shows enough safe capacity.' },
  'd1-governor-reservation-invalid': { errorCode: 'RST-RES-006', errorDescription: 'Rusty held this heartbeat because its D1 reservation was invalid.', errorCategory: 'resource', severity: 'warning', retryable: true, nextStep: 'Rusty will check the next fresh account-wide usage snapshot before continuing.' },
  'd1-governor-reservation-missing': { errorCode: 'RST-RES-006', errorDescription: 'Rusty held this heartbeat because a confirmed D1 reservation was missing.', errorCategory: 'resource', severity: 'warning', retryable: true, nextStep: 'Rusty will continue after a confirmed reservation is available.' },
  'd1-governor-reservation-state-invalid': { errorCode: 'RST-RES-006', errorDescription: 'Rusty held this heartbeat because a saved D1 reservation had an unknown state.', errorCategory: 'resource', severity: 'warning', retryable: true, nextStep: 'Rusty will reconcile the saved reservation before continuing.' },
  'd1-governor-concurrent-update': { errorCode: 'RST-RES-006', errorDescription: 'Rusty held this heartbeat because concurrent D1 budget updates could not be confirmed.', errorCategory: 'resource', severity: 'warning', retryable: true, nextStep: 'Rusty will retry the reservation at a later natural slot.' },
  'd1-governor-settlement-conflict': { errorCode: 'RST-RES-006', errorDescription: 'Rusty held this heartbeat because D1 usage settlement could not be confirmed.', errorCategory: 'resource', severity: 'warning', retryable: true, nextStep: 'Rusty will reconcile the saved D1 reservation before continuing.' },
  'd1-governor-usage-unknown': { errorCode: 'RST-RES-006', errorDescription: 'Rusty held this heartbeat because D1 usage metadata was incomplete.', errorCategory: 'resource', severity: 'warning', retryable: true, nextStep: 'Rusty will continue after complete D1 usage can be confirmed.' },
  'd1-governor-step-class-unknown': { errorCode: 'RST-RES-006', errorDescription: 'Rusty held this heartbeat because a D1 work step had no reviewed cost limit.', errorCategory: 'resource', severity: 'warning', retryable: true, nextStep: 'Rusty will continue after the step has a reviewed D1 cost limit.' },
  'd1-governor-step-read-budget-exhausted': { errorCode: 'RST-RES-006', errorDescription: 'Rusty held this work step to protect the account-wide D1 read allowance.', errorCategory: 'resource', severity: 'warning', retryable: true, nextStep: 'Rusty will continue when the next safe D1 budget is available.' },
  'd1-governor-step-write-budget-exhausted': { errorCode: 'RST-RES-006', errorDescription: 'Rusty held this work step to protect the account-wide D1 write allowance.', errorCategory: 'resource', severity: 'warning', retryable: true, nextStep: 'Rusty will continue when the next safe D1 budget is available.' },
  'd1-governor-heartbeat-read-budget-exhausted': { errorCode: 'RST-RES-006', errorDescription: 'Rusty held this heartbeat because its total D1 read budget was reached.', errorCategory: 'resource', severity: 'warning', retryable: true, nextStep: 'Rusty will continue at a later natural slot with safe D1 capacity.' },
  'd1-governor-heartbeat-write-budget-exhausted': { errorCode: 'RST-RES-006', errorDescription: 'Rusty held this heartbeat because its total D1 write budget was reached.', errorCategory: 'resource', severity: 'warning', retryable: true, nextStep: 'Rusty will continue at a later natural slot with safe D1 capacity.' },
  'd1-governor-settlement-unavailable': { errorCode: 'RST-RES-006', errorDescription: 'Rusty could not confirm D1 usage settlement, so the reservation remains protected.', errorCategory: 'resource', severity: 'warning', retryable: true, nextStep: 'Rusty will reconcile the saved D1 reservation before continuing.' },
  'd1-governor-settlement-unknown': { errorCode: 'RST-RES-006', errorDescription: 'Rusty could not confirm D1 usage settlement, so the reservation remains protected.', errorCategory: 'resource', severity: 'warning', retryable: true, nextStep: 'Rusty will reconcile the saved D1 reservation before continuing.' },
  'RST-RES-006': { errorCode: 'RST-RES-006', errorDescription: 'Rusty held this heartbeat to protect the account-wide D1 Free allowance. He will continue when the next fresh usage snapshot confirms safe capacity.', errorCategory: 'resource', severity: 'warning', retryable: true, nextStep: 'Rusty will check the next fresh account-wide usage snapshot before continuing.' },
  'ai-daily-neuron-quota-exhausted': { errorCode: 'RST-RES-005', errorDescription: "Rusty has used today's free writing allowance. He can still do work that does not need his writing helper.", errorCategory: 'resource', severity: 'warning', retryable: true, nextStep: 'Rusty will leave writing jobs until the allowance resets and keep doing other safe work.' },
  'ai-post-daily-neuron-quota-exhausted': { errorCode: 'RST-RES-005', errorDescription: "Rusty has used today's free writing allowance. He can still do work that does not need his writing helper.", errorCategory: 'resource', severity: 'warning', retryable: true, nextStep: 'Rusty will leave writing jobs until the allowance resets and keep doing other safe work.' },
  '1102': { errorCode: 'RST-RES-003', errorDescription: 'Rusty used all the computer time allowed for this work step.', errorCategory: 'resource', nextStep: 'Rusty will try again at his next heartbeat.' },
  'verification-answer-rejected': { errorCode: 'RST-VER-001', errorDescription: "Moltbook said Rusty's verification answer was wrong.", errorCategory: 'verification' },
  'verification-challenge-unreadable': { errorCode: 'RST-VER-002', errorDescription: "Rusty could not safely understand Moltbook's verification question.", errorCategory: 'verification' },
  // Canonical codes can arrive directly from a nested emitter. Keep their
  // owner-facing descriptions here as well as the source-code aliases above.
  'RST-RES-001': { errorCode: 'RST-RES-001', errorDescription: "Rusty has used all of today's free database reads. He will come back after midnight.", errorCategory: 'resource', severity: 'warning', retryable: false, nextStep: 'Rusty will wait until the daily allowance resets.' },
  'RST-RES-004': { errorCode: 'RST-RES-004', errorDescription: "Rusty has used all of today's free database saves. This wake has stopped; Rusty remains online.", errorCategory: 'resource', severity: 'warning', retryable: false, nextStep: 'Rusty will wait until the daily allowance resets.' },
  'RST-RUN-004': { errorCode: 'RST-RUN-004', errorDescription: 'Rusty could not finish this research task.', errorCategory: 'runtime', severity: 'error', retryable: false },
  'RST-RUN-005': { errorCode: 'RST-RUN-005', errorDescription: 'Rusty could not check whether it was safe to start this work.', errorCategory: 'runtime', severity: 'warning', retryable: true },
  'RST-PUB-002': { errorCode: 'RST-PUB-002', errorDescription: 'Rusty could not check his public profile.', errorCategory: 'public-readback', severity: 'warning', retryable: true },
  'RST-UNK-001': { errorCode: 'RST-UNK-001', errorDescription: 'Something went wrong, but the cause is not known yet.', errorCategory: 'unknown', severity: 'error', retryable: false }
});

export const GENUINE_ERROR_EVENT_TYPES = Object.freeze([
  'error-detected',
  'worker-step-failed',
  'research-profile-failed',
  'research-profile-execution-failed'
]);

export const CONDITIONAL_ERROR_EVENT_TYPES = Object.freeze([
  'notification-inbox-unavailable',
  'profile-check-unavailable',
  'research-profile-execution',
  'worker-step-finished'
]);

const CANONICAL_ERROR_CODES = new Set([
  ...Object.values(ERROR_CODE_CATALOGUE).map((entry) => entry.errorCode),
  // Stable classifications emitted directly by the resource/preflight/reporting
  // boundaries rather than mapped from a raw provider source code.
  'RST-RES-001', 'RST-RES-004', 'RST-RES-006', 'RST-RUN-004', 'RST-RUN-005',
  'RST-PUB-002', 'RST-PLAT-001', 'RST-UNK-001',
  // Safe, stable upstream HTTP codes retained for owner diagnostics.
  'FORBIDDEN'
]);

export function safeErrorSourceCode(value) {
  const code = typeof value === 'string' ? value.trim()
    : Number.isSafeInteger(value) ? String(value) : null;
  if (!code) return null;
  return Object.hasOwn(ERROR_CODE_CATALOGUE, code) || CANONICAL_ERROR_CODES.has(code)
    ? code : null;
}

// Traverse only a short, cycle-safe cause chain and return allow-listed codes; never persist raw exception messages.
export function safeErrorSourceCodeFromError(error) {
  const seen = new Set();
  let current = error;
  for (let depth = 0; depth < 4 && current && typeof current === 'object' && !seen.has(current); depth += 1) {
    seen.add(current);
    for (const candidate of [current.code, current.transportErrorCode]) {
      if (candidate === 7500 || candidate === '7500') return 'D1_ERROR';
      const safe = safeErrorSourceCode(candidate);
      if (safe) return safe;
    }
    current = current.cause;
  }
  return null;
}

export function safeErrorSourceFrameFromError(error) {
  const seen = new Set();
  let current = error;
  for (let depth = 0; depth < 4 && current && typeof current === 'object' && !seen.has(current); depth += 1) {
    seen.add(current);
    const stack = typeof current.stack === 'string' ? current.stack : '';
    for (const line of stack.split('\n').slice(1, 9)) {
      const match = /(?:^|[\\/(\s])([A-Za-z0-9_.-]+\.js):(\d+):(\d+)\)?\s*$/u.exec(line.trim());
      if (match) return match[1] + ':' + match[2] + ':' + match[3];
    }
    current = current.cause;
  }
  return null;
}
