// Guard the staged deployment order: Wrangler's one-step deploy promotes before Workflow registration.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const releaseWorkflow = readFileSync(
  new URL('../.github/workflows/deploy-live-release.yml', import.meta.url),
  'utf8'
);
const productionConfig = JSON.parse(readFileSync(
  new URL('../wrangler.production-live.jsonc', import.meta.url),
  'utf8'
));

function stepIndex(name) {
  const index = releaseWorkflow.indexOf(`- name: ${name}`);
  assert.notEqual(index, -1, `Missing release step: ${name}`);
  return index;
}

test('registers the production Workflow while the previous Worker version is still live', () => {
  const capturePrevious = stepIndex('Capture the currently active 100 percent Worker version for rollback');
  const confirmCron = stepIndex('Confirm the existing production Cron schedule before staging');
  const upload = stepIndex('Upload the exact validated candidate as an undeployed Worker version');
  const register = stepIndex('Create the approved production Workflow resource against the staged class');
  const verifyResource = stepIndex('Verify Workflow resource registration while the old Worker remains live');
  const safeGap = stepIndex('Wait for a safe gap between natural Cron heartbeats');
  const promote = stepIndex('Promote the exact staged candidate version to 100 percent');
  const verifyBundle = stepIndex('Verify the deployed Worker bundle hash exactly matches the approved artifact');
  const verifyBindings = stepIndex('Verify the live Worker bindings and production Workflow resource');
  const verifyTraffic = stepIndex('Verify the deployed candidate version receives 100 percent traffic and Cron is unchanged');

  assert.ok(capturePrevious < confirmCron);
  assert.ok(confirmCron < upload);
  assert.ok(upload < register);
  assert.ok(register < verifyResource);
  assert.ok(verifyResource < safeGap);
  assert.ok(safeGap < promote);
  assert.ok(promote < verifyBundle);
  assert.ok(verifyBundle < verifyBindings);
  assert.ok(verifyBindings < verifyTraffic);
});

test('production promotion uploads an undeployed version and uses the stable Workflow API before promotion', () => {
  const start = stepIndex('Capture the currently active 100 percent Worker version for rollback');
  const end = stepIndex('Restore the previous Worker version if any post-upload stage left the candidate active');
  const releaseBlock = releaseWorkflow.slice(start, end);

  assert.match(releaseBlock, /wrangler versions upload/);
  assert.match(releaseBlock, /--request PUT/);
  assert.match(releaseBlock, /workflows\/rusty-research-workflow/);
  assert.match(releaseBlock, /wrangler versions deploy/);
  assert.doesNotMatch(releaseBlock, /wrangler triggers deploy/);
  assert.doesNotMatch(
    releaseBlock,
    /wrangler deploy\s+["']?\$RUNNER_TEMP\/rusty-deploy\/index\.js["']?\s+--no-bundle\s+--config/
  );
});

test('failed post-upload release stages restore the previous version if the candidate received traffic', () => {
  assert.ok(releaseWorkflow.includes(
    "if: ${{ always() && (failure() || cancelled()) && steps.candidate_version.outcome == 'success' }}"
  ));
  assert.match(releaseWorkflow, /wrangler rollback "\$PREVIOUS_VERSION_ID"/);
  assert.doesNotMatch(releaseWorkflow, /wrangler versions rollback/);
  assert.doesNotMatch(releaseWorkflow, /wrangler rollback "\$PREVIOUS_VERSION_ID"[\\s\\S]{0,160}--yes/);
  assert.match(releaseWorkflow, /--message "Automatic rollback after failed Rusty release verification"/);
  assert.match(releaseWorkflow, /active_candidate/);
  assert.match(releaseWorkflow, /Previous Worker version restored to 100 percent/);
});

test('rollback deletes only the exact newly-created empty Workflow resource after restoring the old Worker', () => {
  const preflight = stepIndex('Record whether the approved Workflow resource already exists before staging');
  const registration = stepIndex('Create the approved production Workflow resource against the staged class');
  const rollback = stepIndex('Restore the previous Worker version if any post-upload stage left the candidate active');
  const block = releaseWorkflow.slice(rollback);
  assert.ok(preflight < registration);
  assert.match(releaseWorkflow.slice(preflight, registration), /preexisting=false/);
  assert.match(releaseWorkflow.slice(registration, rollback), /workflow_id=/);
  assert.match(releaseWorkflow.slice(registration, rollback), /echo "workflow_id=/);
  assert.match(block, /WORKFLOW_PREEXISTING/);
  assert.match(block, /CREATED_WORKFLOW_ID/);
  assert.ok(block.includes('WORKFLOW_PREEXISTING: ${{ steps.workflow_preflight.outputs.preexisting }}'));
  assert.ok(block.includes('CREATED_WORKFLOW_ID: ${{ steps.workflow_registration.outputs.workflow_id }}'));
  assert.match(block, /result\.id == \$id/);
  assert.match(block, /instances\.queued/);
  assert.match(block, /instances\.complete/);
  assert.match(block, /instances\.terminated/);
  assert.match(block, /all\(\. == 0\)/);
  assert.match(block, /--request DELETE/);
  assert.match(block, /Preserved the Workflow resource because it has existing or unverified instances/);
  assert.ok(block.indexOf('Previous Worker version restored to 100 percent') <
    block.indexOf('--request DELETE'));
});

test('the staged Workflow API registration matches the production binding and fail-closed config', () => {
  const workflow = productionConfig.workflows.find(item => item.name === 'rusty-research-workflow');
  assert.ok(workflow);
  assert.equal(workflow.binding, 'RUSTY_RESEARCH_WORKFLOW');
  assert.equal(workflow.class_name, 'RustyResearchWorkflow');
  assert.equal(productionConfig.name, 'rusty-moltbook-live');
  assert.equal(productionConfig.vars.RUSTY_WORKFLOW_REQUIRED, 'true');
  assert.equal(productionConfig.triggers.crons[0], '15,45 * * * *');

  const registerStart = stepIndex('Create the approved production Workflow resource against the staged class');
  const verifyStart = stepIndex('Verify Workflow resource registration while the old Worker remains live');
  const registration = releaseWorkflow.slice(registerStart, verifyStart);
  assert.ok(registration.includes(`"script_name":"${productionConfig.name}"`));
  assert.ok(registration.includes(`"class_name":"${workflow.class_name}"`));
});

test('release waits for a completed natural Workflow heartbeat and verifies post-activation Free CPU', () => {
  const verified = stepIndex('Verify the deployed candidate version receives 100 percent traffic and Cron is unchanged');
  const postActivation = stepIndex('Wait for a completed natural Workflow heartbeat and enforce post-activation Free CPU');
  const rollback = stepIndex('Restore the previous Worker version if any post-upload stage left the candidate active');
  const block = releaseWorkflow.slice(postActivation, rollback);

  assert.ok(verified < postActivation);
  assert.ok(postActivation < rollback);
  assert.match(releaseWorkflow, /timeout-minutes: 120/);
  assert.match(releaseWorkflow, /promoted_at=/);
  assert.match(block, /PROMOTED_AT/);
  assert.ok(block.includes('RUSTY_WORKFLOW_ACTIVATED_AT: ${{ steps.promote_candidate.outputs.promoted_at }}'));
  assert.match(block, /max_wait_seconds=3600/);
  assert.match(block, /trigger_source == "binding"/);
  assert.match(block, /status != "complete"/);
  assert.ok(block.includes('15|16|45|46'));
  assert.match(block, /metrics_ready_at/);
  assert.ok(block.includes('d1/insights/databases'));
  assert.ok(block.includes('verify-rusty-d1-free-reserve.mjs'));
  assert.match(block, /no heartbeat or public action is triggered/);
  assert.ok(!block.includes('wrangler workflows trigger'));
});

test('Workflow registration is checked before promotion while Cron and old traffic remain unchanged', () => {
  const start = stepIndex('Verify Workflow resource registration while the old Worker remains live');
  const end = stepIndex('Wait for a safe gap between natural Cron heartbeats');
  const prePromotion = releaseWorkflow.slice(start, end);

  assert.match(prePromotion, /rusty-research-workflow/);
  assert.match(prePromotion, /RustyResearchWorkflow/);
  assert.match(prePromotion, /PREVIOUS_VERSION_ID/);
  assert.match(prePromotion, /15,45 \* \* \* \*/);
  assert.match(releaseWorkflow, /quiet_seconds=600/);
  assert.match(releaseWorkflow, /max_wait_seconds=1800/);
});
