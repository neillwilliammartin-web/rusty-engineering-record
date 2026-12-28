/**
 * Separate first-attempt quality evidence from any later repair review.
 * The draft SLO denominator contains only candidates whose first attempt
 * completed the independent validator/editorial check. Schema v7 records
 * deterministic first-attempt failures separately from technical holds.
 */
const COMPLETED_FIRST_ATTEMPT_FAILURES = new Set([
  'writing-quality-rejected',
  'notification-reply-incomplete-or-too-long',
  'comment-too-long',
  'comment-incomplete-or-unpunctuated',
  'post-incomplete-or-unpunctuated'
]);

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
  const firstAttemptAccepted = result?.accepted === true &&
    Number(result?.repairAttempts ?? 0) === 0;
  const noRepairWasAttempted = Number(result?.repairAttempts ?? 0) === 0;
  const firstAttemptQualityCheckCompleted = firstAttemptAccepted ||
    Boolean(firstAttemptDraftDiagnostics) ||
    Boolean(firstAttemptEditorialReview && typeof firstAttemptEditorialReview === 'object') ||
    (noRepairWasAttempted && (Boolean(finalDraftDiagnostics) ||
      Boolean(finalEditorialReview && typeof finalEditorialReview === 'object'))) ||
    COMPLETED_FIRST_ATTEMPT_FAILURES.has(result?.firstAttemptFailure);
  // Repair diagnostics describe the final draft; they cannot qualify an output-limited first attempt.
  const finalQualityCheckCompleted = result?.accepted === true ||
    Boolean(finalDraftDiagnostics) ||
    Boolean(finalEditorialReview && typeof finalEditorialReview === 'object');
  const candidateProduced = (typeof result?.text === 'string' && result.text.trim().length > 0) ||
    Boolean(result?.firstAttemptDiagnostics && typeof result.firstAttemptDiagnostics === 'object') ||
    Boolean(finalDraftDiagnostics) ||
    Boolean(finalEditorialReview && typeof finalEditorialReview === 'object');
  const outcomeClass = skipped ? 'skipped'
    : firstAttemptQualityCheckCompleted
      ? result?.accepted === true ? 'passed' : 'quality-failure'
      : result?.accepted === true ? 'technical-recovery' : 'technical-failure';
  const sloEligible = ['comment', 'post'].includes(kind) &&
    firstAttemptQualityCheckCompleted && !skipped;
  return Object.freeze({
    candidateProduced,
    skipped,
    qualityCheckCompleted: firstAttemptQualityCheckCompleted,
    firstAttemptQualityCheckCompleted,
    finalQualityCheckCompleted,
    qualityCheckPassed: result?.accepted === true,
    outcomeClass,
    sloEligible,
    sloPass: sloEligible && result?.accepted === true,
    sloFirstPass: sloEligible && result?.accepted === true && Number(result?.repairAttempts ?? 0) === 0,
    sloRepairedPass: sloEligible && result?.accepted === true && Number(result?.repairAttempts ?? 0) > 0,
    sloTargetPercent: 100,
    sloFirstPassTargetPercent: 100,
    sloVersion: 8
  });
}
