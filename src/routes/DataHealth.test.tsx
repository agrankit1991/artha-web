/** Tests for the owner's data health page. */

import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useLocation } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { DataHealth as DataHealthReport, JobHealth } from "@/api/client";
import { renderPage, stubPlatform } from "@/test/support";

import { DataHealth } from "./DataHealth";

afterEach(() => {
  vi.unstubAllGlobals();
});

/** A whole traceback, as a provider's refusal arrives: long, and on several lines. */
const REFUSAL = [
  "ProviderError: NSE answered 403 Forbidden for /api/fiidiiTradeReact",
  "  the session cookie was refused after 3 tries",
  "  last response: <html><head><title>Access Denied</title></head></html>",
].join("\n");

/**
 * Build a job that succeeded on its latest slot, half an hour before the
 * records were read.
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
    last_summary: { bars: 5274, by_exchange: { NSE: 2400, BSE: 2874 } },
    ...overrides,
  };
}

/**
 * Five jobs as the platform orders them, read at 19:05 IST: one failing
 * (and with missed slots), one that missed slots but succeeds now, one
 * running for the first time, one that fails by design before succeeding,
 * and one with nothing to say.
 */
function report(overrides: Partial<DataHealthReport> = {}): DataHealthReport {
  return {
    as_of: "2026-11-21T19:05:00+05:30",
    days: 14,
    last_run_at: "2026-11-21T19:00:00+05:30",
    jobs: [
      job({
        job_name: "fii_dii_flows",
        state: "failing",
        last_succeeded_at: "2026-11-18T19:10:00+05:30",
        latest_status: "FAILED",
        latest_started_at: "2026-11-21T19:00:00+05:30",
        failed_attempts: 9,
        missed_slots: 2,
        last_failed_at: "2026-11-21T19:01:00+05:30",
        last_error: REFUSAL,
        last_summary: null,
      }),
      job({
        job_name: "index_constituents",
        state: "missed",
        last_succeeded_at: "2026-11-21T06:10:00+05:30",
        latest_started_at: "2026-11-21T06:05:00+05:30",
        failed_attempts: 3,
        missed_slots: 3,
        last_failed_at: "2026-11-19T06:05:00+05:30",
        last_error: "timed out after 300 s",
      }),
      job({
        job_name: "news",
        state: "running",
        last_succeeded_at: null,
        latest_status: "RUNNING",
        latest_slot: "2026-11-21T19:00",
        latest_started_at: "2026-11-21T19:04:00+05:30",
        last_summary: null,
      }),
      job({
        job_name: "bhavcopy",
        failed_attempts: 14,
        last_failed_at: "2026-11-21T18:00:00+05:30",
        last_error: "404: not published yet",
        last_summary: { rows: 2374 },
      }),
      job(),
    ],
    ...overrides,
  };
}

/** The address's query, so a test can see what the page wrote there. */
function Address(): React.JSX.Element {
  return <output data-testid="address">{useLocation().search}</output>;
}

/** The data health requests made, as the platform reads them. */
function asked(fetchMock: ReturnType<typeof stubPlatform>): string[] {
  return fetchMock.mock.calls
    .map((call) => call[0])
    .filter((path) => path.startsWith("/api/data-health"));
}

/** The table's rows without its header, once the jobs have arrived. */
async function jobRows(): Promise<HTMLElement[]> {
  const table = await screen.findByRole("table", { name: "Jobs" });
  await within(table).findByText("daily bars");
  return within(table).getAllByRole("row").slice(1);
}

/** The first cell of each row: the jobs' names, in the order drawn. */
async function namesInOrder(): Promise<(string | null | undefined)[]> {
  return (await jobRows()).map((row) => within(row).getAllByRole("cell")[0]?.textContent);
}

describe("DataHealth", () => {
  it("lists every job worst first, its name made readable and its state in words", async () => {
    stubPlatform({ "/api/data-health": { body: report() } });

    renderPage(<DataHealth />);

    const [failing, missed, running, byDesign, quiet] = await jobRows();
    expect(failing).toHaveTextContent("fii dii flows");
    expect(failing).toHaveTextContent("Failing");
    expect(missed).toHaveTextContent("index constituents");
    expect(missed).toHaveTextContent("Missed slots");
    expect(running).toHaveTextContent("news");
    expect(running).toHaveTextContent("Running");
    expect(byDesign).toHaveTextContent("bhavcopy");
    expect(byDesign).toHaveTextContent("Healthy");
    expect(quiet).toHaveTextContent("daily bars");
    expect(quiet).toHaveTextContent("Healthy");
  });

  it("says when each job last succeeded and was last tried, with the exact time in India", async () => {
    stubPlatform({ "/api/data-health": { body: report() } });

    renderPage(<DataHealth />);

    const [failing, , running, , quiet] = await jobRows();
    // Measured from when the records were read, 19:05 IST.
    expect(quiet).toHaveTextContent("30m ago");
    expect(quiet).toHaveTextContent("21 Nov 2026, 18:35 IST");
    expect(quiet).toHaveTextContent("Succeeded 35m ago");
    expect(quiet).toHaveTextContent("Slot 2026-11-21, started 21 Nov 2026, 18:30 IST");
    expect(failing).toHaveTextContent("2d ago");
    expect(failing).toHaveTextContent("Failed 5m ago");
    // A job that has never succeeded says so rather than showing a dash.
    expect(running).toHaveTextContent("Never");
    expect(running).toHaveTextContent("Running 1m ago");
    expect(running).toHaveTextContent("Slot 2026-11-21T19:00");
  });

  it("says when the worker last started a job, and when the records were read", async () => {
    stubPlatform({ "/api/data-health": { body: report() } });

    renderPage(<DataHealth />);

    const line = (await screen.findByText(/The worker last started a job/)).closest("p");
    expect(line).toHaveTextContent(
      "The worker last started a job 5m ago (21 Nov 2026, 19:00 IST).",
    );
    expect(line).toHaveTextContent("Read 21 Nov 2026, 19:05 IST.");

    // How to read it is one hover away: a daytime gap of hours is a stopped worker.
    await userEvent.hover(screen.getByRole("button", { name: /the worker's last start/ }));
    expect(await screen.findByText(/at least once an hour/)).toBeInTheDocument();
  });

  it("counts the jobs failing, with missed slots, and healthy", async () => {
    stubPlatform({ "/api/data-health": { body: report() } });

    renderPage(<DataHealth />);

    const tiles = screen.getByRole("region", { name: "Jobs by state" });
    await waitFor(() => {
      expect(tiles).toHaveTextContent("2 of 5");
    });
    // One failing, in the error colour; two with missed slots, the failing one among them.
    expect(within(tiles).getByText("1")).toHaveClass("text-destructive");
    expect(within(tiles).getByText("2")).toHaveClass("text-caution");
    expect(tiles).toHaveTextContent("in the last 14 days");
  });

  it("raises no alarm where nothing is failing or missed", async () => {
    stubPlatform({
      "/api/data-health": {
        body: report({
          jobs: [job({ failed_attempts: 14, last_error: "404: not published yet" })],
        }),
      },
    });

    renderPage(<DataHealth />);

    const tiles = screen.getByRole("region", { name: "Jobs by state" });
    await waitFor(() => {
      expect(tiles).toHaveTextContent("1 of 1");
    });
    for (const nought of within(tiles).getAllByText("0")) {
      expect(nought).not.toHaveClass("text-destructive");
      expect(nought).not.toHaveClass("text-caution");
    }
  });

  it("draws a missed slot as worth a look, and failed attempts alone as nothing", async () => {
    // One job fails by design every evening before it succeeds: fourteen
    // failed attempts and no missed slot is a healthy job.
    stubPlatform({ "/api/data-health": { body: report() } });

    renderPage(<DataHealth />);

    const [, missed, , byDesign] = await jobRows();
    // Two cells read "3" in this row: its missed slots, which come first,
    // and its failed attempts.
    const [missedSlots, failedAttempts] = within(missed as HTMLElement).getAllByText("3");
    expect(missedSlots).toHaveClass("text-caution");
    expect(failedAttempts).not.toHaveClass("text-caution");
    const attempts = within(byDesign as HTMLElement).getByText("14");
    expect(attempts).not.toHaveClass("text-caution");
    expect(attempts).not.toHaveClass("text-destructive");
    expect(within(byDesign as HTMLElement).getByText("0")).not.toHaveClass("text-caution");
  });

  it("keeps a long error to two lines in the table, with when it happened", async () => {
    stubPlatform({ "/api/data-health": { body: report() } });

    renderPage(<DataHealth />);

    const [failing, , running] = await jobRows();
    const excerpt = within(failing as HTMLElement).getByText(/ProviderError/);
    expect(excerpt).toHaveClass("line-clamp-2");
    expect(failing).toHaveTextContent("4m ago");
    // No error is a dash, not an empty cell.
    expect(
      within(running as HTMLElement)
        .getAllByRole("cell")
        .at(-1),
    ).toHaveTextContent("-");
  });

  it("opens a job's latest error in full, and says when no run left a summary", async () => {
    stubPlatform({ "/api/data-health": { body: report() } });
    renderPage(<DataHealth />);
    const [failing] = await jobRows();

    await userEvent.click(failing as HTMLElement);

    const dialog = screen.getByRole("dialog", { name: "fii dii flows" });
    expect(dialog).toHaveTextContent("Its latest attempt failed.");
    const error = within(dialog).getByRole("region", { name: "Latest error" });
    // Every line of it, as it was raised.
    expect(error.querySelector("pre")?.textContent).toBe(REFUSAL);
    expect(dialog).toHaveTextContent("No successful run has left a summary.");

    await userEvent.click(within(dialog).getByRole("button", { name: "Close" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("shows what a job's last successful run counted, nested figures included", async () => {
    stubPlatform({ "/api/data-health": { body: report() } });
    renderPage(<DataHealth />);
    const quiet = (await jobRows()).at(-1);

    await userEvent.click(quiet as HTMLElement);

    const dialog = screen.getByRole("dialog", { name: "daily bars" });
    expect(dialog).toHaveTextContent("It succeeds, and no slot in the span was missed.");
    expect(dialog).toHaveTextContent("No error to show.");
    const counted = within(dialog).getByRole("region", { name: "Last successful run" });
    expect(counted.querySelector("pre")?.textContent).toBe(
      JSON.stringify({ bars: 5274, by_exchange: { NSE: 2400, BSE: 2874 } }, null, 2),
    );
  });

  it("asks for fourteen days to begin with, and keeps a chosen span in the address", async () => {
    const fetchMock = stubPlatform({ "/api/data-health": { body: report() } });
    renderPage(
      <>
        <DataHealth />
        <Address />
      </>,
      { at: "/data-health" },
    );
    await jobRows();
    expect(screen.getByTestId("address")).toHaveTextContent("");

    await userEvent.click(screen.getByRole("button", { name: "30 days" }));

    await waitFor(() => {
      expect(asked(fetchMock)).toEqual(["/api/data-health?days=14", "/api/data-health?days=30"]);
    });
    expect(screen.getByTestId("address")).toHaveTextContent("?days=30");
    expect(screen.getByText(/over the last 30 days/)).toBeInTheDocument();

    // The default is left out of the address, so the plain page keeps its plain address.
    await userEvent.click(screen.getByRole("button", { name: "14 days" }));

    expect(screen.getByTestId("address")).toHaveTextContent("");
  });

  it("opens on the span the address names, and on fourteen days for one nobody offers", async () => {
    const offered = stubPlatform({ "/api/data-health": { body: report({ days: 90 }) } });
    const first = renderPage(<DataHealth />, { at: "/data-health?days=90" });
    await jobRows();
    expect(asked(offered)).toEqual(["/api/data-health?days=90"]);
    expect(screen.getByRole("button", { name: "90 days" })).toHaveAttribute("aria-pressed", "true");
    first.unmount();

    vi.unstubAllGlobals();
    const refused = stubPlatform({ "/api/data-health": { body: report() } });
    renderPage(<DataHealth />, { at: "/data-health?days=365" });
    await jobRows();

    expect(asked(refused)).toEqual(["/api/data-health?days=14"]);
  });

  it("sorts by any column, the platform's order being only where it starts", async () => {
    stubPlatform({ "/api/data-health": { body: report() } });
    renderPage(<DataHealth />);
    const table = await screen.findByRole("table", { name: "Jobs" });
    const sortBy = async (column: string): Promise<(string | null | undefined)[]> => {
      await userEvent.click(within(table).getByRole("button", { name: column }));
      return namesInOrder();
    };

    expect(await sortBy("Job")).toEqual([
      "bhavcopy",
      "daily bars",
      "fii dii flows",
      "index constituents",
      "news",
    ]);
    // A count sorts largest first, which is the end a reader wants.
    expect((await sortBy("Missed slots"))[0]).toBe("index constituents");
    expect((await sortBy("Failed attempts"))[0]).toBe("bhavcopy");
    // Never succeeded sorts before any time; no error before any error.
    expect((await sortBy("Last success"))[0]).toBe("news");
    expect((await sortBy("Latest attempt"))[0]).toBe("index constituents");
    expect((await sortBy("Latest error")).slice(0, 2).sort()).toEqual(["daily bars", "news"]);
    // By state: the healthiest first, then on a second click the worst.
    expect((await sortBy("State")).at(-1)).toBe("fii dii flows");
    expect((await sortBy("State"))[0]).toBe("fii dii flows");
  });

  it("says no job has run yet, and that the worker has started none", async () => {
    stubPlatform({ "/api/data-health": { body: report({ last_run_at: null, jobs: [] }) } });

    renderPage(<DataHealth />);

    expect(await screen.findByText("No job has run yet")).toBeInTheDocument();
    expect(screen.getByText("The worker has not started a job yet.")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Jobs by state" })).toHaveTextContent("0 of 0");
  });

  it("reports a failure rather than showing an empty page", async () => {
    stubPlatform({
      "/api/data-health": { status: 500, body: { detail: "the run records could not be read" } },
    });

    renderPage(<DataHealth />);

    expect(await screen.findByRole("alert")).toHaveTextContent("The run records could not be read");
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });
});
