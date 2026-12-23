import { WorkflowEntrypoint } from 'cloudflare:workers';
import worker from '../index.js';
import { createRustyResearchWorkflowClass } from '../research-workflow-entrypoint.js';

// Keep the production bundle's canonical index.js entrypoint name while
// exporting the durable Workflow class from the same Worker script.
export const RustyResearchWorkflow = createRustyResearchWorkflowClass(WorkflowEntrypoint);

export default worker;
