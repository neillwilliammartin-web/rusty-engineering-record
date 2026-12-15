import { COMMENT_POLICY } from '../domain/comment-policy.js';

export const MAX_CONVERSATION_FOLLOW_UPS = COMMENT_POLICY.MAX_CONVERSATION_FOLLOW_UPS;
export const CONVERSATION_END_MARKER = '[END]';
export const CONVERSATION_SKIP_MARKER = '[SKIP]';

export function conversationDraftDecision(value) {
  if (typeof value !== 'string') return 'skip';
  const text = value.trim();
  if (text.toUpperCase() === CONVERSATION_END_MARKER) return 'end';
  if (!text || text.toUpperCase() === CONVERSATION_SKIP_MARKER) return 'skip';
  return 'reply';
}

export function conversationFollowUpLimitReached(conversation) {
  return Number.isInteger(conversation?.followUpCount) &&
    conversation.followUpCount >= MAX_CONVERSATION_FOLLOW_UPS;
}
