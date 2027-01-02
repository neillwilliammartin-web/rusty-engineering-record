// Local-only proof entrypoint. Production Worker configuration never references this file.
// It exercises real runtime budget pools with an in-memory HTTP stub, isolated D1 and no public writes or AI calls.
import { WorkflowEntrypoint } from 'cloudflare:workers';
import isolatedWorker from './isolated-test-entry.js';
import { createRustyWorkerRuntime } from './runtime-factory.js';
import { runResearchWorkflowLoop } from './research-workflow-coordinator.js';
import { createHeartbeatWorkflowEnvelope } from './workflow-envelope.js';
import { planDiscussionDiscoverySources } from '../platform/moltbook-research-sources.js';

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
    researchCycle: async ({
      sources, repository, workUnit, now: observedAt, workProfile,
      getSubrequestBudgetSnapshot
    }) => {
      const scanId = workUnit.kind === 'discussion-source'
        ? workUnit.recordId.slice(0, workUnit.recordId.indexOf(':'))
        : workUnit.kind === 'discussion-discovery'
          ? workUnit.recordId.slice('discussion-discovery:'.length)
          : markerId;
      const persistedSourcePlan = await repository.getResearchRecord(
        'discussion-source-plan:' + scanId
      );
      const sourcePlan = Array.isArray(persistedSourcePlan?.sources)
        ? persistedSourcePlan.sources
        : planDiscussionDiscoverySources({ now: observedAt, workProfile, hasSearch: true });
      if (workUnit.kind === 'discussion-source') {
        const sourceId = workUnit.recordId.slice(workUnit.recordId.indexOf(':') + 1);
        const source = sourcePlan.find(item => item.sourceId === sourceId);
        if (!source) throw new Error('Local Workflow source descriptor could not be resumed: ' + sourceId);
        let allowSearches = true;
        if (source.type === 'search') {
          const planId = 'discussion-source-search-budget:' + scanId;
          let searchPlan = await repository.getResearchRecord(planId);
          if (!searchPlan) {
            const budget = sources.getDiscussionDiscoveryBudgetSnapshot();
            allowSearches = budget.remaining >= 4;
            searchPlan = await repository.saveResearchRecord({
              id: planId,
              kind: 'discussion-discovery-plan',
              lane: 'owner_other',
              subjectId: markerId,
              createdAt: observedAt,
              heartbeatId: markerId,
              workProfile,
              allowSearches,
              requiredSupplementaryRequests: 4,
              remainingAtDecision: budget.remaining
            });
          } else {
            allowSearches = searchPlan.allowSearches === true;
          }
        }
        const sourceResult = await sources.readDiscussionDiscoverySourceWorkUnit({
          source, limit: 50, workProfile, allowSearches, now: observedAt
        });
        const budgetSnapshot = getSubrequestBudgetSnapshot();
        await repository.saveResearchRecord({
          id: 'discussion-source:' + scanId + ':' + source.sourceId,
          kind: 'discussion-discovery-source',
          lane: 'owner_other',
          subjectId: source.sourceId,
          createdAt: observedAt,
          heartbeatId: markerId,
          workProfile,
          sourceId: source.sourceId,
          type: source.type,
          broadDiscovery: source.broadDiscovery === true,
          status: sourceResult.status,
          diagnostic: sourceResult.diagnostic,
          posts: sourceResult.posts,
          subrequestBudgetSnapshot: budgetSnapshot
        });
        if (source.sourceId === 'posts:new' || source.sourceId === 'posts:hot') {
          const proofAt = new Date().toISOString();
          const proofRecordId = source.sourceId === 'posts:new'
            ? markerId + ':discovery-proof' : markerId + ':phase-two-source-proof';
          await env.DB.prepare(`INSERT INTO rusty_runtime_records
            (record_type,record_id,created_at,updated_at,payload_json)
            VALUES ('isolated_workflow_test',?,?,?,?)
            ON CONFLICT(record_type,record_id) DO NOTHING`)
            .bind(proofRecordId, proofAt, proofAt, JSON.stringify({
              markerId,
              sourceId: source.sourceId,
              stubbedReadRequests,
              discoveryUsed: budgetSnapshot.lanes['research-discovery'].used,
              publicWritesEnabled: runtime.publicWritesEnabled
            })).run();
        }
        return {
          workUnit: { ...workUnit, completed: true },
          subrequestBudgetSnapshot: budgetSnapshot,
          warnings: []
        };
      }
      if (workUnit.kind === 'discussion-discovery') {
        const sourceResults = [];
        for (const source of sourcePlan) {
          const checkpoint = await repository.getResearchRecord(
            'discussion-source:' + scanId + ':' + source.sourceId
          );
          if (!checkpoint) throw new Error('Local Workflow source checkpoint is missing: ' + source.sourceId);
          sourceResults.push(checkpoint);
        }
        const discussions = sources.combineDiscussionDiscoverySourceResults({
          sourceResults, limit: 50, now: observedAt
        });
        const candidateId = markerId.replace(/[^A-Za-z0-9-]/gu, '') + '-candidate';
        await repository.saveResearchRecord({
          id: candidateId,
          kind: 'discussion-candidate',
          lane: 'moltbook',
          subjectId: 'local-proof-post',
          title: 'Local workflow proof discussion',
          summary: 'A local-only discussion used to verify request-budget continuation.',
          sourceUrl: 'https://www.moltbook.com/post/local-workflow-proof',
          firstDiscoveredAt: observedAt,
          createdAt: observedAt,
          evidence: { activityScore: 1 }
        });
        const savedCandidates = await repository.listResearchRecords({
          kind: 'discussion-candidate',
          limit: 20
        });
        const nextCandidate = await repository.getNextDiscussionCandidateWorkUnit({
          now: observedAt,
          completedWorkUnitKeys: ['discussion-discovery:discussion-discovery:' + markerId]
        });
        const finalizationAt = new Date(Date.parse(observedAt) + 900000).toISOString();
        await repository.completeDiscussionDiscovery({
          heartbeatId: markerId,
          workProfile,
          createdAt: observedAt,
          nextScanAt: finalizationAt,
          discussionCandidatesSaved: savedCandidates.length,
          sourceDiagnostics: sourceResults.map(item => item.diagnostic),
          subrequestBudgetSnapshot: getSubrequestBudgetSnapshot()
        });
        const proofAt = new Date().toISOString();
        await env.DB.prepare(`INSERT INTO rusty_runtime_records
          (record_type,record_id,created_at,updated_at,payload_json)
          VALUES ('isolated_workflow_test',?,?,?,?)
          ON CONFLICT(record_type,record_id) DO NOTHING`)
          .bind(markerId + ':finalize-proof', proofAt, proofAt, JSON.stringify({
            markerId,
            candidateId,
            discussionCount: discussions.length,
            savedCandidateIds: savedCandidates.map(item => item.id),
            selectedCandidateId: nextCandidate?.id ?? null,
            selectedCandidateKind: nextCandidate?.kind ?? null,
            stubbedReadRequests,
            publicWritesEnabled: runtime.publicWritesEnabled
          })).run();
        return {
          workUnit: { ...workUnit, completed: true },
          subrequestBudgetSnapshot: getSubrequestBudgetSnapshot(),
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
        const proofAt = new Date().toISOString();
        await env.DB.prepare(`INSERT INTO rusty_runtime_records
          (record_type,record_id,created_at,updated_at,payload_json)
          VALUES ('isolated_workflow_test',?,?,?,?)
          ON CONFLICT(record_type,record_id) DO NOTHING`)
          .bind(markerId + ':candidate-proof', proofAt, proofAt, JSON.stringify({
            markerId,
            stubbedReadRequests,
            publicWritesEnabled: runtime.publicWritesEnabled
          })).run();
        return {
          workUnit: { ...workUnit, completed: comments?.available === true },
          subrequestBudgetSnapshot: getSubrequestBudgetSnapshot(),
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
    const suppliedNow = event?.payload?.now;
    if (typeof markerId !== 'string' || !/^local_workflow_[A-Za-z0-9_-]{1,80}$/u.test(markerId) ||
        typeof suppliedNow !== 'string' || !Number.isFinite(Date.parse(suppliedNow))) {
      throw new TypeError('Invalid local Workflow persistence marker or timestamp.');
    }

    // Workflow code is replayed from the beginning after a process restart.
    // Persist the schedule anchor as its own durable step so discovery scan IDs
    // remain stable when the second process resumes the saved continuation.
    const persistedNow = await step.do('local-proof-scheduled-at', {
      retries: { limit: 0, delay: 0, backoff: 'constant' }
    }, async () => new Date(Date.parse(suppliedNow)).toISOString());
    // Some local Wrangler test hosts do not return the durable step value on
    // the first process. The immutable Workflow payload is the safe replay
    // anchor, so fall back to it rather than passing an undefined clock value.
    const firstNow = typeof persistedNow === 'string' && Number.isFinite(Date.parse(persistedNow))
      ? new Date(Date.parse(persistedNow)).toISOString()
      : new Date(Date.parse(suppliedNow)).toISOString();
    const initialRuntime = createLocalResearchRuntime(this.env, markerId, null, firstNow);
    const initialEnvelope = createHeartbeatWorkflowEnvelope({
      heartbeatId: markerId,
      scopeId: markerId,
      scheduledAt: firstNow,
      workProfile: 'b',
      phase: 'research-discovery',
      stepCount: 0,
      subrequestBudgetSnapshot: initialRuntime.runtime.getSubrequestBudgetSnapshot()
    });
    let phaseOne;
    try {
      // The isolated Wrangler config caps each Workflow at four durable steps. Prove one source before and one after restart without raising that limit.
      const firstLoop = await runResearchWorkflowLoop({
        step,
        envelope: initialEnvelope,
        env: this.env,
        now: firstNow,
        maxSteps: 1,
        runtimeFactory: (_env, options) => createLocalResearchRuntime(
          this.env, markerId, options.subrequestBudgetSnapshot, firstNow
        ).runtime
      });
      if (firstLoop.status !== 'step-limit' || firstLoop.executedSteps !== 1 ||
          firstLoop.envelope.workUnit?.kind !== 'discussion-source' ||
          firstLoop.envelope.workUnit?.recordId !== 'scan-' + Date.parse(firstNow) + '-b:posts:hot') {
        const proofRow = await this.env.DB.prepare(
          "SELECT payload_json FROM rusty_runtime_records WHERE record_type='isolated_workflow_test' AND record_id=?"
        ).bind(markerId + ':discovery-proof').first();
        const proof = proofRow?.payload_json ? JSON.parse(proofRow.payload_json) : null;
        throw new Error(
          'Local research Workflow did not durably advance to the next discovery source: ' +
          JSON.stringify({
            status: firstLoop.status,
            executedSteps: firstLoop.executedSteps,
            workUnit: firstLoop.envelope.workUnit,
            completedWorkUnitKeys: firstLoop.envelope.completedWorkUnitKeys,
            discoveryProof: proof
          })
        );
      }
      const discoveryUsed = firstLoop.envelope.subrequestBudgetSnapshot
        .lanes['research-discovery'].used;
      if (discoveryUsed !== 1) {
        throw new Error('The first Workflow source step did not consume exactly one protected discovery request.');
      }
      const discoveryProofRow = await this.env.DB.prepare(
        "SELECT payload_json FROM rusty_runtime_records WHERE record_type='isolated_workflow_test' AND record_id=?"
      ).bind(markerId + ':discovery-proof').first();
      const discoveryProof = discoveryProofRow?.payload_json
        ? JSON.parse(discoveryProofRow.payload_json) : null;
      if (!discoveryProof || discoveryProof.sourceId !== 'posts:new' ||
          discoveryProof.stubbedReadRequests < 1 || discoveryProof.discoveryUsed !== 1 ||
          discoveryProof.publicWritesEnabled !== false) {
        throw new Error('Local source step did not persist its read-only one-request proof.');
      }

      const markerAt = new Date().toISOString();
      const result = await this.env.DB.prepare(`INSERT INTO rusty_runtime_records
        (record_type,record_id,created_at,updated_at,payload_json)
        VALUES ('isolated_workflow_test',?,?,?,?)
        ON CONFLICT(record_type,record_id) DO NOTHING`)
        .bind(markerId + ':phase-one', markerAt, markerAt, JSON.stringify({
          markerId,
          phase: 'one',
          continuationEnvelope: firstLoop.envelope,
          stubbedReadRequests: discoveryProof.stubbedReadRequests,
          publicWritesEnabled: discoveryProof.publicWritesEnabled
        })).run();
      phaseOne = {
        markerId,
        phase: 'one',
        continuationEnvelope: firstLoop.envelope,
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

    try {
      if (phaseOne?.markerId !== markerId || !phaseOne.continuationEnvelope) {
        throw new Error('Workflow restart did not reuse the saved phase-one continuation state.');
      }
      const secondNow = firstNow; // The scheduled heartbeat time is stable across Workflow restarts.
      const secondLoop = await runResearchWorkflowLoop({
        step,
        envelope: phaseOne.continuationEnvelope,
        env: this.env,
        now: secondNow,
        maxSteps: 1,
        runtimeFactory: (_env, options) => createLocalResearchRuntime(
          this.env, markerId, options.subrequestBudgetSnapshot, secondNow
        ).runtime
      });
      if (secondLoop.status !== 'step-limit' || secondLoop.executedSteps !== 1 ||
          secondLoop.envelope.stepCount !== 2 ||
          secondLoop.envelope.workUnit?.kind !== 'discussion-source' ||
          secondLoop.envelope.workUnit?.recordId !== 'scan-' + Date.parse(firstNow) + '-b:posts:rising') {
        throw new Error('Local research Workflow did not resume at the exact next source after restart.');
      }

      const continuationEnvelope = secondLoop.envelope;
      const nextSnapshot = continuationEnvelope.subrequestBudgetSnapshot;
      const discoveryUsed = nextSnapshot.lanes['research-discovery'].used;
      const threadReadsUsed = nextSnapshot.lanes['research-thread-reads'].used;
      const sourceProofRow = await this.env.DB.prepare(
        "SELECT payload_json FROM rusty_runtime_records WHERE record_type='isolated_workflow_test' AND record_id=?"
      ).bind(markerId + ':phase-two-source-proof').first();
      const sourceProof = sourceProofRow?.payload_json
        ? JSON.parse(sourceProofRow.payload_json) : null;
      const stubbedReadRequests = sourceProof?.stubbedReadRequests ?? 0;
      if (discoveryUsed !== 2 || threadReadsUsed !== 0 || sourceProof?.sourceId !== 'posts:hot' ||
          stubbedReadRequests < 1 || sourceProof?.publicWritesEnabled !== false) {
        throw new Error(
          'The restarted Workflow did not preserve the next source and budget snapshot ' +
          '(discovery=' + discoveryUsed + ', threadReads=' + threadReadsUsed +
          ', source=' + sourceProof?.sourceId + ', stubbedRequests=' + stubbedReadRequests + ').'
        );
      }

      const markerAt = new Date().toISOString();
      const result = await this.env.DB.prepare(`INSERT INTO rusty_runtime_records
        (record_type,record_id,created_at,updated_at,payload_json)
        VALUES ('isolated_workflow_test',?,?,?,?)
        ON CONFLICT(record_type,record_id) DO NOTHING`)
        .bind(markerId + ':phase-two', markerAt, markerAt, JSON.stringify({
          markerId,
          phase: 'two',
          continuationEnvelope,
          stubbedReadRequests,
          publicWritesEnabled: sourceProof.publicWritesEnabled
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
        message: typeof error?.message === 'string' ? error.message.slice(0, 500) : 'Local Workflow phase two failed',
        stack: typeof error?.stack === 'string' ? error.stack.slice(0, 1_200) : null
      };
      await this.env.DB.prepare(`INSERT INTO rusty_runtime_records
        (record_type,record_id,created_at,updated_at,payload_json)
        VALUES ('isolated_workflow_test_error',?,?,?,?)
        ON CONFLICT(record_type,record_id) DO NOTHING`)
        .bind(markerId + ':phase-two-error', failedAt, failedAt, JSON.stringify(failure)).run();
      throw error;
    }
  }
}

export default isolatedWorker;
