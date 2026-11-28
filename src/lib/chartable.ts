/**
 * What a chart's key means.
 *
 * Every chart in the workspace is named by one string: in the address
 * (`chart=`), in the list beside it, in the chart itself. It was always an
 * instrument's key. Since 2026-11-28 it may also be a sector's line or a
 * formula over several series (the owner: "I also want to see the chart
 * view" of the sectors list, and "math on charts like company1/company2"),
 * and those two are keyed so that no instrument's key can be mistaken for
 * them: a provider's key is its segment, a bar and an identifier
 * (`NSE_EQ|INE002A01018`). The platform spells the same two prefixes
 * (`SECTOR_KEY` and `FORMULA_KEY` in its routes); read and written here
 * only on this side.
 */

/** Before a sector's name: its line, built from its companies. */
const SECTOR_KEY = "SECTOR|";

/** Before a formula: arithmetic over series, worked out by the platform. */
const FORMULA_KEY = "=";

/** A chart's key, read. */
export type Chartable =
  | { kind: "company" | "index"; key: string }
  | { kind: "sector"; key: string; sector: string }
  | { kind: "formula"; key: string; formula: string };

/**
 * Read a chart's key.
 *
 * @param key - The key, as an address or a list's row carries it.
 * @returns What it names.
 */
export function chartableOf(key: string): Chartable {
  if (key.startsWith(FORMULA_KEY)) {
    return { kind: "formula", key, formula: key.slice(FORMULA_KEY.length) };
  }
  if (key.startsWith(SECTOR_KEY)) {
    return { kind: "sector", key, sector: key.slice(SECTOR_KEY.length) };
  }
  return { kind: key.includes("_INDEX|") ? "index" : "company", key };
}

/**
 * The key a sector's line is charted under.
 *
 * @param sector - The sector, as the platform names it.
 * @returns The key.
 */
export function sectorKey(sector: string): string {
  return `${SECTOR_KEY}${sector}`;
}

/**
 * The key a formula is charted under.
 *
 * @param written - The formula as typed; the spaces around it are dropped.
 * @returns The key.
 */
export function formulaKey(written: string): string {
  return `${FORMULA_KEY}${written.trim()}`;
}

/**
 * Whether a key is an instrument's: something the platform keeps lists,
 * forecasts and corporate actions for, as it keeps none for a sector's
 * line or a formula. Drawings it keeps for all three.
 *
 * @param key - A chart's key.
 * @returns True for a company or an index.
 */
export function isInstrument(key: string): boolean {
  const { kind } = chartableOf(key);
  return kind === "company" || kind === "index";
}

/**
 * What to call a chart whose key is all that is known of it: a link from
 * elsewhere, or a formula, which no list holds.
 *
 * @param key - A chart's key.
 * @returns The sector's name, the formula as written, or the last part of
 *   an instrument's key.
 */
export function chartableLabel(key: string): string {
  const what = chartableOf(key);
  if (what.kind === "sector") {
    return what.sector;
  }
  if (what.kind === "formula") {
    return what.formula;
  }
  return key.slice(key.lastIndexOf("|") + 1);
}
