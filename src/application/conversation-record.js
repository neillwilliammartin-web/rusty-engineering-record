import { createCreativeUseRecord } from '../content/inspiration-context.js';

/** Persist a conversation only after an authoritative public readback confirms the comment. */
export async function saveConfirmedConversationRecord({ job, now, readback, storage, preserveExisting = false }) {
  if (job?.kind !== 'thread-participation' || typeof storage?.saveResearchRecord !== 'function') return true;
  const payload = job.payload ?? {};
  const threadId = payload.threadId ?? job.sourceId;
  const existing = preserveExisting && typeof storage.getResearchRecord === 'function'
    ? await storage.getResearchRecord(`conversation:${threadId}`)
    : null;
  // A retry after public confirmation may arrive after the conversation row
  // was saved but a later persistence step failed. Preserve its original
  // join/creation times and comment history rather than resetting them.
  const joinedAt = existing?.joinedAt ??
    (payload.followUp === true ? (payload.joinedAt ?? job.createdAt ?? now) : now);
  const remoteId = readback?.remoteId ?? readback?.commentId ?? null;
  const previousIds = [
    ...(Array.isArray(existing?.lastCommentIds) ? existing.lastCommentIds : []),
    ...(Array.isArray(payload.lastCommentIds) ? payload.lastCommentIds : [])
  ];
  const record = {
    id: `conversation:${threadId}`,
    kind: 'joined-conversation', lane: 'moltbook', subjectId: threadId, threadId,
    title: payload.threadTitle ?? '', submolt: payload.submolt ?? null,
    authorId: payload.threadAuthorId ?? null,
    authorName: payload.threadAuthorName ?? null, sourceUrl: payload.threadUrl ?? null,
    joinedAt, lastCheckedAt: now,
    lastCommentCount: Number.isInteger(payload.lastCommentCount) ? payload.lastCommentCount + 1 : null,
    lastCommentIds: [...new Set([...previousIds, ...(remoteId ? [remoteId] : [])])],
    newCommentsSinceJoin: payload.newCommentsSinceJoin ?? 0,
    lastActivityAt: now, ourCommentId: remoteId,
    ourCommentText: payload.commentText ?? null,
    pendingReplyJobId: null,
    followUpCount: payload.followUpCount ?? 0,
    status: 'active', nextCheckAt: new Date(Date.parse(now) + 30 * 60_000).toISOString(),
    createdAt: existing?.createdAt ?? joinedAt
  };
  await storage.saveResearchRecord(record);
  if (Array.isArray(payload.creativeInspirationIds) || Array.isArray(payload.creativeResearchIds)) {
    const creativeUse = createCreativeUseRecord({
      id: `creative-use:${job.id}`, createdAt: now, text: payload.commentText ?? '',
      topicKey: payload.threadTitle ?? 'community-discussion',
      structureKey: payload.followUp === true ? 'thread-follow-up' : 'first-discussion-comment',
      openingKey: String(payload.commentText ?? '').trim().split(/[.!?]/u)[0].slice(0, 100),
      inspirationIds: payload.creativeInspirationIds ?? [],
      researchIds: payload.creativeResearchIds ?? []
    });
    await storage.saveResearchRecord(creativeUse);
  }
  return true;
}
