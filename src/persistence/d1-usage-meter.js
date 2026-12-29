// Minimal test-first scaffold. The D1 usage contract is intentionally not
// implemented yet; the regression tests must fail on behaviour, not import.
export function createD1UsageMeter() {
  return {
    recordResult() {},
    recordUnknown() {},
    snapshot() {
      return {
        version: 1,
        rowsRead: 0,
        rowsWritten: 0,
        queryCount: 0,
        unknownMetadataCount: 0,
        status: 'complete'
      };
    },
    reset() {}
  };
}

export function createMeteredD1Database(db) {
  return db;
}
