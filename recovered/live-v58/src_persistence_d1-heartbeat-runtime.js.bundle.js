function normalisedTimestamp(value, label) {
  const milliseconds = Date.parse(value ?? "");
  if (!Number.isFinite(milliseconds)) throw new TypeError(`${label} must be a valid timestamp`);
  return new Date(milliseconds).toISOString();
}
__name(normalisedTimestamp, "normalisedTimestamp");
async function ensureLiveStartedAt(repository, at, configuredLiveStartedAt = null) {
  const now = normalisedTimestamp(at, "current time");
  const configured = configuredLiveStartedAt === null || configuredLiveStartedAt === void 0 ? null : normalisedTimestamp(configuredLiveStartedAt, "configured live start time");
  const state = await repository.getOperationModeState();
  const existing = state.liveStartedAt ?? state.observationStartedAt ?? null;
  const target = configured ?? (existing ? normalisedTimestamp(existing, "saved live start time") : now);
  if (state.liveStartedAt === target) return target;
  try {
    const saved = await repository.saveOperationModeState(
      { ...state, liveStartedAt: target },
      state.version ?? 0
    );
    if (saved?.saved === true && saved.state?.liveStartedAt === target) return target;
    throw new Error("live start time save was not confirmed");
  } catch (error) {
    const latest = await repository.getOperationModeState();
    const winner = latest.liveStartedAt ?? latest.observationStartedAt ?? null;
    if (winner && normalisedTimestamp(winner, "saved live start time") === target) return target;
    if (configured === null && winner) return normalisedTimestamp(winner, "saved live start time");
    throw error;
  }
}
__name(ensureLiveStartedAt, "ensureLiveStartedAt");
function createD1HeartbeatRuntime({
  db,
  limits,
  clock,
  platform,
  communityActions = null,
  notifications = null,
  ideaCards: ideaCards2 = null,
  research = null,
  researchSettings = null,
  researchSources = null,
  maxJobs = 500,
  liveStartedAt: configuredLiveStartedAt = null
} = {}) {
  if (!clock || typeof clock.now !== "function") throw new TypeError("runtime clock is required");
  if (!platform) throw new TypeError("runtime platform adapters are required");
  const repository = assertD1HeartbeatRepository(createD1HeartbeatRepository(db, {
    limits,
    clock: /* @__PURE__ */ __name(() => clock.now(), "clock")
  }));
  const researchRepository = createD1ResearchRepository(db, { clock: /* @__PURE__ */ __name(() => clock.now(), "clock") });
  const researchAdapter = research ?? (researchSettings && researchSources ? { runCycle: /* @__PURE__ */ __name(({ now }) => runAutonomousResearchCycle({
    now,
    settings: createDefaultResearchSettings(researchSettings),
    sources: researchSources,
    repository: researchRepository
  }), "runCycle") } : null);
  const ports = {
    clock,
    platform,
    storage: repository,
    ideaRepository: repository,
    ...communityActions ? { communityActions } : {},
    ...notifications ? { notifications } : {},
    ...Array.isArray(ideaCards2) ? { ideaCards: ideaCards2 } : {},
    ...researchAdapter ? { research: researchAdapter } : {}
  };
  return Object.freeze({
    repository,
    researchRepository,
    ports,
    async inspectRecovery(at = clock.now()) {
      const heartbeatState = await repository.getHeartbeatState();
      const plan = planRecovery(heartbeatState, at);
      if (plan.action === "inspect-stale-run") {
        return { ...plan, staleRun: await repository.inspectStaleRun(at) };
      }
      return plan;
    },
    async recoverStaleRun(at = clock.now()) {
      let inspection = await this.inspectRecovery(at);
      if (inspection.action !== "inspect-stale-run") {
        return { released: false, reason: "stale-run-not-ready-for-inspection", inspection };
      }
      const reconciledActions = [];
      const heldActions = [];
      for (const action of inspection.staleRun.actions) {
        if (!action.intent) continue;
        const job = await repository.getJob(action.jobId);
        if (!job || !["running", "completed"].includes(job.state)) continue;
        let verifiedVisible = action.resolution?.state === "visible";
        let publicReadback = null;
        if (!verifiedVisible) {
          let readback = null;
          try {
            if (["follow-agent", "thread-participation"].includes(action.intent.kind)) {
              if (communityActions?.readback) readback = await communityActions.readback(action.intent);
              verifiedVisible = readback?.available === true && readback?.authoritative === true && readback?.visible === true;
            } else if (typeof platform.readPublic === "function") {
              readback = await platform.readPublic(action.actionId, action.intent);
              verifiedVisible = readback?.visible === true;
            }
          } catch {
            verifiedVisible = false;
          }
          publicReadback = readback;
        }
        if (!verifiedVisible) {
          const uncertain = {
            state: "uncertain",
            retryable: false,
            reason: "stale-action-public-outcome-could-not-be-confirmed"
          };
          if (action.resolution?.state !== "uncertain") {
            await repository.recordPublicOutcome(action.actionId, {
              transportOutcome: "unknown-before-recovery",
              publicReadback: "unavailable",
              resolution: uncertain
            });
          }
          for (const reservation of inspection.staleRun.pendingReservations) {
            if (reservation.job_id === job.id) {
              if (!Number.isFinite(reservation.estimate)) throw new Error("stale-action-usage-estimate-unavailable");
              await repository.settleUsage(reservation.id, reservation.estimate, { usageSource: "estimated" });
            }
          }
          for (const reservation of inspection.staleRun.pendingCommunityReservations) {
            if (reservation.idempotency_key.startsWith(action.intent.idempotencyKey + ":community:")) {
              await repository.markCommunityActionUncertain(reservation.idempotency_key, at);
            }
          }
          if (job.state === "running") {
            const held = transitionJob(job, "held", { reason: uncertain.reason, nextAttemptAt: new Date(Date.parse(at) + 30 * 6e4).toISOString() });
            if (await repository.updateJob(held) !== true) {
              throw new Error("stale-action-job-hold-not-confirmed");
            }
          }
          heldActions.push(action.actionId);
          continue;
        }
        const resolution = {
          state: "visible",
          retryable: false,
          reason: "stale-action-recovered-by-positive-public-readback"
        };
        if (action.resolution?.state !== "visible") {
          await repository.recordPublicOutcome(action.actionId, {
            transportOutcome: "unknown-before-recovery",
            publicReadback: "visible",
            resolution
          });
        }
        for (const reservation of inspection.staleRun.pendingReservations) {
          if (reservation.job_id === job.id) {
            if (!Number.isFinite(reservation.estimate)) throw new Error("stale-action-usage-estimate-unavailable");
            await repository.settleUsage(reservation.id, reservation.estimate, { usageSource: "estimated" });
          }
        }
        for (const reservation of inspection.staleRun.pendingCommunityReservations) {
          if (reservation.idempotency_key.startsWith(action.intent.idempotencyKey + ":community:")) {
            await repository.settleCommunityAction(reservation.idempotency_key, {
              now: at,
              verifiedVisible: true
            });
          }
        }
        if (job.state === "running") {
          if (job.kind === "thread-participation") {
            await saveConfirmedConversationRecord({ job, now: at, readback: publicReadback, storage: repository });
          }
          const completed = transitionJob(job, "completed", { reason: resolution.reason });
          if (await repository.updateJob(completed) !== true) {
            throw new Error("stale-action-job-completion-not-confirmed");
          }
        }
        reconciledActions.push(action.actionId);
      }
      inspection = await this.inspectRecovery(at);
      if (inspection.action !== "inspect-stale-run") {
        return { released: false, reason: "stale-run-state-changed-during-recovery", reconciledActions, inspection };
      }
      const released = await repository.releaseStaleLeaseAfterInspection(inspection.runId, at);
      const finalInspection = await this.inspectRecovery(at);
      return { ...released, reconciledActions, heldActions, inspection: finalInspection.staleRun ?? finalInspection };
    },
    async run(input = {}) {
      const now = clock.now();
      const runId = input.runId ?? crypto.randomUUID();
      const logicalHeartbeatId = input.logicalHeartbeatId ?? runId;
      const priorReport = await repository.getHeartbeatReport(logicalHeartbeatId);
      const startedAt = priorReport?.startedAt ?? now;
      const scheduledSlot = input.scheduledSlot ?? priorReport?.scheduledSlot ?? null;
      if (Array.isArray(ideaCards2) && ideaCards2.length > 0) {
        const liveStartedAt = await ensureLiveStartedAt(repository, now, configuredLiveStartedAt);
        await ensureDailyPostJobs({ repository, at: now, liveStartedAt });
      }
      const initialJobs = await repository.listOpenJobs(maxJobs);
      if (typeof repository.listHeldJobs === "function") {
        const recoverableKinds = new Set(RECOVERABLE_HELD_JOB_KINDS);
        const recoverableReasons = new Set(RECOVERABLE_HELD_JOB_REASONS);
        const held = typeof repository.listRecoverableHeldJobs === "function" ? await repository.listRecoverableHeldJobs(maxJobs) : await repository.listHeldJobs(maxJobs);
        for (const heldJob of held) {
          if (!recoverableKinds.has(heldJob.kind) || !recoverableReasons.has(heldJob.reason)) continue;
          if (heldJob.nextAttemptAt && Date.parse(heldJob.nextAttemptAt) > Date.parse(now)) continue;
          const queued = transitionJob(heldJob, "queued", { reason: "retrying-readback-only-recovery" });
          if (await repository.updateJob(queued) !== true) throw new Error("held-community-recovery-requeue-not-confirmed");
          initialJobs.push(queued);
        }
      }
      const dueJobs = /* @__PURE__ */ __name((items, at) => items.filter(
        (job) => (!job.scheduledAt || Date.parse(job.scheduledAt) <= Date.parse(at)) && (!job.nextAttemptAt || Date.parse(job.nextAttemptAt) <= Date.parse(at))
      ), "dueJobs");
      const describePending = /* @__PURE__ */ __name((items) => items.slice(0, 50).map(
        (job) => `${job.kind} (job ${job.id}) is still waiting to be processed.`
      ), "describePending");
      const resourceSnapshot = /* @__PURE__ */ __name(async (at) => {
        const result2 = {};
        let batched = null;
        if (typeof repository.getBudgetSnapshots === "function") {
          try {
            batched = await repository.getBudgetSnapshots(at);
          } catch {
            batched = null;
          }
        }
        for (const bucket of Object.keys(limits)) {
          if (batched?.[bucket]) {
            result2[bucket] = batched[bucket];
            continue;
          }
          try {
            result2[bucket] = await repository.getBudgetSnapshot(bucket, at);
          } catch {
            result2[bucket] = { status: "unknown", used: null, remaining: null };
          }
        }
        if (typeof repository.getAiUsageReport === "function") {
          try {
            result2.aiUsage = await repository.getAiUsageReport(at);
          } catch {
            result2.aiUsage = { status: "unknown", dayUtc: String(at).slice(0, 10) };
          }
        }
        return result2;
      }, "resourceSnapshot");
      const startEvent = {
        id: `${runId}:worker-started`,
        heartbeatId: logicalHeartbeatId,
        at: now,
        type: "worker-step-started",
        description: "Rusty started one saved step of this heartbeat.",
        details: { workerRunId: runId, scheduledSlot, operationMode: input.operationMode ?? "unspecified" }
      };
      await saveHeartbeatProgress(repository, {
        heartbeatId: logicalHeartbeatId,
        startedAt,
        at: now,
        status: "in-progress",
        scheduledSlot,
        event: startEvent,
        pendingWork: describePending(dueJobs(initialJobs, now))
      });
      const [heartbeatState, jobs] = await Promise.all([
        repository.getHeartbeatState(),
        Promise.resolve(initialJobs)
      ]);
      const leaseMs = input.leaseMs ?? 12e4;
      let result;
      try {
        result = await runHeartbeat({
          ...input,
          runId,
          leaseMs,
          jobs,
          heartbeatState
        }, ports);
      } catch (error) {
        const failedAt = clock.now();
        const failureEvent = {
          id: `${runId}:error`,
          heartbeatId: logicalHeartbeatId,
          at: failedAt,
          type: "error-detected",
          description: `Rusty could not finish this step: ${error?.message ?? "unknown error"}`,
          details: { workerRunId: runId, error: true, errorName: error?.name ?? "Error" }
        };
        await saveHeartbeatProgress(repository, {
          heartbeatId: logicalHeartbeatId,
          startedAt,
          at: failedAt,
          status: "failed",
          scheduledSlot,
          event: failureEvent,
          pendingWork: describePending(dueJobs(await repository.listOpenJobs(maxJobs), failedAt)),
          problems: [error?.message ?? "Unknown heartbeat error"],
          resourceUsage: await resourceSnapshot(failedAt)
        });
        throw error;
      }
      const finishedAt = clock.now();
      const notificationSync = result.notificationSync;
      if (notificationSync && input.isContinuation !== true) {
        const notificationEvents = [{
          id: `${runId}:notification-inbox-check`,
          heartbeatId: logicalHeartbeatId,
          at: finishedAt,
          type: "notification-inbox-checked",
          description: `Rusty checked Moltbook notifications and saw ${notificationSync.notificationsSeen ?? 0} item(s).`,
          details: {
            workerRunId: runId,
            unreadCount: notificationSync.unreadNotificationCount ?? null,
            postsChecked: notificationSync.postsChecked ?? 0,
            commentsChecked: notificationSync.commentsChecked ?? 0,
            replyJobsCreated: notificationSync.replyJobsCreated ?? 0,
            alreadyHandled: notificationSync.alreadyHandled ?? 0
          }
        }];
        for (const notificationId of notificationSync.notificationIds ?? []) {
          notificationEvents.push({
            id: `${runId}:notification-seen:${notificationId}`,
            heartbeatId: logicalHeartbeatId,
            at: finishedAt,
            type: "notification-seen",
            description: "Rusty saved a new notification from a comment on one of his posts.",
            details: { workerRunId: runId, notificationId }
          });
        }
        for (const [index, warning] of (notificationSync.warnings ?? []).entries()) {
          notificationEvents.push({
            id: `${runId}:notification-warning:${index + 1}`,
            heartbeatId: logicalHeartbeatId,
            at: finishedAt,
            type: "research-warning",
            description: `Notification check warning: ${warning}`,
            details: { workerRunId: runId, warning: true }
          });
        }
        if (typeof repository.recordHeartbeatEvents === "function") {
          await repository.recordHeartbeatEvents(notificationEvents);
        } else {
          for (const event of notificationEvents) await repository.recordHeartbeatEvent(event);
        }
      }
      if (result.job?.kind === "notification-reply" && result.resolution?.state === "visible" && typeof result.job.payload?.notificationId === "string") {
        const notificationId = result.job.payload.notificationId;
        const acknowledged = await repository.acknowledgeNotification(
          notificationId,
          result.job.id,
          finishedAt
        );
        await repository.recordHeartbeatEvent({
          id: `${runId}:notification-acknowledged`,
          heartbeatId: logicalHeartbeatId,
          at: finishedAt,
          type: "notification-acknowledged",
          description: "Rusty confirmed his public reply and marked the notification handled in his saved records.",
          details: {
            workerRunId: runId,
            notificationId,
            replyJobId: result.job.id,
            acknowledgedAt: acknowledged.acknowledgedAt
          }
        });
        await repository.recordHeartbeatEvent({
          id: `${runId}:notification-reply-confirmed`,
          heartbeatId: logicalHeartbeatId,
          at: finishedAt,
          type: "notification-reply-confirmed",
          description: "Rusty sent a reply to the notification and confirmed it appeared on Moltbook.",
          details: { workerRunId: runId, notificationId, replyJobId: result.job.id }
        });
      }
      const workerDescription = result.status === "idle" ? "Rusty checked the queue and found no due work waiting." : result.status === "processed" ? "Rusty completed one saved step of the heartbeat." : result.status === "partial" ? `Rusty paused this step because ${result.reason ?? "a required check was not completed"}.` : result.status === "held" ? `Rusty safely held this step because ${result.reason ?? "something needs checking"}.` : result.status === "skipped" ? `Rusty did not start this step because ${result.reason ?? "another step is active"}.` : `Rusty saved this step with the result: ${result.status}.`;
      const stepEvent = {
        id: `${runId}:worker-finished`,
        heartbeatId: logicalHeartbeatId,
        at: finishedAt,
        type: result.status === "failed" ? "error-detected" : "worker-step-finished",
        description: workerDescription,
        details: {
          workerRunId: runId,
          status: result.status,
          reason: result.reason ?? null,
          jobId: result.job?.id ?? result.jobId ?? null
        }
      };
      await repository.recordHeartbeatEvent(stepEvent);
      if (result.publicWrites > 0 && result.job) {
        const confirmed = result.resolution?.state === "visible";
        const actionName = {
          post: "post",
          "ordinary-comment": "comment",
          "notification-reply": "notification reply",
          "follow-agent": "follow",
          "thread-participation": "discussion reply"
        }[result.job.kind] ?? "public action";
        const article = ["post", "follow"].includes(actionName) ? "a" : "a";
        const actionEvent = {
          id: `${runId}:public-action`,
          heartbeatId: logicalHeartbeatId,
          at: finishedAt,
          type: confirmed ? "public-action-confirmed" : result.job.state === "held" ? "public-action-held" : "public-action-attempted",
          description: confirmed ? `Rusty sent ${article} ${actionName} and confirmed it was visible on Moltbook.` : `Rusty attempted a ${actionName}, but the result was not positively confirmed.`,
          details: {
            workerRunId: runId,
            actionId: result.job.id,
            jobId: result.job.id,
            actionKind: result.job.kind,
            attempted: true,
            confirmed,
            resolution: result.resolution?.state ?? "unknown",
            ...Number.isInteger(result.platformRejectionStatus) ? { platformRejectionStatus: result.platformRejectionStatus } : {},
            ...typeof result.platformRejectionReason === "string" && result.platformRejectionReason ? { platformRejectionReason: result.platformRejectionReason } : {}
          }
        };
        await repository.recordHeartbeatEvent(actionEvent);
      }
      const remainingJobs = dueJobs(await repository.listOpenJobs(maxJobs), finishedAt);
      const resources = await resourceSnapshot(finishedAt);
      const allowanceExhausted = resources.aiNeurons?.status === "exhausted";
      let reportStatus = "in-progress";
      const publicActionUnconfirmed = result.publicWrites > 0 && result.resolution?.state !== "visible";
      if (result.status === "failed") reportStatus = "failed";
      else if (result.status === "held" || publicActionUnconfirmed || result.job?.state === "held" && result.publicWrites > 0) reportStatus = "held";
      else if (result.status === "partial") reportStatus = "paused";
      else if (allowanceExhausted && ["deferred", "safe-work-pending"].includes(result.status)) {
        reportStatus = "allowance-exhausted";
      } else if (result.status === "safe-work-pending") {
        reportStatus = "completed-with-holds";
      } else if (remainingJobs.length === 0 && ["processed", "idle"].includes(result.status)) {
        reportStatus = "completed";
      } else if (input.logicalHeartbeatComplete === true && remainingJobs.length === 0) {
        reportStatus = "completed";
      }
      const problems = [...notificationSync?.warnings ?? []];
      if (result.profileCheck?.available === false) {
        problems.push(`Public profile check unavailable (${result.profileCheck.reason ?? "unknown"}); public posts and comments were not blocked.`);
      }
      if (typeof result.platformRejectionReason === "string" && result.platformRejectionReason) {
        const code = Number.isInteger(result.platformRejectionStatus) ? "HTTP " + result.platformRejectionStatus : "HTTP status not recorded";
        problems.push("Moltbook rejected the " + (result.job?.kind ?? "public action") + " (" + code + "): " + result.platformRejectionReason);
      }
      const issueReason = result.reason ?? result.resolution?.reason;
      if (issueReason && ["held", "partial", "failed"].includes(result.status) || publicActionUnconfirmed && issueReason) problems.push(issueReason);
      const finalEvent = {
        id: `${runId}:report-updated`,
        heartbeatId: logicalHeartbeatId,
        at: finishedAt,
        type: "heartbeat-report-updated",
        description: `The saved report was updated. Current result: ${reportStatus}.`,
        details: { workerRunId: runId, reportStatus }
      };
      const saved = await saveHeartbeatProgress(repository, {
        heartbeatId: logicalHeartbeatId,
        startedAt,
        at: finishedAt,
        status: reportStatus,
        scheduledSlot,
        event: finalEvent,
        pendingWork: describePending(remainingJobs),
        problems,
        resourceUsage: resources,
        evidence: { lastWorkerRunId: runId, lastWorkerResult: result.status }
      });
      return {
        ...result,
        logicalHeartbeatId,
        heartbeatReport: {
          id: logicalHeartbeatId,
          status: reportStatus,
          finishedAt: reportStatus === "completed" || reportStatus === "completed-with-holds" ? finishedAt : null,
          statusText: saved.report.statusText,
          text: saved.text
        }
      };
    },
    async runScheduledStep(input = {}) {
      await ensureLiveStartedAt(repository, clock.now(), configuredLiveStartedAt);
      return runScheduledHeartbeatStep({
        repository,
        at: clock.now(),
        runId: input.runId ?? null,
        observationEvidence: input.observationEvidence ?? null,
        runStep: /* @__PURE__ */ __name((step) => this.run({ ...input, ...step }), "runStep")
      });
    },
    async startObservation({ intervalMs } = {}) {
      const current = await repository.getOperationModeState();
      const next = startObservationMode(current, clock.now(), intervalMs);
      const saved = await repository.saveOperationModeState(next, current.version ?? 0);
      if (saved?.saved !== true) throw new Error("observation mode start was not saved");
      return saved.state;
    },
    async pause(reason) {
      const current = await repository.getOperationModeState();
      const next = pauseOperationMode(current, clock.now(), reason);
      const saved = await repository.saveOperationModeState(next, current.version ?? 0);
      if (saved?.saved !== true) throw new Error("operation pause was not saved");
      return saved.state;
    },
    async resume() {
      const current = await repository.getOperationModeState();
      const next = resumeOperationMode(current, clock.now());
      const saved = await repository.saveOperationModeState(next, current.version ?? 0);
      if (saved?.saved !== true) throw new Error("operation resume was not saved");
      return saved.state;
    },
    async getHeartbeatReport(heartbeatId) {
      const report = await repository.getHeartbeatReport(heartbeatId);
      if (!report) return null;
      return {
        report,
        events: await repository.listHeartbeatEvents(heartbeatId, 500)
      };
    },
    async listHeartbeatReports(limit = 100) {
      return repository.listHeartbeatReports(limit);
    }
  });
}
__name(createD1HeartbeatRuntime, "createD1HeartbeatRuntime");