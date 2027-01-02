import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

export function createD1() {
  const database = new DatabaseSync(':memory:');
  // Apply the candidate migration set in the in-memory test database; production migration remains a separately authorised operation.
  for (const file of [
    'migrations/0001_research_history.sql',
    'migrations/0002_community_action_budgets.sql',
    'migrations/0003_persistent_heartbeat_runtime.sql',
    'migrations/0004_ai_usage_source.sql',
    'migrations/0005_post_slot_day_index.sql',
    'migrations/0006_error_event_classifications.sql',
    'migrations/0007_daily_read_efficiency.sql',
    'migrations/0008_remaining_heartbeat_read_paths.sql',
    'migrations/0009_error_classification_public_readback_fix.sql',
    'migrations/0010_d1_recovery_path_indexes.sql',
    'migrations/0011_pending_action_submission_order_index.sql',
    'migrations/0012_research_scan_cursors_and_generations.sql',
    'migrations/0013_rusty_terminal_job_updated_index.sql'
  ]) database.exec(readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8'));
  return {
    exec(sql) { database.exec(sql); },
    prepare(sql) {
      let values = [];
      const readOnly = /^(SELECT|PRAGMA|WITH)\b/u.test(sql.trim().toUpperCase());
      return {
        readOnly,
        bind(...args) { if (args.length > 100) throw new Error('D1_ERROR: too many SQL variables'); values = args; return this; },
        async first() { return database.prepare(sql).get(...values) ?? null; },
        async all() {
          const results = database.prepare(sql).all(...values);
          return { results, meta: { rows_read: results.length, rows_written: 0 } };
        },
        async run() {
          const before = Number(database.prepare('SELECT total_changes() AS total').get().total);
          const result = database.prepare(sql).run(...values);
          const changes = Number(result.changes);
          const after = Number(database.prepare('SELECT total_changes() AS total').get().total);
          return {
            meta: {
              changes,
              rows_read: 0,
              rows_written: after - before
            }
          };
        }
      };
    },
    async batch(statements) {
      if (!Array.isArray(statements)) throw new TypeError('D1 batch requires a statement array');
      database.exec('BEGIN');
      try {
        const results = [];
        for (const statement of statements) {
          if (!statement || typeof statement.run !== 'function') {
            throw new TypeError('D1 batch entries must be prepared statements');
          }
          results.push(statement.readOnly === true
            ? await statement.all()
            : await statement.run());
        }
        database.exec('COMMIT');
        return results;
      } catch (error) {
        database.exec('ROLLBACK');
        throw error;
      }
    }
  };
}
