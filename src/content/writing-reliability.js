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
      Array.isArray(result.draftDiagnostics.reasons));
  const firstAttemptEditorialReview = result?.firstAttemptDiagnostics?.editorialReview ??
    (Number(result?.repairAttempts ?? 0) === 0 ? finalEditorialReview : null);
  const editorialScores = finalEditorialReview?.scores && typeof finalEditorialReview.scores === 'object'
    ? { ...finalEditorialReview.scores } : null;
  const firstAttemptEditorialScores = firstAttemptEditorialReview?.scores && typeof firstAttemptEditorialReview.scores === 'object'
    ? { ...firstAttemptEditorialReview.scores } : null;
  const editorialTotal = Number.isFinite(finalEditorialReview?.total) ? finalEditorialReview.total : null;
  const firstAttemptEditorialTotal = Number.isFinite(firstAttemptEditorialReview?.total)
    ? firstAttemptEditorialReview.total : null;
  const firstAttemptDraftDiagnostics = result?.firstAttemptDiagnostics &&
    typeof result.firstAttemptDiagnostics === 'object' &&
    (typeof result.firstAttemptDiagnostics.valid === 'boolean' ||
      Boolean(firstAttemptEditorialReview && typeof firstAttemptEditorialReview === 'object'));
  const qualityCheckCompleted = result?.accepted === true ||
    Boolean(finalDraftDiagnostics) ||
    Boolean(finalEditorialReview && typeof finalEditorialReview === 'object') ||
    Boolean(firstAttemptDraftDiagnostics) ||
    Boolean(firstAttemptEditorialReview && typeof firstAttemptEditorialReview === 'object');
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
    // Keep sloPass as the legacy eventual-acceptance field for existing
    // consumers. The 99% target is measured only by sloFirstPass; repairs
    // remain visible as final success but never count as first-pass success.
    sloPass: sloEligible && result?.accepted === true,
    sloFirstPass: sloEligible && result?.accepted === true && Number(result?.repairAttempts ?? 0) === 0,
    sloFinalPass: sloEligible && result?.accepted === true,
    sloRepairedPass: sloEligible && result?.accepted === true && Number(result?.repairAttempts ?? 0) > 0,
    sloTargetPercent: 99,
    sloTargetMetric: 'first-pass-draft-quality',
    sloVersion: 3,
    editorialTotal,
    editorialScores,
    firstAttemptEditorialTotal,
    firstAttemptEditorialScores
  });
}
