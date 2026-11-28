/** Tests for the one table of sectors, flat and under its broad headings. */

import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { SectorTable } from "./SectorTable";
import { renderPage, sectorSummary, trailing } from "@/test/support";

const SECTORS = [
  sectorSummary({ sector: "Bank", companies: 41, measured: 41, median_change_percent: "1.00" }),
  sectorSummary({
    sector: "NBFC",
    companies: 280,
    measured: 270,
    median_change_percent: "-3.00",
    returns: trailing(3),
  }),
  sectorSummary({ sector: "Insurance", companies: 11, measured: 11, median_change_percent: null }),
  sectorSummary({ sector: "Sugar", companies: 41, measured: 41, median_change_percent: "2.50" }),
  sectorSummary({ sector: "Newly Tagged", companies: 2, measured: 2 }),
];

/** The body's rows as the heading's label or the sector's name, in order. */
function layout(): string[] {
  return screen
    .getAllByRole("row")
    .slice(1)
    .map(
      (row) => row.querySelector("th")?.textContent ?? row.querySelector("td")?.textContent ?? "",
    );
}

describe("SectorTable", () => {
  it("lists the sectors flat, each leading to its page, with its count as plain text", () => {
    renderPage(<SectorTable sectors={SECTORS} loading={false} />);

    expect(layout()).toEqual(["Bank", "NBFC", "Insurance", "Sugar", "Newly Tagged"]);
    expect(screen.getByRole("link", { name: "Bank" })).toHaveAttribute("href", "/sector/bank");
    expect(screen.queryByRole("rowheader")).toBeNull();
    expect(screen.queryByRole("button", { name: /Open Bank/ })).toBeNull();
    // How many its figures rest on, where that is fewer.
    expect(screen.getByTitle("270 with figures")).toHaveTextContent("270 of 280");
  });

  it("puts the sectors under broad headings, a tag nobody placed under Other, no heading empty", () => {
    renderPage(<SectorTable sectors={SECTORS} loading={false} grouped />);

    expect(layout()).toEqual([
      "Financials",
      "Bank",
      "NBFC",
      "Insurance",
      "Food, drink and farming",
      "Sugar",
      "Other",
      "Newly Tagged",
    ]);
  });

  it("says on each heading how many companies it holds and its sectors' middle figure", () => {
    renderPage(<SectorTable sectors={SECTORS} loading={false} grouped />);

    const heading = screen.getByRole("rowheader", { name: "Financials" });
    // The label keeps the first column; the figures start under Companies.
    expect(heading).toHaveAttribute("colspan", "1");
    const figures = within(heading.closest("tr") as HTMLElement)
      .getAllByRole("cell")
      .map((cell) => cell.textContent);
    // Companies, up / down, today (the sector with none left out: 1 and -3),
    // momentum, then 1W of 1, 3 and 1.
    expect(figures.slice(0, 5)).toEqual(["332", "", "-1.00%", "", "+1.00%"]);
    expect(
      within(heading.closest("tr") as HTMLElement).getAllByTitle(/The middle sector/),
    ).toHaveLength(7);
  });

  it("drops the headings once a column is sorted", async () => {
    renderPage(<SectorTable sectors={SECTORS} loading={false} grouped />);

    await userEvent.click(screen.getByRole("button", { name: /Companies/ }));

    expect(screen.queryByRole("rowheader")).toBeNull();
    expect(layout()[0]).toBe("NBFC");
  });

  it("makes the count the way into a sector's companies when asked to, not a visit to its page", async () => {
    const onOpen = vi.fn();
    renderPage(<SectorTable sectors={SECTORS} loading={false} grouped onOpen={onOpen} />);

    await userEvent.click(screen.getByRole("button", { name: "Open NBFC's 280 companies" }));

    expect(onOpen).toHaveBeenCalledWith("NBFC");
    // Still this page: the button did not follow the row's link.
    expect(screen.getByRole("rowheader", { name: "Financials" })).toBeVisible();
  });
});
