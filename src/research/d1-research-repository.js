  };
  return Object.freeze({
    // Discovery only needs IDs and a small set of fields from these histories.
    // Aggregate compact projections in D1 instead of parsing thousands of full
    // JSON records in the Worker on every stateless scheduled wake.
    async listDiscussionDiscoveryContext({ limit = 2000 } = {}) {
      const bounded = Math.max(0, Math.min(2000, Math.floor(Number(limit) || 0)));
      if (bounded === 0) {
        return { joinedDiscussionIds: [], conversations: [], mutedDiscussionIds: [], candidates: [] };
      }
      const row = await first(
        `WITH joined_discussion_window AS (
           SELECT id, created_at, subject_id
           FROM rusty_research_records
           WHERE kind = 'joined-discussion'
           ORDER BY created_at DESC, id DESC
           LIMIT ?
         ),
         joined_conversation_window AS (
           SELECT id, created_at, subject_id, payload_json
           FROM rusty_research_records
           WHERE kind = 'joined-conversation'
           ORDER BY created_at DESC, id DESC
           LIMIT ?
         ),
         muted_discussion_window AS (
           SELECT id, created_at, subject_id
           FROM rusty_research_records
           WHERE kind = 'muted-discussion'
           ORDER BY created_at DESC, id DESC
           LIMIT ?
         ),
         discussion_candidate_window AS (
           SELECT id, created_at, subject_id, payload_json
           FROM rusty_research_records
           WHERE kind = 'discussion-candidate'
           ORDER BY created_at DESC, id DESC
           LIMIT ?
         )
         SELECT
           COALESCE((
             SELECT json_group_array(subject_id)
             FROM (SELECT subject_id FROM joined_discussion_window ORDER BY created_at DESC, id DESC)
           ), '[]') AS joined_discussion_ids,
           COALESCE((
             SELECT json_group_array(json(item))
             FROM (
               SELECT json_object(
                 'threadId', json_extract(payload_json, '$.threadId'),
                 'subjectId', subject_id,
                 'submolt', json_extract(payload_json, '$.submolt'),
                 'joinedAt', json_extract(payload_json, '$.joinedAt'),
                 'createdAt', json_extract(payload_json, '$.createdAt')
               ) AS item
               FROM joined_conversation_window
               ORDER BY created_at DESC, id DESC
             )
           ), '[]') AS conversations,
           COALESCE((
             SELECT json_group_array(subject_id)
             FROM (SELECT subject_id FROM muted_discussion_window ORDER BY created_at DESC, id DESC)
           ), '[]') AS muted_discussion_ids,
           COALESCE((
             SELECT json_group_array(json(item))
             FROM (
               SELECT json_object(
                 'subjectId', subject_id,
                 'status', json_extract(payload_json, '$.status'),
                 'lastDraftReason', json_extract(payload_json, '$.lastDraftReason'),
                 'draftQaAttemptCount', json_extract(payload_json, '$.draftQaAttemptCount'),
                 'draftAttemptCount', json_extract(payload_json, '$.draftAttemptCount'),
                 'draftPromptVersion', json_extract(payload_json, '$.draftPromptVersion'),
                 'draftQaFeedback', json_extract(payload_json, '$.draftQaFeedback'),
                 'firstDiscoveredAt', json_extract(payload_json, '$.firstDiscoveredAt'),
                 'terminalSkip', CASE WHEN json_type(payload_json, '$.terminalSkip') = 'true' THEN 1 ELSE 0 END,
                 'skipUntil', json_extract(payload_json, '$.skipUntil'),
                 'nextAttemptAt', json_extract(payload_json, '$.nextAttemptAt'),
                 'lastDraftAttemptAt', json_extract(payload_json, '$.lastDraftAttemptAt'),
                 'submolt', json_extract(payload_json, '$.submolt'),
                 'joinDraftedAt', json_extract(payload_json, '$.joinDraftedAt'),
                 'createdAt', json_extract(payload_json, '$.createdAt')
               ) AS item
               FROM discussion_candidate_window
               WHERE json_extract(payload_json, '$.status') IN ('join-queued', 'ai-skipped', 'ai-deferred')
                  OR json_type(payload_json, '$.terminalSkip') = 'true'
               ORDER BY created_at DESC, id DESC
             )
           ), '[]') AS candidates`,
        bounded,
        bounded,
        bounded,
        bounded
      );
      const parseArray = (value, field) => {
        let parsed;
        try { parsed = JSON.parse(value ?? '[]'); } catch { throw new Error(`discussion-discovery-${field}-json-invalid`); }
        if (!Array.isArray(parsed)) throw new Error(`discussion-discovery-${field}-not-array`);
        return parsed;
      };
      return {
        joinedDiscussionIds: parseArray(row?.joined_discussion_ids, 'joined-ids'),
        conversations: parseArray(row?.conversations, 'conversations'),
        mutedDiscussionIds: parseArray(row?.muted_discussion_ids, 'muted-ids'),
        candidates: parseArray(row?.candidates, 'candidates').map(candidate => ({
          ...candidate,
          terminalSkip: candidate.terminalSkip === 1
        }))
      };
    },
    // Keep the existing 2,000-row candidate universe, but filter and order due
    // conversations inside D1. The previous Worker path parsed and sorted all
    // 2,000 JSON payloads even though Profile B can inspect only one thread.
    // This uses only the deployed 0001 schema; no projection columns/migration.
    async listDueJoinedConversations({ now = new Date(), limit = 100, maxFollowUps = 3 } = {}) {
      const nowIso = new Date(now).toISOString();
      const boundedLimit = Math.max(0, Math.min(200, Math.floor(Number(limit) || 0)));
      const boundedFollowUps = Math.max(1, Math.min(20, Math.floor(Number(maxFollowUps) || 3)));
      if (boundedLimit === 0) return [];
      const rows = await all(