/** Tests for the one figure a set of companies' moves is said as. */

import { describe, expect, it } from "vitest";

import { medianMove } from "./medianMove";

describe("medianMove", () => {
  it("is the middle move of an odd count, whatever order they come in", () => {
    expect(medianMove(["4", "-2", "1"])).toBe("1");
  });

  it("is the mean of the middle two of an even count", () => {
    expect(medianMove(["4", "-2", "1", "2"])).toBe("1.5");
  });

  it("is not pulled by one company's large day, as an average would be", () => {
    expect(medianMove(["0.5", "0.4", "20", "0.6", "0.3"])).toBe("0.5");
  });

  it("leaves out a member with no move rather than counting it as nought", () => {
    expect(medianMove(["3", null, undefined, "", "5"])).toBe("4");
  });

  it("is null when no member has a move, or there are no members", () => {
    expect(medianMove([null, undefined])).toBeNull();
    expect(medianMove([])).toBeNull();
  });
});
