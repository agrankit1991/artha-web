/** Tests for reading what a chart's key means. */

import { describe, expect, it } from "vitest";

import { chartableLabel, chartableOf, formulaKey, isInstrument, sectorKey } from "./chartable";

describe("a chart's key", () => {
  it("is a company's or an index's unless it says otherwise", () => {
    expect(chartableOf("NSE_EQ|INE002A01018")).toEqual({
      kind: "company",
      key: "NSE_EQ|INE002A01018",
    });
    expect(chartableOf("NSE_INDEX|Nifty 50").kind).toBe("index");
    expect(isInstrument("NSE_EQ|INE002A01018")).toBe(true);
    expect(isInstrument("BSE_INDEX|SENSEX")).toBe(true);
  });

  it("names a sector's line, slashes in its name and all", () => {
    const key = sectorKey("BPO/ITeS");

    expect(key).toBe("SECTOR|BPO/ITeS");
    expect(chartableOf(key)).toEqual({ kind: "sector", key, sector: "BPO/ITeS" });
    expect(isInstrument(key)).toBe(false);
    expect(chartableLabel(key)).toBe("BPO/ITeS");
  });

  it("names a formula as written, less the spaces around it", () => {
    const key = formulaKey("  RELIANCE / [Nifty 50] ");

    expect(key).toBe("=RELIANCE / [Nifty 50]");
    expect(chartableOf(key)).toEqual({ kind: "formula", key, formula: "RELIANCE / [Nifty 50]" });
    expect(isInstrument(key)).toBe(false);
    expect(chartableLabel(key)).toBe("RELIANCE / [Nifty 50]");
    // A formula naming a sector by its key is still a formula.
    expect(chartableOf("=[SECTOR|Bank]/2").kind).toBe("formula");
  });

  it("calls an instrument known only by its key by the last part of it", () => {
    expect(chartableLabel("NSE_INDEX|Nifty 50")).toBe("Nifty 50");
    expect(chartableLabel("NSE_EQ|INE002A01018")).toBe("INE002A01018");
  });
});
