/**
 * Shared upper bound for completed research work-unit identities.
 *
 * The Workflow envelope carries this list between durable steps and the D1
 * research selectors consume the same list for deduplication. Both boundaries
 * must use one value so a valid envelope cannot fail during repository lookup.
 */
export const MAX_COMPLETED_RESEARCH_WORK_UNIT_KEYS = 50;
