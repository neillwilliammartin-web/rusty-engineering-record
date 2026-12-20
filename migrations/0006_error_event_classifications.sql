-- Evidence-based historical error classifications.
-- Keep original heartbeat_event payloads byte-for-byte unchanged; classifications
-- live in a linked table so historical evidence is never rewritten.
CREATE TABLE IF NOT EXISTS rusty_error_classifications (
  event_record_id TEXT NOT NULL,
  record_type TEXT NOT NULL DEFAULT 'heartbeat_event' CHECK (record_type='heartbeat_event'),
  heartbeat_id TEXT NOT NULL,
  error_code TEXT NOT NULL,
  error_description TEXT NOT NULL,
  error_category TEXT NOT NULL,
  severity TEXT NOT NULL DEFAULT 'error',
  retryable INTEGER NOT NULL DEFAULT 0,
  source_error_code TEXT,
  source_reason TEXT,
  classified_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (record_type, event_record_id),
  FOREIGN KEY (record_type, event_record_id) REFERENCES rusty_runtime_records(record_type, record_id)
);

CREATE INDEX IF NOT EXISTS idx_rusty_error_classifications_heartbeat
  ON rusty_error_classifications(heartbeat_id);

INSERT OR IGNORE INTO rusty_error_classifications
  (event_record_id, heartbeat_id, error_code, error_description, error_category,
   severity, retryable, source_error_code, source_reason, classified_at)
SELECT
  record_id,
  COALESCE(parent_id, json_extract(payload_json,'$.heartbeatId'), 'unknown'),
  CASE
    WHEN json_extract(payload_json,'$.details.failureCategory') IN ('geo_blocked','forbidden')
      OR (json_extract(payload_json,'$.details.errorCode')='FORBIDDEN'
          AND json_extract(payload_json,'$.details.errorStatus')=403)
      THEN 'RST-PLAT-001'
    WHEN json_extract(payload_json,'$.type')='notification-inbox-unavailable'
      AND json_extract(payload_json,'$.details.errorCode')='CONNECTION_FAILED'
      THEN 'RST-NET-001'
    WHEN json_extract(payload_json,'$.type')='profile-check-unavailable'
      AND json_extract(payload_json,'$.details.errorCode') IN ('CONNECTION_FAILED','HTTP_ERROR')
      THEN 'RST-PUB-002'
    WHEN json_extract(payload_json,'$.details.reason') IN (
      'moltbook-home-read-failed',
      'moltbook-home-response-did-not-confirm-rusty-or-notification-list'
    ) THEN 'RST-NET-004'
    WHEN json_extract(payload_json,'$.details.reason')='profile-name-does-not-match-configured-rusty-account'
      THEN 'RST-CFG-002'
    WHEN json_extract(payload_json,'$.details.reason') IN (
      'rendered-profile-identity-mismatch','public-profile-identity-metadata-mismatch'
    ) THEN 'RST-CFG-003'
    WHEN json_extract(payload_json,'$.details.reason')='rendered-profile-posts-tab-missing'
      THEN 'RST-PUB-003'
    WHEN json_extract(payload_json,'$.details.reason')='ai-post-ai-provider-error'
      THEN 'RST-AI-002'
    WHEN json_extract(payload_json,'$.details.providerCode')='upstream-unavailable'
      THEN 'RST-AI-001'
    WHEN json_extract(payload_json,'$.type')='notification-inbox-unavailable'
      THEN 'RST-NET-002'
    WHEN json_extract(payload_json,'$.type')='profile-check-unavailable'
      THEN 'RST-PUB-002'
    WHEN json_extract(payload_json,'$.type')='worker-step-finished'
      AND json_extract(payload_json,'$.details.reason')='ai-post-ai-provider-error'
      THEN 'RST-AI-002'
    WHEN json_extract(payload_json,'$.type') IN ('research-profile-failed','research-profile-execution-failed')
      THEN 'RST-RUN-004'
    WHEN json_extract(payload_json,'$.type')='worker-step-failed'
      THEN 'RST-RUN-001'
    ELSE 'RST-UNK-001'
  END,
  CASE
    WHEN json_extract(payload_json,'$.details.failureCategory') IN ('geo_blocked','forbidden')
      OR (json_extract(payload_json,'$.details.errorCode')='FORBIDDEN'
          AND json_extract(payload_json,'$.details.errorStatus')=403)
      THEN 'Moltbook refused this request because access is restricted. Rusty did not try to bypass the restriction.'
    WHEN json_extract(payload_json,'$.type')='notification-inbox-unavailable'
      AND json_extract(payload_json,'$.details.errorCode')='CONNECTION_FAILED'
      THEN 'Rusty could not connect to Moltbook to read the notification inbox.'
    WHEN json_extract(payload_json,'$.type')='profile-check-unavailable'
      AND json_extract(payload_json,'$.details.errorCode') IN ('CONNECTION_FAILED','HTTP_ERROR')
      THEN 'Rusty could not connect to Moltbook to verify the public profile.'
    WHEN json_extract(payload_json,'$.details.reason')='moltbook-home-read-failed'
      THEN 'Rusty could not load Moltbook’s home page to confirm the notification list.'
    WHEN json_extract(payload_json,'$.details.reason')='moltbook-home-response-did-not-confirm-rusty-or-notification-list'
      THEN 'Moltbook’s home page did not confirm Rusty’s account or notification list.'
    WHEN json_extract(payload_json,'$.details.reason')='profile-name-does-not-match-configured-rusty-account'
      THEN 'The public profile name did not match the Rusty account configured for this worker.'
    WHEN json_extract(payload_json,'$.details.reason') IN (
      'rendered-profile-identity-mismatch','public-profile-identity-metadata-mismatch'
    ) THEN 'The public profile identity did not match the expected Rusty account.'
    WHEN json_extract(payload_json,'$.details.reason')='rendered-profile-posts-tab-missing'
      THEN 'Rusty’s public profile did not show the expected posts section.'
    WHEN json_extract(payload_json,'$.details.reason')='ai-post-ai-provider-error'
      THEN 'The AI service rejected Rusty’s draft request.'
    WHEN json_extract(payload_json,'$.details.providerCode')='upstream-unavailable'
      THEN 'The AI service was unavailable when Rusty tried to prepare a draft.'
    WHEN json_extract(payload_json,'$.type')='notification-inbox-unavailable'
      THEN 'Rusty could not read the Moltbook notification inbox.'
    WHEN json_extract(payload_json,'$.type')='profile-check-unavailable'
      THEN 'Rusty could not verify the public profile.'
    WHEN json_extract(payload_json,'$.type')='worker-step-finished'
      AND json_extract(payload_json,'$.details.reason')='ai-post-ai-provider-error'
      THEN 'Rusty could not make the original post draft because his writing helper failed.'
    WHEN json_extract(payload_json,'$.type') IN ('research-profile-failed','research-profile-execution-failed')
      THEN 'Rusty could not finish this research task.'
    WHEN json_extract(payload_json,'$.type')='worker-step-failed'
      THEN 'Rusty’s scheduled work stopped because part of the Worker failed.'
    ELSE 'A failure was recorded, but the historical event does not contain enough detail to identify its exact cause.'
  END,
  CASE
    WHEN json_extract(payload_json,'$.details.failureCategory') IN ('geo_blocked','forbidden')
      OR (json_extract(payload_json,'$.details.errorCode')='FORBIDDEN'
          AND json_extract(payload_json,'$.details.errorStatus')=403)
      THEN 'platform-access'
    WHEN json_extract(payload_json,'$.details.reason') IN (
      'profile-name-does-not-match-configured-rusty-account',
      'rendered-profile-identity-mismatch',
      'public-profile-identity-metadata-mismatch'
    ) THEN 'configuration'
    WHEN json_extract(payload_json,'$.type')='profile-check-unavailable'
      OR json_extract(payload_json,'$.details.reason')='rendered-profile-posts-tab-missing'
      THEN 'public-readback'
    WHEN json_extract(payload_json,'$.details.reason') LIKE '%profile-%'
      OR json_extract(payload_json,'$.details.reason') LIKE '%identity%'
      THEN 'configuration'
    WHEN json_extract(payload_json,'$.type') IN ('research-profile-failed','research-profile-execution-failed')
      THEN 'runtime'
    WHEN json_extract(payload_json,'$.type')='worker-step-failed'
      THEN 'runtime'
    WHEN json_extract(payload_json,'$.type')='worker-step-finished'
      THEN 'provider'
    ELSE 'unknown'
  END,
  CASE
    WHEN json_extract(payload_json,'$.details.failureCategory') IN ('geo_blocked','forbidden')
      OR (json_extract(payload_json,'$.details.errorCode')='FORBIDDEN'
          AND json_extract(payload_json,'$.details.errorStatus')=403)
      THEN 'warning'
    ELSE 'error'
  END,
  0,
  CASE
    WHEN json_extract(payload_json,'$.details.sourceErrorCode') IN (
      'CONNECTION_FAILED','HTTP_ERROR','ETIMEDOUT','ECONNRESET','EAI_AGAIN','FORBIDDEN',
      'D1_ERROR','WORKER_SUBREQUEST_BUDGET_EXHAUSTED','1102','7500',
      'ai-provider-error','upstream-unavailable','invalid-ai-response',
      'ai-writing-pipeline-error','ai-post-ai-writing-pipeline-error','ai-post-ai-provider-error',
      'ai-daily-neuron-quota-exhausted','ai-post-daily-neuron-quota-exhausted',
      'verification-answer-rejected','verification-challenge-unreadable',
      'heartbeat-event-save-failed','heartbeat-report-save-failed','heartbeat-state-read-failed',
      'invalid job state transition'
    ) THEN json_extract(payload_json,'$.details.sourceErrorCode')
    WHEN json_extract(payload_json,'$.details.errorCode') IN (
      'CONNECTION_FAILED','HTTP_ERROR','ETIMEDOUT','ECONNRESET','EAI_AGAIN','FORBIDDEN',
      'D1_ERROR','WORKER_SUBREQUEST_BUDGET_EXHAUSTED','1102','7500',
      'ai-provider-error','upstream-unavailable','invalid-ai-response',
      'ai-writing-pipeline-error','ai-post-ai-writing-pipeline-error','ai-post-ai-provider-error',
      'ai-daily-neuron-quota-exhausted','ai-post-daily-neuron-quota-exhausted',
      'verification-answer-rejected','verification-challenge-unreadable',
      'heartbeat-event-save-failed','heartbeat-report-save-failed','heartbeat-state-read-failed',
      'invalid job state transition'
    ) THEN CASE WHEN json_extract(payload_json,'$.details.errorCode') IN ('7500','D1_ERROR')
      THEN 'D1_ERROR' ELSE json_extract(payload_json,'$.details.errorCode') END
    WHEN json_extract(payload_json,'$.details.providerCode') IN (
      'ai-provider-error','upstream-unavailable','invalid-ai-response'
    ) THEN json_extract(payload_json,'$.details.providerCode')
    ELSE NULL
  END,
  CASE
    WHEN json_extract(payload_json,'$.details.reason') IN (
      'moltbook-home-read-failed',
      'moltbook-home-response-did-not-confirm-rusty-or-notification-list',
      'profile-name-does-not-match-configured-rusty-account',
      'rendered-profile-identity-mismatch',
      'public-profile-identity-metadata-mismatch',
      'rendered-profile-posts-tab-missing',
      'ai-post-ai-provider-error',
      'unclassified-runtime-error',
      'invalid job state transition',
      'verification-answer-rejected',
      'verification-challenge-unreadable',
      'heartbeat-event-save-failed',
      'heartbeat-report-save-failed',
      'heartbeat-state-read-failed'
    ) THEN json_extract(payload_json,'$.details.reason')
    ELSE NULL
  END,
  COALESCE(json_extract(payload_json,'$.at'), json_extract(payload_json,'$.createdAt'), CURRENT_TIMESTAMP)
FROM rusty_runtime_records
WHERE record_type='heartbeat_event'
  AND (
    json_extract(payload_json,'$.details.error')=1
    OR json_extract(payload_json,'$.type') IN (
      'error-detected','worker-step-failed',
      'research-profile-failed','research-profile-execution-failed'
    )
    OR (
      json_extract(payload_json,'$.type')='notification-inbox-unavailable'
      AND (
        json_extract(payload_json,'$.details.error')=1
        OR json_extract(payload_json,'$.details.errorCode') IS NOT NULL
        OR json_extract(payload_json,'$.details.failureCategory') IS NOT NULL
        OR json_extract(payload_json,'$.details.reason') NOT IN (
          'isolated-network-disabled','offline-no-network','isolated-no-network','test-no-network','offline-test'
        )
      )
    )
    OR (
      json_extract(payload_json,'$.type')='profile-check-unavailable'
      AND (
        json_extract(payload_json,'$.details.errorCode') IS NOT NULL
        OR json_extract(payload_json,'$.details.failureCategory') IS NOT NULL
        OR json_extract(payload_json,'$.details.reason') NOT IN ('isolated-network-disabled','offline-no-network','isolated-no-network','test-no-network','offline-test')
      )
    )
    OR (
      json_extract(payload_json,'$.type')='worker-step-finished'
      AND json_extract(payload_json,'$.details.reason')='ai-post-ai-provider-error'
    )
  );
