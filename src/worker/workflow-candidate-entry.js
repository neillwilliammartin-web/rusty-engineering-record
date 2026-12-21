import { WorkflowEntrypoint } from 'cloudflare:workers';
import worker from './index.js';
import { runResearchWorkflowInstance } from './research-workflow-instance.js';

/**
 * Candidate-only Cloudflare Workflow entrypoint.
 *
 * This class is declared only by wrangler.workflow-candidate.jsonc. The live
 * production Worker entrypoint and its Cron configuration do not import it.
 */
export class RustyResearchWorkflow extends WorkflowEntrypoint {
  async run(event, step) {
    return runResearchWorkflowInstance({
      event,
      step,
      env: this.env
    });
  }
}

export default worker;
