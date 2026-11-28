/**
 * How a set of companies moved, said as one figure.
 *
 * A watchlist and a section of one have no price of their own, as a sector
 * has none, so their move is their members': the median, the same choice the
 * platform makes for a sector. The middle company's move says how the set
 * did without one company's 20% day speaking for the other nine; an average
 * would let it.
 */

import { toNumber } from "@/lib/format";

/** What the figure is, in the words every place that draws it uses. */
export const MEDIAN_MOVE_MEANING =
  "The middle company's move: half of them did better and half did worse. A company with no figure is left out.";

/**
 * The median of a set of moves.
 *
 * @param moves - Each member's move in per cent, as the platform sent it; a
 *   member with none is left out, not counted as nought.
 * @returns The middle move (the mean of the middle two for an even count),
 *   written as the platform writes a figure so `Delta` draws it, or null
 *   when no member has one.
 */
export function medianMove(moves: readonly (string | null | undefined)[]): string | null {
  const known = moves
    .flatMap((one) => {
      const value = toNumber(one);
      return value === null ? [] : [value];
    })
    .sort((a, b) => a - b);
  if (known.length === 0) {
    return null;
  }
  // One value for an odd count, two for an even one: sliced, not indexed, so
  // there is no "missing" case to write a fallback for.
  const middle = known.slice(Math.floor((known.length - 1) / 2), Math.floor(known.length / 2) + 1);
  return String(middle.reduce((sum, one) => sum + one, 0) / middle.length);
}
