// Local-only proof entrypoint. Production Worker configuration never references this file.
// This fixture performs D1 marker writes and a durable event wait only: no public action, AI call or outbound fetch.
import { WorkflowEntrypoint } from 'cloudflare:workers';
import isolatedWorker from './isolated-test-entry.js';
import { createHeartbeatWorkflowEnvelope, advanceHeartbeatWorkflowEnvelope, getHeartbeatWorkflowStepOptions } from './workflow-envelope.js';

export class RustyWorkflowPersistenceProof extends WorkflowEntrypoint {
  async run(event, step) {
    const markerId = event?.payload?.markerId;
    if (typeof markerId !== 'string' || !/^local_workflow_[A-Za-z0-9_-]{1,80}$/u.test(markerId)) {
      throw new TypeError('Invalid local Workflow persistence marker.');
    }
    const phaseOne = await step.do(
      'persist-phase-one-marker',
      getHeartbeatWorkflowStepOptions(),
      async () => {
        const now = new Date().toISOString();
        const budgetSnapshot = {
          version: 1,
          scopeId: markerId,
          workProfile: 'b',
          lanes: {
            'core-reads': { name: 'core-reads', limit: 5, used: 1, remaining: 4 },
            notifications: { name: 'notifications', limit: 10, used: 2, remaining: 8 },
            'research-optional': { name: 'research-optional', limit: 1, used: 0, remaining: 1 },
            'research-discovery': { name: 'research-discovery', limit: 7, used: 3, remaining: 4 },
            'research-thread-reads': { name: 'research-thread-reads', limit: 3, used: 1, remaining: 2 },
            'public-actions': { name: 'public-actions', limit: 8, used: 0, remaining: 8 },
            'authoritative-readback': { name: 'authoritative-readback', limit: 7, used: 0, remaining: 7 },
            'readback-recovery': { name: 'readback-recovery', limit: 8, used: 0, remaining: 8 }
          }
        };
        const continuationEnvelope = createHeartbeatWorkflowEnvelope({
          heartbeatId: markerId,
          scopeId: markerId,
          scheduledAt: now,
          workProfile: 'b',
          phase: 'conversation',
          workUnit: { kind: 'conversation', recordId: markerId + ':conversation-one' },
          cursor: { item: 0 },
          stepCount: 0,
          subrequestBudgetSnapshot: budgetSnapshot
        });
        const result = await this.env.DB.prepare(`INSERT INTO rusty_runtime_records
          (record_type,record_id,created_at,updated_at,payload_json)
          VALUES ('isolated_workflow_test',?,?,?,?)
          ON CONFLICT(record_type,record_id) DO NOTHING`)
          .bind(markerId + ':phase-one', now, now,
            JSON.stringify({ markerId, phase: 'one', continuationEnvelope })).run();
        return { markerId, phase: 'one', continuationEnvelope, changes: result.meta?.changes ?? result.changes ?? 0 };
      }
    );

    // Hold at a durable event boundary until the second local Worker process is ready.
    const resume = await step.waitForEvent('wait-for-second-local-process', {
      type: 'continue-local-proof',
      timeout: '5 minutes'
    });
    if (resume?.payload?.resumedAfterRestart !== true) {
      throw new Error('Workflow resumed without the second-process continuation event.');
    }

    return await step.do(
      'persist-phase-two-marker',
      getHeartbeatWorkflowStepOptions(),
      async () => {
        if (phaseOne?.markerId !== markerId || !phaseOne.continuationEnvelope) {
          throw new Error('Workflow restart did not reuse the saved phase-one continuation state.');
        }
        const nextBudgetSnapshot = JSON.parse(JSON.stringify(phaseOne.continuationEnvelope.subrequestBudgetSnapshot));
        nextBudgetSnapshot.lanes['research-discovery'].used += 1;
        nextBudgetSnapshot.lanes['research-discovery'].remaining -= 1;
        const continuationEnvelope = advanceHeartbeatWorkflowEnvelope(phaseOne.continuationEnvelope, {
          phase: 'discussion-candidate',
          workUnit: { kind: 'discussion-candidate', recordId: markerId + ':candidate-two' },
          cursor: { item: 1 },
          completedWorkUnit: true,
          subrequestBudgetSnapshot: nextBudgetSnapshot
        }, { completedWorkUnit: true });
        const now = new Date().toISOString();
        const result = await this.env.DB.prepare(`INSERT INTO rusty_runtime_records
          (record_type,record_id,created_at,updated_at,payload_json)
          VALUES ('isolated_workflow_test',?,?,?,?)
          ON CONFLICT(record_type,record_id) DO NOTHING`)
          .bind(markerId + ':phase-two', now, now,
            JSON.stringify({ markerId, phase: 'two', continuationEnvelope })).run();
        return { markerId, phase: 'two', continuationEnvelope, changes: result.meta?.changes ?? result.changes ?? 0 };
      }
    );
  }
}

export default isolatedWorker;
