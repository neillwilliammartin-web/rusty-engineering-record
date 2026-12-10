function sortWorkByPriority(jobs) {
  if (!Array.isArray(jobs)) throw new TypeError("jobs must be an array");
  return jobs.map((job, index) => {
    if (!job || !Number.isInteger(job.priority) || job.priority < 1 || job.priority > 7) {
      throw new TypeError("job priority must be from 1 to 7");
    }
    return { job, index };
  }).sort((a, b) => a.job.priority - b.job.priority || a.index - b.index).map(({ job }) => job);
}
__name(sortWorkByPriority, "sortWorkByPriority");