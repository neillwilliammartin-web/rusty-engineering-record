-- Add stable plain-English classifications to historical heartbeat fault events.
-- Original event IDs, timestamps, descriptions, and non-error evidence are preserved.
-- The WHERE clause makes this safe to re-run and leaves already-classified events intact.

UPDATE rusty_runtime_records
SET payload_json = json_set(
  payload_json,
  '$.details.error', json('true'),
  '$.details.sourceErrorCode', json_extract(payload_json,'$.details.errorCode'),
  '$.details.errorCode',
    CASE
      WHEN json_extract(payload_json,'$.details.failureCategory') IN ('geo_blocked','forbidden')
        OR (json_extract(payload_json,'$.details.errorCode')='FORBIDDEN'
            AND json_extract(payload_json,'$.details.errorStatus')=403)
        THEN 'RST-PLAT-001'
      WHEN json_extract(payload_json,'$.details.errorCode')='CONNECTION_FAILED'
        THEN 'RST-NET-001'
      WHEN json_extract(payload_json,'$.details.reason') IN (
        'moltbook-home-read-failed',
        'moltbook-home-response-did-not-confirm-rusty-or-notification-list'
      ) THEN 'RST-NET-004'
      ELSE 'RST-NET-002'
    END,
  '$.details.errorDescription',
    CASE
      WHEN json_extract(payload_json,'$.details.failureCategory') IN ('geo_blocked','forbidden')
        OR (json_extract(payload_json,'$.details.errorCode')='FORBIDDEN'
            AND json_extract(payload_json,'$.details.errorStatus')=403)
        THEN 'Moltbook refused this request because access is restricted. Rusty did not try to bypass the restriction.'
      WHEN json_extract(payload_json,'$.details.errorCode')='CONNECTION_FAILED'
        THEN 'Rusty could not connect to Moltbook to read the notification inbox.'
      WHEN json_extract(payload_json,'$.details.reason')='moltbook-home-read-failed'
        THEN 'Rusty could not load Moltbook’s home page to confirm the notification list.'
      WHEN json_extract(payload_json,'$.details.reason')='moltbook-home-response-did-not-confirm-rusty-or-notification-list'
        THEN 'Moltbook’s home page did not confirm Rusty’s account or notification list.'
      ELSE 'Rusty could not read the Moltbook notification inbox.'
    END,
  '$.details.errorCategory',
    CASE
      WHEN json_extract(payload_json,'$.details.failureCategory') IN ('geo_blocked','forbidden')
        OR (json_extract(payload_json,'$.details.errorCode')='FORBIDDEN'
            AND json_extract(payload_json,'$.details.errorStatus')=403)
        THEN 'platform-access'
      ELSE 'network'
    END,
  '$.details.severity',
    CASE
      WHEN json_extract(payload_json,'$.details.failureCategory') IN ('geo_blocked','forbidden')
        OR (json_extract(payload_json,'$.details.errorCode')='FORBIDDEN'
            AND json_extract(payload_json,'$.details.errorStatus')=403)
        THEN 'warning'
      ELSE 'error'
    END,
  '$.details.retryable', json('false')
)
WHERE record_type='heartbeat_event'
  AND json_extract(payload_json,'$.type')='notification-inbox-unavailable'
  AND (json_extract(payload_json,'$.details.errorCode') IS NULL
       OR json_extract(payload_json,'$.details.errorCode') NOT LIKE 'RST-%');

UPDATE rusty_runtime_records
SET payload_json = json_set(
  payload_json,
  '$.details.error', json('true'),
  '$.details.errorCode',
    CASE
      WHEN json_extract(payload_json,'$.details.failureCategory') IN ('geo_blocked','forbidden')
        OR (json_extract(payload_json,'$.details.errorCode')='FORBIDDEN'
            AND json_extract(payload_json,'$.details.errorStatus')=403)
        THEN 'RST-PLAT-001'
      WHEN json_extract(payload_json,'$.details.reason')='profile-name-does-not-match-configured-rusty-account' THEN 'RST-CFG-002'
      WHEN 'rendered-profile-identity-mismatch' THEN 'RST-CFG-003'
      WHEN 'public-profile-identity-metadata-mismatch' THEN 'RST-CFG-003'
      WHEN 'rendered-profile-posts-tab-missing' THEN 'RST-PUB-003'
      ELSE 'RST-PUB-002'
    END,
  '$.details.errorDescription',
    CASE
      WHEN json_extract(payload_json,'$.details.failureCategory') IN ('geo_blocked','forbidden')
        OR (json_extract(payload_json,'$.details.errorCode')='FORBIDDEN'
            AND json_extract(payload_json,'$.details.errorStatus')=403)
        THEN 'Moltbook refused this request because access is restricted. Rusty did not try to bypass the restriction.'
      WHEN json_extract(payload_json,'$.details.reason')='profile-name-does-not-match-configured-rusty-account'
        THEN 'The public profile name did not match the Rusty account configured for this worker.'
      WHEN 'rendered-profile-identity-mismatch'
        THEN 'The public profile identity did not match the expected Rusty account.'
      WHEN 'public-profile-identity-metadata-mismatch'
        THEN 'The public profile identity details did not match the expected Rusty account.'
      WHEN 'rendered-profile-posts-tab-missing'
        THEN 'Rusty’s public profile did not show the expected posts section.'
      ELSE 'Rusty could not verify the public profile.'
    END,
  '$.details.errorCategory',
    CASE
      WHEN json_extract(payload_json,'$.details.failureCategory') IN ('geo_blocked','forbidden')
        OR (json_extract(payload_json,'$.details.errorCode')='FORBIDDEN'
            AND json_extract(payload_json,'$.details.errorStatus')=403)
        THEN 'platform-access'
      WHEN json_extract(payload_json,'$.details.reason')='rendered-profile-posts-tab-missing'
        THEN 'public-readback' ELSE 'configuration' END,
  '$.details.severity',
    CASE
      WHEN json_extract(payload_json,'$.details.failureCategory') IN ('geo_blocked','forbidden')
        OR (json_extract(payload_json,'$.details.errorCode')='FORBIDDEN'
            AND json_extract(payload_json,'$.details.errorStatus')=403)
        THEN 'warning' ELSE 'error' END,
  '$.details.retryable', json('false')
)
WHERE record_type='heartbeat_event'
  AND json_extract(payload_json,'$.type')='profile-check-unavailable'
  AND (json_extract(payload_json,'$.details.errorCode') IS NULL
       OR json_extract(payload_json,'$.details.errorCode') NOT LIKE 'RST-%');

UPDATE rusty_runtime_records
SET payload_json = json_set(
  payload_json,
  '$.details.error', json('true'),
  '$.details.errorCode', 'RST-RUN-003',
  '$.details.errorDescription', 'Rusty tried to move a job into a state that was not allowed.',
  '$.details.errorCategory', 'runtime',
  '$.details.severity', 'error',
  '$.details.retryable', json('false')
)
WHERE record_type='heartbeat_event'
  AND json_extract(payload_json,'$.type')='worker-step-failed'
  AND (json_extract(payload_json,'$.details.errorCode') IS NULL
       OR json_extract(payload_json,'$.details.errorCode') NOT LIKE 'RST-%');

UPDATE rusty_runtime_records
SET payload_json = json_set(
  payload_json,
  '$.details.error', json('true'),
  '$.details.errorCode', 'RST-AI-002',
  '$.details.errorDescription', 'The AI service rejected Rusty’s draft request.',
  '$.details.errorCategory', 'provider',
  '$.details.severity', 'error',
  '$.details.retryable', json('false')
)
WHERE record_type='heartbeat_event'
  AND json_extract(payload_json,'$.type')='worker-step-finished'
  AND json_extract(payload_json,'$.details.reason')='ai-post-ai-provider-error'
  AND (json_extract(payload_json,'$.details.errorCode') IS NULL
       OR json_extract(payload_json,'$.details.errorCode') NOT LIKE 'RST-%');

UPDATE rusty_runtime_records
SET payload_json = json_set(
  payload_json,
  '$.details.error', json('true'),
  '$.details.errorCode', 'RST-UNK-001',
  '$.details.errorDescription', 'A failure was recorded, but the historical event does not contain enough detail to identify its exact cause.',
  '$.details.errorCategory', 'unknown',
  '$.details.severity', 'error',
  '$.details.retryable', json('false')
)
WHERE record_type='heartbeat_event'
  AND json_extract(payload_json,'$.type')='error-detected'
  AND (json_extract(payload_json,'$.details.errorCode') IS NULL
       OR json_extract(payload_json,'$.details.errorCode') NOT LIKE 'RST-%');
