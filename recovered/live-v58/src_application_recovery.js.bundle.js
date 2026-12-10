function iso3(value) {
  const ms = Date.parse(value);
  if (!Number.isFinite(ms)) throw new TypeError("valid timestamp required");
  return new Date(ms).toISOString();
}
__name(iso3, "iso");
function planRecovery(state, now) {
  const nowIso3 = iso3(now);
  const inspection = inspectHeartbeat(state, nowIso3);
  const blockedScopes = [...new Set(
    (Array.isArray(state.holds) ? state.holds : []).filter((hold) => hold && typeof hold.scope === "string").map((hold) => hold.scope)
  )];
  const globalHold = blockedScopes.some((scope) => scope !== "public-write");
  const permissions = {
    safeWorkAllowed: !globalHold,
    publicWritesAllowed: !globalHold && !blockedScopes.includes("public-write"),
    blockedScopes
  };
  if (inspection.status === "healthy") {
    return { action: "wait-for-active-run", wakeAt: inspection.leaseExpiresAt, startNewRun: false, ...permissions };
  }
  if (inspection.status === "stale") {
    return { action: "inspect-stale-run", wakeAt: nowIso3, startNewRun: false, runId: inspection.runId, ...permissions };
  }
  if (inspection.status === "missing-recovery-alarm") {
    return {
      action: "repair-missing-alarm",
      wakeAt: state.nextHeartbeatAt ? iso3(state.nextHeartbeatAt) : nowIso3,
      startNewRun: false,
      ...permissions
    };
  }
  if (inspection.alarmDue) {
    return { action: "run-due-work", wakeAt: nowIso3, startNewRun: permissions.safeWorkAllowed, ...permissions };
  }
  return { action: "wait-until-scheduled", wakeAt: inspection.recoveryAlarm, startNewRun: false, ...permissions };
}
__name(planRecovery, "planRecovery");