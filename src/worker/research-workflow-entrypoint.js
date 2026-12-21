import { runResearchWorkflowInstance } from './research-workflow-instance.js';

/**
 * Build the Cloudflare Workflow class against the platform base class.
 * Injecting the base keeps the orchestration contract unit-testable in Node
 * without emulating Cloudflare's module loader.
 */
export function createRustyResearchWorkflowClass(
  WorkflowEntrypoint,
  runInstance = runResearchWorkflowInstance
) {
  if (typeof WorkflowEntrypoint !== 'function' || typeof runInstance !== 'function') {
    throw new TypeError('Cloudflare WorkflowEntrypoint base class is required');
  }

  return class RustyResearchWorkflow extends WorkflowEntrypoint {
    async run(event, step) {
      return runInstance({
        event,
        step,
        env: this.env
      });
    }
  };
}
