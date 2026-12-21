// Local-only proof entrypoint. Production Worker configuration never references this file.
// It exercises real runtime budget pools with an in-memory HTTP stub, isolated D1 and no public writes or AI calls.
import { WorkflowEntrypoint } from 'cloudflare:workers';
import isolatedWorker from './isolated-test-entry.js';
import { createRustyWorkerRuntime } from './runtime-factory.js';
import { selectNextResearchWorkUnit } from '../research/research-work-unit-selector.js';
import {
  createHeartbeatWorkflowEnvelope,
  advanceHeartbeatWorkflowEnvelope,
  getHeartbeatWorkflowStepOptions
} from './workflow-envelope.js';

function createLocalResearchRuntime(env, markerId, subrequestBudgetSnapshot, now) {
  let stubbedReadRequests = 0;
  const fetchImpl = async input => {
    stubbedReadRequests += 1;
    const requestUrl = typeof input === 'string'
      ? input
      : input instanceof URL ? input.href : input?.url;
    if (typeof requestUrl !== 'string' || !requestUrl) {
      throw new TypeError('Local Workflow fetch received an unsupported request URL.');
    }
    const url = new URL(requestUrl);
    const segments = url.pathname.split('/').filter(Boolean);
    const postSegment = segments.at(-1) === 'comments' ? segments.at(-2) : segments.at(-1);
    const postId = decodeURIComponent(postSegment ?? 'local-workflow-post');
    const post = { id: postId, title: 'Local workflow proof discussion', content: 'A local-only discussion used to verify request-budget continuation.' };
    const payload = {
      success: true,
      posts: [],
      post,
      comments: [],
      data: { posts: [], post, comments: [] }
    };
    return new Response(JSON.stringify(payload), {
      status: 200,
      headers: { 'content-type': 'application/json' }
    });
  };
  const runtime = createRustyWorkerRuntime({
    DB: env.DB,
    MOLTBOOK_API_KEY: 'LOCAL_WORKFLOW_PROOF_NOT_A_REAL_KEY',
    MOLTBOOK_AGENT_NAME: 'offline-test-agent',
    MOLTBOOK_AGENT_ID: '00000000-0000-4000-8000-000000000000',
    MOLTBOOK_DEFAULT_SUBMOLT: 'offline-test',
    RUSTY_PUBLIC_ACTIONS_ENABLED: 'false',
    RUSTY_ISOLATED_NO_NETWORK: 'false',
    AI: {
      async run() {
        throw new Error('Workers AI must not run in the local Workflow budget proof.');
      }
    }
  }, {
    fetchImpl,
    clock: { now: () => now },
    workProfile: 'b',
    budgetScopeId: markerId,
    subrequestBudgetSnapshot,
    researchCycle: async ({ sources, repository, workUnit, now: observedAt, workProfile }) => {
      if (workUnit.kind === 'discussion-discovery') {
        const discussions = await sources.listDiscussions({
          limit: 50, now: observedAt, workProfile
        });
        await repository.saveResearchRecord({
          id: markerId.replace(/[^A-Za-z0-9-]/gu, '') + '-candidate',
          kind: 'discussion-candidate',
          lane: 'moltbook',
          subjectId: 'local-proof-post',
          title: 'Local workflow proof discussion',
          summary: 'A local-only discussion used to verify request-budget continuation.',
          sourceUrl: 'https://www.moltbook.com/post/local-workflow-proof',
          firstDiscoveredAt: observedAt,
          createdAt: observedAt,
          status: 'discovered',
          evidence: { activityScore: 1 }
        });
        return {
          workUnit: { ...workUnit, completed: Array.isArray(discussions) },
          warnings: []
        };
      }
      if (workUnit.kind === 'discussion-candidate') {
        const savedCandidates = await repository.listResearchRecords({
          kind: 'discussion-candidate',
          limit: 20
        });
        const selected = savedCandidates.find(candidate => candidate.id === workUnit.recordId);
        if (!selected || typeof selected.subjectId !== 'string') {
          throw new Error('Local Workflow candidate record could not be resumed.');
        }
        const comments = await sources.getFreshDiscussionComments(selected.subjectId);
        return {
          workUnit: { ...workUnit, completed: comments?.available === true },
          warnings: []
        };
      }
      throw new TypeError('Unsupported local Workflow research unit.');
    }
  });
  return { runtime, getStubbedReadRequests: () => stubbedReadRequests };
}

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
        try {
          const now = new Date().toISOString();
          const discoveryUnit = selectNextResearchWorkUnit({
          now,
          heartbeatId: markerId,
          conversations: [],
          candidates: [],
          discoveryDue: true
        });
        if (discoveryUnit?.kind !== 'discussion-discovery') {
          throw new Error('Local Workflow selector did not choose the due discovery unit.');
        }
        const firstRuntime = createLocalResearchRuntime(this.env, markerId, null, now);
        const firstResult = await firstRuntime.runtime.ports.research.runCycle({
          now,
          workProfile: 'b',
          workUnit: discoveryUnit
        });
        if (firstResult?.workUnit?.completed !== true) {
          throw new Error('Local discovery work unit did not complete.');
        }
        const discoveryUsed = firstResult.subrequestBudgetSnapshot?.lanes?.['research-discovery']?.used;
        if (discoveryUsed !== 7) {
          throw new Error('Profile B discovery did not consume its exact seven-request protected pool.');
        }
        const savedCandidates = await firstRuntime.runtime.researchRepository.listResearchRecords({
          kind: 'discussion-candidate',
          limit: 20
        });
        const candidateUnit = selectNextResearchWorkUnit({
          now,
          heartbeatId: markerId,
          candidates: savedCandidates,
        });
        if (candidateUnit?.kind !== 'discussion-candidate' ||
            candidateUnit.recordId !== markerId.replace(/[^A-Za-z0-9-]/gu, '') + '-candidate') {
          throw new Error('Local Workflow selector did not choose the saved candidate after discovery.');
        }
        const initialEnvelope = createHeartbeatWorkflowEnvelope({
          heartbeatId: markerId,
          scopeId: markerId,
          scheduledAt: now,
          workProfile: 'b',
          phase: 'research-discovery',
          workUnit: discoveryUnit,
          cursor: { item: 0 },
          stepCount: 0,
          subrequestBudgetSnapshot: firstResult.subrequestBudgetSnapshot
        });
        const continuationEnvelope = advanceHeartbeatWorkflowEnvelope(initialEnvelope, {
          phase: 'discussion-candidate',
          workUnit: candidateUnit,
          cursor: { item: 1 },
          completedWorkUnit: true,
          subrequestBudgetSnapshot: firstResult.subrequestBudgetSnapshot
        });
        const result = await this.env.DB.prepare(`INSERT INTO rusty_runtime_records
          (record_type,record_id,created_at,updated_at,payload_json)
          VALUES ('isolated_workflow_test',?,?,?,?)
          ON CONFLICT(record_type,record_id) DO NOTHING`)
          .bind(markerId + ':phase-one', now, now, JSON.stringify({
            markerId,
            phase: 'one',
            continuationEnvelope,
            stubbedReadRequests: firstRuntime.getStubbedReadRequests(),
            publicWritesEnabled: firstRuntime.runtime.publicWritesEnabled
          })).run();
          return {
            markerId,
            phase: 'one',
            continuationEnvelope,
            changes: result.meta?.changes ?? result.changes ?? 0
          };
        } catch (error) {
          const failedAt = new Date().toISOString();
          const failure = {
            name: typeof error?.name === 'string' ? error.name.slice(0, 80) : 'Error',
            code: typeof error?.code === 'string' ? error.code.slice(0, 80) : null,
            message: typeof error?.message === 'string' ? error.message.slice(0, 500) : 'Local Workflow phase one failed',
            stack: typeof error?.stack === 'string' ? error.stack.slice(0, 1_200) : null
          };
          await this.env.DB.prepare(`INSERT INTO rusty_runtime_records
            (record_type,record_id,created_at,updated_at,payload_json)
            VALUES ('isolated_workflow_test_error',?,?,?,?)
            ON CONFLICT(record_type,record_id) DO NOTHING`)
            .bind(markerId + ':phase-one-error', failedAt, failedAt, JSON.stringify(failure)).run();
          throw error;
        }
      }
    );

    // Persist a test-only checkpoint before waiting. The integration test polls
    // this durable marker instead of racing an ephemeral Workflow event subscription.
    const waitMarkerAt = new Date().toISOString();
    await this.env.DB.prepare(`INSERT INTO rusty_runtime_records
      (record_type,record_id,created_at,updated_at,payload_json)
      VALUES ('isolated_workflow_test',?,?,?,?)
      ON CONFLICT(record_type,record_id) DO NOTHING`)
      .bind(markerId + ':waiting', waitMarkerAt, waitMarkerAt,
        JSON.stringify({ markerId, phase: 'waiting' })).run();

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
        try {
          if (phaseOne?.markerId !== markerId || !phaseOne.continuationEnvelope) {
            throw new Error('Workflow restart did not reuse the saved phase-one continuation state.');
          }
          const now = new Date().toISOString();
          const candidateUnit = phaseOne.continuationEnvelope.workUnit;
          const secondRuntime = createLocalResearchRuntime(
            this.env,
            markerId,
            phaseOne.continuationEnvelope.subrequestBudgetSnapshot,
            now
          );
          const secondResult = await secondRuntime.runtime.ports.research.runCycle({
            now,
            workProfile: 'b',
            workUnit: candidateUnit
          });
          if (secondResult?.workUnit?.completed !== true) {
            throw new Error('Local discussion-candidate work unit did not complete.');
          }
          const nextSnapshot = secondResult.subrequestBudgetSnapshot;
          const discoveryUsed = nextSnapshot.lanes['research-discovery'].used;
          const threadReadsUsed = nextSnapshot.lanes['research-thread-reads'].used;
          const stubbedReadRequests = secondRuntime.getStubbedReadRequests();
          if (discoveryUsed !== 7 || threadReadsUsed !== 1) {
            throw new Error(
              'The restarted runtime budget snapshot did not preserve the protected research lanes ' +
              '(discovery=' + discoveryUsed + ', threadReads=' + threadReadsUsed +
              ', stubbedRequests=' + stubbedReadRequests + ').'
            );
          }
          const continuationEnvelope = advanceHeartbeatWorkflowEnvelope(phaseOne.continuationEnvelope, {
            phase: 'complete',
            workUnit: null,
            cursor: { item: 2 },
            completedWorkUnit: true,
            subrequestBudgetSnapshot: nextSnapshot
          });
          const result = await this.env.DB.prepare(`INSERT INTO rusty_runtime_records
            (record_type,record_id,created_at,updated_at,payload_json)
            VALUES ('isolated_workflow_test',?,?,?,?)
            ON CONFLICT(record_type,record_id) DO NOTHING`)
            .bind(markerId + ':phase-two', now, now, JSON.stringify({
              markerId,
              phase: 'two',
              continuationEnvelope,
              stubbedReadRequests: secondRuntime.getStubbedReadRequests(),
              publicWritesEnabled: secondRuntime.runtime.publicWritesEnabled
            })).run();
          return {
            markerId,
            phase: 'two',
            continuationEnvelope,
            changes: result.meta?.changes ?? result.changes ?? 0
          };
        } catch (error) {
          const failedAt = new Date().toISOString();
          const failure = {
            name: typeof error?.name === 'string' ? error.name.slice(0, 80) : 'Error',
            code: typeof error?.code === 'string' ? error.code.slice(0, 80) : null,
            message: typeof error?.message === 'string' ? error.message.slice(0, 500) : 'Local Workflow phase two failed'
          };
          await this.env.DB.prepare(`INSERT INTO rusty_runtime_records
            (record_type,record_id,created_at,updated_at,payload_json)
            VALUES ('isolated_workflow_test_error',?,?,?,?)
            ON CONFLICT(record_type,record_id) DO NOTHING`)
            .bind(markerId + ':phase-two-error', failedAt, failedAt, JSON.stringify(failure)).run();
          throw error;
        }
      }
    );
  }
}

export default isolatedWorker;
