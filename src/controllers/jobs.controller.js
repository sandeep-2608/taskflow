import { getEmailJobStatus } from "../services/jobs.service.js";

// Get status of an email job
export async function getJobStatus(req, res, next) {
  try {
    const job = await getEmailJobStatus(req.params.id);
    if (!job) {
      return res
        .status(404)
        .json({ error: "Job not found", code: "JOB_NOT_FOUND", details: {} });
    }
    res.json(job);
  } catch (err) {
    next(err);
  }
}
