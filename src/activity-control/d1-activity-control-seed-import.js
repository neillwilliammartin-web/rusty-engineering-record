function fail(code) {
  throw new Error('d1-activity-control-seed-import-' + code);
}

function sameJson(left, right) {
  return JSON.stringify(left) === JSON.stringify(right);
}

/**
 * Fixture-only handoff from the verified D1 snapshot builder into the
 * Activity-Control state machine. Production DO construction remains closed:
 * this coordinator requires explicitly marked fixture storage, an independently
 * verified budget grant, and a fingerprint-bound reviewed empty manifest set.
 */
export function importVerifiedD1ActivitySeedIntoFixtureStateMachine({
  seed,
  stateMachine,
  reviewedManifestInventory,
  budgetGrant
} = {}) {
  if (stateMachine?.storage?.fixtureOnly !== true ||
      typeof stateMachine.seedDay !== 'function' ||
      typeof stateMachine.getSeedAcknowledgement !== 'function') {
    throw new TypeError('fixture-only Activity-Control state machine is required');
  }
  if (!seed || seed.status !== 'verified' || seed.sourceReady !== true ||
      !seed.seedArguments || seed.seedArguments.fingerprint !== seed.fingerprint ||
      seed.seedArguments.dayUtc !== seed.dayUtc ||
      !seed.seedArguments.snapshotImport ||
      !seed.publicPostCountReadback ||
      !sameJson(seed.publicPostCountReadback, seed.seedArguments.snapshotImport.publicPostCountReadback) ||
      !Array.isArray(seed.seedArguments.manifests) ||
      seed.seedArguments.manifests.length !== 0) {
    fail('verified-d1-seed-required');
  }
  if (!reviewedManifestInventory ||
      reviewedManifestInventory.status !== 'verified' ||
      reviewedManifestInventory.fingerprint !== seed.fingerprint ||
      reviewedManifestInventory.explicitEmpty !== true ||
      !Array.isArray(reviewedManifestInventory.manifests) ||
      reviewedManifestInventory.manifests.length !== 0) {
    fail('reviewed-empty-manifest-inventory-required');
  }
  if (!budgetGrant || typeof budgetGrant !== 'object' ||
      typeof budgetGrant.grantId !== 'string' || !budgetGrant.grantId.trim() ||
      typeof budgetGrant.expiresAt !== 'string') {
    fail('independent-budget-grant-required');
  }

  const expected = seed.seedArguments;
  const seedResult = stateMachine.seedDay({
    ...expected,
    manifests: [],
    budgetGrant
  });
  const acknowledgement = stateMachine.getSeedAcknowledgement(seed.dayUtc);
  if (!acknowledgement || acknowledgement.status !== 'seeded' ||
      acknowledgement.dayUtc !== seed.dayUtc ||
      acknowledgement.fingerprint !== seed.fingerprint ||
      acknowledgement.seededAt !== expected.seededAt ||
      !sameJson(acknowledgement.dailyCounts, expected.dailyCounts) ||
      !sameJson(acknowledgement.heartbeatCounts, expected.heartbeatCounts) ||
      acknowledgement.manifests.length !== 0 ||
      !sameJson(acknowledgement.communityReservations, expected.communityReservations) ||
      acknowledgement.lastPublicActionAt !== (expected.lastPublicActionAt ?? null) ||
      acknowledgement.lastPostAttemptAt !== (expected.lastPostAttemptAt ?? null) ||
      !sameJson(acknowledgement.budgetGrant, budgetGrant) ||
      !sameJson(acknowledgement.snapshotImport, {
        ...expected.snapshotImport,
        acknowledgedAt: expected.seededAt
      })) {
    fail('post-commit-acknowledgement-mismatch');
  }

  return Object.freeze({
    status: 'acknowledged',
    fixtureOnly: true,
    dayUtc: seed.dayUtc,
    fingerprint: seed.fingerprint,
    seedResult: seedResult.status,
    acknowledgement
  });
}
