// This regression suite is part of the shared two-stage release Source CI contract.
// Keep the source-CI push trigger anchored to this release regression test.
// Guard Cloudflare's deployed-class requirement, legacy-safe staging and rollback across both versions.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const sourceCiWorkflow = readFileSync(
  new URL('../.github/workflows/rusty-source-ci.yml', import.meta.url),
  'utf8'
);
const cloudflareFreeReserveCli = readFileSync(
  new URL('../scripts/verify-rusty-cloudflare-free-reserve.mjs', import.meta.url),
  'utf8'
);
const d1ReserveCli = readFileSync(
  new URL('../scripts/verify-rusty-d1-free-reserve.mjs', import.meta.url),
  'utf8'
);
const releaseWorkflow = readFileSync(
  new URL('../.github/workflows/deploy-live-release.yml', import.meta.url),
  'utf8'
);
const productionConfig = JSON.parse(readFileSync(
  new URL('../wrangler.production-live.jsonc', import.meta.url),
  'utf8'
));
const stagingConfig = JSON.parse(readFileSync(
  new URL('../wrangler.production-stage.jsonc', import.meta.url),
  'utf8'
));
const workflowEntrypoint = readFileSync(
  new URL('../src/worker/workflow/index.js', import.meta.url),
  'utf8'
);

test('Source CI and production release workflow definitions are valid YAML', () => {
  for (const relativePath of [
    '../.github/workflows/rusty-source-ci.yml',
    '../.github/workflows/deploy-live-release.yml'
  ]) {
    const filePath = new URL(relativePath, import.meta.url).pathname;
    const parsed = spawnSync(
      'ruby',
      ['-e', 'require "yaml"; YAML.parse_file(ARGV.fetch(0))', filePath],
      { encoding: 'utf8' }
    );
    assert.equal(parsed.error, undefined, `Could not start YAML parser for ${relativePath}: ${parsed.error?.message}`);
    assert.equal(parsed.status, 0, `${relativePath} failed YAML syntax validation:\n${parsed.stderr}`);
  }
});

function stepIndex(name) {
  const index = releaseWorkflow.indexOf(`- name: ${name}`);
  assert.notEqual(index, -1, `Missing release step: ${name}`);
  return index;
}

test('staging workflow expressions and shell variables remain executable', () => {
  assert.equal(releaseWorkflow.includes(String.fromCharCode(92) + '${{'), false, 'GitHub Actions expressions must not be escaped');
  assert.equal(releaseWorkflow.includes(String.fromCharCode(92) + '${STAGE_VERSION_ID}'), false, 'staging version variable must expand in Bash');
  assert.equal(releaseWorkflow.includes(String.fromCharCode(92) + '${CANDIDATE_VERSION_ID}'), false, 'candidate version variable must expand in Bash');
});

test('both staged Worker versions retain existing secret bindings without exposing values', () => {
  const stage = stepIndex('Verify the staging Worker is live with legacy Cron fallback and no Workflow binding');
  const workflowRegistration = stepIndex('Create the approved production Workflow resource against the staged class');
  const final = stepIndex('Verify the live Worker bindings and production Workflow resource');
  const traffic = stepIndex('Verify the deployed candidate version receives 100 percent traffic and Cron is unchanged');
  const stageReadback = releaseWorkflow.slice(stage, workflowRegistration);
  const finalReadback = releaseWorkflow.slice(final, traffic);

  assert.match(stageReadback, /run:\s*\|\n\s*set -euo pipefail/);
  assert.match(finalReadback, /run:\s*\|\n\s*set -euo pipefail/);

  for (const name of ['MOLTBOOK_API_KEY', 'POSTHOG_PROJECT_API_KEY']) {
    assert.ok(stageReadback.includes(`.type == "secret_text" and .name == "${name}"`));
    assert.ok(finalReadback.includes(`.type == "secret_text" and .name == "${name}"`));
  }
  assert.ok(!releaseWorkflow.includes('MOLTBOOK_API_KEY:'));
  assert.ok(!releaseWorkflow.includes('POSTHOG_PROJECT_API_KEY:'));
});

test('deploys the WorkflowEntrypoint class before creating the Cloudflare Workflow resource', () => {
  const capturePrevious = stepIndex('Capture the currently active 100 percent Worker version for rollback');
  const confirmCron = stepIndex('Confirm the existing production Cron schedule before staging');
  const preflight = stepIndex('Record whether the approved Workflow resource already exists before staging');
  const uploadStage = stepIndex('Upload the exact validated candidate as an undeployed Worker version');
  const waitStage = stepIndex('Wait for a safe gap before activating the legacy-safe staging Worker');
  const promoteStage = stepIndex('Promote the exact legacy-safe staging version to 100 percent');
  const verifyStage = stepIndex('Verify the staging Worker is live with legacy Cron fallback and no Workflow binding');
  const register = stepIndex('Create the approved production Workflow resource against the staged class');
  const verifyResource = stepIndex('Verify Workflow resource registration while the old Worker remains live');
  const uploadFinal = stepIndex('Upload the exact validated candidate as an undeployed Workflow-enabled Worker version');
  const waitFinal = stepIndex('Wait for a safe gap between natural Cron heartbeats');
  const promoteFinal = stepIndex('Promote the exact staged candidate version to 100 percent');
  const verifyBundle = stepIndex('Verify the deployed Worker bundle hash exactly matches the approved artifact');
  const verifyBindings = stepIndex('Verify the live Worker bindings and production Workflow resource');
  const verifyTraffic = stepIndex('Verify the deployed candidate version receives 100 percent traffic and Cron is unchanged');
  const postActivation = stepIndex('Wait for a completed natural Workflow heartbeat and record post-activation CPU diagnostics');

  assert.ok(capturePrevious < confirmCron);
  assert.ok(confirmCron < preflight);
  assert.ok(preflight < uploadStage);
  assert.ok(uploadStage < waitStage);
  assert.ok(waitStage < promoteStage);
  assert.ok(promoteStage < verifyStage);
  assert.ok(verifyStage < register);
  assert.ok(register < verifyResource);
  assert.ok(verifyResource < uploadFinal);
  assert.ok(uploadFinal < waitFinal);
  assert.ok(waitFinal < promoteFinal);
  assert.ok(promoteFinal < verifyBundle);
  assert.ok(verifyBundle < verifyBindings);
  assert.ok(verifyBindings < verifyTraffic);
  assert.ok(verifyTraffic < postActivation);
});

test('account-wide Cloudflare Free reserve is checked before staging and again after activation', () => {
  const accountReserve = stepIndex('Verify account-wide Cloudflare Free reserve and legacy Cron CPU baseline');
  const uploadStage = stepIndex('Upload the exact validated candidate as an undeployed Worker version');
  const postActivation = stepIndex('Wait for a completed natural Workflow heartbeat and record post-activation CPU diagnostics');
  const rollback = stepIndex('Restore the previous Worker version if any post-upload stage left the candidate active');

  assert.ok(accountReserve < uploadStage, 'account-wide Free reserve must pass before any staged version is uploaded');
  assert.match(releaseWorkflow.slice(accountReserve, uploadStage), /verify-rusty-cloudflare-free-reserve\.mjs/);
  assert.match(releaseWorkflow.slice(postActivation, rollback), /verify-rusty-cloudflare-free-reserve\.mjs/);
  assert.match(cloudflareFreeReserveCli, /runCloudflareFreeReserveCheck/);
  assert.match(cloudflareFreeReserveCli, /CLOUDFLARE_API_TOKEN/);
  assert.match(cloudflareFreeReserveCli, /CLOUDFLARE_ACCOUNT_ID/);
  assert.match(cloudflareFreeReserveCli, /RUSTY_WORKFLOW_ACTIVATED_AT/);
});

test('the first deployed version contains the class but remains on the existing legacy Cron path', () => {
  assert.equal(stagingConfig.name, productionConfig.name);
  assert.equal(stagingConfig.main, productionConfig.main);
  assert.deepEqual(stagingConfig.triggers.crons, ['15,45 * * * *']);
  assert.deepEqual(stagingConfig.d1_databases, productionConfig.d1_databases);
  assert.deepEqual(stagingConfig.ai, productionConfig.ai);
  assert.equal(stagingConfig.vars.RUSTY_WORKFLOW_REQUIRED, 'false');
  assert.equal(stagingConfig.vars.RUSTY_PUBLIC_ACTIONS_ENABLED, 'true');
  assert.equal(stagingConfig.vars.RUSTY_LIVE_TEST_MODE, 'false');
  assert.equal(stagingConfig.workflows, undefined);
  assert.equal(productionConfig.vars.RUSTY_WORKFLOW_REQUIRED, 'true');
  assert.equal(productionConfig.workflows[0].class_name, 'RustyResearchWorkflow');
  assert.equal(productionConfig.workflows[0].binding, 'RUSTY_RESEARCH_WORKFLOW');
  assert.match(workflowEntrypoint, /export const RustyResearchWorkflow/);

  const verifyStart = stepIndex('Verify the staging Worker is live with legacy Cron fallback and no Workflow binding');
  const registerStart = stepIndex('Create the approved production Workflow resource against the staged class');
  const stageVerification = releaseWorkflow.slice(verifyStart, registerStart);
  assert.match(stageVerification, /RUSTY_WORKFLOW_REQUIRED/);
  assert.match(stageVerification, /\.text == "false"/);
  assert.match(stageVerification, /select\(\.type == "workflow" and \.name == "RUSTY_RESEARCH_WORKFLOW"\)\] \| length == 0/);
  assert.ok(stageVerification.includes('15,45 * * * *'));
});

test('Workflow API registration occurs only after the deployed class is verified', () => {
  const promoteStage = stepIndex('Promote the exact legacy-safe staging version to 100 percent');
  const register = stepIndex('Create the approved production Workflow resource against the staged class');
  const uploadFinal = stepIndex('Upload the exact validated candidate as an undeployed Workflow-enabled Worker version');
  const registration = releaseWorkflow.slice(register, uploadFinal);

  assert.ok(promoteStage < register);
  assert.match(registration, /--request PUT/);
  assert.ok(registration.includes('workflows/rusty-research-workflow'));
  assert.match(registration, /RustyResearchWorkflow/);
  assert.match(registration, /WORKFLOW_PREEXISTING/);
  assert.match(registration, /Reusing the already registered Rusty Workflow resource without updating it/);
  assert.ok(registration.indexOf('exit 0') < registration.indexOf('--request PUT'));
});

test('pre-existing Workflow resources are reused without a PUT update', () => {
  const preflight = stepIndex('Record whether the approved Workflow resource already exists before staging');
  const uploadStage = stepIndex('Upload the exact validated candidate as an undeployed Worker version');
  const register = stepIndex('Create the approved production Workflow resource against the staged class');
  const registration = releaseWorkflow.slice(register, stepIndex('Verify Workflow resource registration while the old Worker remains live'));
  const preflightBlock = releaseWorkflow.slice(preflight, uploadStage);

  assert.match(preflightBlock, /\.result\.id/);
  assert.match(preflightBlock, /workflow_id=/);
  assert.match(registration, /EXISTING_WORKFLOW_ID/);
  assert.match(registration, /if \[\[ "\$WORKFLOW_PREEXISTING" == "true" \]\]/);
  assert.match(registration, /echo "workflow_id=\$EXISTING_WORKFLOW_ID"/);
  assert.match(registration, /exit 0/);
});

test('preflight refuses to stage over a pre-existing Workflow with active or unknown instances', () => {
  const preflight = stepIndex('Record whether the approved Workflow resource already exists before staging');
  const uploadStage = stepIndex('Upload the exact validated candidate as an undeployed Worker version');
  const preflightBlock = releaseWorkflow.slice(preflight, uploadStage);
  assert.match(preflightBlock, /\.result\.instances \| type == "object"/);
  for (const status of ['queued', 'running', 'paused', 'waiting', 'unknown', 'waitingForPause', 'rollingBack']) {
    assert.ok(preflightBlock.includes(`.result.instances.${status}`), `preflight must reject active ${status} instances`);
  }
  assert.match(preflightBlock, /active\/unknown instances/);
  assert.doesNotMatch(preflightBlock, /\.result\.instances\.(complete|errored|terminated)/);
});

test('final Workflow-enabled promotion follows resource readback and a second safe Cron gap', () => {
  const promoteStage = stepIndex('Promote the exact legacy-safe staging version to 100 percent');
  const verifyResource = stepIndex('Verify Workflow resource registration while the old Worker remains live');
  const uploadFinal = stepIndex('Upload the exact validated candidate as an undeployed Workflow-enabled Worker version');
  const waitFinal = stepIndex('Wait for a safe gap between natural Cron heartbeats');
  const promoteFinal = stepIndex('Promote the exact staged candidate version to 100 percent');
  const finalBlock = releaseWorkflow.slice(uploadFinal, stepIndex('Verify the deployed Worker bundle hash exactly matches the approved artifact'));

  assert.ok(verifyResource < uploadFinal);
  assert.ok(uploadFinal < waitFinal);
  assert.ok(waitFinal < promoteFinal);
  assert.match(finalBlock, /wrangler versions upload/);
  assert.match(finalBlock, /wrangler\.production-live\.jsonc/);
  assert.match(finalBlock, /wrangler versions deploy/);
  assert.match(releaseWorkflow.slice(promoteFinal), /CANDIDATE_VERSION_ID/);
  const promotionStep = releaseWorkflow.slice(promoteFinal, stepIndex('Verify the deployed Worker bundle hash exactly matches the approved artifact'));
  assert.match(promotionStep, /candidate_promotion_started_at=/);
  assert.ok(promotionStep.indexOf('candidate_promotion_started_at=') < promotionStep.indexOf('wrangler versions deploy'));
  assert.match(promotionStep, /promoted_at=\$\(date -u \+%Y-%m-%dT%H:%M:%S.%3NZ\)/);
  assert.doesNotMatch(finalBlock, /stage_promotion_started_at/);
  assert.doesNotMatch(finalBlock, /wrangler triggers deploy/);
});

test('failed release restores the previous Worker if either staging or final candidate received traffic', () => {
  const rollback = stepIndex('Restore the previous Worker version if any post-upload stage left the candidate active');
  const rollbackBlock = releaseWorkflow.slice(rollback);

  assert.ok(releaseWorkflow.includes(
    "if: ${{ always() && (failure() || cancelled()) && steps.stage_version.outcome == 'success' }}"
  ));
  assert.match(rollbackBlock, /STAGE_VERSION_ID/);
  assert.match(rollbackBlock, /CANDIDATE_VERSION_ID/);
  assert.match(rollbackBlock, /active_stage/);
  assert.match(rollbackBlock, /active_candidate/);
  assert.match(rollbackBlock, /active_stage.*active_candidate/s);
  assert.match(rollbackBlock, /wrangler rollback "\$PREVIOUS_VERSION_ID"/);
  assert.doesNotMatch(rollbackBlock, /wrangler versions rollback/);
  assert.match(rollbackBlock, /Previous Worker version restored to 100 percent/);
  assert.ok(rollbackBlock.includes('15,45 * * * *'));
});

test('rollback terminates only non-terminal natural candidate Workflow instances after exact candidate promotion', () => {
  const rollback = stepIndex('Restore the previous Worker version if any post-upload stage left the candidate active');
  const rollbackBlock = releaseWorkflow.slice(rollback);
  const restoreIndex = rollbackBlock.indexOf('wrangler rollback "$PREVIOUS_VERSION_ID"');
  const terminateIndex = rollbackBlock.indexOf('--request PATCH');
  const deleteIndex = rollbackBlock.indexOf('--request DELETE');
  const restoredReadbackIndex = rollbackBlock.indexOf('restored="$(curl');

  assert.match(rollbackBlock, /PROMOTED_AT/);
  assert.match(rollbackBlock, /CANDIDATE_PROMOTION_STARTED_AT/);
  assert.match(rollbackBlock, /candidate_instance_cutoff_at="\$PROMOTED_AT"/);
  assert.match(rollbackBlock, /candidate_instance_cutoff_at="\$CANDIDATE_PROMOTION_STARTED_AT"/);
  assert.match(rollbackBlock, /candidate_promotion_epoch_ms=/);
  assert.match(rollbackBlock, /created_epoch_ms > candidate_promotion_epoch_ms/);
  assert.match(rollbackBlock, /scheduled_minute.*"15".*"45"/s);
  assert.match(rollbackBlock, /scheduled_second.*"00"/);
  assert.match(rollbackBlock, /scheduled_epoch_ms <= candidate_promotion_epoch_ms/);
  assert.doesNotMatch(rollbackBlock, /STAGE_PROMOTION_STARTED_AT|stage_promotion_epoch_ms/);
  assert.match(rollbackBlock, /trigger_source == "binding"/);
  assert.match(rollbackBlock, /rusty-online-\[0-9\]\{17\}/);
  assert.match(rollbackBlock, /--data '\{"status":"terminate","rollback":true\}'/);
  assert.match(rollbackBlock, /\[\[ "\$status" == "rollingBack" \]\]/);
  assert.match(rollbackBlock, /All non-terminal natural Workflow instances created after the candidate promotion \(or its pre-deploy attempt cutoff\) were terminated/);
  assert.match(rollbackBlock, /Could not read the current deployment allocation/);
  assert.match(rollbackBlock, /active_stage=1/);
  assert.match(rollbackBlock, /PROMOTED_AT.*CANDIDATE_PROMOTION_STARTED_AT/s);
  assert.match(rollbackBlock, /rollback_command_succeeded=false/);
  assert.match(rollbackBlock, /for attempt in \$\(seq 1 3\)/);
  assert.ok(restoreIndex >= 0 && restoreIndex < terminateIndex);
  assert.ok(terminateIndex < restoredReadbackIndex, 'candidate instances must be stopped before rollback readback can abort');
  assert.ok(terminateIndex < deleteIndex, 'candidate instances must be stopped before Workflow resource cleanup');
});

test('rollback deletes only the exact newly-created empty Workflow after Worker rollback', () => {
  const preflight = stepIndex('Record whether the approved Workflow resource already exists before staging');
  const register = stepIndex('Create the approved production Workflow resource against the staged class');
  const rollback = stepIndex('Restore the previous Worker version if any post-upload stage left the candidate active');
  const preflightBlock = releaseWorkflow.slice(preflight, stepIndex('Upload the exact validated candidate as an undeployed Worker version'));
  const registrationBlock = releaseWorkflow.slice(register, stepIndex('Verify Workflow resource registration while the old Worker remains live'));
  const rollbackBlock = releaseWorkflow.slice(rollback);

  assert.match(preflightBlock, /preexisting=false/);
  assert.match(preflightBlock, /preexisting=true/);
  assert.match(preflightBlock, /workflow_id=/);
  assert.match(registrationBlock, /id: workflow_registration/);
  assert.match(rollbackBlock, /WORKFLOW_PREEXISTING/);
  assert.match(rollbackBlock, /CREATED_WORKFLOW_ID/);
  assert.match(rollbackBlock, /--request DELETE/);
  assert.ok(rollbackBlock.includes('.result.id == $id'));
  assert.ok(rollbackBlock.includes('.result.instances'));
  assert.ok(rollbackBlock.includes('Preserved the Workflow resource because it has existing or unverified instances'));
  assert.ok(
    rollbackBlock.indexOf('.result.instances') < rollbackBlock.indexOf('--request DELETE'),
    'cleanup must verify all Workflow instance counters before DELETE'
  );
  assert.match(rollbackBlock, /Preserved the Workflow resource that existed before this release/);
  assert.ok(
    rollbackBlock.indexOf('Previous Worker version restored to 100 percent; production Cron remains unchanged.') <
      rollbackBlock.indexOf('--request DELETE'),
    'cleanup must happen only after the previous Worker and Cron have been verified'
  );
});

test('post-activation CPU evidence must come from a Workflow instance created after exact promotion time', () => {
  const postActivation = stepIndex('Wait for a completed natural Workflow heartbeat and record post-activation CPU diagnostics');
  const rollback = stepIndex('Restore the previous Worker version if any post-upload stage left the candidate active');
  const block = releaseWorkflow.slice(postActivation, rollback);

  assert.match(block, /PROMOTED_AT/);
  assert.match(block, /promotion_epoch_ms=/);
  assert.match(block, /promotion_day=.*PROMOTED_AT/);
  assert.match(block, /date_start=\$\{promotion_day\}T00:00:00Z/);
  assert.match(block, /created_epoch_ms=/);
  assert.match(block, /created_epoch_ms > promotion_epoch_ms/);
  assert.doesNotMatch(block, /promotion_epoch - 60/);
  assert.doesNotMatch(block, /promotion_cutoff/);
  assert.match(block, /trigger_source == "binding"/);
  assert.match(block, /status != "complete"/);
  assert.match(block, /max_wait_seconds=5400/);
  assert.match(block, /profile_a_count/);
  assert.match(block, /profile_b_count/);
  assert.match(block, /profile_a_count > 0 && profile_b_count > 0/);
  assert.match(block, /completion_detected_epoch="\$\(date -u \+%s\)"/);
  assert.match(block, /metrics_ready_at=\$\(\(completion_detected_epoch \+ 15 \* 60\)\)/);
  assert.doesNotMatch(block, /latest_created_epoch/);
  assert.match(block, /d1\/insights\/databases/);
  assert.match(block, /verify-rusty-d1-free-reserve\.mjs/);
  assert.match(block, /verify-rusty-cloudflare-free-reserve\.mjs/);
  assert.match(block, /no heartbeat or public action is triggered/);
  assert.ok(!block.includes('wrangler workflows trigger'));
});

test('the release waits for natural Workflow instances and records CPU diagnostics without CPU rollback gates', () => {
  const verified = stepIndex('Verify the deployed candidate version receives 100 percent traffic and Cron is unchanged');
  const postActivation = stepIndex('Wait for a completed natural Workflow heartbeat and record post-activation CPU diagnostics');
  const rollback = stepIndex('Restore the previous Worker version if any post-upload stage left the candidate active');
  const block = releaseWorkflow.slice(postActivation, rollback);

  assert.ok(verified < postActivation);
  assert.ok(postActivation < rollback);
  assert.match(releaseWorkflow, /timeout-minutes: 180/);
  assert.match(block, /RUSTY_WORKFLOW_ACTIVATED_AT: \$\{\{ steps\.promote_candidate\.outputs\.promoted_at \}\}/);
  assert.match(block, /max_wait_seconds=5400/);
  assert.match(block, /metrics_ready_at/);
  assert.match(block, /verify-rusty-d1-free-reserve\.mjs/);
  assert.match(block, /verify-rusty-cloudflare-free-reserve\.mjs/);
  assert.ok(block.includes('15|16'));
  assert.ok(block.includes('45|46'));
  assert.match(block, /waiting for the other profile/);
  assert.ok(!block.includes('wrangler workflows trigger'));
});

test('release preserves the Worker usage_model field without presenting it as account Free-plan proof', () => {
  const compatibilityChecks = releaseWorkflow.match(
    /Preserve the live Worker-level usage_model value; this is not an account-plan check/g
  ) ?? [];
  assert.equal(compatibilityChecks.length, 2,
    'both staging and final Worker settings checks must be documented as compatibility checks');
  assert.equal(releaseWorkflow.includes('Verified Free usage model'), false);
  assert.match(releaseWorkflow, /account-wide Free reserve checks are separate/);
});

test('post-activation CPU telemetry is diagnostic-only and cannot automatically roll back a release', () => {
  assert.ok(releaseWorkflow.includes(
    'CPU targets or missing/sampled per-step attribution do not automatically roll back'
  ));
  assert.ok(releaseWorkflow.includes(
    'Genuine Worker/Workflow failures, exact natural Cron evidence, account-wide Free reserve limits'
  ));
  assert.equal(d1ReserveCli.includes("workflowStepCpuEvidenceStatus === 'complete-unsampled-step-success'"), false);
  assert.equal(d1ReserveCli.includes('workflowStepCpuTargetMet === true'), false);
  assert.match(d1ReserveCli, /workflowStepCpuEvidenceStatus/);
  assert.match(d1ReserveCli, /workflowStepCpuTargetMet/);
});

test('CPU telemetry retains separate aggregate and per-step diagnostics while genuine failures remain blockers', () => {
  assert.match(d1ReserveCli, /WORKFLOW_RUNNING/);
  assert.match(d1ReserveCli, /WORKFLOW_SUCCESS/);
  assert.match(d1ReserveCli, /WORKFLOW_FAILURE/);
  assert.match(d1ReserveCli, /STEP_FAILURE/);
  assert.match(d1ReserveCli, /ROLLBACK_FAILED/);
  assert.match(d1ReserveCli, /workflowCpuAverageMsPerStep: aggregateCpuExact/);
  assert.match(d1ReserveCli, /perStepCpuEvidenceStatus = hasAnyPerStepEvidence/);
  assert.match(d1ReserveCli, /perStepCpuP95Ms = percentile/);
  assert.match(d1ReserveCli, /perStepCpuMaxMs = Math/);
  assert.equal(d1ReserveCli.includes("workflowStepCpuEvidenceStatus === 'complete-unsampled-step-success'"), false);
  assert.equal(d1ReserveCli.includes('workflowStepCpuTargetMet === true'), false);
  assert.equal(d1ReserveCli.includes('per-step Workflow CPU evidence is missing, incomplete or sampled'), false);
  assert.equal(d1ReserveCli.includes('workflowCpuAverageMsPerStep < FREE_PLAN_LIMITS.workerCpuLimitMs'), false,
    'aggregate CPU averages must never be treated as per-step CPU measurements');
  assert.match(d1ReserveCli, /Cloudflare recorded failed Workflow event/);
  assert.equal(d1ReserveCli.includes('groups.length > 0'), false,
    'an empty per-step analytics result must remain a diagnostic gap, not a release rollback trigger');
  assert.match(d1ReserveCli, /Analytics may omit or sample Workflow event rows/);
});

test('D1 and account-wide Cloudflare reserve checks do not duplicate API queries', () => {
  const d1Cli = d1ReserveCli.slice(
    d1ReserveCli.indexOf("if (process.argv[1]?.endsWith('verify-rusty-d1-free-reserve.mjs')) {")
  );
  assert.equal(d1Cli.includes('runCloudflareFreeReserveCheck({'), false);
  assert.match(cloudflareFreeReserveCli, /runCloudflareFreeReserveCheck\(/);
});

test('Source CI keeps the promotion expression literal inside its Python validator', () => {
  const expected = 'promoted_at_expression = "$" + "{{ steps.promote_candidate.outputs.promoted_at }}"';
  assert.ok(sourceCiWorkflow.includes(expected));
  assert.equal(
    sourceCiWorkflow.includes('promoted_at_expression = "${{ steps.promote_candidate.outputs.promoted_at }}"'),
    false,
    'GitHub Actions must not interpolate the expression inside the Python heredoc'
  );
});


test('Cloudflare Workflow optional metadata is accepted while exact identity and active instances remain verified', () => {
  const preflight = stepIndex('Record whether the approved Workflow resource already exists before staging');
  const uploadStage = stepIndex('Upload the exact validated candidate as an undeployed Worker version');
  const verifyResource = stepIndex('Verify Workflow resource registration while the old Worker remains live');
  const uploadFinal = stepIndex('Upload the exact validated candidate as an undeployed Workflow-enabled Worker version');
  const verifyBindings = stepIndex('Verify the live Worker bindings and production Workflow resource');
  const rollback = stepIndex('Restore the previous Worker version if any post-upload stage left the candidate active');

  const preflightBlock = releaseWorkflow.slice(preflight, uploadStage);
  const verifyResourceBlock = releaseWorkflow.slice(verifyResource, uploadFinal);
  const verifyBindingsBlock = releaseWorkflow.slice(verifyBindings, stepIndex('Verify the deployed candidate version receives 100 percent traffic and Cron is unchanged'));
  const rollbackBlock = releaseWorkflow.slice(rollback);

  assert.ok(preflightBlock.includes('(.result.script_deleted // false) == false'));
  assert.ok(verifyResourceBlock.includes('(.result.script_deleted // false) == false'));
  assert.ok(verifyBindingsBlock.includes('(.script_deleted // false) == false'));
  assert.ok(rollbackBlock.includes('(.result.script_deleted // false) == false'));
  assert.ok(verifyResourceBlock.includes('.result.instances | type == "object"'));
  assert.ok(verifyBindingsBlock.includes('.instances | type == "object"'));
  assert.doesNotMatch(releaseWorkflow, /(?:\\.result)?\\.script_deleted == false/);
});


test('pre-deployment reserve check does not treat Workflow resource creation as activation', () => {
  const reserve = stepIndex('Verify account-wide Cloudflare Free reserve and legacy Cron CPU baseline');
  const authorised = stepIndex('Confirm the whole exact candidate is authorised for promotion');
  const postActivation = stepIndex('Wait for a completed natural Workflow heartbeat and record post-activation CPU diagnostics');
  const rollback = stepIndex('Restore the previous Worker version if any post-upload stage left the candidate active');
  const reserveBlock = releaseWorkflow.slice(reserve, authorised);
  const postActivationBlock = releaseWorkflow.slice(postActivation, rollback);

  assert.ok(reserveBlock.includes('RUSTY_WORKFLOW_ACTIVATED_AT: ""'));
  assert.ok(postActivationBlock.includes('RUSTY_WORKFLOW_ACTIVATED_AT: ${{ steps.promote_candidate.outputs.promoted_at }}'));
});


test('final Workflow inventory jq filter parses and rejects active instances', () => {
  const verifyBindings = stepIndex('Verify the live Worker bindings and production Workflow resource');
  const traffic = stepIndex('Verify the deployed candidate version receives 100 percent traffic and Cron is unchanged');
  const block = releaseWorkflow.slice(verifyBindings, traffic);
  const workflowsStart = block.indexOf('workflows=');
  const queryStart = block.indexOf("jq -e '", workflowsStart);
  const queryEnd = block.indexOf("' <<< \"$workflows\"", queryStart);
  assert.ok(workflowsStart >= 0 && queryStart > workflowsStart && queryEnd > queryStart,
    'final Workflow inventory jq filter must be present and extractable');
  const filter = block.slice(queryStart + "jq -e '".length, queryEnd).trim();
  const fixture = {
    success: true,
    result_info: { count: 1, total_count: 1 },
    result: [{
      name: 'rusty-research-workflow',
      script_name: 'rusty-moltbook-live',
      class_name: 'RustyResearchWorkflow',
      script_deleted: false,
      instances: {
        queued: 0, running: 0, paused: 0, waiting: 0,
        unknown: 0, waitingForPause: 0, rollingBack: 0
      }
    }]
  };
  const evaluate = value => spawnSync(
    'jq',
    ['-n', '-e', '--argjson', 'input', JSON.stringify(value), '$input | ' + filter],
    { encoding: 'utf8' }
  );
  const accepted = evaluate(fixture);
  assert.equal(accepted.status, 0,
    `valid inactive Workflow inventory must pass jq syntax and acceptance: ${accepted.stderr}`);
  const active = JSON.parse(JSON.stringify(fixture));
  active.result[0].instances.running = 1;
  const rejected = evaluate(active);
  assert.notEqual(rejected.status, 0,
    'a Workflow with an active instance must fail the release gate');
});
