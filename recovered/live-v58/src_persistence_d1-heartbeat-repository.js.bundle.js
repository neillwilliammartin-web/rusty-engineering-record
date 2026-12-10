var RECOVERABLE_HELD_JOB_KINDS = Object.freeze(["follow-agent", "thread-participation"]);
var RECOVERABLE_HELD_JOB_REASONS = Object.freeze([
  "reused-reservation-readback-unavailable-or-not-authoritative",
  "community-action-budget-transition-not-confirmed",
  "community-action-outcome-save-not-confirmed",
  "conversation-record-save-not-confirmed",
  "community-action-recovery-could-not-be-confirmed",
  "public-action-outcome-uncertain",
  "public-readback-unavailable",
  "public-readback-not-confirmed"
]);
function assertDatabase2(db) {
  if (!db || typeof db.prepare !== "function") throw new TypeError("Cloudflare D1 binding is required");
}
__name(assertDatabase2, "assertDatabase");
function text3(value, field2) {
  if (typeof value !== "string" || !value.trim()) throw new TypeError(`${field2} must be non-empty`);
  return value.trim();
}
__name(text3, "text");
function iso4(value, field2) {
  const ms = Date.parse(value);
  if (!Number.isFinite(ms)) throw new TypeError(`${field2} must be a valid date`);
  return new Date(ms).toISOString();
}
__name(iso4, "iso");
function parse(row) {
  if (!row) return null;
  try {
    return JSON.parse(row.payload_json);
  } catch {
    throw new Error("runtime-record-json-is-invalid");
  }
}
__name(parse, "parse");
function stable(value) {
  if (Array.isArray(value)) return `[${value.map(stable).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${stable(value[key])}`).join(",")}}`;
  }
  return JSON.stringify(value);
}
__name(stable, "stable");
function same(a, b) {
  return stable(a) === stable(b);
}
__name(same, "same");
function positive(value, field2, max = 1e3) {
  if (!Number.isInteger(value) || value < 1 || value > max) throw new TypeError(`${field2} must be an integer from 1 to ${max}`);
  return value;
}
__name(positive, "positive");
function clone(value) {
  return value === void 0 ? void 0 : structuredClone(value);
}
__name(clone, "clone");
function createD1HeartbeatRepository(db, { limits, clock = /* @__PURE__ */ __name(() => (/* @__PURE__ */ new Date()).toISOString(), "clock") } = {}) {
  assertDatabase2(db);
  if (!limits || typeof limits !== "object" || !Object.keys(limits).length) throw new TypeError("validated resource limits are required");
  if (typeof clock !== "function") throw new TypeError("clock function is required");
  const first = /* @__PURE__ */ __name((sql, ...values) => db.prepare(sql).bind(...values).first(), "first");
  const all = /* @__PURE__ */ __name(async (sql, ...values) => (await db.prepare(sql).bind(...values).all()).results ?? [], "all");
  const run = /* @__PURE__ */ __name((sql, ...values) => db.prepare(sql).bind(...values).run(), "run");
  const community = createD1CommunityActionBudgetRepository(db);
  const now = /* @__PURE__ */ __name(() => iso4(clock(), "clock()"), "now");
  async function get(type, id) {
    return parse(await first("SELECT payload_json FROM rusty_runtime_records WHERE record_type=? AND record_id=?", type, id));
  }
  __name(get, "get");
  async function rows(type, order = "created_at DESC, record_id DESC", limit = 500) {
    const bounded = Math.max(0, Math.min(2e3, Math.floor(limit)));
    return (await all(`SELECT payload_json FROM rusty_runtime_records WHERE record_type=? ORDER BY ${order} LIMIT ?`, type, bounded)).map(parse);
  }
  __name(rows, "rows");
  async function insert(type, id, payload, columns = {}) {
    const createdAt = columns.createdAt ?? now();
    const result = await run(
      `INSERT INTO rusty_runtime_records
       (record_type,record_id,idempotency_key,parent_id,secondary_key,tertiary_key,attempt_number,
        state,priority,scheduled_at,next_attempt_at,day_utc,bucket,amount,created_at,updated_at,payload_json)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(record_type,record_id) DO NOTHING`,
      type,
      id,
      columns.idempotencyKey ?? null,
      columns.parentId ?? null,
      columns.secondaryKey ?? null,
      columns.tertiaryKey ?? null,
      columns.attemptNumber ?? null,
      columns.state ?? null,
      columns.priority ?? null,
      columns.scheduledAt ?? null,
      columns.nextAttemptAt ?? null,
      columns.dayUtc ?? null,
      columns.bucket ?? null,
      columns.amount ?? null,
      createdAt,
      columns.updatedAt ?? createdAt,
      JSON.stringify(payload)
    );
    return result.meta?.changes ?? result.changes ?? 0;
  }
  __name(insert, "insert");
  async function replace(type, id, payload, columns = {}) {
    const result = await run(
      `UPDATE rusty_runtime_records SET idempotency_key=?,parent_id=?,secondary_key=?,tertiary_key=?,
       attempt_number=?,state=?,priority=?,scheduled_at=?,next_attempt_at=?,day_utc=?,bucket=?,amount=?,
       updated_at=?,payload_json=? WHERE record_type=? AND record_id=?`,
      columns.idempotencyKey ?? null,
      columns.parentId ?? null,
      columns.secondaryKey ?? null,
      columns.tertiaryKey ?? null,
      columns.attemptNumber ?? null,
      columns.state ?? null,
      columns.priority ?? null,
      columns.scheduledAt ?? null,
      columns.nextAttemptAt ?? null,
      columns.dayUtc ?? null,
      columns.bucket ?? null,
      columns.amount ?? null,
      columns.updatedAt ?? now(),
      JSON.stringify(payload),
      type,
      id
    );
    return result.meta?.changes ?? result.changes ?? 0;
  }
  __name(replace, "replace");
  async function saveJob2(job) {
    if (!job || typeof job !== "object") throw new TypeError("job is required");
    const id = text3(job.id, "job.id");
    const key = text3(job.idempotencyKey, "job.idempotencyKey");
    const byId = await get("job", id);
    if (byId) {
      if (!same(byId, job)) throw new Error("job ID conflict");
      return clone(byId);
    }
    const duplicate = await first("SELECT payload_json FROM rusty_runtime_records WHERE record_type=? AND idempotency_key=?", "job", key);
    if (duplicate) {
      const existing = parse(duplicate);
      if (!same({ ...existing, id: null }, { ...job, id: null })) throw new Error("job idempotency conflict");
      return clone(existing);
    }
    await insert("job", id, job, {
      idempotencyKey: key,
      state: job.state,
      priority: job.priority,
      scheduledAt: job.scheduledAt ?? job.createdAt ?? null,
      nextAttemptAt: job.nextAttemptAt ?? null,
      createdAt: job.createdAt ?? now()
    });
    const saved = await get("job", id);
    if (!saved) throw new Error("job-save-not-confirmed");
    return clone(saved);
  }
  __name(saveJob2, "saveJob");
  async function savePublicActionIntent(intent, jobId, attemptNumber) {
    const id = text3(intent?.id, "intent.id"), key = text3(intent?.idempotencyKey, "intent.idempotencyKey");
    const owner = text3(jobId, "jobId");
    positive(attemptNumber, "attemptNumber");
    if (!await get("job", owner)) throw new Error("public action intent job does not exist");
    const existing = await get("action_intent", id);
    if (existing) {
      if (existing.jobId === owner && existing.attemptNumber === attemptNumber && same(existing.intent, intent)) return clone(existing);
      throw new Error("public action intent ID conflict");
    }
    const duplicate = await first("SELECT payload_json FROM rusty_runtime_records WHERE record_type=? AND idempotency_key=?", "action_intent", key);
    if (duplicate) {
      const previous = parse(duplicate);
      if (previous.jobId === owner && previous.attemptNumber === attemptNumber && same(previous.intent, intent)) return clone(previous);
      throw new Error("public action intent idempotency conflict");
    }
    const previousRows = await all("SELECT payload_json FROM rusty_runtime_records WHERE record_type=? AND parent_id=? ORDER BY attempt_number ASC", "action_intent", owner);
    for (const row of previousRows) {
      const previous = parse(row);
      if (previous.attemptNumber >= attemptNumber) continue;
      const outcome = await get("action_outcome", previous.intent.id);
      if (outcome?.resolution?.state !== "not-visible" || outcome.resolution.retryable !== true) {
        throw new Error("previous public action outcome is unresolved or not retryable");
      }
    }
    const record = { intent: clone(intent), jobId: owner, attemptNumber, savedAt: now() };
    await insert("action_intent", id, record, { idempotencyKey: key, parentId: owner, attemptNumber, createdAt: record.savedAt });
    const saved = await get("action_intent", id);
    if (!saved) throw new Error("public-action-intent-save-not-confirmed");
    return clone(saved);
  }
  __name(savePublicActionIntent, "savePublicActionIntent");
  async function getPublicOutcomeHistory(actionId) {
    const current = await get("action_outcome", text3(actionId, "actionId"));
    return clone(current?._history ?? []);
  }
  __name(getPublicOutcomeHistory, "getPublicOutcomeHistory");
  async function recordPublicOutcome(actionId, outcome) {
    const id = text3(actionId, "actionId");
    if (!await get("action_intent", id)) throw new Error("public action intent not found");
    const at = now();
    const history = await getPublicOutcomeHistory(id);
    const entry = { ...clone(outcome), recordedAt: at, sequence: history.length + 1 };
    const current = await get("action_outcome", id);
    const stored = { ...entry, _history: [...history, entry] };
    if (current) await replace("action_outcome", id, stored, { updatedAt: at });
    else await insert("action_outcome", id, stored, { createdAt: at });
    return clone(entry);
  }
  __name(recordPublicOutcome, "recordPublicOutcome");
  async function saveResearchRecord(record) {
    if (!record?.id || !record?.kind || !record?.createdAt) throw new TypeError("research record id, kind and createdAt are required");
    const updatedAt = now();
    const result = await db.prepare(`INSERT INTO rusty_research_records
      (id, kind, lane, subject_id, created_at, updated_at, payload_json)
      VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET kind=excluded.kind, lane=excluded.lane,
      subject_id=excluded.subject_id, updated_at=excluded.updated_at, payload_json=excluded.payload_json`).bind(
      record.id,
      record.kind,
      record.lane ?? "moltbook",
      record.subjectId ?? null,
      iso4(record.createdAt, "record.createdAt"),
      updatedAt,
      JSON.stringify({ ...record, updatedAt })
    ).run();
    const changes = result?.meta?.changes ?? result?.changes ?? 0;
    if (changes < 1) throw new Error("research-record-save-not-confirmed");
    return { ...record, updatedAt };
  }
  __name(saveResearchRecord, "saveResearchRecord");
  return Object.freeze({
    saveResearchRecord,
    saveJob: saveJob2,
    async getJob(id) {
      return get("job", text3(id, "jobId"));
    },
    async listJobsByIds(ids) {
      if (!Array.isArray(ids) || ids.length > 100) throw new TypeError("job IDs must be an array of at most 100 items");
      const unique = [...new Set(ids.map((id) => text3(id, "jobId")))];
      if (!unique.length) return [];
      const placeholders = unique.map(() => "?").join(",");
      return (await all(`SELECT payload_json FROM rusty_runtime_records
        WHERE record_type='job' AND record_id IN (${placeholders})`, ...unique)).map(parse);
    },
    async listOpenJobs(limit = 500) {
      const bounded = positive(limit, "limit", 2e3);
      const result = await all(`SELECT payload_json FROM rusty_runtime_records
        WHERE record_type='job' AND state IN ('queued','deferred')
        ORDER BY priority ASC,COALESCE(scheduled_at,created_at) ASC,record_id ASC LIMIT ?`, bounded);
      return result.map(parse);
    },
    async listHeldJobs(limit = 200) {
      const bounded = positive(limit, "limit", 2e3);
      const result = await all(`SELECT payload_json FROM rusty_runtime_records
        WHERE record_type='job' AND state='held'
        ORDER BY priority ASC,COALESCE(scheduled_at,created_at) ASC,record_id ASC LIMIT ?`, bounded);
      return result.map(parse);
    },
    async listRecoverableHeldJobs(limit = 200) {
      const bounded = positive(limit, "limit", 2e3);
      const kindPlaceholders = RECOVERABLE_HELD_JOB_KINDS.map(() => "?").join(",");
      const reasonPlaceholders = RECOVERABLE_HELD_JOB_REASONS.map(() => "?").join(",");
      const result = await all(
        `SELECT payload_json FROM rusty_runtime_records
        WHERE record_type='job' AND state='held'
        AND json_extract(payload_json,'$.kind') IN (${kindPlaceholders})
        AND json_extract(payload_json,'$.reason') IN (${reasonPlaceholders})
        ORDER BY priority ASC,COALESCE(scheduled_at,created_at) ASC,record_id ASC LIMIT ?`,
        ...RECOVERABLE_HELD_JOB_KINDS,
        ...RECOVERABLE_HELD_JOB_REASONS,
        bounded
      );
      return result.map(parse);
    },
    async getHeartbeatState() {
      return await get("heartbeat_state", "singleton") ?? {
        activeRun: null,
        recoveryAlarm: null,
        nextHeartbeatAt: null,
        lastRun: null,
        holds: []
      };
    },
    async inspectStaleRun(at) {
      const timestamp2 = iso4(at ?? now(), "now");
      const state = await get("heartbeat_state", "singleton");
      if (!state?.activeRun) return { status: "no-active-run", inspectedAt: timestamp2 };
      const expiresAt = iso4(state.activeRun.leaseExpiresAt, "lease expiry");
      if (Date.parse(expiresAt) > Date.parse(timestamp2)) {
        return { status: "running", runId: state.activeRun.runId, leaseExpiresAt: expiresAt, inspectedAt: timestamp2 };
      }
      const runningRows = await all(
        `SELECT record_id,payload_json FROM rusty_runtime_records
         WHERE record_type='job' AND state='running' ORDER BY created_at ASC,record_id ASC`
      );
      const runningJobs = runningRows.map((row) => parse(row));
      const runningIds = runningJobs.map((job) => job.id);
      const intentRows = runningIds.length ? await all(
        `SELECT record_id,parent_id,payload_json FROM rusty_runtime_records
         WHERE record_type='action_intent' AND parent_id IN (${runningIds.map(() => "?").join(",")})
         ORDER BY created_at ASC,record_id ASC`,
        ...runningIds
      ) : [];
      const actions = [];
      for (const row of intentRows) {
        const record = parse(row);
        const outcome = await get("action_outcome", row.record_id);
        actions.push({
          actionId: row.record_id,
          jobId: row.parent_id,
          intent: clone(record.intent),
          intentCreatedAt: record.savedAt,
          resolution: outcome?.resolution ?? null,
          outcomeRecorded: !!outcome
        });
      }
      const reservations = await all(
        `SELECT id,bucket,estimate,actual,job_id,day_utc,status,created_at,updated_at
         FROM rusty_usage_reservations WHERE status IN ('pending','unknown')
         ORDER BY created_at ASC,id ASC`
      );
      const communityReservations = await all(
        `SELECT idempotency_key,day_utc,bucket,action_type,status,created_at,updated_at
         FROM rusty_community_action_reservations WHERE status IN ('pending','uncertain')
         ORDER BY created_at ASC,idempotency_key ASC`
      );
      const unresolvedActions = actions.filter(
        (item) => !item.resolution || !["visible", "not-visible"].includes(item.resolution.state)
      );
      const allJobs = (await all(
        `SELECT payload_json FROM rusty_runtime_records WHERE record_type='job'`
      )).map(parse);
      const orphanedCommunityReservations = communityReservations.filter((reservation) => {
        const owner = allJobs.find((job) => reservation.idempotency_key.startsWith(job.idempotencyKey + ":community:"));
        return !owner || !["held", "completed", "failed"].includes(owner.state);
      });
      return {
        status: "stale",
        runId: state.activeRun.runId,
        startedAt: state.activeRun.startedAt,
        leaseExpiresAt: expiresAt,
        inspectedAt: timestamp2,
        runningJobs,
        actions,
        unresolvedActions,
        pendingReservations: reservations,
        pendingCommunityReservations: communityReservations,
        orphanedCommunityReservations,
        safeToReleaseLease: runningJobs.length === 0 && unresolvedActions.length === 0 && reservations.length === 0 && orphanedCommunityReservations.length === 0
      };
    },
    async releaseStaleLeaseAfterInspection(runId, at) {
      const id = text3(runId, "runId"), timestamp2 = iso4(at ?? now(), "now");
      const inspection = await this.inspectStaleRun(timestamp2);
      if (inspection.status !== "stale" || inspection.runId !== id) {
        return { released: false, reason: "stale-run-not-found", inspection };
      }
      if (!inspection.safeToReleaseLease) {
        return { released: false, reason: "stale-run-has-unresolved-work", inspection };
      }
      const state = await get("heartbeat_state", "singleton");
      const lastRun = await this.completeHeartbeat(id, timestamp2, {
        status: "partial",
        reason: "stale-run-inspected-no-inflight-work"
      }, state.nextHeartbeatAt ?? null, state);
      return { released: true, lastRun, inspection };
    },
    async saveIntent(intent) {
      const id = text3(intent?.id, "intent.id");
      const existing = await get("action_intent", id);
      if (existing) {
        const saved = existing.intent;
        if (saved.idempotencyKey !== intent.idempotencyKey || saved.kind !== intent.kind || saved.sourceId !== intent.sourceId || !same(saved.payload, intent.payload)) {
          throw new Error("public action intent ID conflict");
        }
        const previousOutcome = await get("action_outcome", id);
        if (previousOutcome) {
          return previousOutcome.resolution?.state === "not-visible" && previousOutcome.resolution.retryable === true;
        }
        const ownerJob = await get("job", id);
        return ["queued", "deferred"].includes(ownerJob?.state);
      }
      await savePublicActionIntent(intent, id, 1);
      return true;
    },
    async recordOutcome(outcome) {
      await recordPublicOutcome(outcome?.actionId, outcome);
      return true;
    },
    async updateJob(job) {
      const id = text3(job?.id, "job.id");
      if (!await get("job", id)) return false;
      await replace("job", id, job, {
        idempotencyKey: job.idempotencyKey,
        state: job.state,
        priority: job.priority,
        scheduledAt: job.scheduledAt ?? job.createdAt ?? null,
        nextAttemptAt: job.nextAttemptAt ?? null,
        createdAt: job.createdAt ?? now()
      });
      return true;
    },
    async listDueJobs(at, limit = 100) {
      const timestamp2 = iso4(at, "now"), bounded = positive(limit, "limit", 500);
      const result = await all(`SELECT payload_json FROM rusty_runtime_records
        WHERE record_type='job' AND state IN ('queued','deferred')
        AND (scheduled_at IS NULL OR scheduled_at<=?) AND (next_attempt_at IS NULL OR next_attempt_at<=?)
        ORDER BY priority ASC,COALESCE(scheduled_at,created_at) ASC,record_id ASC LIMIT ?`, timestamp2, timestamp2, bounded);
      return result.map(parse);
    },
    savePublicActionIntent,
    recordPublicOutcome,
    async getPublicActionIntent(id) {
      const record = await get("action_intent", text3(id, "actionId"));
      return record ? clone(record.intent) : null;
    },
    async getPublicOutcome(id) {
      const value = await get("action_outcome", text3(id, "actionId"));
      if (!value) return null;
      const { _history, ...latest } = value;
      return clone(latest);
    },
    getPublicOutcomeHistory,
    async listPublicActionHistory(limit = 50) {
      const bounded = positive(limit, "limit", 200);
      const allowedKinds = /* @__PURE__ */ new Set(["post", "ordinary-comment", "notification-reply", "thread-participation", "follow-agent", "comment", "follow"]);
      const records = await rows("action_intent", "created_at DESC,record_id DESC", 2e3);
      const history = [];
      for (const record of records) {
        const intent = record?.intent;
        if (!intent || !allowedKinds.has(intent.kind)) continue;
        const outcome = await get("action_outcome", text3(intent.id, "actionId"));
        const payload = intent.payload && typeof intent.payload === "object" ? intent.payload : {};
        const readback = outcome?.publicReadbackEvidence ?? (outcome?.publicReadback && typeof outcome.publicReadback === "object" ? outcome.publicReadback : null);
        const submission = outcome?.submissionEvidence && typeof outcome.submissionEvidence === "object" ? outcome.submissionEvidence : null;
        history.push({
          actionId: intent.id,
          jobId: record.jobId ?? null,
          attemptNumber: record.attemptNumber ?? 1,
          kind: intent.kind,
          sourceId: intent.sourceId ?? null,
          createdAt: intent.createdAt ?? record.savedAt ?? null,
          publicText: typeof (payload.text ?? payload.commentText ?? payload.content) === "string" ? (payload.text ?? payload.commentText ?? payload.content).slice(0, 1e3) : null,
          postId: typeof (payload.postId ?? payload.post_id ?? payload.threadId ?? intent.sourceId) === "string" ? payload.postId ?? payload.post_id ?? payload.threadId ?? intent.sourceId : null,
          parentCommentId: typeof (payload.parentCommentId ?? payload.parent_id) === "string" ? payload.parentCommentId ?? payload.parent_id : null,
          transportOutcome: outcome?.transportOutcome ?? "unknown",
          publicReadback: readback ? {
            available: readback.available === true,
            visible: readback.visible === true,
            remoteId: typeof readback.remoteId === "string" ? readback.remoteId : null,
            threadPostId: typeof readback.threadPostId === "string" ? readback.threadPostId : null,
            publicUrl: typeof readback.publicUrl === "string" ? readback.publicUrl : null,
            verificationStatus: typeof readback.verificationStatus === "string" ? readback.verificationStatus : "unknown",
            evidence: typeof readback.evidence === "string" ? [readback.evidence.slice(0, 240)] : Array.isArray(readback.evidence) ? readback.evidence.slice(0, 5) : [],
            readbackAt: typeof readback.readbackAt === "string" ? readback.readbackAt : null,
            errorCode: typeof readback.errorCode === "string" ? readback.errorCode : null
          } : null,
          submissionEvidence: submission ? {
            status: Number.isInteger(submission.status) ? submission.status : null,
            remoteId: typeof submission.remoteId === "string" ? submission.remoteId : null,
            verificationRequired: submission.verificationRequired === true,
            verificationStatus: typeof submission.verificationStatus === "string" ? submission.verificationStatus : "unknown",
            verified: submission.verified === true,
            verificationReason: typeof submission.verificationReason === "string" ? submission.verificationReason : null,
            verificationAttemptCount: Number.isInteger(submission.verificationAttemptCount) ? submission.verificationAttemptCount : 0,
            verificationAnswerSubmitted: typeof submission.verificationAnswerSubmitted === "string" ? submission.verificationAnswerSubmitted : null,
            verificationLearningRecordSaved: submission.verificationLearningRecordSaved === true
          } : null,
          resolutionState: outcome?.resolution?.state ?? "unresolved",
          resolutionReason: outcome?.resolution?.reason ?? null
        });
        if (history.length >= bounded) break;
      }
      return history;
    },
    async upsertPostSlot(slot) {
      const key = text3(slot?.key, "postSlot.key");
      text3(slot?.localDate, "postSlot.localDate");
      iso4(slot.scheduledAtUtc, "postSlot.scheduledAtUtc");
      const existing = await get("post_slot", key);
      if (existing) {
        if (same(existing, slot)) return clone(existing);
        throw new Error("post slot key conflict");
      }
      await insert("post_slot", key, slot, { dayUtc: slot.localDate, scheduledAt: slot.scheduledAtUtc, createdAt: slot.scheduledAtUtc });
      return clone(await get("post_slot", key));
    },
    async listPostSlots(localDate) {
      return (await rows("post_slot", "scheduled_at ASC,record_id ASC", 2e3)).filter((item) => item.localDate === localDate);
    },
    async saveNotification(notification) {
      const id = text3(notification?.id, "notification.id"), receivedAt = iso4(notification.receivedAt, "notification.receivedAt");
      const value = { ...clone(notification), id, receivedAt, acknowledgedAt: null, replyJobId: null };
      const existing = await get("notification", id);
      if (existing) {
        const comparable = { ...existing, acknowledgedAt: null, replyJobId: null };
        if (same(comparable, value)) return clone(existing);
        throw new Error("notification ID conflict");
      }
      await insert("notification", id, value, { createdAt: receivedAt, state: "pending" });
      return clone(await get("notification", id));
    },
    async getNotification(notificationId) {
      return clone(await get("notification", text3(notificationId, "notificationId")));
    },
    async getNotificationsByIds(ids) {
      if (!Array.isArray(ids) || ids.length > 200) throw new TypeError("notification IDs must be an array of at most 200 items");
      const unique = [...new Set(ids.map((id) => text3(id, "notificationId")))];
      if (!unique.length) return [];
      const placeholders = unique.map(() => "?").join(",");
      return (await all(`SELECT payload_json FROM rusty_runtime_records
        WHERE record_type='notification' AND record_id IN (${placeholders})`, ...unique)).map((row) => clone(parse(row)));
    },
    async getNotificationScanCursor() {
      return clone(await get("notification_scan_cursor", "singleton"));
    },
    async setNotificationScanCursor(postId2) {
      const id = text3(postId2, "postId");
      const timestamp2 = now();
      const value = { postId: id, updatedAt: timestamp2 };
      const existing = await get("notification_scan_cursor", "singleton");
      if (existing) {
        await replace("notification_scan_cursor", "singleton", value, { state: "active", updatedAt: timestamp2 });
      } else {
        await insert("notification_scan_cursor", "singleton", value, { state: "active", createdAt: timestamp2, updatedAt: timestamp2 });
      }
      return clone(value);
    },
    async linkNotificationReplyJob(notificationId, replyJobId) {
      const id = text3(notificationId, "notificationId");
      const reply = text3(replyJobId, "replyJobId");
      const notification = await get("notification", id);
      if (!notification) throw new Error("notification not found");
      if (notification.acknowledgedAt && notification.replyJobId === reply) return clone(notification);
      if (notification.acknowledgedAt) throw new Error("notification already acknowledged by a different reply");
      const job = await get("job", reply);
      if (!job || job.kind !== "notification-reply") throw new Error("notification reply job must be saved before linking");
      if (notification.replyJobId === reply) return clone(notification);
      const updated = { ...notification, replyJobId: reply };
      await run(`UPDATE rusty_runtime_records SET payload_json=?,state='pending',updated_at=? WHERE record_type='notification' AND record_id=? AND json_extract(payload_json,'$.acknowledgedAt') IS NULL`, JSON.stringify(updated), now(), id);
      return clone(await get("notification", id));
    },
    async listPendingNotifications(limit = 100) {
      const bounded = positive(limit, "limit", 500);
      const result = await all(`SELECT payload_json FROM rusty_runtime_records WHERE record_type='notification'
        AND state='pending' ORDER BY created_at ASC,record_id ASC LIMIT ?`, bounded);
      return result.map(parse).filter((item) => !item.acknowledgedAt);
    },
    async acknowledgeNotification(notificationId, replyJobId, at) {
      const id = text3(notificationId, "notificationId"), reply = text3(replyJobId, "replyJobId"), timestamp2 = iso4(at, "now");
      const notification = await get("notification", id);
      if (!notification) throw new Error("notification not found");
      if (notification.acknowledgedAt) {
        if (notification.replyJobId === reply) return clone(notification);
        throw new Error("notification already acknowledged by a different reply");
      }
      const replyJob = await get("job", reply);
      if (!replyJob || replyJob.kind !== "notification-reply") throw new Error("notification reply job must be saved before acknowledgement");
      const updated = { ...notification, acknowledgedAt: timestamp2, replyJobId: reply };
      const result = await run(`UPDATE rusty_runtime_records SET payload_json=?,state='acknowledged',updated_at=?
        WHERE record_type='notification' AND record_id=?
        AND json_extract(payload_json,'$.acknowledgedAt') IS NULL`, JSON.stringify(updated), timestamp2, id);
      if (!(result.meta?.changes ?? result.changes ?? 0)) {
        const current = await get("notification", id);
        if (current?.replyJobId === reply) return clone(current);
        throw new Error("notification already acknowledged by a different reply");
      }
      return clone(updated);
    },
    async saveIdeaUse(ideaUse) {
      const id = text3(ideaUse?.id, "ideaUse.id"), cardId = text3(ideaUse?.cardId, "ideaUse.cardId");
      const slot = text3(ideaUse?.postSlotKey, "ideaUse.postSlotKey"), theme = text3(ideaUse?.theme, "ideaUse.theme");
      const selectedAt = iso4(ideaUse?.selectedAt, "ideaUse.selectedAt");
      if (!ideaUse.creativeFingerprint || typeof ideaUse.creativeFingerprint !== "object") throw new TypeError("ideaUse.creativeFingerprint must be an object");
      if (ideaUse.status !== "reserved") throw new TypeError("new idea use must have reserved status");
      const value = { ...clone(ideaUse), id, cardId, postSlotKey: slot, theme, selectedAt, status: "reserved" };
      const existing = await get("idea_use", id);
      if (existing) {
        if (same(existing, value)) return clone(existing);
        throw new Error("idea use ID conflict");
      }
      const byCard = await first("SELECT payload_json FROM rusty_runtime_records WHERE record_type=? AND secondary_key=?", "idea_use", cardId);
      if (byCard) throw new Error("idea card already used");
      const bySlot = await first("SELECT payload_json FROM rusty_runtime_records WHERE record_type=? AND tertiary_key=?", "idea_use", slot);
      if (bySlot) throw new Error("post slot already has an idea");
      await insert("idea_use", id, value, { secondaryKey: cardId, tertiaryKey: slot, createdAt: selectedAt });
      const saved = await get("idea_use", id);
      if (!saved) throw new Error("idea-use-save-not-confirmed");
      return clone(saved);
    },
    async listIdeaHistory(limit = 500) {
      return rows("idea_use", "created_at DESC,record_id DESC", positive(limit, "limit", 5e3));
    },
    async recordIdeaPerformance(performance) {
      const cardId = text3(performance?.cardId, "performance.cardId");
      const postId2 = text3(performance?.postId, "performance.postId");
      const observedAt = iso4(performance?.observedAt, "observedAt");
      if (performance.outcome !== "published_and_verified") throw new Error("idea performance requires an independently verified public post");
      const metrics = performance.metrics ?? {};
      if (!metrics || typeof metrics !== "object" || Array.isArray(metrics)) throw new TypeError("performance.metrics must be an object");
      const clean3 = {};
      for (const key of ["impressions", "likes", "comments", "replies"]) {
        if (metrics[key] === void 0 || metrics[key] === null) continue;
        if (!Number.isFinite(metrics[key]) || metrics[key] < 0) throw new RangeError("performance metrics must be non-negative numbers");
        clean3[key] = metrics[key];
      }
      const useRow = await first("SELECT payload_json FROM rusty_runtime_records WHERE record_type=? AND secondary_key=?", "idea_use", cardId);
      if (!useRow) throw new Error("idea use not found");
      const use = parse(useRow);
      const existing = await get("idea_performance", postId2);
      if (existing) {
        if (existing.cardId !== cardId) throw new Error("public post ID already recorded");
        if (Date.parse(observedAt) < Date.parse(existing.observedAt)) throw new Error("stale idea performance update");
        const merged = { ...existing.metrics, ...clean3 };
        const updated2 = { ...use, observedAt, performance: { outcome: "published_and_verified", metrics: merged } };
        await replace("idea_use", use.id, updated2, { secondaryKey: cardId, tertiaryKey: use.postSlotKey, createdAt: use.selectedAt });
        await replace("idea_performance", postId2, { cardId, postId: postId2, observedAt, outcome: "published_and_verified", metrics: merged }, { secondaryKey: cardId, createdAt: existing.observedAt });
        return clone(updated2);
      }
      if (use.postId && use.postId !== postId2) throw new Error("idea card already linked to a different public post");
      const updated = { ...use, postId: postId2, observedAt, performance: { outcome: "published_and_verified", metrics: clean3 } };
      await replace("idea_use", use.id, updated, { secondaryKey: cardId, tertiaryKey: use.postSlotKey, createdAt: use.selectedAt });
      await insert("idea_performance", postId2, { cardId, postId: postId2, observedAt, outcome: "published_and_verified", metrics: clean3 }, { secondaryKey: cardId, createdAt: observedAt });
      return clone(updated);
    },
    async savePostDraft(draft) {
      const id = text3(draft?.draftId, "draft.draftId"), cardId = text3(draft?.cardId, "draft.cardId");
      const slot = text3(draft?.postSlotKey, "draft.postSlotKey"), createdAt = iso4(draft?.createdAt, "draft.createdAt");
      const body = text3(draft?.text, "draft.text"), contentHash = text3(draft?.contentHash, "draft.contentHash");
      const { createHash: createHash2 } = await import("node:crypto");
      if (contentHash !== createHash2("sha256").update(body).digest("hex")) throw new Error("draft content hash does not match saved text");
      for (const field2 of ["openingKey", "structureKey", "mechanismKey", "premiseKey"]) text3(draft?.[field2], `draft.${field2}`);
      if (draft.status !== "ready") throw new TypeError("only a ready draft can be saved");
      if (draft.claimType !== "satire_or_opinion") throw new TypeError("draft claim type must be satire or opinion");
      const bySlot = await first("SELECT payload_json FROM rusty_runtime_records WHERE record_type=? AND secondary_key=?", "post_draft", slot);
      if (bySlot) {
        const existing = parse(bySlot);
        if (existing.cardId === cardId && existing.text === body) return clone(existing);
        throw new Error("post slot already has a different saved draft");
      }
      if (await get("post_draft", id)) throw new Error("post draft ID already exists");
      const value = { ...clone(draft), draftId: id, cardId, postSlotKey: slot, createdAt, text: body, contentHash, status: "ready" };
      await insert("post_draft", id, value, { secondaryKey: slot, createdAt });
      const saved = await get("post_draft", id);
      if (!saved) throw new Error("post-draft-save-not-confirmed");
      return clone(saved);
    },
    async getPostDraftBySlot(postSlotKey) {
      const slot = text3(postSlotKey, "postSlotKey");
      const row = await first("SELECT payload_json FROM rusty_runtime_records WHERE record_type=? AND secondary_key=?", "post_draft", slot);
      return clone(parse(row));
    },
    async listPostDraftHistory(limit = 100) {
      return rows("post_draft", "created_at DESC,record_id DESC", positive(limit, "limit", 5e3));
    },
    async acquireHeartbeatLease(runId, at, leaseMs) {
      const id = text3(runId, "runId"), timestamp2 = iso4(at, "now");
      if (!Number.isFinite(leaseMs) || leaseMs <= 0) throw new TypeError("leaseMs must be positive");
      let state = await get("heartbeat_state", "singleton");
      if (state?.activeRun) {
        const expires = iso4(state.activeRun.leaseExpiresAt, "lease expiry");
        if (Date.parse(expires) > Date.parse(timestamp2)) return { acquired: false, reason: "heartbeat-already-running", retryAt: expires };
        return { acquired: false, reason: "stale-run-requires-inspection", retryAt: timestamp2 };
      }
      state ??= { activeRun: null, recoveryAlarm: null, nextHeartbeatAt: null, lastRun: null };
      const expiry = new Date(Date.parse(timestamp2) + leaseMs).toISOString();
      const updated = { ...state, activeRun: { runId: id, startedAt: timestamp2, leaseExpiresAt: expiry }, recoveryAlarm: expiry };
      if (await get("heartbeat_state", "singleton")) {
        const result = await run(`UPDATE rusty_runtime_records SET payload_json=?,updated_at=?
          WHERE record_type='heartbeat_state' AND record_id='singleton'
          AND json_extract(payload_json,'$.activeRun') IS NULL`, JSON.stringify(updated), timestamp2);
        const changed = result.meta?.changes ?? result.changes ?? 0;
        if (!changed) {
          const current = await get("heartbeat_state", "singleton");
          if (current?.activeRun) return { acquired: false, reason: "heartbeat-already-running", retryAt: current.activeRun.leaseExpiresAt };
          return { acquired: false, reason: "heartbeat-state-changed-retry" };
        }
      } else {
        const inserted = await insert("heartbeat_state", "singleton", updated, { createdAt: timestamp2, updatedAt: timestamp2 });
        if (!inserted) return { acquired: false, reason: "heartbeat-state-changed-retry" };
      }
      return { acquired: true, runId: id, leaseExpiresAt: expiry };
    },
    async completeHeartbeat(runId, at, outcome, nextHeartbeatAt, statePatch = {}) {
      const id = text3(runId, "runId"), timestamp2 = iso4(at, "now");
      if (!outcome || !["completed", "failed", "partial"].includes(outcome.status)) throw new TypeError("invalid heartbeat outcome");
      const state = await get("heartbeat_state", "singleton");
      if (!state?.activeRun || state.activeRun.runId !== id) throw new Error("Only the matching active run can release its lease");
      const next = nextHeartbeatAt ? iso4(nextHeartbeatAt, "nextHeartbeatAt") : state.nextHeartbeatAt;
      const updated = {
        ...state,
        ...clone(statePatch),
        lastRun: { runId: id, status: outcome.status, finishedAt: timestamp2, reason: outcome.reason ?? null },
        activeRun: null,
        nextHeartbeatAt: next,
        recoveryAlarm: next ?? null
      };
      const result = await run(`UPDATE rusty_runtime_records SET payload_json=?,updated_at=?
        WHERE record_type='heartbeat_state' AND record_id='singleton'
        AND json_extract(payload_json,'$.activeRun.runId')=?`, JSON.stringify(updated), timestamp2, id);
      if (!(result.meta?.changes ?? result.changes ?? 0)) throw new Error("heartbeat-lease-owner-changed");
      return clone(updated.lastRun);
    },
    async reserveUsage(bucketName, estimate, jobId, at) {
      const bucket = text3(bucketName, "bucket");
      if (!Object.hasOwn(limits, bucket)) throw new TypeError(`unknown resource bucket: ${bucket}`);
      if (!Number.isFinite(estimate) || estimate <= 0) throw new TypeError("estimate must be positive");
      const owner = text3(jobId, "jobId"), timestamp2 = iso4(at ?? now(), "now"), day = timestamp2.slice(0, 10);
      const chain = [];
      for (let current = bucket; current !== null; current = limits[current].parent) chain.push(current);
      const id = `usage-${crypto.randomUUID()}`;
      const caps = chain.map((name) => ({ name, limit: limits[name].workingLimit }));
      const union = caps.map(() => "SELECT ? AS bucket, ? AS limit_value").join(" UNION ALL ");
      const capArgs = caps.flatMap((item) => [item.name, item.limit]);
      const sql = `INSERT INTO rusty_usage_reservations
        (id,bucket,chain_json,estimate,actual,job_id,day_utc,status,created_at,updated_at)
        SELECT ?,?,?,?,NULL,?,?, 'pending',?,?
        WHERE NOT EXISTS (
          SELECT 1 FROM (${union}) cap
          LEFT JOIN (
            SELECT json_each.value AS bucket,SUM(CASE WHEN status='settled' THEN actual
              WHEN status IN ('pending','unknown') THEN estimate ELSE 0 END) AS committed
            FROM rusty_usage_reservations,json_each(chain_json) WHERE day_utc=? GROUP BY json_each.value
          ) used ON used.bucket=cap.bucket
          WHERE cap.limit_value IS NOT NULL AND COALESCE(used.committed,0)+? > cap.limit_value
        )`;
      const result = await run(sql, id, bucket, JSON.stringify(chain), estimate, owner, day, timestamp2, timestamp2, ...capArgs, day, estimate);
      if (!(result.meta?.changes ?? result.changes ?? 0)) return { ok: false, reason: "exhausted" };
      return { ok: true, reservation: { id, bucket, chain, estimate, jobId: owner, dayUtc: day, status: "pending" } };
    },
    async settleUsage(reservationId, actual, { usageSource = null } = {}) {
      const id = text3(reservationId, "reservationId");
      if (!Number.isFinite(actual) || actual < 0) throw new TypeError("actual usage must be non-negative");
      if (usageSource !== null && !["measured", "estimated"].includes(usageSource)) throw new TypeError("usageSource must be measured or estimated");
      const row = await first("SELECT * FROM rusty_usage_reservations WHERE id=?", id);
      if (!row || !["pending", "unknown"].includes(row.status)) throw new Error("reservation not open");
      const timestamp2 = now();
      const result = await run(`UPDATE rusty_usage_reservations SET status='settled',actual=?,usage_source=?,updated_at=?
        WHERE id=? AND status IN ('pending','unknown')`, actual, usageSource, timestamp2, id);
      if (!(result.meta?.changes ?? result.changes ?? 0)) throw new Error("reservation state changed");
      return {
        id: row.id,
        bucket: row.bucket,
        chain: JSON.parse(row.chain_json),
        estimate: row.estimate,
        actual,
        jobId: row.job_id,
        dayUtc: row.day_utc,
        status: "settled",
        usageSource
      };
    },
    async getBudgetSnapshots(at) {
      const timestamp2 = iso4(at ?? now(), "now");
      const day = timestamp2.slice(0, 10);
      const rowsForDay = await all(`SELECT json_each.value AS bucket,status,
        SUM(CASE WHEN status='settled' THEN actual
          WHEN status IN ('pending','unknown') THEN estimate ELSE 0 END) AS amount
        FROM rusty_usage_reservations,json_each(chain_json)
        WHERE day_utc=? GROUP BY json_each.value,status`, day);
      const snapshots = {};
      for (const [bucket, limit] of Object.entries(limits)) {
        const totals = { used: 0, pending: 0, uncertain: 0 };
        for (const row of rowsForDay) {
          if (row.bucket !== bucket) continue;
          if (row.status === "settled") totals.used += Number(row.amount ?? 0);
          if (row.status === "pending") totals.pending += Number(row.amount ?? 0);
          if (row.status === "unknown") totals.uncertain += Number(row.amount ?? 0);
        }
        const committed = totals.used + totals.pending + totals.uncertain;
        const remaining = limit.workingLimit === null ? null : Math.max(0, limit.workingLimit - committed);
        const base = {
          bucket,
          dayUtc: day,
          ...totals,
          committed,
          dailyLimit: limit.dailyLimit,
          workingLimit: limit.workingLimit,
          remaining
        };
        if (limit.workingLimit !== null && committed >= limit.workingLimit) {
          snapshots[bucket] = { ...base, status: "exhausted", reason: "working-limit-reached" };
        } else if (limit.workingLimit !== null && committed > 0 && remaining <= limit.warningThreshold) {
          snapshots[bucket] = { ...base, status: "warning", reason: "low-remaining-balance" };
        } else {
          snapshots[bucket] = { ...base, status: "available", reason: null };
        }
      }
      return snapshots;
    },
    async getBudgetSnapshot(bucketName, at) {
      const bucket = text3(bucketName, "bucket");
      if (!Object.hasOwn(limits, bucket)) throw new TypeError(`unknown resource bucket: ${bucket}`);
      const timestamp2 = iso4(at ?? now(), "now"), day = timestamp2.slice(0, 10), limit = limits[bucket];
      const rowsForDay = await all(`SELECT status,SUM(CASE WHEN status='settled' THEN actual
        WHEN status IN ('pending','unknown') THEN estimate ELSE 0 END) AS amount
        FROM rusty_usage_reservations,json_each(chain_json) WHERE day_utc=? AND json_each.value=? GROUP BY status`, day, bucket);
      const totals = { used: 0, pending: 0, uncertain: 0 };
      for (const row of rowsForDay) {
        if (row.status === "settled") totals.used += row.amount ?? 0;
        if (row.status === "pending") totals.pending += row.amount ?? 0;
        if (row.status === "unknown") totals.uncertain += row.amount ?? 0;
      }
      const committed = totals.used + totals.pending + totals.uncertain;
      const remaining = limit.workingLimit === null ? null : Math.max(0, limit.workingLimit - committed);
      const base = { bucket, dayUtc: day, ...totals, committed, dailyLimit: limit.dailyLimit, workingLimit: limit.workingLimit, remaining };
      if (limit.workingLimit !== null && committed >= limit.workingLimit) return { ...base, status: "exhausted", reason: "working-limit-reached" };
      if (limit.workingLimit !== null && committed > 0 && remaining <= limit.warningThreshold) return { ...base, status: "warning", reason: "low-remaining-balance" };
      return { ...base, status: "available", reason: null };
    },
    async getAiUsageReport(at) {
      const timestamp2 = iso4(at ?? now(), "now"), day = timestamp2.slice(0, 10);
      const rows2 = await all(`SELECT id,job_id,estimate,actual,status,usage_source
        FROM rusty_usage_reservations WHERE day_utc=? AND EXISTS (SELECT 1 FROM json_each(chain_json) AS parent WHERE parent.value='aiNeurons') ORDER BY created_at ASC`, day);
      const totals = { calls: 0, used: 0, measured: 0, estimated: 0, unverified: 0, pending: 0, uncertain: 0 };
      const purposes = {};
      function purposeName(jobId) {
        const value = String(jobId ?? "");
        if (value.startsWith("ai-verification:") || value.startsWith("ai-verification-")) return "verification-checks";
        const raw = value.startsWith("ai-writing:") ? value.split(":")[1] : "other";
        const names = {
          "scheduled-post": "scheduled-posts",
          "community-comment": "community-comments",
          "conversation-follow-up": "conversation-follow-ups",
          "initial-discussion-comment": "initial-discussion-comments",
          "notification-reply": "notification-replies",
          "research-recommendation": "research-recommendations",
          "verification": "verification-checks"
        };
        return names[raw] ?? (raw === "other" ? "other" : raw);
      }
      __name(purposeName, "purposeName");
      for (const row of rows2) {
        const purpose = purposeName(row.job_id);
        const group = purposes[purpose] ?? (purposes[purpose] = { calls: 0, used: 0, measured: 0, estimated: 0, unverified: 0, pending: 0, uncertain: 0 });
        totals.calls += 1;
        group.calls += 1;
        if (row.status === "settled") {
          const used = Number(row.actual ?? 0);
          totals.used += used;
          group.used += used;
          if (row.usage_source === "measured") {
            totals.measured += used;
            group.measured += used;
          } else if (row.usage_source === "estimated") {
            totals.estimated += used;
            group.estimated += used;
          } else {
            totals.unverified += used;
            group.unverified += used;
          }
        } else if (row.status === "pending") {
          const pending = Number(row.estimate ?? 0);
          totals.pending += pending;
          group.pending += pending;
        } else if (row.status === "unknown") {
          const uncertain = Number(row.estimate ?? 0);
          totals.uncertain += uncertain;
          group.uncertain += uncertain;
        }
      }
      totals.committed = totals.used + totals.pending + totals.uncertain;
      const limit = limits.aiNeurons;
      const workingLimit = limit.workingLimit, dailyLimit = limit.dailyLimit;
      const elapsedMinutes = Math.max(0, Math.min(1440, (Date.parse(timestamp2) - Date.parse(day + "T00:00:00.000Z")) / 6e4));
      const projectedDailyUsage = elapsedMinutes > 0 ? totals.committed / (elapsedMinutes / 1440) : totals.committed;
      return {
        dayUtc: day,
        ...totals,
        workingLimit,
        dailyLimit,
        protectedReserve: dailyLimit !== null && workingLimit !== null ? dailyLimit - workingLimit : null,
        remaining: workingLimit === null ? null : Math.max(0, workingLimit - totals.committed),
        elapsedMinutes,
        projectedDailyUsage,
        paceStatus: workingLimit === null ? "unknown" : projectedDailyUsage > workingLimit ? "at-risk" : "on-track",
        purposes
      };
    },
    async recordHeartbeatEvents(events) {
      if (!Array.isArray(events) || events.length > 100) throw new TypeError("heartbeat events must be an array of at most 100 items");
      const values = events.map((event) => {
        if (!event || typeof event !== "object") throw new TypeError("heartbeat event is required");
        const id = text3(event.id, "event.id");
        const heartbeatId = text3(event.heartbeatId, "event.heartbeatId");
        const at = iso4(event.at, "event.at");
        if (typeof event.type !== "string" || !event.type.trim()) throw new TypeError("event.type is required");
        return { ...clone(event), id, heartbeatId, at };
      });
      if (!values.length) return [];
      const uniqueIds = new Set(values.map((event) => event.id));
      if (uniqueIds.size !== values.length) throw new Error("duplicate heartbeat event IDs in batch");
      const tuple = "('heartbeat_event',?,?,?,?,?)";
      const sql = `INSERT INTO rusty_runtime_records
        (record_type,record_id,parent_id,created_at,updated_at,payload_json)
        VALUES ${values.map(() => tuple).join(",")}
        ON CONFLICT(record_type,record_id) DO NOTHING`;
      await run(sql, ...values.flatMap((event) => [
        event.id,
        event.heartbeatId,
        event.at,
        event.at,
        JSON.stringify(event)
      ]));
      const placeholders = values.map(() => "?").join(",");
      const savedRows = await all(
        `SELECT record_id,payload_json FROM rusty_runtime_records
        WHERE record_type='heartbeat_event' AND record_id IN (${placeholders})`,
        ...values.map((event) => event.id)
      );
      const savedById = new Map(savedRows.map((row) => [row.record_id, parse(row)]));
      return values.map((event) => {
        const saved = savedById.get(event.id);
        if (!saved || !same(saved, event)) throw new Error("heartbeat event batch save not confirmed");
        return { saved: true, event: clone(saved) };
      });
    },
    async recordHeartbeatEvent(event) {
      if (!event || typeof event !== "object") throw new TypeError("heartbeat event is required");
      const id = text3(event.id, "event.id");
      const heartbeatId = text3(event.heartbeatId, "event.heartbeatId");
      const at = iso4(event.at, "event.at");
      if (typeof event.type !== "string" || !event.type.trim()) throw new TypeError("event.type is required");
      const value = { ...clone(event), id, heartbeatId, at };
      const inserted = parse(await first(`INSERT INTO rusty_runtime_records
        (record_type,record_id,parent_id,created_at,updated_at,payload_json)
        VALUES ('heartbeat_event',?,?,?,?,?)
        ON CONFLICT(record_type,record_id) DO NOTHING
        RETURNING payload_json`, id, heartbeatId, at, at, JSON.stringify(value)));
      if (inserted) {
        if (!same(inserted, value)) throw new Error("heartbeat event save not confirmed");
        return { saved: true, duplicate: false, event: clone(inserted) };
      }
      const existing = await get("heartbeat_event", id);
      if (!existing || !same(existing, value)) throw new Error("heartbeat event ID conflict");
      return { saved: true, duplicate: true, event: clone(existing) };
    },
    async listHeartbeatEvents(heartbeatId, limit = 500) {
      const parent = text3(heartbeatId, "heartbeatId");
      const bounded = positive(limit, "limit", 2e3);
      const result = await all(
        `SELECT payload_json FROM rusty_runtime_records
         WHERE record_type='heartbeat_event' AND parent_id=?
         ORDER BY created_at ASC,record_id ASC LIMIT ?`,
        parent,
        bounded
      );
      return result.map(parse).map(clone);
    },
    async getHeartbeatReport(heartbeatId) {
      return clone(await get("heartbeat_report", text3(heartbeatId, "heartbeatId")));
    },
    async saveHeartbeatReport(report) {
      if (!report || typeof report !== "object") throw new TypeError("heartbeat report is required");
      const id = text3(report.heartbeatId, "report.heartbeatId");
      const updatedAt = iso4(report.updatedAt, "report.updatedAt");
      const startedAt = iso4(report.startedAt, "report.startedAt");
      const value = clone(report);
      const saved = parse(await first(`INSERT INTO rusty_runtime_records
        (record_type,record_id,parent_id,created_at,updated_at,payload_json)
        VALUES ('heartbeat_report',?,?,?,?,?)
        ON CONFLICT(record_type,record_id) DO UPDATE SET
          parent_id=excluded.parent_id,
          updated_at=excluded.updated_at,
          payload_json=excluded.payload_json
        RETURNING payload_json`, id, id, startedAt, updatedAt, JSON.stringify(value)));
      if (!saved || !same(saved, value)) throw new Error("heartbeat report save not confirmed");
      return { saved: true, report: clone(saved) };
    },
    async listHeartbeatReports(limit = 100) {
      return (await rows(
        "heartbeat_report",
        "created_at DESC,record_id DESC",
        positive(limit, "limit", 2e3)
      )).map(clone);
    },
    async getOperationModeState() {
      return clone(await get("operation_mode", "singleton")) ?? {
        mode: "normal",
        version: 0,
        pendingNormalSlots: [],
        activeLogicalHeartbeat: null,
        lastLogicalHeartbeat: null
      };
    },
    async saveOperationModeState(state, expectedVersion = 0) {
      if (!state || typeof state !== "object" || typeof state.mode !== "string") {
        throw new TypeError("valid operation mode state is required");
      }
      if (!Number.isInteger(expectedVersion) || expectedVersion < 0) {
        throw new TypeError("expectedVersion must be a non-negative integer");
      }
      const current = await get("operation_mode", "singleton");
      const currentVersion = current?.version ?? 0;
      if (currentVersion !== expectedVersion) throw new Error("operation mode version conflict");
      const updated = { ...clone(state), version: expectedVersion + 1 };
      const at = now();
      if (!current) {
        const changes = await insert("operation_mode", "singleton", updated, {
          createdAt: at,
          updatedAt: at
        });
        if (changes !== 1) throw new Error("operation mode create not confirmed");
      } else {
        const result = await run(
          `UPDATE rusty_runtime_records
          SET payload_json=?,updated_at=?
          WHERE record_type='operation_mode' AND record_id='singleton'
          AND json_extract(payload_json,'$.version')=?`,
          JSON.stringify(updated),
          at,
          expectedVersion
        );
        const changes = result.meta?.changes ?? result.changes ?? 0;
        if (changes !== 1) throw new Error("operation mode update not confirmed");
      }
      const saved = await get("operation_mode", "singleton");
      if (!saved || !same(saved, updated)) throw new Error("operation mode save not confirmed");
      return { saved: true, state: clone(saved) };
    },
    getCommunityActionReservation: community.getCommunityActionReservation,
    reserveCommunityAction: community.reserveCommunityAction,
    markCommunityActionUncertain: community.markCommunityActionUncertain,
    settleCommunityAction: community.settleCommunityAction,
    releaseCommunityAction: community.releaseCommunityAction,
    getCommunityActionBudgetSnapshot: community.getCommunityActionBudgetSnapshot
  });
}
__name(createD1HeartbeatRepository, "createD1HeartbeatRepository");
function assertD1HeartbeatRepository(repository) {
  assertRepositoryContract(repository);
  const missing = REPOSITORY_METHODS.filter((method) => typeof repository[method] !== "function");
  if (missing.length) throw new TypeError(`incomplete persistent repository: ${missing.join(", ")}`);
  return repository;
}
__name(assertD1HeartbeatRepository, "assertD1HeartbeatRepository");