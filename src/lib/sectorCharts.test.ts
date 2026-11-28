/** Tests for the sectors as rows beside the charts. */

import { describe, expect, it } from "vitest";

import { sectorRows, sectorSections } from "./sectorCharts";
import { sectorSummary } from "@/test/support";

const SECTORS = [
  sectorSummary({
    sector: "Bank",
    companies: 41,
    median_change_percent: "-0.40",
    index_close: "345.8983",
    index_change_percent: "1.25",
  }),
  sectorSummary({
    sector: "Sugar",
    companies: 1,
    index_close: "90.0000",
    index_change_percent: null,
  }),
  // No company of it has a market value held: no line, nothing to chart.
  sectorSummary({ sector: "Tyres", index_close: null, index_change_percent: null }),
  sectorSummary({ sector: "Newly Tagged", companies: 3, index_close: "100.0000" }),
];

describe("sectors beside the charts", () => {
  it("is a row per sector with a line, keyed as the line is charted, with the line's own move", () => {
    const rows = sectorRows(SECTORS);

    expect(rows.map((one) => one.symbol)).toEqual(["Bank", "Sugar", "Newly Tagged"]);
    expect(rows[0]).toEqual({
      instrument_key: "SECTOR|Bank",
      symbol: "Bank",
      name: "41 companies",
      close: "345.8983",
      // The line's, its companies weighted by size; not the median, -0.40.
      change_percent: "1.25",
      section_id: 0,
    });
    expect(rows[1]?.name).toBe("1 company");
    expect(rows[1]?.change_percent).toBeNull();
  });

  it("is under the broad headings that hold a row, in their order", () => {
    expect(sectorSections(sectorRows(SECTORS)).map((one) => one.name)).toEqual([
      "Financials",
      "Food, drink and farming",
      "Other",
    ]);
  });

  it("is nothing from a platform that sends no lines yet", () => {
    const before = SECTORS.map((one) => sectorSummary({ sector: one.sector }));

    expect(sectorRows(before)).toEqual([]);
    expect(sectorSections([])).toEqual([]);
  });
});
