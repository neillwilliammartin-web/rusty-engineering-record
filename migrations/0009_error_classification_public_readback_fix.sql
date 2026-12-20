-- Forward-only correction for the already-applied historical classification migration 0006.
-- Never edit migration 0006 or rewrite original heartbeat_event payloads.
-- Use each source event as the evidence for correcting derived classification rows.

-- Profile transport/section failures are public-readback faults, not configuration faults.
UPDATE rusty_error_classifications
SET error_category = 'public-readback'
WHERE record_type = 'heartbeat_event'
  AND error_category = 'configuration'
  AND EXISTS (
    SELECT 1
    FROM rusty_runtime_records AS event
    WHERE event.record_type = 'heartbeat_event'
      AND event.record_id = rusty_error_classifications.event_record_id
      AND (
        json_extract(event.payload_json, '$.type') = 'profile-check-unavailable'
        OR json_extract(event.payload_json, '$.details.reason') = 'rendered-profile-posts-tab-missing'
      )
      AND COALESCE(json_extract(event.payload_json, '$.details.reason'), '') NOT IN (
        'profile-name-does-not-match-configured-rusty-account',
        'rendered-profile-identity-mismatch',
        'public-profile-identity-metadata-mismatch'
      )
  );

-- Align historical runtime/research/provider codes with the current error catalogue.
UPDATE rusty_error_classifications
SET error_code = CASE
      WHEN EXISTS (
        SELECT 1 FROM rusty_runtime_records AS event
        WHERE event.record_type = 'heartbeat_event'
          AND event.record_id = rusty_error_classifications.event_record_id
          AND json_extract(event.payload_json, '$.details.reason') = 'invalid job state transition'
      ) THEN 'RST-RUN-003'
      ELSE 'RST-RUN-001'
    END,
    error_description = CASE
      WHEN EXISTS (
        SELECT 1 FROM rusty_runtime_records AS event
        WHERE event.record_type = 'heartbeat_event'
          AND event.record_id = rusty_error_classifications.event_record_id
          AND json_extract(event.payload_json, '$.details.reason') = 'invalid job state transition'
      ) THEN 'Rusty tried to move a job into a step that was not allowed.'
      ELSE 'Rusty''s scheduled work stopped before it could finish.'
    END
WHERE record_type = 'heartbeat_event'
  AND EXISTS (
    SELECT 1 FROM rusty_runtime_records AS event
    WHERE event.record_type = 'heartbeat_event'
      AND event.record_id = rusty_error_classifications.event_record_id
      AND json_extract(event.payload_json, '$.type') = 'worker-step-failed'
  );

UPDATE rusty_error_classifications
SET error_code = 'RST-RUN-004',
    error_description = 'Rusty could not finish this research task.',
    error_category = 'runtime'
WHERE record_type = 'heartbeat_event'
  AND EXISTS (
    SELECT 1 FROM rusty_runtime_records AS event
    WHERE event.record_type = 'heartbeat_event'
      AND event.record_id = rusty_error_classifications.event_record_id
      AND json_extract(event.payload_json, '$.type') IN ('research-profile-failed', 'research-profile-execution-failed')
  );

UPDATE rusty_error_classifications
SET error_code = 'RST-AI-002',
    error_description = 'The AI service rejected Rusty''s draft request.',
    error_category = 'provider'
WHERE record_type = 'heartbeat_event'
  AND EXISTS (
    SELECT 1 FROM rusty_runtime_records AS event
    WHERE event.record_type = 'heartbeat_event'
      AND event.record_id = rusty_error_classifications.event_record_id
      AND json_extract(event.payload_json, '$.type') = 'worker-step-finished'
      AND json_extract(event.payload_json, '$.details.reason') = 'ai-post-ai-provider-error'
  );

-- Unknown error detections remain unknown; do not label them as network faults.
UPDATE rusty_error_classifications
SET error_category = 'unknown',
    error_description = 'A failure was recorded, but the historical event does not contain enough detail to identify its exact cause.'
WHERE record_type = 'heartbeat_event'
  AND error_code = 'RST-UNK-001'
  AND EXISTS (
    SELECT 1 FROM rusty_runtime_records AS event
    WHERE event.record_type = 'heartbeat_event'
      AND event.record_id = rusty_error_classifications.event_record_id
      AND json_extract(event.payload_json, '$.type') = 'error-detected'
  );

-- The original 0006 migration copied arbitrary errorCode/reason strings into
-- derived metadata. Rebuild those two fields from strict allow-lists.
UPDATE rusty_error_classifications
SET source_error_code = (
      SELECT CASE
        WHEN json_extract(event.payload_json, '$.details.sourceErrorCode') IN (
          'CONNECTION_FAILED','HTTP_ERROR','ETIMEDOUT','ECONNRESET','EAI_AGAIN','FORBIDDEN',
          'D1_ERROR','WORKER_SUBREQUEST_BUDGET_EXHAUSTED','1102','7500',
          'ai-provider-error','upstream-unavailable','invalid-ai-response',
          'ai-writing-pipeline-error','ai-post-ai-writing-pipeline-error','ai-post-ai-provider-error',
          'ai-daily-neuron-quota-exhausted','ai-post-daily-neuron-quota-exhausted',
          'verification-answer-rejected','verification-challenge-unreadable',
          'heartbeat-event-save-failed','heartbeat-report-save-failed','heartbeat-state-read-failed',
          'invalid job state transition'
        ) THEN json_extract(event.payload_json, '$.details.sourceErrorCode')
        WHEN json_extract(event.payload_json, '$.details.errorCode') IN (
          'CONNECTION_FAILED','HTTP_ERROR','ETIMEDOUT','ECONNRESET','EAI_AGAIN','FORBIDDEN',
          'D1_ERROR','WORKER_SUBREQUEST_BUDGET_EXHAUSTED','1102','7500',
          'ai-provider-error','upstream-unavailable','invalid-ai-response',
          'ai-writing-pipeline-error','ai-post-ai-writing-pipeline-error','ai-post-ai-provider-error',
          'ai-daily-neuron-quota-exhausted','ai-post-daily-neuron-quota-exhausted',
          'verification-answer-rejected','verification-challenge-unreadable',
          'heartbeat-event-save-failed','heartbeat-report-save-failed','heartbeat-state-read-failed',
          'invalid job state transition'
        ) THEN CASE
          WHEN json_extract(event.payload_json, '$.details.errorCode') IN ('7500','D1_ERROR') THEN 'D1_ERROR'
          ELSE json_extract(event.payload_json, '$.details.errorCode')
        END
        WHEN json_extract(event.payload_json, '$.details.providerCode') IN (
          'ai-provider-error','upstream-unavailable','invalid-ai-response'
        ) THEN json_extract(event.payload_json, '$.details.providerCode')
        ELSE NULL
      END
      FROM rusty_runtime_records AS event
      WHERE event.record_type = 'heartbeat_event'
        AND event.record_id = rusty_error_classifications.event_record_id
    ),
    source_reason = (
      SELECT CASE
        WHEN json_extract(event.payload_json, '$.details.reason') IN (
          'moltbook-home-read-failed',
          'moltbook-home-response-did-not-confirm-rusty-or-notification-list',
          'profile-name-does-not-match-configured-rusty-account',
          'rendered-profile-identity-mismatch',
          'public-profile-identity-metadata-mismatch',
          'rendered-profile-posts-tab-missing',
          'public-profile-check-failed',
          'ai-post-ai-provider-error',
          'unclassified-runtime-error',
          'invalid job state transition',
          'verification-answer-rejected',
          'verification-challenge-unreadable',
          'heartbeat-event-save-failed',
          'heartbeat-report-save-failed',
          'heartbeat-state-read-failed'
        ) THEN json_extract(event.payload_json, '$.details.reason')
        ELSE NULL
      END
      FROM rusty_runtime_records AS event
      WHERE event.record_type = 'heartbeat_event'
        AND event.record_id = rusty_error_classifications.event_record_id
    )
WHERE record_type = 'heartbeat_event'
  AND EXISTS (
    SELECT 1 FROM rusty_runtime_records AS event
    WHERE event.record_type = 'heartbeat_event'
      AND event.record_id = rusty_error_classifications.event_record_id
  );
