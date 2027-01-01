const MAX_DURABLE_STEPS_PER_HEARTBEAT = 45;

export function classifyHeartbeatWorkflowStepRole(stepName, { reportPhaseCount = 0 } = {}) {
  if (typeof stepName !== 'string' || !stepName.trim()) return 'unknown';
  if (stepName === 'rusty-d1-governor-settle-v1') return 'settlement';
  if (stepName === 'rusty-heartbeat-initialize-v1') return 'initialization';
  if (stepName === 'rusty-heartbeat-finalize-v1') return 'final-report';

  if (stepName.startsWith('rusty-research:')) {
    const parts = stepName.split(':');
    if (parts.length !== 3 || !parts[1]) return 'unknown';
    switch (parts[2]) {
      case 'initialize': return 'initialization';
      case 'status-only': return 'status-only';
      case 'failure-report': return 'failure-report';
      case 'budget-hold-report': return 'budget-hold-report';
      default: return 'unknown';
    }
  }

  const parts = stepName.split(':');
  if (parts.length < 4 || !/^\\d+$/u.test(parts[1])) return 'unknown';
  let phase;
  try {
    phase = decodeURIComponent(parts[2]);
  } catch {
    return 'unknown';
  }
  switch (phase) {
    case 'public-write': return 'public-action-preparation';
    case 'public-submit': return 'public-submit';
    case 'public-readback': return 'public-readback';
    case 'report':
      if (!Number.isSafeInteger(reportPhaseCount) || reportPhaseCount < 0) return 'unknown';
      return reportPhaseCount === 0 ? 'report-or-completion'
        : reportPhaseCount === 1 ? 'final-report' : 'unknown';
    case 'complete': return 'completion';
    default: return 'work';
  }
}

export function canAdmitHeartbeatWorkflowStep({ stepOrdinal, role } = {}) {
  if (!Number.isSafeInteger(stepOrdinal) || stepOrdinal < 1 ||
      stepOrdinal > MAX_DURABLE_STEPS_PER_HEARTBEAT) return false;
  switch (role) {
    case 'initialization': return stepOrdinal === 1;
    case 'work':
    case 'public-action-preparation': return stepOrdinal <= 41;
    case 'public-submit': return stepOrdinal <= 40;
    case 'public-readback': return stepOrdinal <= 41;
    case 'report-or-completion': return stepOrdinal <= 42;
    case 'final-report':
    case 'budget-hold-report': return stepOrdinal <= 43;
    case 'failure-report': return stepOrdinal <= 44;
    case 'settlement': return stepOrdinal <= 45;
    case 'completion': return stepOrdinal <= 42;
    case 'status-only': return stepOrdinal === 1;
    default: return false;
  }
}

export const HEARTBEAT_DURABLE_STEP_ADMISSION_LIMITS = Object.freeze({
  maxDurableStepsPerHeartbeat: MAX_DURABLE_STEPS_PER_HEARTBEAT,
  maxEnvelopeStepsPerHeartbeat: 43,
  maxFailureReportStepsPerHeartbeat: 1,
  maxSettlementStepsPerHeartbeat: 1,
  maxPostHogStepsPerHeartbeat: 1,
  maxDailySteps: 2_208,
  dailyWorkingSteps: 2_250,
  dailyHeadroom: 42
});
