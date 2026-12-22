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
  const preflight = stepIndex('Record whether the approved Workflow resource already exists before staging');
  const register = stepIndex('Create the approved production Workflow resource against the staged class');
  const verifyResource = stepIndex('Verify Workflow resource registration while the old Worker remains live');
  const safeGap = stepIndex('Wait for a safe gap between natural Cron heartbeats');
  const promote = stepIndex('Promote the exact staged candidate version to 100 percent');
  const verifyBundle = stepIndex('Verify the deployed Worker bundle hash exactly matches the approved artifact');
  const verifyBindings = stepIndex('Verify the live Worker bindings and production Workflow resource');
  const verifyTraffic = stepIndex('Verify the deployed candidate version receives 100 percent traffic and Cron is unchanged');

  assert.ok(capturePrevious < confirmCron);
  assert.ok(confirmCron < upload);
  assert.ok(upload < preflight);
  assert.ok(preflight < register);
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

test('failed staged release deletes only a Workflow resource newly created by that attempt', () => {
  const preflight = stepIndex('Record whether the approved Workflow resource already exists before staging');
  const register = stepIndex('Create the approved production Workflow resource against the staged class');
  const rollback = stepIndex('Restore the previous Worker version if any post-upload stage left the candidate active');
  const preflightBlock = releaseWorkflow.slice(preflight, register);
  const registrationBlock = releaseWorkflow.slice(register, rollback);
  const rollbackBlock = releaseWorkflow.slice(rollback);

  assert.match(preflightBlock, /workflows\/rusty-research-workflow/);
  assert.match(preflightBlock, /\[\[ "\$status" == "404" \]\]/);
  assert.match(preflightBlock, /workflows\.api\.error\.workflow\.not_found/);
  assert.match(preflightBlock, /preexisting=false/);
  assert.match(preflightBlock, /preexisting=true/);
  assert.match(registrationBlock, /id: workflow_registration/);
  assert.ok(registrationBlock.includes('workflow_id=$workflow_id'));
  assert.match(rollbackBlock, /WORKFLOW_PREEXISTING/);
  assert.match(rollbackBlock, /CREATED_WORKFLOW_ID/);
  assert.ok(rollbackBlock.includes('WORKFLOW_PREEXISTING: ${{ steps.workflow_preflight.outputs.preexisting }}'));
  assert.ok(rollbackBlock.includes('CREATED_WORKFLOW_ID: ${{ steps.workflow_registration.outputs.workflow_id }}'));
  assert.match(rollbackBlock, /--request DELETE/);
  assert.ok(rollbackBlock.includes('.result.id == $id'));
  assert.ok(rollbackBlock.includes('.result.instances'));
  assert.ok(rollbackBlock.includes('Preserved the Workflow resource because it has existing or unverified instances'));
  assert.ok(rollbackBlock.includes('Preserved the new Workflow resource because this release did not capture its exact resource ID'));
  assert.ok(
    rollbackBlock.indexOf('.result.instances') < rollbackBlock.indexOf('--request DELETE'),
    'cleanup must verify all Workflow instance counters before DELETE'
  );
  assert.match(rollbackBlock, /Preserved the Workflow resource that existed before this release/);
  assert.match(rollbackBlock, /Workflow preflight did not complete, so registration was never attempted/);
  assert.ok(
    rollbackBlock.indexOf('Previous Worker version restored to 100 percent; production Cron remains unchanged.') <
    rollbackBlock.indexOf('--request DELETE'),
    'cleanup must happen only after the previous Worker and Cron have been verified'
  );
});
