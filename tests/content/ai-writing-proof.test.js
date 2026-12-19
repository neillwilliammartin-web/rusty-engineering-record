import test from 'node:test';
import assert from 'node:assert/strict';
import { createAiWritingProof, isAiWritingProof } from '../../src/content/ai-writing-proof.js';

test('AI writing proof records task-specific selected skills', () => {
  const proof = createAiWritingProof({
    model: '@cf/openai/gpt-oss-20b',
    neurons: 12,
    reservationId: 'reservation-1',
    usageVerified: true,
    purpose: 'initial-discussion-comment',
    skillIds: ['voice-personality', 'conversation-craft', 'voice-personality']
  });
  assert.deepEqual(proof.skillIds, ['voice-personality', 'conversation-craft']);
  assert.equal(Object.isFrozen(proof.skillIds), true);
  assert.equal(isAiWritingProof(proof), true);
});

test('AI writing proof rejects unknown skill IDs', () => {
  assert.throws(() => createAiWritingProof({
    model: '@cf/openai/gpt-oss-20b',
    neurons: 12,
    reservationId: 'reservation-2',
    usageVerified: true,
    skillIds: ['unknown-skill']
  }), /skill IDs are invalid/);
});

test('legacy AI writing proofs without a skill list remain valid', () => {
  const proof = createAiWritingProof({
    model: '@cf/openai/gpt-oss-20b',
    neurons: 12,
    reservationId: 'reservation-3',
    usageVerified: true,
    purpose: 'community-comment'
  });
  assert.equal(Object.hasOwn(proof, 'skillIds'), false);
  assert.equal(isAiWritingProof(proof), true);
});
