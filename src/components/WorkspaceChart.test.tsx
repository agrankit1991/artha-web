/** Tests for the chart in the watchlist's Chart view, and comparing on it. */

import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { WorkspaceChart } from "./WorkspaceChart";
import { chartCalls, seriesKinds } from "@/test/chartStub";
import { chartPoints, renderPage, stubPlatform } from "@/test/support";

vi.mock("lightweight-charts", async () => (await import("@/test/chartStub")).chartModule());

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
  window.localStorage.clear();
});

const NIFTY = {
  kind: "index",
  key: "NSE_INDEX|Nifty 50",
  label: "NIFTY 50",
  detail: "Nifty 50",
  exchanges: [],
  category: null,
  close: null,
  change_percent: null,
};

function stub(): ReturnType<typeof stubPlatform> {
  return stubPlatform({
    "/api/figures": { body: { points: chartPoints(10) } },
    "/api/price-bands": { status: 404 },
    "/api/search": { body: [NIFTY] },
    "/api/companies": {
      body: [
        {
          kind: "BONUS",
          label: "Bonus 1:1",
          ex_date: "2026-09-05",
          record_date: null,
          announced_on: null,
          amount: null,
          ratio: "1:1",
        },
      ],
    },
  });
}

/** The requests made, decoded. */
function asked(fetched: ReturnType<typeof stubPlatform>): string[] {
  // URLSearchParams writes a space as "+".
  return fetched.mock.calls.map(([path]) => decodeURIComponent(path).replaceAll("+", " "));
}

describe("WorkspaceChart", () => {
  it("charts the instrument it is given, linking to its page", async () => {
    const fetched = stub();
    renderPage(<WorkspaceChart instrumentKey="NSE_EQ|INE002A01018" symbol="RELIANCE" />);

    expect(await screen.findByRole("link", { name: "RELIANCE" })).toHaveAttribute(
      "href",
      "/company/RELIANCE",
    );
    await waitFor(() => {
      expect(
        asked(fetched).some((path) => path.startsWith("/api/figures?key=NSE_EQ|INE002A01018")),
      ).toBe(true);
    });
  });

  it("leads out to the instrument's chart on TradingView, beside Save image", async () => {
    const fetched = stubPlatform({
      "/api/figures": { body: { points: chartPoints(10) } },
      "/api/price-bands": { status: 404 },
      "/api/external-symbols": {
        body: [{ instrument_key: "NSE_EQ|INE002A01018", symbol: "NSE:RELIANCE", derived: false }],
      },
    });
    renderPage(<WorkspaceChart instrumentKey="NSE_EQ|INE002A01018" symbol="RELIANCE" />);

    const link = await screen.findByRole("link", { name: "RELIANCE on TradingView" });
    expect(link).toHaveAttribute(
      "href",
      "https://www.tradingview.com/chart/?symbol=NSE%3ARELIANCE",
    );
    expect(link).toHaveTextContent("TradingView");
    expect(link.parentElement).toContainElement(screen.getByRole("button", { name: "Save image" }));
    expect(asked(fetched)).toContain(
      "/api/external-symbols?provider=tradingview&keys=NSE_EQ|INE002A01018",
    );
  });

  it("offers no way to TradingView for an instrument it has no symbol for", async () => {
    stub();
    renderPage(<WorkspaceChart instrumentKey="NSE_EQ|INE002A01018" symbol="RELIANCE" />);
    await screen.findByRole("button", { name: "Save image" });

    expect(screen.queryByRole("link", { name: /TradingView/ })).toBeNull();
  });

  it("links an index to its own page", () => {
    stub();
    renderPage(<WorkspaceChart instrumentKey="NSE_INDEX|Nifty Bank" symbol="Nifty Bank" />);
    expect(screen.getByRole("link", { name: "Nifty Bank" })).toHaveAttribute(
      "href",
      "/index/nifty-bank",
    );
  });

  it("lays another instrument over the price, and takes it off again", async () => {
    const fetched = stub();
    renderPage(<WorkspaceChart instrumentKey="NSE_EQ|INE002A01018" symbol="RELIANCE" />);

    await userEvent.type(screen.getByRole("combobox", { name: "Compare with" }), "nif");
    await userEvent.click(await screen.findByRole("option", { name: /NIFTY 50/ }));

    expect(await screen.findByText("Read in per cent from the first session shown.")).toBeVisible();
    await waitFor(() => {
      expect(asked(fetched).some((path) => path.includes("key=NSE_INDEX|Nifty 50"))).toBe(true);
    });
    await waitFor(() => {
      // The price, its averages and what traded, then the comparison's line.
      expect(seriesKinds().filter((kind) => kind === "line").length).toBeGreaterThanOrEqual(1);
    });

    await userEvent.click(screen.getByRole("button", { name: "Stop comparing with NIFTY 50" }));
    expect(screen.queryByText("Read in per cent from the first session shown.")).toBeNull();
  });

  it("shows why the chart could not be read", async () => {
    stubPlatform({
      "/api/figures": { status: 500, body: { detail: "figures unavailable" } },
      "/api/price-bands": { status: 404 },
    });
    renderPage(<WorkspaceChart instrumentKey="NSE_EQ|X" symbol="X" />);
    expect(await screen.findByText(/figures unavailable/i)).toBeVisible();
  });
});

describe("WorkspaceChart, a sector's line", () => {
  function stubLine(): ReturnType<typeof stubPlatform> {
    return stubPlatform({ "/api/sectors/bars": { body: { points: chartPoints(10) } } });
  }

  it("charts a sector from its line, with how the line is built and the way to its companies", async () => {
    const fetched = stubLine();
    renderPage(<WorkspaceChart instrumentKey="SECTOR|BPO/ITeS" symbol="BPO/ITeS" />);

    expect(await screen.findByRole("link", { name: "BPO/ITeS" })).toHaveAttribute(
      "href",
      "/sector/bpo-ites",
    );
    expect(screen.getByRole("link", { name: "Its companies" })).toHaveAttribute(
      "href",
      "/watchlists?kept=sector&key=BPO%2FITeS&from=sectors%3Aall&view=chart",
    );
    await userEvent.hover(
      screen.getByRole("button", { name: "What how this line is built means" }),
    );
    expect(screen.getByText(/Further back it reads too high/)).toBeVisible();
    await waitFor(() => {
      expect(seriesKinds()).toContain("line");
    });
    expect(asked(fetched)).toContain("/api/sectors/bars?sector=BPO/ITeS&sessions=253");
  });

  it("asks nothing the platform keeps only for an instrument, and keeps its drawings", async () => {
    const fetched = stubLine();
    renderPage(<WorkspaceChart instrumentKey="SECTOR|Bank" symbol="Bank" />);
    await screen.findByRole("link", { name: "Bank" });
    await waitFor(() => {
      expect(seriesKinds()).toContain("line");
    });

    // No forecast, no corporate actions, and no lists to put it on.
    expect(new Set(asked(fetched).map((path) => path.split("?")[0]))).toEqual(
      new Set(["/api/sectors/bars", "/api/drawings"]),
    );
    expect(screen.queryByRole("button", { name: /watchlists/i })).toBeNull();
    // It exists only here: nothing to lead out to.
    expect(screen.queryByRole("link", { name: /TradingView/ })).toBeNull();
    // Drawn on as a company's chart is, under the line's own key.
    expect(screen.getByRole("toolbar", { name: "Drawing tools" })).toBeVisible();
    expect(asked(fetched)).toContain("/api/drawings?instrument_key=SECTOR|Bank");
  });
});

describe("WorkspaceChart, a formula", () => {
  it("charts what a formula works out to, named as it was written", async () => {
    const fetched = stubPlatform({
      "/api/figures/formula": { body: { points: chartPoints(10) } },
    });
    renderPage(
      <WorkspaceChart instrumentKey="=RELIANCE/TCS" symbol="RELIANCE/TCS" onChart={vi.fn()} />,
    );

    expect(await screen.findByText("RELIANCE/TCS")).toBeVisible();
    expect(screen.getByRole("textbox", { name: "Formula to chart" })).toHaveValue("RELIANCE/TCS");
    await userEvent.hover(
      screen.getByRole("button", { name: "What how a formula is charted means" }),
    );
    expect(screen.getByText(/The high and low are approximate/)).toBeVisible();
    await waitFor(() => {
      expect(asked(fetched)).toContain("/api/figures/formula?expr=RELIANCE/TCS&sessions=253");
    });
    // Its drawings are the formula's as written, and nothing else is asked.
    expect(screen.getByRole("toolbar", { name: "Drawing tools" })).toBeVisible();
    expect([...asked(fetched)].sort()).toEqual([
      "/api/drawings?instrument_key==RELIANCE/TCS",
      "/api/figures/formula?expr=RELIANCE/TCS&sessions=253",
    ]);
    // Not a page of its own to lead to.
    expect(screen.queryByRole("link", { name: "RELIANCE/TCS" })).toBeNull();
  });

  it("takes a formula typed beside any chart, on Enter, and nothing from an empty box", async () => {
    stub();
    const onChart = vi.fn();
    renderPage(
      <WorkspaceChart instrumentKey="NSE_EQ|INE002A01018" symbol="RELIANCE" onChart={onChart} />,
    );
    const box = await screen.findByRole("textbox", { name: "Formula to chart" });
    expect(box).toHaveValue("");

    await userEvent.type(box, "   {Enter}");
    expect(onChart).not.toHaveBeenCalled();
    await userEvent.clear(box);
    await userEvent.type(box, " RELIANCE / {[}Nifty 50{]} {Enter}");

    expect(onChart).toHaveBeenCalledExactlyOnceWith("=RELIANCE / [Nifty 50]");
  });

  it("offers no box where there is nowhere to chart a formula, and says why one was refused", async () => {
    stubPlatform({
      "/api/figures/formula": {
        status: 422,
        body: { detail: "nothing listed is called 'RELIANSE'" },
      },
    });
    renderPage(<WorkspaceChart instrumentKey="=RELIANSE/TCS" symbol="RELIANSE/TCS" />);

    expect(await screen.findByText(/nothing listed is called 'RELIANSE'/i)).toBeVisible();
    expect(screen.queryByRole("textbox", { name: "Formula to chart" })).toBeNull();
  });
});

describe("WorkspaceChart, marks", () => {
  it("marks a company's bonuses, and offers no strategy's trades", async () => {
    stub();
    renderPage(<WorkspaceChart instrumentKey="NSE_EQ|INE002A01018" symbol="RELIANCE" />);

    await waitFor(() => {
      const last = chartCalls.createSeriesMarkers.mock.calls.at(-1) as
        [unknown, { text: string }[]] | undefined;
      expect(last?.[1].map((one) => one.text)).toEqual(["Bonus 1:1"]);
    });
    // Removed by the owner (2026-11-08): most strategies never traded the
    // company charted, so a pick usually marked nothing.
    expect(screen.queryByRole("combobox", { name: "Show a strategy's trades" })).toBeNull();
  });

  it("asks nothing about an index's corporate actions", async () => {
    const fetched = stub();
    renderPage(<WorkspaceChart instrumentKey="NSE_INDEX|Nifty 50" symbol="Nifty 50" />);
    await screen.findByRole("link", { name: "Nifty 50" });
    expect(asked(fetched).some((path) => path.includes("corporate-actions"))).toBe(false);
  });
});

describe("WorkspaceChart, a comparison with a gap", () => {
  it("leaves out a compared session with no close rather than drawing it at nought", async () => {
    stubPlatform({
      "/api/figures": {
        bodyFor: (path) => {
          const points = chartPoints(3);
          return decodeURIComponent(path).includes("Nifty")
            ? { points: points.map((one, at) => (at === 1 ? { ...one, close: null } : one)) }
            : { points };
        },
      },
      "/api/price-bands": { status: 404 },
      "/api/search": { body: [NIFTY] },
    });
    renderPage(<WorkspaceChart instrumentKey="NSE_EQ|INE002A01018" symbol="RELIANCE" />);

    await userEvent.type(screen.getByRole("combobox", { name: "Compare with" }), "nif");
    await userEvent.click(await screen.findByRole("option", { name: /NIFTY 50/ }));

    await waitFor(() => {
      const handed = chartCalls.setData.mock.calls.map(([points]) => (points as unknown[]).length);
      expect(handed).toContain(2);
    });
  });
});

describe("WorkspaceChart, a comparison with less history", () => {
  /** The platform: the Nifty's figures from a day on, the company's from 1 September. */
  function stubFrom(niftyFrom: string, niftyCount: number): void {
    stubPlatform({
      "/api/figures": {
        bodyFor: (path) =>
          decodeURIComponent(path).includes("Nifty")
            ? { points: chartPoints(niftyCount, niftyFrom) }
            : { points: chartPoints(10) },
      },
      "/api/price-bands": { status: 404 },
      "/api/search": { body: [NIFTY] },
    });
  }

  async function compareWithNifty(): Promise<void> {
    await userEvent.type(screen.getByRole("combobox", { name: "Compare with" }), "nif");
    await userEvent.click(await screen.findByRole("option", { name: /NIFTY 50/ }));
  }

  it("starts every line at the first session they all have, and says so", async () => {
    stubFrom("2026-09-07", 4);
    renderPage(<WorkspaceChart instrumentKey="NSE_EQ|INE002A01018" symbol="RELIANCE" />);
    await compareWithNifty();

    // Node writes September "Sept" in en-IN.
    expect(await screen.findByText(/from 7 Sept? 2026, the first every line has/)).toBeVisible();
    await waitFor(() => {
      const firsts = chartCalls.setData.mock.calls.map(
        ([points]) => (points as { time: string }[])[0]?.time,
      );
      // The price and the compared line, both from 7 September.
      expect(firsts.filter((day) => day === "2026-09-07").length).toBeGreaterThanOrEqual(2);
    });
    expect(
      chartCalls.setData.mock.calls.at(-1)?.[0] as { time: string }[] | undefined,
    ).not.toContainEqual(expect.objectContaining({ time: "2026-09-01" }));
  });

  it("keeps the whole history where the compared line has as much", async () => {
    stubFrom("2026-09-01", 10);
    renderPage(<WorkspaceChart instrumentKey="NSE_EQ|INE002A01018" symbol="RELIANCE" />);
    await compareWithNifty();

    expect(await screen.findByText(/Read in per cent from the first session shown/)).toBeVisible();
    expect(screen.queryByText(/the first every line has/)).toBeNull();
  });
});
