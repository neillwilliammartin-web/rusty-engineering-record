// This regression suite is part of the shared two-stage release Source CI contract.
// Keep the source-CI push trigger anchored to this release regression test.
// Guard Cloudflare's deployed-class requirement, legacy-safe staging and manual emergency rollback.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { requestCloudflareJson } from '../scripts/verify-rusty-d1-free-reserve.mjs';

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
const releaseMarker = readFileSync(
  new URL('../RELEASE-MARKER.txt', import.meta.url),
  'utf8'
);
const manualRollbackWorkflow = readFileSync(
  new URL('../.github/workflows/rusty-manual-emergency-rollback.yml', import.meta.url),
  'utf8'
);
const offlineCpuProfileWorkflow = readFileSync(
  new URL('../.github/workflows/rusty-candidate-offline-cpu-profile.yml', import.meta.url),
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

test('reserve-verifier changes retrigger the controlled production release', () => {
  const pathsStart = releaseWorkflow.indexOf('    paths:');
  const pathsEnd = releaseWorkflow.indexOf('permissions:', pathsStart);
  assert.notEqual(pathsStart, -1, 'controlled release must declare a path filter');
  assert.notEqual(pathsEnd, -1, 'controlled release path filter must end before permissions');
  const pathFilter = releaseWorkflow.slice(pathsStart, pathsEnd);

  assert.ok(pathFilter.includes('      - "scripts/**"'));
  assert.equal(pathFilter.includes('!scripts/verify-rusty-d1-free-reserve.mjs'), false);
  assert.equal(pathFilter.includes('!scripts/verify-rusty-cloudflare-free-reserve.mjs'), false);
  assert.ok(pathFilter.includes('!scripts/verify-rusty-release-approval.mjs'),
    'authorization-validator maintenance remains excluded from automatic promotion');
});

test('offline CPU profile is triggered by Cloudflare reserve verifier and regression changes', () => {
  assert.ok(offlineCpuProfileWorkflow.includes("scripts/verify-rusty-d1-free-reserve.mjs"));
  assert.ok(offlineCpuProfileWorkflow.includes("tests/scripts/verify-rusty-cloudflare-free-reserve.test.js"));
});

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
  const capturePrevious = stepIndex('Capture the current 100 percent Worker version as a manual emergency reference');
  const confirmCron = stepIndex('Confirm the existing production Cron schedule before staging');
  const preflight = stepIndex('Record whether the approved Workflow resource already exists before staging');
  const uploadStage = stepIndex('Upload the exact validated candidate as an undeployed Worker version');
  const waitStage = stepIndex('Confirm heartbeat is idle before activating the legacy-safe staging Worker');
  const promoteStage = stepIndex('Promote the exact legacy-safe staging version to 100 percent');
  const verifyStage = stepIndex('Verify the staging Worker is live with legacy Cron fallback and no Workflow binding');
  const register = stepIndex('Create the approved production Workflow resource against the staged class');
  const verifyResource = stepIndex('Verify Workflow resource registration while the old Worker remains live');
  const uploadFinal = stepIndex('Upload the exact validated candidate as an undeployed Workflow-enabled Worker version');
  const waitFinal = stepIndex('Confirm heartbeat is idle before activating the Workflow-enabled candidate');
  const promoteFinal = stepIndex('Promote the exact staged candidate version to 100 percent');
  const verifyBundle = stepIndex('Verify the deployed Worker bundle hash exactly matches the approved artifact');
  const verifyBindings = stepIndex('Verify the live Worker bindings and production Workflow resource');
  const verifyTraffic = stepIndex('Verify the deployed candidate version receives 100 percent traffic and Cron is unchanged');
  const released = stepIndex('Record production deployment as RELEASED');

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
  assert.ok(verifyTraffic < released);
});

test('D1 daily row allowance is not a deployment gate; remaining Free reserves and CPU are checked before staging', () => {
  const accountReserve = stepIndex('Verify remaining non-D1 Cloudflare Free reserves and current-production-version CPU');
  const uploadStage = stepIndex('Upload the exact validated candidate as an undeployed Worker version');
  const verifyTraffic = stepIndex('Verify the deployed candidate version receives 100 percent traffic and Cron is unchanged');
  const released = stepIndex('Record production deployment as RELEASED');

  assert.ok(accountReserve < uploadStage, 'remaining Free-plan and CPU checks must pass before staging');
  assert.match(releaseWorkflow.slice(accountReserve, uploadStage), /verify-rusty-cloudflare-free-reserve\.mjs/);
  assert.doesNotMatch(releaseWorkflow, /\/d1\/insights|\/d1\/database|node scripts\/verify-rusty-d1-free-reserve\.mjs/u,
    'deployment must not query or gate on Rusty\'s live D1 row allowance');
  assert.match(releaseWorkflow, /No production D1 row reads, writes or migrations are performed by release/u);
  const reserveFunctionStart = d1ReserveCli.indexOf('export async function runCloudflareFreeReserveCheck(');
  const reserveFunctionEnd = d1ReserveCli.indexOf(
    String.fromCharCode(10) + "if (process.argv[1]?.endsWith('verify-rusty-d1-free-reserve.mjs'))",
    reserveFunctionStart
  );
  assert.ok(reserveFunctionStart >= 0 && reserveFunctionEnd > reserveFunctionStart,
    'the remaining account-wide Free reserve function must be isolated for review');
  const nonD1ReserveFunction = d1ReserveCli.slice(reserveFunctionStart, reserveFunctionEnd);
  for (const forbidden of ['/d1/insights', '/d1/database', 'rows_read', 'rows_written']) {
    assert.equal(nonD1ReserveFunction.includes(forbidden), false,
      'release-time non-D1 reserve checks must not inspect ' + forbidden);
  }
  const analyticsQueryStart = d1ReserveCli.indexOf('const ACCOUNT_ANALYTICS_QUERY = `');
  const analyticsQueryEnd = d1ReserveCli.indexOf('`;', analyticsQueryStart);
  assert.ok(analyticsQueryStart >= 0 && analyticsQueryEnd > analyticsQueryStart);
  assert.doesNotMatch(d1ReserveCli.slice(analyticsQueryStart, analyticsQueryEnd), /d1|database|rows_read|rows_written/iu,
    'release account analytics must remain limited to non-D1 resources');
  assert.ok(verifyTraffic < released, 'RELEASED is recorded only after 100% traffic and Cron readback');
  assert.equal(releaseWorkflow.includes('post-release-monitor:'), false,
    'normal natural-heartbeat reports are the monitor; do not create a separate observer job');
  assert.match(cloudflareFreeReserveCli, /runCloudflareFreeReserveCheck/);
  assert.match(cloudflareFreeReserveCli, /CLOUDFLARE_API_TOKEN/);
  assert.match(cloudflareFreeReserveCli, /CLOUDFLARE_ACCOUNT_ANALYTICS_TOKEN/);
  assert.match(cloudflareFreeReserveCli, /getCloudflareAccountAnalyticsToken/);
  assert.match(cloudflareFreeReserveCli, /CLOUDFLARE_ACCOUNT_ID/);
  assert.match(cloudflareFreeReserveCli, /RUSTY_WORKFLOW_ACTIVATED_AT/);
  assert.match(releaseWorkflow, /CLOUDFLARE_ACCOUNT_ANALYTICS_TOKEN:\s*\$\{\{\s*secrets\.CLOUDFLARE_ACCOUNT_ANALYTICS_TOKEN\s*\}\}/u);
  assert.doesNotMatch(releaseWorkflow, /["']!scripts\/verify-rusty-d1-free-reserve\.mjs["']/u);
  assert.doesNotMatch(releaseWorkflow, /["']!scripts\/verify-rusty-cloudflare-free-reserve\.mjs["']/u);
});

test('allows repair-forward release when current-version CPU is pending or over target before candidate deployment', () => {
  const reserve = stepIndex('Verify remaining non-D1 Cloudflare Free reserves and current-production-version CPU');
  const upload = stepIndex('Upload the exact validated candidate as an undeployed Worker version');
  const reserveBlock = releaseWorkflow.slice(reserve, upload);

  assert.match(reserveBlock, /RUSTY_CPU_ACCEPTANCE_MODE:\s*observe/u);
  assert.match(reserveBlock, /pending-no-natural-slots-since-active-deployment/u);
  assert.match(reserveBlock, /scheduledCpuTargetMet == null/u);
  assert.match(reserveBlock, /workflowStepCpuTargetMet == null/u);
  assert.match(reserveBlock, /scheduledCpuTargetMet \| type == "boolean"/u);
  assert.match(reserveBlock, /Current production Cron CPU is above the 10-ms p95\/max target/u);
  assert.match(reserveBlock, /Allowing this otherwise-safe repair-forward candidate to deploy/u);
  assert.match(reserveBlock, /Unknown current-version CPU evidence status/u);
  assert.match(reserveBlock, /strict 10-ms p95\/max target/u);
  assert.doesNotMatch(reserveBlock, /scheduledCpuTargetMet == true/u);
  assert.doesNotMatch(reserveBlock, /below-11-ms|below 11 ms/u);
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

test('Workflow API registration updates the existing resource only after the staged class is live', () => {
  const promoteStage = stepIndex('Promote the exact legacy-safe staging version to 100 percent');
  const register = stepIndex('Create the approved production Workflow resource against the staged class');
  const uploadFinal = stepIndex('Upload the exact validated candidate as an undeployed Workflow-enabled Worker version');
  const registration = releaseWorkflow.slice(register, uploadFinal);

  assert.ok(promoteStage < register);
  assert.match(registration, /--request PUT/);
  assert.ok(registration.includes('workflows/rusty-research-workflow'));
  assert.match(registration, /WORKFLOW_PREEXISTING/);
  assert.match(registration, /EXISTING_WORKFLOW_ID/);
  assert.match(registration, /workflow_version_id=/);
  assert.match(registration, /\.result\.version_id/);
  assert.doesNotMatch(registration, /Reusing the already registered Rusty Workflow resource without updating it/);
  assert.doesNotMatch(registration, /exit 0/);
});

test('pre-existing Workflow resources are updated in place only after an exact idle and identity recheck', () => {
  const preflight = stepIndex('Record whether the approved Workflow resource already exists before staging');
  const uploadStage = stepIndex('Upload the exact validated candidate as an undeployed Worker version');
  const register = stepIndex('Create the approved production Workflow resource against the staged class');
  const verify = stepIndex('Verify Workflow resource registration while the old Worker remains live');
  const preflightBlock = releaseWorkflow.slice(preflight, uploadStage);
  const registration = releaseWorkflow.slice(register, verify);

  assert.match(preflightBlock, /\.result\.id/);
  assert.match(preflightBlock, /workflow_id=/);
  assert.match(registration, /EXISTING_WORKFLOW_ID/);
  assert.match(registration, /\.result\.id == \$id/);
  assert.match(registration, /\.result\.instances\.running/);
  for (const status of ['queued', 'running', 'paused', 'waiting', 'unknown', 'waitingForPause', 'rollingBack']) {
    assert.ok(registration.includes(`.result.instances.${status}`), `update must reject active ${status} instances`);
  }
  assert.match(registration, /--request PUT/);
  assert.match(registration, /"limits":\{"steps":1024\}/);
  assert.match(registration, /"success_retention":259200000/);
  assert.match(registration, /"error_retention":259200000/);
  assert.ok(registration.includes('"$workflow_id" != "$EXISTING_WORKFLOW_ID"'));
});

// Owner-approved lifecycle exception: the controlled release must refresh an existing Workflow version in place.
// Keep this change covered by the protected-workflow owner-approval check.
// 2026-12-27T07:32:11Z: exact-head CI trigger; the approval marker and rationale are recorded in docs/incidents/RUSTY-20261227-0645-0715.md.
test('Workflow version readback proves the new latest version and preserved Free settings before final promotion', () => {
  const verifyResource = stepIndex('Verify Workflow resource registration while the old Worker remains live');
  const uploadFinal = stepIndex('Upload the exact validated candidate as an undeployed Workflow-enabled Worker version');
  const finalVerify = stepIndex('Verify the live Worker bindings and production Workflow resource');
  const resourceBlock = releaseWorkflow.slice(verifyResource, uploadFinal);
  const finalBlock = releaseWorkflow.slice(finalVerify, stepIndex('Verify the deployed candidate version receives 100 percent traffic and Cron is unchanged'));

  assert.ok(verifyResource < uploadFinal);
  assert.match(resourceBlock, /workflow_version_id/);
  assert.match(resourceBlock, /workflows\/rusty-research-workflow\/versions/);
  assert.match(resourceBlock, /\.result\[0\]\.id == \$version/);
  assert.match(resourceBlock, /versions\/\$WORKFLOW_VERSION_ID/);
  assert.match(resourceBlock, /\.result\.limits\.steps == 1024/);
  assert.match(resourceBlock, /\.result\.default_retention\.success_retention == 259200000/);
  assert.match(resourceBlock, /\.result\.default_retention\.error_retention == 259200000/);
  assert.match(finalBlock, /WORKFLOW_VERSION_ID/);
  assert.match(finalBlock, /\.result\[0\]\.id == \$version/);
  assert.match(finalBlock, /\.result\[0\]\.workflow_id == \$id/);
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

test('final Workflow-enabled promotion follows resource readback and a just-in-time heartbeat-idle check', () => {
  const promoteStage = stepIndex('Promote the exact legacy-safe staging version to 100 percent');
  const verifyResource = stepIndex('Verify Workflow resource registration while the old Worker remains live');
  const uploadFinal = stepIndex('Upload the exact validated candidate as an undeployed Workflow-enabled Worker version');
  const waitFinal = stepIndex('Confirm heartbeat is idle before activating the Workflow-enabled candidate');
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


test('both release idle guards target Worker :15/:45 heartbeats, not the D1 :10/:40 poller', () => {
  const guardNames = [
    'Confirm heartbeat is idle before activating the legacy-safe staging Worker',
    'Confirm heartbeat is idle before activating the Workflow-enabled candidate'
  ];
  for (const name of guardNames) {
    const start = stepIndex(name);
    const next = releaseWorkflow.indexOf('      - name:', start + 20);
    const block = releaseWorkflow.slice(start, next < 0 ? releaseWorkflow.length : next);
    assert.match(block, /minute_of_hour=\$\(\(minute \* 60 \+ second\)\)/u);
    assert.match(block, /if \(\( minute_of_hour < 15 \* 60 \)\); then[\s\S]*?next_slot=\$\(\(hour_start \+ 15 \* 60\)\)/u);
    assert.match(block, /elif \(\( minute_of_hour < 45 \* 60 \)\); then[\s\S]*?next_slot=\$\(\(hour_start \+ 45 \* 60\)\)/u);
    assert.match(block, /else[\s\S]*?next_slot=\$\(\(hour_start \+ 75 \* 60\)\)/u);
    assert.match(block, /previous_slot=\$\(\(next_slot - 30 \* 60\)\)/u);
    assert.equal(block.includes('next_slot=$((hour_start + 10 * 60))'), false);
    assert.equal(block.includes('next_slot=$((hour_start + 40 * 60))'), false);
  }
});

test('release uses a short just-in-time heartbeat-idle guard instead of a ten-minute quiet window', () => {
  for (const name of [
    'Confirm heartbeat is idle before activating the legacy-safe staging Worker',
    'Confirm heartbeat is idle before activating the Workflow-enabled candidate'
  ]) {
    const start = stepIndex(name);
    const next = releaseWorkflow.indexOf('      - name:', start + 20);
    const block = releaseWorkflow.slice(start, next < 0 ? releaseWorkflow.length : next);
    assert.match(block, /seconds_since_previous < 90 \|\| seconds_until_next < 90/);
    assert.match(block, /workflows\/rusty-research-workflow/);
    if (name.includes('legacy-safe staging')) {
      assert.match(block, /WORKFLOW_PREEXISTING/);
      assert.match(block, /workflows\.api\.error\.workflow\.not_found/);
      assert.match(block, /\.result\.instances\.running/);
    } else {
      assert.match(block, /\.result\.instances\.running/);
    }
    for (const status of ['queued', 'running', 'paused', 'waiting', 'unknown', 'waitingForPause', 'rollingBack']) {
      assert.ok(block.includes(`.result.instances.${status}`) || (name.includes('legacy-safe staging') && status === 'running'),
        `guard must reject active ${status} instances when a Workflow resource exists`);
    }
    assert.match(block, /at least 90 seconds clear/);
    assert.match(block, /max_active_wait_seconds=120/);
    assert.match(block, /sleep 10/);
    assert.doesNotMatch(block, /quiet_seconds=600|max_wait_seconds=1800|sleep 30|10-minute/);
  }
  assert.doesNotMatch(releaseWorkflow, /quiet_seconds=600|max_wait_seconds=1800/);
});

test('controlled-release failure handling is read-only and never rolls back, terminates or deletes', () => {
  const failureRecord = stepIndex('Record failed controlled release without changing production state');
  const block = releaseWorkflow.slice(failureRecord);
  assert.match(block, /if:.*always\(\).*failure\(\).*cancelled\(\)/s);
  assert.match(block, /Current production allocation \(read-only\)/);
  assert.match(block, /Automatic rollback: \*\*disabled\*\*/);
  assert.match(block, /Natural Workflow termination: \*\*disabled\*\*/);
  assert.match(block, /Workflow resource deletion\/recreation: \*\*disabled\*\*/);
  assert.doesNotMatch(releaseWorkflow, /wrangler rollback|--request PATCH|--request DELETE|\\\"status\\\":\\\"terminate\\\"/);
  assert.doesNotMatch(block, /(?:^|\s)wrangler\s+rollback(?:\s|$)|--request\s+(?:PUT|PATCH|DELETE)|\bcurl\b[^\n]*-X\s*(?:PUT|PATCH|DELETE)/im);
  assert.match(block, /Repair-forward policy/i);
});

test('manual emergency rollback is owner-triggered, explicit and targets one exact Worker version', () => {
  assert.match(manualRollbackWorkflow, /workflow_dispatch/);
  assert.match(manualRollbackWorkflow, /target_version_id/);
  assert.match(manualRollbackWorkflow, /id: validate/);
  assert.match(manualRollbackWorkflow, /confirmation/);
  assert.match(manualRollbackWorkflow, /MANUAL-EMERGENCY-ROLLBACK/);
  assert.match(manualRollbackWorkflow, /github\.actor == 'neillwilliammartin-web'/);
  assert.match(manualRollbackWorkflow, /environment: production/);
  assert.match(manualRollbackWorkflow, /workers\/scripts\/rusty-moltbook-live/);
  assert.match(manualRollbackWorkflow, /versions\/\$TARGET_VERSION_ID/);
  assert.match(manualRollbackWorkflow, /wrangler rollback "\$TARGET_VERSION_ID"/);
  assert.match(manualRollbackWorkflow, /--env production/);
  assert.match(manualRollbackWorkflow, /percentage == 100/);
  assert.match(manualRollbackWorkflow, /No Workflow instances were terminated/);
  assert.doesNotMatch(manualRollbackWorkflow, /--request PATCH|--request DELETE|status.*terminate/i);
});

test('release completion records RELEASED only after exact traffic and Cron verification', () => {
  const verifyTraffic = stepIndex('Verify the deployed candidate version receives 100 percent traffic and Cron is unchanged');
  const released = stepIndex('Record production deployment as RELEASED');
  const failureRecord = stepIndex('Record failed controlled release without changing production state');
  const block = releaseWorkflow.slice(released, failureRecord);

  assert.ok(verifyTraffic < released);
  assert.match(block, /## RELEASED/);
  assert.match(block, /VALIDATION PENDING/);
  assert.match(block, /GITHUB_STEP_SUMMARY/);
  assert.match(block, /CANDIDATE_VERSION_ID/);
  assert.match(block, /100%/);
  assert.match(block, /Cron/);
  assert.doesNotMatch(block, /VALIDATION VERIFIED/);
});

test('post-release heartbeat and CPU evidence do not hold the production promotion lock', () => {
  const promotionStart = releaseWorkflow.indexOf('  validate-and-deploy:');
  assert.ok(promotionStart >= 0);
  const promotionJob = releaseWorkflow.slice(promotionStart);

  assert.match(promotionJob, /concurrency:\s*\n\s+group: rusty-controlled-production-promotion/);
  assert.match(promotionJob, /cancel-in-progress: false/);
  assert.match(promotionJob, /Confirm heartbeat is idle before activating the Workflow-enabled candidate/);
  assert.doesNotMatch(releaseWorkflow, /Wait for a completed natural Workflow heartbeat and enforce post-activation Free CPU/);
  assert.equal(releaseWorkflow.includes('post-release-monitor:'), false,
    'no separate observer job may hold or follow a completed release');
  assert.doesNotMatch(releaseWorkflow, /^concurrency:/m);
});

test('offline CPU profiling remains in the release path while live CPU validation is monitoring only', () => {
  assert.match(releaseWorkflow, /offline-cpu-profile/);
  assert.match(releaseWorkflow, /rusty-candidate-offline-cpu-profile\.yml/);
  assert.equal(releaseWorkflow.includes('post-release-monitor:'), false);
  assert.doesNotMatch(releaseWorkflow, /Wait for a completed natural Workflow heartbeat and enforce post-activation Free CPU/);
  assert.match(d1ReserveCli, /WORKFLOW_RUNNING/);
  assert.match(d1ReserveCli, /WORKFLOW_SUCCESS/);
  assert.match(d1ReserveCli, /WORKFLOW_FAILURE/);
  assert.match(d1ReserveCli, /STEP_FAILURE/);
  assert.match(d1ReserveCli, /ROLLBACK_FAILED/);
  assert.match(d1ReserveCli, /workflowCpuAverageMsPerStep: aggregateCpuExact/);
  assert.match(d1ReserveCli, /perStepCpuEvidenceStatus = noNaturalSlotsSinceActivation/);
  assert.match(d1ReserveCli, /perStepCpuP95Ms = percentile\(allPerStepSamples, 0\.95\)/);
  assert.match(d1ReserveCli, /perStepCpuMaxMs = Math\.max/);
  assert.match(d1ReserveCli, /requireCondition\(perStepCpuTargetMet/);
  assert.equal(d1ReserveCli.includes('workflowStepCpuEvidenceStatus === \'complete-unsampled-step-success\''), false);
  assert.equal(d1ReserveCli.includes('per-step Workflow CPU evidence is missing, incomplete or sampled'), false);
  assert.equal(d1ReserveCli.includes('workflowCpuAverageMsPerStep < FREE_PLAN_LIMITS.workerCpuLimitMs'), false,
    'aggregate CPU averages must never be treated as per-step CPU measurements');
});

test('release summary distinguishes deployed status from pending operational validation', () => {
  const released = stepIndex('Record production deployment as RELEASED');
  const failureRecord = stepIndex('Record failed controlled release without changing production state');
  const block = releaseWorkflow.slice(released, failureRecord);
  assert.match(block, /RELEASED/);
  assert.match(block, /VALIDATION PENDING/);
  assert.match(block, /natural heartbeat/);
  assert.match(block, /live CPU reports/);
  assert.match(block, /do not block release completion/);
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

test('CPU telemetry remains NOT AVAILABLE when unsampled and is not a release-completion gate', () => {
  assert.ok(d1ReserveCli.includes("per-step telemetry remains NOT AVAILABLE and cannot alone trigger rollback."));
  assert.ok(d1ReserveCli.includes("Missing or sampled per-step CPU telemetry is NOT AVAILABLE, not a measured"));
  assert.ok(d1ReserveCli.includes("not-exposed-by-cloudflare-workflows-analytics"));
  assert.ok(d1ReserveCli.includes("complete-unsampled-step-success"));
  assert.ok(d1ReserveCli.includes('Cron CPU p95/max'));
  assert.equal(d1ReserveCli.includes('fails closed if per-step evidence is missing'), false);
  assert.equal(d1ReserveCli.includes('workflowStepCpuEvidenceStatus === \'complete-unsampled-step-success\''), false);
  assert.equal(releaseWorkflow.includes('post-release-monitor:'), false);
  assert.doesNotMatch(releaseWorkflow, /Wait for a completed natural Workflow heartbeat and enforce post-activation Free CPU/);
});

test('D1 reserve verifier enforces exact per-step CPU samples when exposed and never substitutes aggregate CPU', () => {
  assert.match(d1ReserveCli, /WORKFLOW_RUNNING/);
  assert.match(d1ReserveCli, /WORKFLOW_SUCCESS/);
  assert.match(d1ReserveCli, /WORKFLOW_FAILURE/);
  assert.match(d1ReserveCli, /STEP_FAILURE/);
  assert.match(d1ReserveCli, /ROLLBACK_FAILED/);
  assert.match(d1ReserveCli, /workflowCpuAverageMsPerStep: aggregateCpuExact/);
  assert.match(d1ReserveCli, /perStepCpuEvidenceStatus = noNaturalSlotsSinceActivation/);
  assert.match(d1ReserveCli, /perStepCpuP95Ms = percentile\(allPerStepSamples, 0\.95\)/);
  assert.match(d1ReserveCli, /perStepCpuMaxMs = Math\.max/);
  assert.match(d1ReserveCli, /requireCondition\(perStepCpuTargetMet/);
  assert.equal(d1ReserveCli.includes('workflowStepCpuEvidenceStatus === \'complete-unsampled-step-success\''), false);
  assert.equal(d1ReserveCli.includes('per-step Workflow CPU evidence is missing, incomplete or sampled'), false);
  assert.equal(d1ReserveCli.includes('workflowCpuAverageMsPerStep < FREE_PLAN_LIMITS.workerCpuLimitMs'), false,
    'aggregate CPU averages must never be treated as per-step CPU measurements');
});

test('D1 and account-wide Cloudflare reserve checks do not duplicate API queries', () => {
  const d1Cli = d1ReserveCli.slice(
    d1ReserveCli.indexOf("if (process.argv[1]?.endsWith('verify-rusty-d1-free-reserve.mjs')) {")
  );
  assert.equal(d1Cli.includes('runCloudflareFreeReserveCheck({'), false);
  assert.match(cloudflareFreeReserveCli, /runCloudflareFreeReserveCheck\(/);
});

test('Source CI keeps the candidate-version expression literal inside its Python validator', () => {
  const expected = 'release_status_env.get("CANDIDATE_VERSION_ID") != "$" + "{{ steps.candidate_version.outputs.version_id }}"';
  assert.ok(sourceCiWorkflow.includes(expected));
  assert.equal(
    sourceCiWorkflow.includes('release_status_env.get("CANDIDATE_VERSION_ID") != "${{ steps.candidate_version.outputs.version_id }}"'),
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
  const rollback = stepIndex('Record failed controlled release without changing production state');

  const preflightBlock = releaseWorkflow.slice(preflight, uploadStage);
  const verifyResourceBlock = releaseWorkflow.slice(verifyResource, uploadFinal);
  const verifyBindingsBlock = releaseWorkflow.slice(verifyBindings, stepIndex('Verify the deployed candidate version receives 100 percent traffic and Cron is unchanged'));
  const rollbackBlock = releaseWorkflow.slice(rollback);

  assert.ok(preflightBlock.includes('(.result.script_deleted // false) == false'));
  assert.ok(verifyResourceBlock.includes('(.result.script_deleted // false) == false'));
  assert.ok(verifyBindingsBlock.includes('(.script_deleted // false) == false'));
  assert.doesNotMatch(rollbackBlock, /--request DELETE|--request PATCH|wrangler rollback/);
  assert.ok(verifyResourceBlock.includes('.result.instances | type == "object"'));
  assert.ok(verifyBindingsBlock.includes('.instances | type == "object"'));
  assert.doesNotMatch(releaseWorkflow, /(?:\\.result)?\\.script_deleted == false/);
});


test('pre-deployment reserve check does not treat Workflow resource creation as activation', () => {
  const reserve = stepIndex('Verify remaining non-D1 Cloudflare Free reserves and current-production-version CPU');
  const authorised = stepIndex('Confirm the whole exact candidate is authorised for promotion');
  const traffic = stepIndex('Verify the deployed candidate version receives 100 percent traffic and Cron is unchanged');
  const released = stepIndex('Record production deployment as RELEASED');
  const reserveBlock = releaseWorkflow.slice(reserve, authorised);

  assert.ok(reserveBlock.includes('RUSTY_WORKFLOW_ACTIVATED_AT="$active_deployment_created_on"'));
  assert.ok(reserveBlock.includes('(.result.deployments | type == "array" and length > 0)'));
  assert.ok(reserveBlock.includes(".result.deployments[0]"));
  assert.doesNotMatch(reserveBlock, /sort_by\(\.created_on\)/u,
    "Cloudflare documents that the first deployment is the latest active deployment");
  assert.ok(reserveBlock.includes("[.versions[] | select(.percentage == 100)]"));
  assert.match(reserveBlock, /active_deployment_created_on=.*created_on/u);
  assert.ok(traffic < released);
  assert.doesNotMatch(releaseWorkflow, /RUSTY_WORKFLOW_ACTIVATED_AT:\s*\$\{\{\s*steps\.promote_candidate\.outputs\.promoted_at/);
  assert.equal(releaseWorkflow.includes('post-release-monitor:'), false);
  assert.doesNotMatch(releaseWorkflow, /Wait for a completed natural Workflow heartbeat and enforce post-activation Free CPU/);
});

test('current production CPU gate uses the latest deployment and rejects split traffic', () => {
  const reserve = stepIndex('Verify remaining non-D1 Cloudflare Free reserves and current-production-version CPU');
  const authorised = stepIndex('Confirm the whole exact candidate is authorised for promotion');
  const block = releaseWorkflow.slice(reserve, authorised);

  const deploymentAssignment = block.indexOf("active_deployment=");
  const deploymentQueryStart = block.indexOf("jq -cer '", deploymentAssignment);
  const deploymentQueryEnd = block.indexOf("' <<< ", deploymentQueryStart);
  assert.ok(deploymentAssignment >= 0 && deploymentQueryStart > deploymentAssignment &&
    deploymentQueryEnd > deploymentQueryStart,
  'active deployment jq selector must be present and extractable');
  const deploymentFilter = block.slice(
    deploymentQueryStart + "jq -cer '".length,
    deploymentQueryEnd
  ).trim();

  const versionAssignment = block.indexOf("active_version_id=");
  const versionQueryStart = block.indexOf("jq -er '", versionAssignment);
  const versionQueryEnd = block.indexOf("' <<< ", versionQueryStart);
  assert.ok(versionAssignment >= 0 && versionQueryStart > versionAssignment &&
    versionQueryEnd > versionQueryStart,
  'active version jq selector must be present and extractable');
  const versionFilter = block.slice(
    versionQueryStart + "jq -er '".length,
    versionQueryEnd
  ).trim();

  const latest = {
    id: 'latest-deployment',
    created_on: '2026-12-28T00:06:36.713533Z',
    versions: [{ version_id: 'latest-version', percentage: 100 }]
  };
  const older = {
    id: 'older-deployment',
    created_on: '2026-12-27T12:38:55.620648Z',
    versions: [{ version_id: 'older-version', percentage: 100 }]
  };
  const fixture = { success: true, result: { deployments: [latest, older] } };
  const evaluate = (value, filter) => spawnSync(
    'jq',
    ['-n', '-e', '--argjson', 'input', JSON.stringify(value), '$input | ' + filter],
    { encoding: 'utf8' }
  );
  const selected = evaluate(fixture, deploymentFilter);
  assert.equal(selected.status, 0, `valid latest deployment must pass: ${selected.stderr}`);
  const active = JSON.parse(selected.stdout);
  assert.equal(active.id, 'latest-deployment',
    'the first deployment must be selected rather than sorting to an older entry');
  const version = evaluate(active, versionFilter);
  assert.equal(version.status, 0, `single 100% version must pass: ${version.stderr}`);
  assert.equal(JSON.parse(version.stdout.trim()), 'latest-version');

  const splitTraffic = structuredClone(fixture);
  splitTraffic.result.deployments[0].versions = [
    { version_id: 'latest-a', percentage: 50 },
    { version_id: 'latest-b', percentage: 50 }
  ];
  const splitSelected = evaluate(splitTraffic, deploymentFilter);
  assert.equal(splitSelected.status, 0,
    'the latest deployment object can be read even when traffic is split');
  const splitVersion = evaluate(JSON.parse(splitSelected.stdout), versionFilter);
  assert.notEqual(splitVersion.status, 0,
    'split traffic on the latest deployment must fail closed, even if an older deployment is 100%');
});

test('Cloudflare GraphQL CPU analytics bypasses caches and reports safe cache metadata', async () => {
  const calls = [];
  const messages = [];
  const originalError = console.error;
  console.error = (...args) => messages.push(args.join(' '));
  try {
    await requestCloudflareJson(
      async (url, options) => {
        calls.push({ url, options });
        return {
          ok: true,
          status: 200,
          headers: {
            get(name) {
              return ({ 'cf-cache-status': 'HIT', age: '42' })[name.toLowerCase()] ?? null;
            }
          },
          json: async () => ({ data: { viewer: { accounts: [] } } })
        };
      },
      'https://api.cloudflare.com/client/v4/graphql',
      {
        method: 'POST',
        headers: {
          Authorization: 'Bearer test-secret-must-not-be-logged',
          'Content-Type': 'application/json'
        },
        body: '{}'
      },
      'targeted scheduled Worker CPU lookup'
    );
  } finally {
    console.error = originalError;
  }

  assert.equal(calls.length, 1);
  assert.equal(calls[0].options.cache, 'no-store');
  assert.equal(calls[0].options.headers['Cache-Control'], 'no-cache, no-store, max-age=0');
  assert.equal(calls[0].options.headers.Pragma, 'no-cache');
  assert.match(messages.join(' '), /response cache status: HIT; age: 42/u);
  assert.doesNotMatch(messages.join(' '), /test-secret-must-not-be-logged|Bearer/u);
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


test("current release marker confirms deployment independence from Rusty's live D1 allowance", () => {
  const currentMarker = releaseMarker.split('\n---\n', 1)[0];
  assert.match(currentMarker, /supersedes the earlier 03:01 UTC instruction to defer until the D1 daily reset/u);
  assert.match(currentMarker, /Do not wait for midnight/u);
  assert.ok(currentMarker.includes('does not gate deployment on daily rows read/written'));
  assert.match(currentMarker, /D1 row allowance remains exclusively for genuine live Moltbook work/u);
  assert.doesNotMatch(currentMarker, /DO NOT MERGE BEFORE/u);
});
