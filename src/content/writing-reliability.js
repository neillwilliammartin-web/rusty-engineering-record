/**
 * Keep editorial quality outcomes separate from provider/resource holds.
 * The draft SLO measures completed independent checks, not whether the model
 * provider was available to produce or repair a candidate.
 */
export function classifyWritingDraftOutcome(result, kind) {
  const responseFailureClass = result?.responseDiagnostics?.failureClass ?? null;
  const skipped = result?.reason === 'no-worthy-contribution' ||
    responseFailureClass === 'skip' || result?.text === '[SKIP]';
  const finalEditorialReview = result?.editorialReview ??
    result?.draftDiagnostics?.editorialReview ?? null;
  const finalDraftDiagnostics = result?.draftDiagnostics &&
    typeof result.draftDiagnostics === 'object' &&
    (typeof result.draftDiagnostics.valid === 'boolean' ||
      (result.draftDiagnostics.editorialReview && typeof result.draftDiagnostics.editorialReview === 'object'));
  const firstAttemptEditorialReview = result?.firstAttemptDiagnostics?.editorialReview ?? null;
  const firstAttemptDraftDiagnostics = result?.firstAttemptDiagnostics &&
    typeof result.firstAttemptDiagnostics === 'object' &&
    (typeof result.firstAttemptDiagnostics.valid === 'boolean' ||
      (result.firstAttemptDiagnostics.editorialReview && typeof result.firstAttemptDiagnostics.editorialReview === 'object'));
  const repairAttempts = Number(result?.repairAttempts ?? 0);
  const firstAttemptOutputLimitHold = result?.firstAttemptFailure === 'ai-response-output-limited' &&
    !firstAttemptEditorialReview &&
    !(result?.firstAttemptDiagnostics?.editorialReview &&
      typeof result.firstAttemptDiagnostics.editorialReview === 'object');
  const qualityCheckCompleted = !firstAttemptOutputLimitHold && (
    (result?.accepted === true && repairAttempts === 0) ||
    Boolean(firstAttemptDraftDiagnostics) ||
    Boolean(firstAttemptEditorialReview && typeof firstAttemptEditorialReview === 'object') ||
    result?.firstAttemptFailure === 'writing-quality-rejected'
  );
  const candidateProduced = (typeof result?.text === 'string' && result.text.trim().length > 0) ||
    Boolean(result?.firstAttemptDiagnostics && typeof result.firstAttemptDiagnostics === 'object') ||
    Boolean(finalDraftDiagnostics) ||
    Boolean(finalEditorialReview && typeof finalEditorialReview === 'object');
  const outcomeClass = result?.accepted === true ? 'passed'
    : skipped ? 'skipped'
      : qualityCheckCompleted ? 'quality-failure'
        : 'technical-failure';
  const sloEligible = ['comment', 'post'].includes(kind) && qualityCheckCompleted && !skipped;
  return Object.freeze({
    candidateProduced,
    skipped,
    qualityCheckCompleted,
    qualityCheckPassed: result?.accepted === true,
    outcomeClass,
    sloEligible,
    sloPass: sloEligible && result?.accepted === true,
    sloFirstPass: sloEligible && result?.accepted === true && Number(result?.repairAttempts ?? 0) === 0,
    sloRepairedPass: sloEligible && result?.accepted === true && Number(result?.repairAttempts ?? 0) > 0,
    sloTargetPercent: 99,
    sloFirstPassTargetPercent: 99,
    sloVersion: 6
  });
}
