var MAX_CONVERSATION_FOLLOW_UPS = 3;
var CONVERSATION_END_MARKER = "[END]";
var CONVERSATION_SKIP_MARKER = "[SKIP]";
function conversationDraftDecision(value) {
  if (typeof value !== "string") return "skip";
  const text5 = value.trim();
  if (text5.toUpperCase() === CONVERSATION_END_MARKER) return "end";
  if (!text5 || text5.toUpperCase() === CONVERSATION_SKIP_MARKER) return "skip";
  return "reply";
}
__name(conversationDraftDecision, "conversationDraftDecision");
function conversationFollowUpLimitReached(conversation) {
  return Number.isInteger(conversation?.followUpCount) && conversation.followUpCount >= MAX_CONVERSATION_FOLLOW_UPS;
}
__name(conversationFollowUpLimitReached, "conversationFollowUpLimitReached");