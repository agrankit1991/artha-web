/** Tests for data health's words and arithmetic. */

import { describe, expect, it } from "vitest";

import type { JobHealth, JobHealthState } from "@/api/client";
import {
  ATTEMPT_WORDS,
  DEFAULT_HEALTH_SPAN,
  JOB_STATE_WORDS,
  healthSpan,
  jobTitle,
  severity,
  tallyJobs,
} from "@/lib/dataHealth";

/**
 * Build a job that succeeded on its latest slot.
 *
 * @param overrides - Fields to change.
 * @returns The job.
 */
function job(overrides: Partial<JobHealth> = {}): JobHealth {
  return {
    job_name: "daily_bars",
    state: "healthy",
    last_succeeded_at: "2026-11-21T18:35:00+05:30",
    latest_status: "SUCCEEDED",
    latest_slot: "2026-11-21",
    latest_started_at: "2026-11-21T18:30:00+05:30",
    failed_attempts: 0,
    missed_slots: 0,
    last_failed_at: null,
    last_error: null,
    last_summary: null,
    ...overrides,
  };
}

describe("the span in the address", () => {
  it("is fourteen days when the address names none", () => {
    expect(DEFAULT_HEALTH_SPAN).toBe("14");
    expect(healthSpan(DEFAULT_HEALTH_SPAN)).toBe("14");
  });

  it("is the one written when it is on offer", () => {
    expect(healthSpan("7")).toBe("7");
    expect(healthSpan("90")).toBe("90");
  });

  it("falls back rather than ask the platform for a span it refuses", () => {
    // The platform takes 1 to 90, but only four spans are offered, and an
    // address typed by hand can hold anything.
    expect(healthSpan("5")).toBe("14");
    expect(healthSpan("365")).toBe("14");
    expect(healthSpan("a fortnight")).toBe("14");
  });
});

describe("a job's name", () => {
  it("loses its underscores and nothing else", () => {
    expect(jobTitle("daily_bars")).toBe("daily bars");
    // No capitals guessed: FII and DII would come out wrong.
    expect(jobTitle("fii_dii_flows")).toBe("fii dii flows");
    expect(jobTitle("news")).toBe("news");
  });
});

describe("the states", () => {
  it("rank worst first, as the platform orders the jobs", () => {
    const states: JobHealthState[] = ["healthy", "running", "failing", "missed"];

    expect([...states].sort((a, b) => severity(a) - severity(b))).toEqual([
      "failing",
      "missed",
      "running",
      "healthy",
    ]);
  });

  it("each have a name and a meaning in words", () => {
    expect(JOB_STATE_WORDS.failing.label).toBe("Failing");
    expect(JOB_STATE_WORDS.missed.meaning).toMatch(/data was not collected/);
    expect(ATTEMPT_WORDS.SUCCEEDED).toBe("Succeeded");
  });
});

describe("the page's counts", () => {
  it("counts the jobs failing, with missed slots, and healthy", () => {
    const tally = tallyJobs([
      job({ state: "failing", latest_status: "FAILED", missed_slots: 2 }),
      job({ state: "missed", missed_slots: 3 }),
      job({ state: "running", latest_status: "RUNNING" }),
      job(),
      job(),
    ]);

    // The failing job has missed slots too, and counts under both.
    expect(tally).toEqual({ failing: 1, withMissedSlots: 2, healthy: 2 });
  });

  it("does not count a failed attempt as a fault", () => {
    // One job fails by design every evening before it succeeds.
    const tally = tallyJobs([job({ failed_attempts: 14, last_error: "not published yet" })]);

    expect(tally).toEqual({ failing: 0, withMissedSlots: 0, healthy: 1 });
  });

  it("counts nothing where no job has run", () => {
    expect(tallyJobs([])).toEqual({ failing: 0, withMissedSlots: 0, healthy: 0 });
  });
});
