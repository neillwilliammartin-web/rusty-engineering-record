import { WorkflowEntrypoint } from 'cloudflare:workers';
import worker from './index.js';
import { createRustyResearchWorkflowClass } from './research-workflow-entrypoint.js';

// The controlled production entrypoint retains the normal scheduled Worker
// launcher and exposes the durable Workflow class from the same script. The
// Worker Cron starts one idempotent Workflow instance; the class runs its
// bounded steps without creating a second schedule.
export const RustyResearchWorkflow = createRustyResearchWorkflowClass(WorkflowEntrypoint);

export default worker;
