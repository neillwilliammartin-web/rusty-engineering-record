-- Correct the historical category precedence defect from migration 0006.
-- Migration 0006 is already applied in production and must remain immutable.
-- Use the original event payload as evidence; never rewrite the event itself.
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
