-- Indexed projections for joined-conversation scheduling.
-- The JSON payload remains authoritative; these columns mirror its scheduling fields.
ALTER TABLE rusty_research_records ADD COLUMN conversation_status TEXT;
ALTER TABLE rusty_research_records ADD COLUMN next_check_at TEXT;
ALTER TABLE rusty_research_records ADD COLUMN follow_up_count INTEGER NOT NULL DEFAULT 0;

UPDATE rusty_research_records
SET conversation_status = COALESCE(json_extract(payload_json, '$.status'), 'active'),
    next_check_at = json_extract(payload_json, '$.nextCheckAt'),
    follow_up_count = CAST(COALESCE(json_extract(payload_json, '$.followUpCount'), 0) AS INTEGER)
WHERE kind = 'joined-conversation';

CREATE INDEX IF NOT EXISTS idx_rusty_joined_conversation_due
ON rusty_research_records(conversation_status, next_check_at, follow_up_count, created_at, id)
WHERE kind = 'joined-conversation';
