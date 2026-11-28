/**
 * The list of every sector as the Chart view's list beside the charts
 * takes it: a row per sector that has a line, under the broad headings.
 *
 * The figures are the line's own (`index_close`, `index_change_percent`),
 * its companies weighted by size, so the list agrees with the chart beside
 * it; the Table view's "Median change" counts every company once and can
 * differ, even in sign.
 */

import type { SectorSummary } from "@/api/client";
import { sectorKey } from "@/lib/chartable";
import { formatCount } from "@/lib/format";
import { SECTOR_GROUP_NAMES, sectorGroupOf } from "@/lib/sectorGroups";

/** One sector as a row beside the charts: the shape `ChartListPanel` reads. */
export interface SectorRow {
  instrument_key: string;
  symbol: string;
  name: string;
  close: string | null;
  change_percent: string | null;
  section_id: number;
}

/**
 * Turn the sectors into rows to chart.
 *
 * @param sectors - Every sector, as the platform lists them.
 * @returns A row per sector that has a line to draw, keyed as its line is
 *   charted; a sector with none (no company of it has a market value held)
 *   is left out, as there would be nothing to chart.
 */
export function sectorRows(sectors: SectorSummary[]): SectorRow[] {
  return sectors.flatMap((one) =>
    one.index_close == null
      ? []
      : [
          {
            instrument_key: sectorKey(one.sector),
            symbol: one.sector,
            name: `${formatCount(one.companies)} ${one.companies === 1 ? "company" : "companies"}`,
            close: one.index_close,
            change_percent: one.index_change_percent ?? null,
            section_id: sectorGroupOf(one.sector),
          },
        ],
  );
}

/**
 * The broad headings the rows stand under, in order.
 *
 * @param rows - The sectors charted.
 * @returns A section per heading that holds a row.
 */
export function sectorSections(rows: SectorRow[]): { section_id: number; name: string }[] {
  const held = new Set(rows.map((one) => one.section_id));
  return SECTOR_GROUP_NAMES.flatMap((name, at) => (held.has(at) ? [{ section_id: at, name }] : []));
}
