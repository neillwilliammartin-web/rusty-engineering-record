import { readFileSync } from 'node:fs';

const MIGRATION = '0013_rusty_terminal_job_updated_index.sql';
const INDEX = 'idx_rusty_runtime_terminal_jobs_updated';
const EXPECTED_SQL = "CREATE INDEX idx_rusty_runtime_terminal_jobs_updated ON rusty_runtime_records(updated_at DESC, record_id DESC) WHERE record_type = 'job' AND state IN ('held', 'completed', 'failed')";

function requireCondition(condition, message) {
  if (!condition) throw new Error(message);
}

function queryRows(payload, label) {
  requireCondition(payload?.success === true && Array.isArray(payload.result) &&
    payload.result.length === 1 && payload.result[0]?.success === true &&
    Array.isArray(payload.result[0].results),
  label + ' D1 readback response is incomplete or unsuccessful.');
  const meta = payload.result[0].meta;
  requireCondition(Number.isSafeInteger(meta?.rows_written) && meta.rows_written === 0,
    label + ' D1 readback is missing a valid zero-write counter; verification is not proven read-only.');
  return payload.result[0].results;
}

function normalizeSql(value) {
  return typeof value === 'string'
    ? value.replace(/\s+/gu, ' ').trim().replace(/;$/u, '').toLowerCase()
    : '';
}

export function verifyTerminalIndexReadback({ schemaResponse, planResponse }) {
  const schemaRows = queryRows(schemaResponse, 'Schema');
  const migrationRows = schemaRows.filter(row => row?.kind === 'migration');
  const indexRows = schemaRows.filter(row => row?.kind === 'index');
  const definitionRows = schemaRows.filter(row => row?.kind === 'definition');

  requireCondition(migrationRows.length === 1 && migrationRows[0].value === MIGRATION,
    'Production D1 does not contain exactly the expected migration 0013 ledger entry.');
  requireCondition(indexRows.length === 1 && indexRows[0].value === INDEX,
    'Production D1 does not contain exactly the expected terminal-job index.');
  requireCondition(definitionRows.length === 1 &&
    normalizeSql(definitionRows[0].value) === normalizeSql(EXPECTED_SQL),
  'The stored terminal-job index definition does not exactly match the reviewed partial index.');

  const planRows = queryRows(planResponse, 'Query-plan');
  const planDetails = planRows.map(row => row?.detail).filter(value => typeof value === 'string');
  requireCondition(planDetails.length > 0,
    'The terminal-job query plan returned no usable detail rows.');
  requireCondition(planDetails.some(detail =>
    /\\bSEARCH\\s+rusty_runtime_records\\s+USING\\s+(?:COVERING\\s+)?INDEX\\s+idx_rusty_runtime_terminal_jobs_updated\\b/i.test(detail)),
  'The terminal-job query plan does not show an indexed search through the reviewed index.');
  requireCondition(!planDetails.some(detail => /\\bSCAN\\s+rusty_runtime_records\\b/i.test(detail)),
    'The terminal-job query plan still scans the runtime records table.');

  return Object.freeze({
    migration: MIGRATION,
    index: INDEX,
    definitionMatches: true,
    queryPlanUsesIndex: true
  });
}

if (process.argv[1]?.endsWith('verify-rusty-d1-terminal-index-readback.mjs')) {
  const [schemaPath, planPath] = process.argv.slice(2);
  if (!schemaPath || !planPath) {
    throw new Error('Usage: node verify-rusty-d1-terminal-index-readback.mjs <schema-readback.json> <query-plan-readback.json>');
  }
  const result = verifyTerminalIndexReadback({
    schemaResponse: JSON.parse(readFileSync(schemaPath, 'utf8')),
    planResponse: JSON.parse(readFileSync(planPath, 'utf8'))
  });
  process.stdout.write(JSON.stringify({
    event: 'rusty-d1-terminal-index-readback-verified',
    ...result
  }) + '\n');
}
