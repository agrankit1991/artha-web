/**
 * How every scheduled job has fared, for the owner alone.
 *
 * Three data faults each ran for weeks unseen although the worker's run
 * records showed them (2026-11-21); this page is those records, read. When
 * the worker last started anything, how many jobs are failing or left a
 * slot's data uncollected, and every job in one table, worst first as the
 * platform ranks them.
 *
 * A failed attempt alone is not a fault: a slot is retried, and one job
 * fails by design every evening before it succeeds. So a count of failed
 * attempts is drawn plainly, and only a failing job and a missed slot are
 * drawn as needing a look.
 */

import { useCallback, useMemo, useState } from "react";

import type { DataHealth as DataHealthReport, JobHealth } from "@/api/client";
import { fetchDataHealth } from "@/api/client";
import { Chooser } from "@/components/Chooser";
import { type Column, DataTable } from "@/components/DataTable";
import { Dialog } from "@/components/Dialog";
import { Failed } from "@/components/Failed";
import { Hint } from "@/components/Hint";
import { JobState } from "@/components/JobState";
import { PageHeader } from "@/components/PageHeader";
import { StatGrid, StatTile } from "@/components/StatTile";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useResource } from "@/hooks/useResource";
import { useSearchParam } from "@/hooks/useSearchParam";
import {
  ATTEMPT_WORDS,
  DEFAULT_HEALTH_SPAN,
  HEALTH_SPANS,
  JOB_STATE_WORDS,
  healthSpan,
  jobTitle,
  severity,
  tallyJobs,
} from "@/lib/dataHealth";
import { ABSENT, formatCount, formatMomentInIndia, formatSince } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * Render the data health page.
 *
 * The span is the address's `days`, left out at its default of fourteen.
 *
 * @returns The page.
 */
export function DataHealth(): React.JSX.Element {
  const [written, setSpan] = useSearchParam("days", DEFAULT_HEALTH_SPAN);
  const span = healthSpan(written);
  const load = useCallback(() => fetchDataHealth(Number(span)), [span]);
  const health = useResource(load);
  const [opened, setOpened] = useState<JobHealth | null>(null);
  const report = health.data;
  const jobs = report?.jobs ?? [];
  const tally = tallyJobs(jobs);
  // Placeholders only before the first answer: a new span asks again, and the
  // rows on screen stay until the new ones arrive rather than blinking out.
  const waiting = health.loading && report === null;
  // Every "ago" is measured from when the platform read the records, not from
  // this machine's clock, so each agrees with the "Read" time beside it
  // however long the page has stood open. Before the first answer nothing is
  // drawn that reads it.
  const readAt = useMemo(() => new Date(report?.as_of ?? Date.now()), [report]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Data health"
        description="How every scheduled job that collects the data has fared. Only you can see this page."
        actions={<Chooser options={HEALTH_SPANS} chosen={span} onChange={setSpan} label="Span" />}
      />

      {health.error !== null ? (
        <Failed message={health.error} />
      ) : (
        <>
          {report !== null && <WorkerLine report={report} readAt={readAt} />}

          <section aria-label="Jobs by state">
            <StatGrid className="lg:grid-cols-3">
              <StatTile
                label="Failing"
                value={formatCount(tally.failing)}
                tone={tally.failing > 0 ? "error" : "neutral"}
                loading={waiting}
                hint="Jobs whose latest attempt failed."
              />
              <StatTile
                label="With missed slots"
                value={formatCount(tally.withMissedSlots)}
                tone={tally.withMissedSlots > 0 ? "warn" : "neutral"}
                loading={waiting}
                hint={`Jobs with a slot in the last ${span} days that ended with no success: data not collected.`}
              />
              <StatTile
                label="Healthy"
                value={`${formatCount(tally.healthy)} of ${formatCount(jobs.length)}`}
                loading={waiting}
                hint="Jobs that succeed, with no slot missed."
              />
            </StatGrid>
          </section>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Jobs</CardTitle>
              <CardDescription>
                Every scheduled job over the last {span} days, worst first. A failed attempt alone
                is not a fault: a slot is tried again, and one job fails by design every evening
                before it succeeds. A missed slot is one that ended with no success. Choose a job to
                read its latest error in full and what its last successful run counted.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <JobsTable jobs={jobs} loading={waiting} readAt={readAt} onOpen={setOpened} />
            </CardContent>
          </Card>
        </>
      )}

      {opened !== null && (
        <JobDialog
          job={opened}
          onClose={() => {
            setOpened(null);
          }}
        />
      )}
    </div>
  );
}

/** When the worker last started any job, and when the records were read. */
function WorkerLine({
  report,
  readAt,
}: {
  report: DataHealthReport;
  /** The moment the records were read, which "ago" is measured from. */
  readAt: Date;
}): React.JSX.Element {
  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
      <span>
        {report.last_run_at === null ? (
          "The worker has not started a job yet."
        ) : (
          <>
            The worker last started a job{" "}
            <span className="font-medium text-foreground">
              {formatSince(report.last_run_at, readAt)}
            </span>{" "}
            ({formatMomentInIndia(report.last_run_at)}).
          </>
        )}{" "}
        {/* Inside the sentence it explains: on a narrow screen the mark
            wrapped onto the next line, beside the time the records were read. */}
        <Hint
          className="align-middle"
          term="the worker's last start"
          text="Between 08:00 and 23:00 IST the worker starts a job at least once an hour, so a daytime time here that is hours old means the worker has stopped."
        />
      </span>
      <span>Read {formatMomentInIndia(report.as_of)}.</span>
    </p>
  );
}

/** Every job in the one table; choosing a row opens that job's error and summary. */
function JobsTable({
  jobs,
  loading,
  readAt,
  onOpen,
}: {
  jobs: JobHealth[];
  loading: boolean;
  /** The moment the records were read, which "ago" is measured from. */
  readAt: Date;
  onOpen: (job: JobHealth) => void;
}): React.JSX.Element {
  const columns = useMemo<Column<JobHealth>[]>(
    () => [
      {
        id: "job",
        header: "Job",
        accessorFn: (row) => jobTitle(row.job_name),
        cell: ({ row }) => <span className="font-medium">{jobTitle(row.original.job_name)}</span>,
      },
      {
        id: "state",
        header: "State",
        accessorFn: (row) => severity(row.state),
        cell: ({ row }) => <JobState state={row.original.state} />,
      },
      {
        id: "last_succeeded_at",
        header: "Last success",
        accessorFn: (row) => row.last_succeeded_at ?? "",
        cell: ({ row }) => <When moment={row.original.last_succeeded_at} readAt={readAt} />,
      },
      {
        id: "latest_started_at",
        header: "Latest attempt",
        accessorFn: (row) => row.latest_started_at,
        cell: ({ row }) => (
          <span className="flex flex-col">
            <span>
              {ATTEMPT_WORDS[row.original.latest_status]}{" "}
              {formatSince(row.original.latest_started_at, readAt)}
            </span>
            <span className="text-xs text-muted-foreground">
              Slot <span className="font-mono">{row.original.latest_slot}</span>, started{" "}
              {formatMomentInIndia(row.original.latest_started_at)}
            </span>
          </span>
        ),
      },
      // Missed slots ahead of failed attempts: it is the figure that says
      // data was not collected, and on a narrow screen the last columns
      // are the ones scrolled out of view.
      {
        id: "missed_slots",
        header: "Missed slots",
        accessorFn: (row) => row.missed_slots,
        cell: ({ row }) => (
          <span className={cn(row.original.missed_slots > 0 && "font-medium text-caution")}>
            {formatCount(row.original.missed_slots)}
          </span>
        ),
        meta: {
          align: "right",
          hint: "Slots in the span that ended with no success, so their data was not collected. Any at all is a fault.",
        },
      },
      {
        id: "failed_attempts",
        header: "Failed attempts",
        accessorFn: (row) => row.failed_attempts,
        // Plain on purpose: a slot is retried, so a count here is not a fault.
        cell: ({ row }) => formatCount(row.original.failed_attempts),
        meta: {
          align: "right",
          hint: "Attempts that failed in the span. Not a fault on its own: a slot is tried again, and one job fails by design every evening before it succeeds.",
        },
      },
      {
        id: "last_error",
        header: "Latest error",
        accessorFn: (row) => row.last_error ?? "",
        cell: ({ row }) =>
          row.original.last_error === null ? (
            ABSENT
          ) : (
            // Two lines at a fixed width, wrapped: an error can be a whole
            // traceback, and one long line would push every column off the
            // screen. The job's dialog has it in full.
            <span className="flex w-72 flex-col whitespace-normal">
              <span className="line-clamp-2 break-words text-xs">{row.original.last_error}</span>
              <span className="text-xs text-muted-foreground">
                {formatSince(row.original.last_failed_at, readAt)}
              </span>
            </span>
          ),
      },
    ],
    [readAt],
  );
  return (
    <DataTable
      columns={columns}
      rows={jobs}
      loading={loading}
      onSelect={onOpen}
      empty="No job has run yet"
      label="Jobs"
    />
  );
}

/**
 * A moment as how long before the records were read, with the exact time in
 * India beneath it; "Never" where there is none.
 */
function When({ moment, readAt }: { moment: string | null; readAt: Date }): React.JSX.Element {
  if (moment === null) {
    return <span className="text-muted-foreground">Never</span>;
  }
  return (
    <span className="flex flex-col">
      <time dateTime={moment}>{formatSince(moment, readAt)}</time>
      <span className="text-xs text-muted-foreground">{formatMomentInIndia(moment)}</span>
    </span>
  );
}

/**
 * One job's latest error in full and what its last successful run counted,
 * over the page, so neither has to fit a table cell.
 */
function JobDialog({ job, onClose }: { job: JobHealth; onClose: () => void }): React.JSX.Element {
  return (
    <Dialog
      open
      onClose={onClose}
      title={jobTitle(job.job_name)}
      description={JOB_STATE_WORDS[job.state].meaning}
      className="max-w-2xl"
    >
      <section className="space-y-1.5" aria-label="Latest error">
        <h3 className="text-sm font-medium">Latest error</h3>
        {job.last_error === null ? (
          <p className="text-sm text-muted-foreground">No error to show.</p>
        ) : (
          <pre
            // Focusable so a long error can be scrolled from the keyboard.
            tabIndex={0}
            className="max-h-56 overflow-auto whitespace-pre-wrap break-words rounded bg-muted p-2 text-xs"
          >
            {job.last_error}
          </pre>
        )}
      </section>
      <section className="space-y-1.5" aria-label="Last successful run">
        <h3 className="text-sm font-medium">What its last successful run counted</h3>
        {job.last_summary === null ? (
          <p className="text-sm text-muted-foreground">No successful run has left a summary.</p>
        ) : (
          <pre tabIndex={0} className="max-h-72 overflow-auto rounded bg-muted p-2 text-xs">
            {JSON.stringify(job.last_summary, null, 2)}
          </pre>
        )}
      </section>
    </Dialog>
  );
}
