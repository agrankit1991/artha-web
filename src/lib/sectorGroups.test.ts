/** Tests for the broad headings over the provider's sectors. */

import { describe, expect, it } from "vitest";

import { OTHER_SECTORS, SECTOR_GROUPS, SECTOR_GROUP_NAMES, sectorGroupOf } from "./sectorGroups";

describe("sector groups", () => {
  it("places every tag under one heading only", () => {
    const tags = SECTOR_GROUPS.flatMap((one) => one.sectors);

    expect(new Set(tags).size).toBe(tags.length);
  });

  it("names the headings in order, the catch-all last", () => {
    expect(SECTOR_GROUP_NAMES[0]).toBe("Financials");
    expect(SECTOR_GROUP_NAMES.at(-1)).toBe(OTHER_SECTORS);
    expect(SECTOR_GROUP_NAMES).toHaveLength(SECTOR_GROUPS.length + 1);
  });

  it("finds a tag's heading, spelled as the platform spells it", () => {
    expect(SECTOR_GROUP_NAMES[sectorGroupOf("Bank")]).toBe("Financials");
    expect(SECTOR_GROUP_NAMES[sectorGroupOf("Castings, Forgings & Fasteners")]).toBe(
      "Engineering and capital goods",
    );
    expect(SECTOR_GROUP_NAMES[sectorGroupOf("wood Products")]).toBe("Construction and real estate");
  });

  it("puts a tag nobody placed, a new one or a catch-all, under the last heading", () => {
    for (const tag of ["Miscellaneous", "DVR", "", "A sector added next year"]) {
      expect(SECTOR_GROUP_NAMES[sectorGroupOf(tag)]).toBe(OTHER_SECTORS);
    }
  });
});
