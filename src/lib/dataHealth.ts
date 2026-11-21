/**
 * Data health's words and arithmetic.
 *
 * The owner asked for a page showing how every scheduled job has fared
 * (2026-11-21), after three data faults each ran for weeks unseen although
 * the worker's run records showed them. The records and the judgement of
 * each job are the platform's (`/api/data-health`); this module holds what
 * the page says about them: the spans on offer, what each state is called
 * and means, a job's name as a reader says it, and the page's counts.
 */

import type { AttemptStatus, JobHealth, JobHealthState } from "@/api/client";

/** The spans on offer, as the days the platform is asked to judge. */
export const HEALTH_SPANS = [
  { key: "7", label: "7 days" },
  { key: "14", label: "14 days" },
  { key: "30", label: "30 days" },
  { key: "90", label: "90 days" },
] as const;

/** One of the spans on offer. */
export type HealthSpan = (typeof HEALTH_SPANS)[number]["key"];

/** The span a plain address shows; the platform's own default too. */
export const DEFAULT_HEALTH_SPAN: HealthSpan = "14";

/**
 * Read a span out of the address.
 *
 * @param written - What the address's `days` holds.
 * @returns That span when it is one on offer, else the default: an address
 *   typed by hand must not ask the platform for a span it refuses.
 */
export function healthSpan(written: string): HealthSpan {
  return HEALTH_SPANS.find((span) => span.key === written)?.key ?? DEFAULT_HEALTH_SPAN;
}

/**
 * What each state is called and means, keyed by state so none can be
 * missing. A failed attempt is in none of them on purpose: a slot is
 * retried, so only a job whose latest attempt failed is failing.
 */
export const JOB_STATE_WORDS: Record<JobHealthState, { label: string; meaning: string }> = {
  failing: { label: "Failing", meaning: "Its latest attempt failed." },
  missed: {
    label: "Missed slots",
    meaning:
      "It succeeds now, but a slot in the span ended with no success, so that data was not collected.",
  },
  running: { label: "Running", meaning: "An attempt is under way." },
  healthy: { label: "Healthy", meaning: "It succeeds, and no slot in the span was missed." },
};

/** The states as the platform ranks them, worst first. */
const WORST_FIRST: readonly JobHealthState[] = ["failing", "missed", "running", "healthy"];

/**
 * Where a state stands among the others, for sorting a column by it.
 *
 * @param state - The state.
 * @returns Nought for the worst, rising as the states improve.
 */
export function severity(state: JobHealthState): number {
  return WORST_FIRST.indexOf(state);
}

/** How the latest attempt ended, in a word. */
export const ATTEMPT_WORDS: Record<AttemptStatus, string> = {
  RUNNING: "Running",
  SUCCEEDED: "Succeeded",
  FAILED: "Failed",
};

/**
 * Write a job's name as a reader says it.
 *
 * Only the underscores go: the names carry abbreviations (`fii_dii_flows`),
 * and a guess at their capitals would be wrong as often as right.
 *
 * @param jobName - The worker's name for the job, such as `daily_bars`.
 * @returns The name with spaces between its words, such as `daily bars`.
 */
export function jobTitle(jobName: string): string {
  return jobName.replaceAll("_", " ");
}

/** How many jobs are in each condition the page counts. */
export interface JobTally {
  /** Jobs whose latest attempt failed. */
  failing: number;
  /** Jobs with a slot that ended with no success, whatever their state now. */
  withMissedSlots: number;
  /** Jobs that succeed with no slot missed. */
  healthy: number;
}

/**
 * Count the jobs failing, with missed slots, and healthy.
 *
 * The three need not add up to every job: a failing job may also have
 * missed slots and is then counted under both, and a job that is running
 * with nothing missed is in none.
 *
 * @param jobs - Every job, as the platform judged it.
 * @returns The three counts.
 */
export function tallyJobs(jobs: readonly JobHealth[]): JobTally {
  return {
    failing: jobs.filter((job) => job.state === "failing").length,
    withMissedSlots: jobs.filter((job) => job.missed_slots > 0).length,
    healthy: jobs.filter((job) => job.state === "healthy").length,
  };
}
