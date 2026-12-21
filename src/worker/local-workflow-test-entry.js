// Local-only proof entrypoint. Production Worker configuration never references this file.
// This fixture performs D1 marker writes and a durable sleep only: no public action, AI call or outbound fetch.
import { WorkflowEntrypoint } from 'cloudflare:workers';
import isolatedWorker from './isolated-test-entry.js';

export class RustyWorkflowPersistenceProof extends WorkflowEntrypoint {
  async run(event, step) {
    const markerId = event?.payload?.markerId;
    if (typeof markerId !== 'string' || !/^local_workflow_[A-Za-z0-9_-]{1,80}$/u.test(markerId)) {
      throw new TypeError('Invalid local Workflow persistence marker.');
    }
    const phaseOne = await step.do(
      'persist-phase-one-marker',
      { retries: { limit: 0, delay: 0, backoff: 'constant' } },
      async () => {
        const now = new Date().toISOString();
        const result = await this.env.DB.prepare(`INSERT INTO rusty_runtime_records
          (record_type,record_id,created_at,updated_at,payload_json)
          VALUES ('isolated_workflow_test',?,?,?,?)
          ON CONFLICT(record_type,record_id) DO NOTHING`)
          .bind(markerId + ':phase-one', now, now, JSON.stringify({ markerId, phase: 'one' })).run();
        return { markerId, phase: 'one', changes: result.meta?.changes ?? result.changes ?? 0 };
      }
    );

    // Sleep is durable and survives local process restart; it is not a busy wait.
    await step.sleep('pause-for-second-local-process', '15 seconds');

    return await step.do(
      'persist-phase-two-marker',
      { retries: { limit: 0, delay: 0, backoff: 'constant' } },
      async () => {
        if (phaseOne?.markerId !== markerId) {
          throw new Error('Workflow restart did not reuse the saved phase-one result.');
        }
        const now = new Date().toISOString();
        const result = await this.env.DB.prepare(`INSERT INTO rusty_runtime_records
          (record_type,record_id,created_at,updated_at,payload_json)
          VALUES ('isolated_workflow_test',?,?,?,?)
          ON CONFLICT(record_type,record_id) DO NOTHING`)
          .bind(markerId + ':phase-two', now, now, JSON.stringify({ markerId, phase: 'two' })).run();
        return { markerId, phase: 'two', changes: result.meta?.changes ?? result.changes ?? 0 };
      }
    );
  }
}

export default isolatedWorker;
