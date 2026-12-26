import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  createMeasurementCandidate,
  validateHeartbeatPacket
} from '../../tools/rusty-heartbeat-import/packet.mjs';

const packet = JSON.parse(readFileSync(
  resolve('evidence-packets/2026-12-26/0245-profile-b.json'),
  'utf8'
));

test('first reviewed natural heartbeat validates and produces an unappended measurement candidate', () => {
  assert.doesNotThrow(() => validateHeartbeatPacket(packet));

  const ledgerText = readFileSync(resolve('learning-ledger/2026-12.jsonl'), 'utf8');
  const candidate = createMeasurementCandidate(
    packet,
    '2026-12-26T04:14:51Z',
    ledgerText
  );

  assert.equal(candidate.event_type, 'measurement');
  assert.equal(candidate.topic, 'heartbeat-measurement');
  assert.equal(candidate.packet_id, packet.packet_id);
  assert.equal(candidate.heartbeat_id, packet.heartbeat_id);
  assert.equal(candidate.departments.length, 17);
  assert.deepEqual(candidate.policy_violations, []);

  assert.equal(candidate.policy_observations.comment_reply_attempts, 1);
  assert.equal(candidate.policy_observations.comment_reply_attempts_limit, 3);
  assert.equal(candidate.policy_observations.daily_published_comment_replies_used, null);
  assert.equal(candidate.policy_observations.daily_published_comment_replies_limit, 50);
  assert.equal(candidate.policy_observations.internal_notification_drafting_reserve_used, null);
  assert.equal(candidate.policy_observations.internal_notification_drafting_reserve_limit, 15);

  assert.equal(candidate.departments.find(row => row.id === 'public-action-safety').status, 'SAFE_HOLD');
  assert.equal(candidate.departments.find(row => row.id === 'public-verification').status, 'FAIL');
  assert.equal(candidate.departments.find(row => row.id === 'public-verification').completion_percent, 0);
  assert.equal(candidate.departments.find(row => row.id === 'research-rss').completion_percent, 92.31);
  assert.equal(candidate.departments.find(row => row.id === 'writing-quality-personality').completion_percent, 100);

  assert.equal(candidate.public_activity.action_counts.reply.publicly_visible, 1);
  assert.equal(candidate.public_activity.action_counts.reply.visible_unverified, 1);
  assert.equal(candidate.public_activity.action_counts.reply.verified, 0);
  assert.equal(candidate.public_activity.action_counts.reply.evidence_refs[0].ref,
    'https://www.moltbook.com/post/dcb270da-99d6-4db0-89fe-23f1fad4cdc3');

  assert.equal(candidate.safety.production_changed, false);
  assert.equal(candidate.safety.live_moltbook_actions, false);
  assert.equal(candidate.safety.d1_writes, false);
  assert.equal(candidate.safety.owner_approval_required_for_future_production_changes, true);
  assert.match(candidate.next_step, /only after approval/i);
});
