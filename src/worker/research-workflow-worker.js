import { WorkflowEntrypoint } from 'cloudflare:workers';
import worker from './index.js';
import { createRustyResearchWorkflowClass } from './research-workflow-entrypoint.js';

// This alternate module is used only by the isolated Workflow build. The
// production Worker entrypoint remains index.js until a separately approved
// release changes its configuration and scheduler hand-off.
export const RustyResearchWorkflow = createRustyResearchWorkflowClass(WorkflowEntrypoint);

export default worker;
