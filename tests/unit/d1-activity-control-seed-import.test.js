import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { RustyActivityControlStateMachine } from '../../src/activity-control/state-machine.js';
import {
  importVerifiedD1ActivitySeedIntoFixtureStateMachine
} from '../../src/activity-control/d1-activity-control-seed-import.js';

const dayUtc = '2027-01-01';
const seededAt = '2027-01-01T19:00:00.000Z';
const fingerprint = 'a'.repeat(64);
const budgetGrant = {
  grantId: 'fixture-account-wide-grant',
  expiresAt: '2027-01-02T00:00:00.000Z'
};

function storageFixture() {
  const db = new DatabaseSync(':memory:');
  return {
    fixtureOnly: true,
    db,
    crashAt: null,
    injectCrash(point) { this.crashAt = point; },
    sql: {
      exec(sql, ...values) {
        const statement = db.prepare(sql);
        if (/^(SELECT|PRAGMA|WITH)\b/iu.test(sql.trim())) return statement.all(...values);
        statement.run(...values);
        return [];
      }
    },
    transactionSync(callback) {
      db.exec('BEGIN IMMEDIATE');
      let result;
      try {
        result = callback();
        if (this.crashAt === 'before-commit') {
          this.crashAt = null;
          throw new Error('injected-crash-before-commit');
        }
        db.exec('COMMIT');
      } catch (error) {
        try { db.exec('ROLLBACK'); } catch {}
        throw error;
      }
      if (this.crashAt === 'after-commit') {
        this.crashAt = null;
        throw new Error('injected-crash-after-commit');
      }
      return result;
    }
  };
}

function createStateMachine(storage) {
  return new RustyActivityControlStateMachine(storage, {
    verifyBudgetGrant: grant => grant?.grantId === budgetGrant.grantId &&
      grant?.expiresAt === budgetGrant.expiresAt,
    tokenFactory: () => 'fixture-claim-token'
  });
}

function seedFixture(overrides = {}) {
  const snapshotCounts = {
    runtimeRecords: 1,
    usageReservations: 0,
    communityActionReservations: 0,
    researchRecords: 0,
    researchSchedules: 0,
    learningRecords: 0,
    researchScanCursors: 0,
    researchHistoryGenerations: 4
  };
  const publicPostCountReadback = {
    source: 'moltbook-public-profile-feed',
    profileUrl: 'https://www.moltbook.com/u/rustybollocks',
    profileReadbackSource: 'anonymous-rendered-public-profile-posts-tab-and-api',
    dayUtc,
    observedAt: '2027-01-01T18:55:00.000Z',
    count: 2,
    postIds: ['post-1', 'post-2']
  };
  const snapshotImport = {
    snapshotAt: '2027-01-01T18:50:00.000Z',
    fingerprint,
    sectionCounts: snapshotCounts,
    sourceRowCount: 5,
    publicPostCountReadback,
    d1SubmittedPostAttempts: {
      status: 'available',
      count: 0,
      persistedCount: 0,
      submissionMarkerCount: 0,
      source: 'd1-started-public-submission-markers'
    }
  };
  const seedArguments = {
    dayUtc,
    fingerprint,
    seededAt,
    snapshotImport,
    manifests: [],
    dailyCounts: {
      verified: true,
      postCountReadbackVerified: true,
      commentReplyCommitted: 2,
      joinedCommentCommitted: 0,
      postsCommitted: 2,
      followCommitted: 0
    },
    heartbeatCounts: [{
      heartbeatId: 'rusty-online-20270101180000000',
      commentReplyCount: 2
    }],
    heartbeatCountInventoryStatus: 'complete',
    heartbeatCountInventoryIssues: [],
    pendingPublicActions: 0,
    unknownPublicActions: 0,
    pendingCommunityReservations: 0,
    uncertainCommunityReservations: 0,
    publicActionUsageReservationOwnerInventoryStatus: 'complete',
    pendingPublicActionUsageReservationOwners: [],
    unknownPublicActionUsageReservationOwners: [],
    publicActionUsageReservationOwnerInventoryIssues: [],
    communityReservations: [],
    lastPublicActionAt: '2027-01-01T18:30:00.000Z',
    lastPostAttemptAt: '2027-01-01T17:00:00.000Z'
  };
  const seed = {
    status: 'verified',
    sourceReady: true,
    dayUtc,
    fingerprint,
    snapshotAt: snapshotImport.snapshotAt,
    snapshotCounts,
    publicPostCountReadback,
    seedArguments: { ...seedArguments, ...overrides }
  };
  return seed;
}

function reviewedEmptyManifestInventory(seed) {
  return {
    status: 'verified',
    fingerprint: seed.fingerprint,
    explicitEmpty: true,
    manifests: []
  };
}

function importSeed(storage, seed = seedFixture()) {
  return importVerifiedD1ActivitySeedIntoFixtureStateMachine({
    seed,
    stateMachine: createStateMachine(storage),
    reviewedManifestInventory: reviewedEmptyManifestInventory(seed),
    budgetGrant
  });
}

test('rejects incomplete heartbeat-count inventory before fixture import writes anything', () => {
  const storage = storageFixture();
  const seed = seedFixture({
    heartbeatCountInventoryStatus: 'incomplete',
    heartbeatCountInventoryIssues: [{ reason: 'heartbeat-count-history-missing' }]
  });

  assert.throws(() => importSeed(storage, seed), /heartbeat-count-inventory-incomplete-at-seed/u);
  assert.deepEqual(createStateMachine(storage).getSeedAcknowledgement(dayUtc), {
    status: 'not-seeded'
  });
});

test('atomically seeds the fixture state machine and acknowledges the exact fingerprint and fields', () => {
  const storage = storageFixture();
  const seed = seedFixture();
  const result = importSeed(storage, seed);

  assert.equal(result.status, 'acknowledged');
  assert.equal(result.fixtureOnly, true);
  assert.equal(result.dayUtc, dayUtc);
  assert.equal(result.fingerprint, fingerprint);
  assert.equal(result.seedResult, 'seeded');
  assert.deepEqual(result.acknowledgement.dailyCounts, seed.seedArguments.dailyCounts);
  assert.deepEqual(result.acknowledgement.heartbeatCounts, seed.seedArguments.heartbeatCounts);
  assert.deepEqual(result.acknowledgement.communityReservations, []);
  assert.equal(result.acknowledgement.manifests.length, 0);
  assert.equal(result.acknowledgement.lastPublicActionAt, seed.seedArguments.lastPublicActionAt);
  assert.equal(result.acknowledgement.lastPostAttemptAt, seed.seedArguments.lastPostAttemptAt);
  assert.deepEqual(result.acknowledgement.budgetGrant, budgetGrant);
  assert.deepEqual(result.acknowledgement.snapshotImport, {
    ...seed.seedArguments.snapshotImport,
    acknowledgedAt: seededAt
  });
  assert.throws(() => storage.sql.exec(
    'UPDATE rusty_activity_snapshot_import_ack SET fingerprint=? WHERE singleton=1',
    'b'.repeat(64)
  ), /snapshot-import-ack-immutable/u);
});

test('exact replay is idempotent and returns the same durable acknowledgement', () => {
  const storage = storageFixture();
  const seed = seedFixture();
  const first = importSeed(storage, seed);
  const second = importSeed(storage, seed);

  assert.equal(first.seedResult, 'seeded');
  assert.equal(second.seedResult, 'already-seeded');
  assert.deepEqual(second.acknowledgement, first.acknowledgement);
});

test('pre-commit crash rolls back; replay after the crash seeds exactly once', () => {
  const storage = storageFixture();
  const seed = seedFixture();
  storage.injectCrash('before-commit');

  assert.throws(() => importSeed(storage, seed), /injected-crash-before-commit/u);
  assert.deepEqual(createStateMachine(storage).getSeedAcknowledgement(dayUtc), {
    status: 'not-seeded'
  });

  const replay = importSeed(storage, seed);
  assert.equal(replay.seedResult, 'seeded');
  assert.equal(replay.acknowledgement.fingerprint, fingerprint);
});

test('post-commit crash survives a new state-machine instance and replays as already seeded', () => {
  const storage = storageFixture();
  const seed = seedFixture();
  storage.injectCrash('after-commit');

  assert.throws(() => importSeed(storage, seed), /injected-crash-after-commit/u);
  const restarted = createStateMachine(storage);
  const durableAck = restarted.getSeedAcknowledgement(dayUtc);
  assert.equal(durableAck.status, 'seeded');
  assert.equal(durableAck.fingerprint, fingerprint);

  const replay = importVerifiedD1ActivitySeedIntoFixtureStateMachine({
    seed,
    stateMachine: restarted,
    reviewedManifestInventory: reviewedEmptyManifestInventory(seed),
    budgetGrant
  });
  assert.equal(replay.seedResult, 'already-seeded');
  assert.deepEqual(replay.acknowledgement, durableAck);
});

test('same-day fingerprint conflict and post-commit field tampering are rejected', () => {
  const storage = storageFixture();
  const seed = seedFixture();
  importSeed(storage, seed);

  const conflicting = seedFixture();
  conflicting.fingerprint = 'b'.repeat(64);
  conflicting.seedArguments = {
    ...conflicting.seedArguments,
    fingerprint: conflicting.fingerprint,
    snapshotImport: {
      ...conflicting.seedArguments.snapshotImport,
      fingerprint: conflicting.fingerprint
    }
  };
  assert.throws(() => importSeed(storage, conflicting), /conflicting-or-previous-day-seed/u);

  storage.sql.exec(
    'UPDATE rusty_activity_day SET comment_reply_seeded=3 WHERE singleton=1'
  );
  assert.throws(() => importSeed(storage, seed), /seed-fingerprint-content-mismatch/u);
});

test('requires a fixture-only state machine, a ready verified seed and a reviewed empty manifest inventory', () => {
  const storage = storageFixture();
  const seed = seedFixture();
  const machine = createStateMachine(storage);
  const args = {
    seed,
    stateMachine: machine,
    reviewedManifestInventory: reviewedEmptyManifestInventory(seed),
    budgetGrant
  };

  assert.throws(() => importVerifiedD1ActivitySeedIntoFixtureStateMachine({
    ...args,
    stateMachine: { ...machine, storage: { fixtureOnly: false } }
  }), /fixture-only Activity-Control state machine/u);
  assert.throws(() => importVerifiedD1ActivitySeedIntoFixtureStateMachine({
    ...args,
    seed: { ...seed, sourceReady: false }
  }), /verified-d1-seed-required/u);
  assert.throws(() => importVerifiedD1ActivitySeedIntoFixtureStateMachine({
    ...args,
    reviewedManifestInventory: { ...reviewedEmptyManifestInventory(seed), explicitEmpty: false }
  }), /reviewed-empty-manifest-inventory-required/u);
  assert.throws(() => importVerifiedD1ActivitySeedIntoFixtureStateMachine({
    ...args,
    budgetGrant: null
  }), /independent-budget-grant-required/u);
  assert.throws(() => importVerifiedD1ActivitySeedIntoFixtureStateMachine({
    ...args,
    seed: seedFixture({ manifests: [{ actionId: 'unexpected' }] })
  }), /verified-d1-seed-required/u);
});

test('snapshot acknowledgement cannot be omitted or orphaned on replay/readback', () => {
  const storage = storageFixture();
  const seed = seedFixture();
  importSeed(storage, seed);
  const machine = createStateMachine(storage);

  assert.throws(() => machine.seedDay({
    ...seed.seedArguments,
    snapshotImport: null,
    budgetGrant
  }), /snapshot-import-ack-omitted-on-replay/u);

  storage.sql.exec('DELETE FROM rusty_activity_day WHERE singleton=1');
  assert.throws(() => machine.getSeedAcknowledgement(dayUtc),
    /seed-acknowledgement-snapshot-import-orphaned/u);
});

