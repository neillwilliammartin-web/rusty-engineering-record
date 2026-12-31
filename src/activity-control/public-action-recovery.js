const INTENT_KIND_BY_ACTION_KIND = Object.freeze({
  comment: 'ordinary-comment',
  reply: 'notification-reply',
  thread: 'thread-participation',
  post: 'post'
});

const MAX_RECOVERY_ACTIONS_PER_CALL = 3;

function validTimestamp(value, field) {
  const timestamp = Date.parse(value ?? '');
  if (!Number.isFinite(timestamp) || new Date(timestamp).toISOString() !== value) {
    throw new TypeError('invalid-' + field);
  }
  return value;
}

function payloadFromAction(action) {
  if (typeof action?.payloadJson !== 'string' || action.payloadJson.length > 16_384) {
    throw new TypeError('recovery-action-payload-unavailable');
  }
  const payload = JSON.parse(action.payloadJson);
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new TypeError('recovery-action-payload-invalid');
  }
  return payload;
}

function createReadbackIntent(action, payload) {
  const kind = INTENT_KIND_BY_ACTION_KIND[action.kind];
  if (!kind) throw new TypeError('recovery-action-kind-unsupported');
  return Object.freeze({
    id: action.actionId,
    kind,
    sourceId: action.targetId ?? null,
    createdAt: validTimestamp(action.startedAt, 'recovery-action-started-at'),
    payload
  });
}

function createReadbackProof(action, payload, readback, readbackAt) {
  const commentAction = action.kind !== 'post';
  const remoteId = typeof readback?.remoteId === 'string' &&
    readback.remoteId.length > 0 && readback.remoteId.length <= 256
    ? readback.remoteId : null;
  const badge = readback?.renderedBadgeEvidence;
  const expectedRenderedSource = action.kind === 'post'
    ? 'public-profile-posts-tab-html' : 'public-post-page-html';
  const exactRenderedBadge = badge?.source === expectedRenderedSource &&
    badge?.found === true && badge?.verified === true &&
    (!commentAction || (remoteId !== null && badge.commentId === remoteId));
  const verifiedBadge = readback?.available === true &&
    readback?.visible === true &&
    readback?.verified === true &&
    readback?.verificationStatus === 'verified' &&
    exactRenderedBadge;
  const publicText = [payload.text, payload.content, payload.commentText]
    .find(value => typeof value === 'string' && value.trim()) ?? null;
  return {
    verificationSource: action.kind === 'post'
      ? 'rendered-public-profile' : 'rendered-public-post-page',
    visible: readback?.visible === true,
    verifiedBadge,
    profile: action.profile,
    kind: action.kind,
    targetId: action.targetId ?? null,
    contentHash: action.contentHash,
    outcomeRef: remoteId,
    readbackStatusCode: readback?.available === true ? 200 : null,
    readbackAt,
    ...(publicText ? { publicText } : {}),
    ...(typeof payload.submolt === 'string' ? { submolt: payload.submolt } : {}),
    ...(Array.isArray(payload.inspirationIds) ? { inspirationIds: payload.inspirationIds } : {})
  };
}

/**
 * Reconcile an already-started Durable Object action using the existing
 * rendered Moltbook readback client only. This adapter never submits a POST.
 */
export function createPublicActionRecoveryAdapter({
  control,
  platform,
  nowProvider = () => new Date().toISOString()
} = {}) {
  if (!control || typeof control.listStartedActions !== 'function' ||
      typeof control.recordActionResult !== 'function') {
    throw new TypeError('Durable Object started-action recovery methods are required');
  }
  if (!platform || typeof platform.readPublic !== 'function') {
    throw new TypeError('Moltbook public readback client is required');
  }
  if (typeof nowProvider !== 'function') throw new TypeError('recovery clock is required');

  return Object.freeze({
    async recoverStartedActions({ dayUtc, profile, limit = 1 } = {}) {
      if (!Number.isSafeInteger(limit) || limit < 1 || limit > MAX_RECOVERY_ACTIONS_PER_CALL) {
        throw new TypeError('recovery action limit is outside the bounded allowance');
      }
      const now = validTimestamp(nowProvider(), 'recovery-time');
      const started = await control.listStartedActions({ dayUtc, profile, now, limit });
      if (!Array.isArray(started)) throw new TypeError('Durable Object recovery list is invalid');
      const results = [];
      for (const action of started) {
        if (!action || typeof action.actionId !== 'string' ||
            typeof action.claimToken !== 'string' || !action.claimToken ||
            !['a', 'b'].includes(action.profile) ||
            action.profile !== profile ||
            !Object.hasOwn(INTENT_KIND_BY_ACTION_KIND, action.kind)) {
          throw new TypeError('Durable Object recovery action identity is invalid');
        }

        let payload = null;
        let intent = null;
        let readback = null;
        let readbackAttempted = false;
        let readbackNotSent = false;
        try {
          payload = payloadFromAction(action);
          intent = createReadbackIntent(action, payload);
          readbackAttempted = true;
          readback = await platform.readPublic(action.actionId, intent, null, { recovery: true });
        } catch (error) {
          readbackNotSent = error?.code === 'WORKER_SUBREQUEST_BUDGET_EXHAUSTED' &&
            error?.notSent === true;
          if (readbackNotSent) {
            results.push({ actionId: action.actionId, status: 'not-sent', readbackPerformed: false });
            break;
          }
        }

        const readbackAt = validTimestamp(nowProvider(), 'recovery-readback-time');
        const proof = payload && intent
          ? createReadbackProof(action, payload, readback, readbackAt)
          : null;
        const recorded = await control.recordActionResult({
          actionId: action.actionId,
          claimToken: action.claimToken,
          proof
        });
        if (!recorded || !['verified', 'quarantined'].includes(recorded.status)) {
          throw new Error('Durable Object did not confirm terminal recovery result');
        }
        results.push({
          actionId: action.actionId,
          status: recorded.status,
          readbackPerformed: readbackAttempted && !readbackNotSent
        });
      }
      return Object.freeze({
        status: results.some(item => item.status === 'not-sent') ? 'held' : results.length ? 'processed' : 'idle',
        recovered: results.filter(item => item.status === 'verified').length,
        quarantined: results.filter(item => item.status === 'quarantined').length,
        notSent: results.filter(item => item.status === 'not-sent').length,
        actions: Object.freeze(results)
      });
    }
  });
}
