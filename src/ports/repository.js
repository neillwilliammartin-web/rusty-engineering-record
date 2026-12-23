export const REPOSITORY_METHODS = Object.freeze([
  'saveJob',
  'getJob',
  'listDueJobs',
  'listOutstandingJobs',
  'savePublicActionIntent',
  'recordPublicOutcome',
  'savePublicActionPreparation',
  'beginPublicActionSubmission',
  'savePublicActionSubmissionReceipt',
  'completePublicActionSubmissionReadback',
  'getPublicActionSubmission',
  'getSubmittedPostAttemptCountForUtcDate',
  'listPendingPublicActionSubmissions',
  'acquireHeartbeatLease',
  'completeHeartbeat',
  'reserveUsage',
  'getPendingUsageReservationForJob',
  'settleUsage',
  'getBudgetSnapshot',
  'reserveCommunityAction',
  'markCommunityActionUncertain',
  'reconcileCommunityActionReservations',
  'settleCommunityAction',
  'releaseCommunityAction',
  'getCommunityActionBudgetSnapshot',
  'upsertPostSlot',
  'saveNotification',
  'listPendingNotifications',
  'acknowledgeNotification',
  'saveIdeaUse',
  'listIdeaHistory',
  'recordIdeaPerformance',
  'savePostDraft',
  'getPostDraftBySlot',
  'listPostDraftHistory',
  'getAiQuotaLock',
  'saveAiQuotaLock',
]);

export function assertRepositoryContract(repository) {
  if (!repository || typeof repository !== 'object') {
    throw new TypeError('repository adapter must be an object');
  }

  const missing = REPOSITORY_METHODS.filter(
    (method) => typeof repository[method] !== 'function'
  );

  if (missing.length > 0) {
    throw new TypeError(`missing repository method(s): ${missing.join(', ')}`);
  }

  return repository;
}
