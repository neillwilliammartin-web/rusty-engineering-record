import { RustyActivityControlStateMachine } from './state-machine.js';

// This class is intentionally not bound to the live Worker and its budget
// verifier is permanently closed until an authoritative account-wide SQLite
// usage signal and a safe 25% reserve calculation exist.
export class RustyActivityControl {
  constructor(ctx) {
    this.machine = new RustyActivityControlStateMachine(ctx.storage, {
      verifyBudgetGrant: () => false
    });
  }

  seedDay(input) {
    return this.machine.seedDay(input);
  }

  prepareAction(input) {
    return this.machine.prepareAction(input);
  }

  listPreparedActions(input) {
    return this.machine.listPreparedActions(input);
  }

  listStartedActions(input) {
    return this.machine.listStartedActions(input);
  }

  getResearchRecord(id) {
    return this.machine.getResearchRecord(id);
  }

  saveResearchRecord(record) {
    return this.machine.saveResearchRecord(record);
  }

  listResearchRecords(options) {
    return this.machine.listResearchRecords(options);
  }

  getNotificationDraftPacing() {
    return this.machine.getNotificationDraftPacing();
  }

  setNotificationDraftPacing(value) {
    return this.machine.setNotificationDraftPacing(value);
  }

  releaseNotificationDraftPacing(value) {
    return this.machine.releaseNotificationDraftPacing(value);
  }

  getNotificationPageCursor() {
    return this.machine.getNotificationPageCursor();
  }

  setNotificationPageCursor(cursor, options) {
    return this.machine.setNotificationPageCursor(cursor, options);
  }

  getNotificationScanCursor() {
    return this.machine.getNotificationScanCursor();
  }

  setNotificationScanCursor(postId, options) {
    return this.machine.setNotificationScanCursor(postId, options);
  }

  setNotificationContinuationCheckpoint(input) {
    return this.machine.setNotificationContinuationCheckpoint(input);
  }

  getNotificationCommentPageState(postId) {
    return this.machine.getNotificationCommentPageState(postId);
  }

  getNotificationCommentPageStates(postIds) {
    return this.machine.getNotificationCommentPageStates(postIds);
  }

  listPendingNotificationCommentPageStates(limit) {
    return this.machine.listPendingNotificationCommentPageStates(limit);
  }

  setNotificationCommentPageState(postId, state) {
    return this.machine.setNotificationCommentPageState(postId, state);
  }


  saveJob(job) { return this.machine.saveJob(job); }
  getJob(jobId) { return this.machine.getJob(jobId); }
  listJobsByIds(ids) { return this.machine.listJobsByIds(ids); }
  listOutstandingJobs(limit) { return this.machine.listOutstandingJobs(limit); }
  getHeartbeatLeaseState() {
    return this.machine.getHeartbeatLeaseState();
  }

  acquireHeartbeatLease(runId, at, leaseMs) {
    return this.machine.acquireHeartbeatLease(runId, at, leaseMs);
  }

  completeHeartbeat(runId, at, outcome, nextHeartbeatAt, statePatch) {
    return this.machine.completeHeartbeat(runId, at, outcome, nextHeartbeatAt, statePatch);
  }

  inspectStaleRun(at) {
    return this.machine.inspectStaleRun(at);
  }

  releaseStaleLeaseAfterInspection(runId, at) {
    return this.machine.releaseStaleLeaseAfterInspection(runId, at);
  }

  listDueJobs(at, limit) {
    return this.machine.listDueJobs(at, limit);
  }

  savePublicActionIntent(intent, jobId, attemptNumber) {
    return this.machine.savePublicActionIntent(intent, jobId, attemptNumber);
  }

  getPublicActionIntent(actionId) {
    return this.machine.getPublicActionIntent(actionId);
  }

  recordPublicOutcome(actionId, outcome) {
    return this.machine.recordPublicOutcome(actionId, outcome);
  }

  getPublicOutcome(actionId) {
    return this.machine.getPublicOutcome(actionId);
  }

  getPublicOutcomeHistory(actionId) {
    return this.machine.getPublicOutcomeHistory(actionId);
  }

  listPublicActionStatesForJobs(jobIds) {
    return this.machine.listPublicActionStatesForJobs(jobIds);
  }
  updateJob(job) { return this.machine.updateJob(job); }
  listPendingNotificationsWithJobs(limit) { return this.machine.listPendingNotificationsWithJobs(limit); }
  linkNotificationReplyJob(notificationId, replyJobId) {
    return this.machine.linkNotificationReplyJob(notificationId, replyJobId);
  }
  acknowledgeNotification(notificationId, replyJobId, at) {
    return this.machine.acknowledgeNotification(notificationId, replyJobId, at);
  }
  retireNotification(notificationId, at, reason, category) {
    return this.machine.retireNotification(notificationId, at, reason, category);
  }
  expireNotification(notificationId, at, reason) {
    return this.machine.expireNotification(notificationId, at, reason);
  }

  expireNotifications(entries) {
    return this.machine.expireNotifications(entries);
  }

  saveNotification(notification) {
    return this.machine.saveNotification(notification);
  }

  getNotification(notificationId) {
    return this.machine.getNotification(notificationId);
  }

  getNotificationsByIds(ids) {
    return this.machine.getNotificationsByIds(ids);
  }

  listPendingNotifications(limit) {
    return this.machine.listPendingNotifications(limit);
  }

  claimAction(input) {
    return this.machine.claimAction(input);
  }

  recordActionResult(input) {
    return this.machine.recordActionResult(input);
  }

  // Narrow Durable Object RPC delegates for the AI writer adapter. These
  // methods do not open the production seed/budget gate or expose HTTP routes.
  seedAiAllowance(_input) {
    throw new Error('account-wide-durable-object-budget-unverified');
  }

  reserveUsage(bucket, estimatedNeurons, reservationId, at) {
    return this.machine.reserveUsage(bucket, estimatedNeurons, reservationId, at);
  }

  settleUsage(reservationId, actualNeurons, options) {
    return this.machine.settleUsage(reservationId, actualNeurons, options);
  }

  getAiQuotaLock(dayUtc) {
    return this.machine.getAiQuotaLock(dayUtc);
  }

  saveAiQuotaLock(lock) {
    return this.machine.saveAiQuotaLock(lock);
  }

  listRecentPublicComments(limit) {
    return this.machine.listRecentPublicComments(limit);
  }

  getCommunityActionReservation(idempotencyKey) {
    return this.machine.getCommunityActionReservation(idempotencyKey);
  }

  reserveCommunityAction(input) {
    return this.machine.reserveCommunityAction(input);
  }

  markCommunityActionUncertain(idempotencyKey, now) {
    return this.machine.markCommunityActionUncertain(idempotencyKey, now);
  }

  settleCommunityAction(idempotencyKey, options) {
    return this.machine.settleCommunityAction(idempotencyKey, options);
  }

  releaseCommunityAction(idempotencyKey, options) {
    return this.machine.releaseCommunityAction(idempotencyKey, options);
  }

  getCommunityActionBudgetSnapshot(now) {
    return this.machine.getCommunityActionBudgetSnapshot(now);
  }

  getCommunityActionReservation(key) {
    return this.machine.getCommunityActionReservation(key);
  }

  getCommunityActionBudgetSnapshot(now) {
    return this.machine.getCommunityActionBudgetSnapshot(now);
  }

  getSharedCommentReplyBudgetSnapshot(now) {
    return this.machine.getSharedCommentReplyBudgetSnapshot(now);
  }

  getBudgetSnapshot(bucket, now) {
    return this.machine.getBudgetSnapshot(bucket, now);
  }

  reserveCommunityAction(input) {
    return this.machine.reserveCommunityAction(input);
  }

  markCommunityActionUncertain(key, now) {
    return this.machine.markCommunityActionUncertain(key, now);
  }

  settleCommunityAction(key, options) {
    return this.machine.settleCommunityAction(key, options);
  }

  releaseCommunityAction(key, options) {
    return this.machine.releaseCommunityAction(key, options);
  }

  saveIntent(intent) {
    return this.machine.saveIntent(intent);
  }

  recordOutcome(actionId, outcome) {
    return this.machine.recordOutcome(actionId, outcome);
  }

  getDayStatus() {
    return this.machine.getDayStatus();
  }

}

export default {
  fetch() {
    return new Response('Not found', {
      status: 404,
      headers: { 'content-type': 'text/plain', 'cache-control': 'no-store' }
    });
  }
};
