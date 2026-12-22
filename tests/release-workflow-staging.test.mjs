// Guard the documented Cloudflare Workflow creation order and the legacy-safe staged release.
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
const stagingConfig = JSON.parse(readFileSync(
  new URL('../wrangler.production-stage.jsonc', import.meta.url),
  'utf8'
));

function stepIndex(name) {
  const index = releaseWorkflow.indexOf(`- name: ${name}`);
  assert.notEqual(index, -1, `Missing release step: ${name}`);
  return index;
}

test('deploys the WorkflowEntrypoint class before creating its Cloudflare Workflow resource', () => {
  const capturePrevious = stepIndex('Capture the currently active 100 percent Worker version for rollback');
  const confirmCron = stepIndex('Confirm the existing production Cron schedule before staging');
  const preflight = stepIndex('Record whether the approved Workflow resource already exists before staging');
  const uploadStage = stepIndex('Upload the exact validated candidate as a legacy-safe staging Worker version');
  const waitStage = stepIndex('Wait for a safe gap before activating the legacy-safe staging Worker');
  const promoteStage = stepIndex('Promote the exact legacy-safe staging version to 100 percent');
  const verifyStage = stepIndex('Verify the staging Worker is live with legacy Cron fallback and no Workflow binding');
  const register = stepIndex('Create the approved production Workflow resource after deploying its class');
  const verifyResource = stepIndex('Verify Workflow resource registration while the legacy-safe Worker remains live');
  const uploadFinal = stepIndex('Upload the exact validated candidate as an undeployed Workflow-enabled Worker version');
  const waitFinal = stepIndex('Wait for a safe gap before enabling the Workflow launcher');
  const promoteFinal = stepIndex('Promote the exact Workflow-enabled candidate version to 100 percent');
  const verifyBundle = stepIndex('Verify the deployed Worker bundle hash exactly matches the approved artifact');
  const verifyBindings = stepIndex('Verify the live Worker bindings and production Workflow resource');
  const verifyTraffic = stepIndex('Verify the deployed candidate version receives 100 percent traffic and Cron is unchanged');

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
});

test('the first deployed version is legacy-safe and contains the class without enabling Workflow calls', () => {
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

  const verifyStart = stepIndex('Verify the staging Worker is live with legacy Cron fallback and no Workflow binding');
  const registerStart = stepIndex('Create the approved production Workflow resource after deploying its class');
  const stageVerification = releaseWorkflow.slice(verifyStart, registerStart);
  assert.match(stageVerification, /RUSTY_WORKFLOW_REQUIRED/);
  assert.match(stageVerification, /\.text == "false"/);
  assert.match(stageVerification, /select\(\.type == "workflow" and \.name == "RUSTY_RESEARCH_WORKFLOW"\)\] \| length == 0/);
  assert.match(stageVerification, /15,45 \\* \\* \\* \\*/);
});

test('Workflow API registration happens only after the staging version is deployed', () => {
  const promoteStage = stepIndex('Promote the exact legacy-safe staging version to 100 percent');
  const register = stepIndex('Create the approved production Workflow resource after deploying its class');
  const uploadFinal = stepIndex('Upload the exact validated candidate as an undeployed Workflow-enabled Worker version');
  const registration = releaseWorkflow.slice(register, uploadFinal);

  assert.ok(promoteStage < register);
  assert.match(registration, /--request PUT/);
  assert.match(registration, /workflows\\/rusty-research-workflow/);
  assert.match(registration, /RustyResearchWorkflow/);
  assert.match(registration, /WORKFLOW_PREEXISTING/);
  assert.match(registration, /Reusing the already registered Rusty Workflow resource without updating it/);
});

test('final Workflow-enabled promotion uploads and deploys the exact candidate after resource verification', () => {
  const verifyResource = stepIndex('Verify Workflow resource registration while the legacy-safe Worker remains live');
  const uploadFinal = stepIndex('Upload the exact validated candidate as an undeployed Workflow-enabled Worker version');
  const promoteFinal = stepIndex('Promote the exact Workflow-enabled candidate version to 100 percent');
  const finalBlock = releaseWorkflow.slice(uploadFinal, stepIndex('Verify the deployed Worker bundle hash exactly matches the approved artifact'));

  assert.ok(verifyResource < uploadFinal);
  assert.match(finalBlock, /wrangler versions upload/);
  assert.match(finalBlock, /wrangler\.production-live\.jsonc/);
  assert.match(finalBlock, /wrangler versions deploy/);
  assert.match(releaseWorkflow.slice(promoteFinal), /CANDIDATE_VERSION_ID/);
  assert.doesNotMatch(finalBlock, /wrangler triggers deploy/);
});

test('failed release restores the exact previous Worker whether staging or final candidate is active', () => {
  const rollback = stepIndex('Restore the previous Worker version if any post-upload stage left the candidate active');
  const rollbackBlock = releaseWorkflow.slice(rollback);

  assert.ok(releaseWorkflow.includes(
    "if: ${{ always() && (failure() || cancelled()) && steps.stage_version.outcome == 'success' }}"
  ));
  assert.match(rollbackBlock, /STAGE_VERSION_ID/);
  assert.match(rollbackBlock, /CANDIDATE_VERSION_ID/);
  assert.match(rollbackBlock, /active_stage/);
  assert.match(rollbackBlock, /active_candidate/);
  assert.match(rollbackBlock, /wrangler rollback "\$PREVIOUS_VERSION_ID"/);
  assert.doesNotMatch(rollbackBlock, /wrangler versions rollback/);
  assert.match(rollbackBlock, /Previous Worker version restored to 100 percent/);
  assert.match(rollbackBlock, /15,45 \\* \\* \\* \\*/);
});

test('failed staged release deletes only a newly created, empty Workflow after Worker rollback', () => {
  const preflight = stepIndex('Record whether the approved Workflow resource already exists before staging');
  const register = stepIndex('Create the approved production Workflow resource after deploying its class');
  const rollback = stepIndex('Restore the previous Worker version if any post-upload stage left the candidate active');
  const preflightBlock = releaseWorkflow.slice(preflight, stepIndex('Upload the exact validated candidate as a legacy-safe staging Worker version'));
  const registrationBlock = releaseWorkflow.slice(register, stepIndex('Verify Workflow resource registration while the legacy-safe Worker remains live'));
  const rollbackBlock = releaseWorkflow.slice(rollback);

  assert.match(preflightBlock, /workflows\\/rusty-research-workflow/);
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
