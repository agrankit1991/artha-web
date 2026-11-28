/**
 * Every sector as a row: the one table of sectors, drawn by the Sectors page
 * and by the watchlist page's "All sectors" list.
 *
 * A sector has no price of its own, so each row is its companies reduced:
 * how many rose and fell today, drawn as one split bar, and the median
 * member's return over each window. Each name leads to the sector's own
 * page. The watchlist page asks for two things more (the owner, 2026-11-28):
 * the sectors under broad headings (`src/lib/sectorGroups.ts`), each heading
 * carrying its sectors' middle figure under every column of moves, and the
 * count of companies as the way into them there.
 */

import { FolderOpen } from "lucide-react";
import { useMemo } from "react";

import type { SectorSummary } from "@/api/client";
import { AdvanceDeclineBar } from "@/components/AdvanceDeclineBar";
import { type Column, DataTable, type RowGroups } from "@/components/DataTable";
import { Delta } from "@/components/Delta";
import { HeatCell } from "@/components/HeatCell";
import { MomentumChip } from "@/components/Standing";
import { Button } from "@/components/ui/button";
import { useHeatPalette } from "@/hooks/useHeatPalette";
import { ABSENT, formatCount, toNumber } from "@/lib/format";
import { HEAT_REACH, type HeatPalette } from "@/lib/heatColour";
import { medianMove } from "@/lib/medianMove";
import { populationPath } from "@/lib/paths";
import { SECTOR_GROUP_NAMES, sectorGroupOf } from "@/lib/sectorGroups";

/** What a sector's returns are, for the mark beside either page's table. */
export const MEDIAN_RETURNS_MEANING =
  "Returns are the median company's, not a weighted index's: a sector whose largest company rose while forty small ones fell reads as falling here. Where a sector reads '90 of 92', two of its companies have no figures yet, and every figure is over the ninety.";

/** What a heading's figure is, on hover: a median of medians wants saying. */
const HEADING_FIGURE_MEANING =
  "The middle sector under this heading: half of its sectors did better and half did worse.";

/** One column of moves: its id and header, the figure it reads and the period's reach. */
interface Move {
  id: string;
  header: string;
  of: (row: SectorSummary) => string | null;
  reach: number;
}

const TODAY: Move = {
  id: "median_change",
  header: "Median change",
  of: (row) => row.median_change_percent,
  reach: HEAT_REACH.day,
};

/** The trailing windows, shortest first, as the columns stand. */
const WINDOWS: readonly Move[] = [
  { id: "one_week", header: "1W", of: (row) => row.returns.one_week, reach: HEAT_REACH.one_week },
  {
    id: "one_month",
    header: "1M",
    of: (row) => row.returns.one_month,
    reach: HEAT_REACH.one_month,
  },
  {
    id: "three_months",
    header: "3M",
    of: (row) => row.returns.three_months,
    reach: HEAT_REACH.three_months,
  },
  {
    id: "six_months",
    header: "6M",
    of: (row) => row.returns.six_months,
    reach: HEAT_REACH.six_months,
  },
  { id: "one_year", header: "1Y", of: (row) => row.returns.one_year, reach: HEAT_REACH.one_year },
  {
    id: "year_to_date",
    header: "YTD",
    of: (row) => row.returns.year_to_date,
    reach: HEAT_REACH.year_to_date,
  },
];

/** Every column of moves by its id, for a heading's figure under the same column. */
const MOVE_UNDER = new Map<string, Move>([TODAY, ...WINDOWS].map((one) => [one.id, one]));

interface SectorTableProps {
  sectors: SectorSummary[];
  loading: boolean;
  /**
   * Draw the sectors under broad headings, each with its sectors' middle
   * figure; until a column is sorted, as any grouped table.
   */
  grouped?: boolean;
  /**
   * Open a sector's companies where the table stands. Given, the count of
   * companies is the button that does it; the name still leads to the
   * sector's own page.
   */
  onOpen?: (sector: string) => void;
}

/**
 * Render the table.
 *
 * @param props - The sectors, whether they are still loading, and the two
 *   things the watchlist page adds.
 * @returns The table.
 */
export function SectorTable({
  sectors,
  loading,
  grouped = false,
  onOpen,
}: SectorTableProps): React.JSX.Element {
  const palette = useHeatPalette();
  const columns = useMemo<Column<SectorSummary>[]>(() => {
    const heat = heatColumn(palette);
    return [
      {
        id: "sector",
        header: "Sector",
        accessorFn: (row) => row.sector,
        cell: ({ row }) => <span className="font-medium">{row.original.sector}</span>,
      },
      {
        id: "companies",
        header: "Companies",
        accessorFn: (row) => row.companies,
        cell: ({ row }) =>
          onOpen === undefined ? (
            <Companies sector={row.original} />
          ) : (
            <Button
              size="sm"
              variant="outline"
              aria-label={`Open ${row.original.sector}'s ${String(row.original.companies)} companies`}
              onClick={(event) => {
                // The row is a link to the sector's page; this opens it here instead.
                event.preventDefault();
                event.stopPropagation();
                onOpen(row.original.sector);
              }}
            >
              <FolderOpen aria-hidden="true" className="mr-1 h-4 w-4" />
              <Companies sector={row.original} />
            </Button>
          ),
        meta: { align: "right" },
      },
      {
        id: "split",
        header: "Up / down today",
        accessorFn: (row) => share(row),
        cell: ({ row }) => <Split sector={row.original} />,
      },
      heat(TODAY),
      {
        id: "momentum",
        header: "Momentum",
        accessorFn: (row) => toNumber(row.median_momentum) ?? Number.NEGATIVE_INFINITY,
        cell: ({ row }) => <MomentumChip score={toNumber(row.original.median_momentum)} />,
        meta: { align: "right" },
      },
      ...WINDOWS.map(heat),
    ];
  }, [palette, onOpen]);

  const groups = useMemo<RowGroups<SectorSummary> | undefined>(() => {
    if (!grouped) {
      return undefined;
    }
    // Only the headings with a sector under them: an empty "Other" is noise.
    const held = new Set(sectors.map((one) => sectorGroupOf(one.sector)));
    return {
      list: SECTOR_GROUP_NAMES.flatMap((label, id) => (held.has(id) ? [{ id, label }] : [])),
      of: (row) => sectorGroupOf(row.sector),
      // Unreachable: only a heading that holds a sector is listed.
      empty: "No sectors under this heading.",
      summary: (columnId, rows) => {
        if (columnId === "companies") {
          return formatCount(rows.reduce((sum, row) => sum + row.companies, 0));
        }
        const move = MOVE_UNDER.get(columnId);
        return move === undefined ? null : (
          <span title={HEADING_FIGURE_MEANING}>
            <Delta value={medianMove(rows.map(move.of))} arrow={false} />
          </span>
        );
      },
    };
  }, [grouped, sectors]);

  return (
    <DataTable
      columns={columns}
      rows={sectors}
      loading={loading}
      empty="No sector matches"
      placeholderRows={12}
      label="Sectors"
      full
      linkTo={(row) => populationPath("sector", row.sector)}
      {...(groups === undefined ? {} : { groups })}
    />
  );
}

/** The share of measured companies that rose today, for sorting; none is worst. */
function share(sector: SectorSummary): number {
  const counted = sector.advancing + sector.declining + sector.unchanged;
  return counted === 0 ? Number.NEGATIVE_INFINITY : sector.advancing / counted;
}

/**
 * How many companies a sector has, and how many of them its figures rest
 * on when that is fewer: printed, because a caveat kept in a `title` is
 * one a keyboard or a phone never reaches.
 */
export function Companies({ sector }: { sector: SectorSummary }): React.JSX.Element {
  if (sector.measured === sector.companies) {
    return <>{formatCount(sector.companies)}</>;
  }
  return (
    <span title={`${String(sector.measured)} with figures`}>
      <span className="text-muted-foreground">{formatCount(sector.measured)} of </span>
      {formatCount(sector.companies)}
    </span>
  );
}

/** Risers and fallers as one bar, with the counts beside it. */
export function Split({ sector }: { sector: SectorSummary }): React.JSX.Element {
  if (sector.advancing + sector.declining + sector.unchanged === 0) {
    return <span className="text-muted-foreground">{ABSENT}</span>;
  }
  return (
    <div className="flex items-center gap-2">
      <span className="w-6 text-right text-xs tabular text-gain">{sector.advancing}</span>
      <AdvanceDeclineBar
        advancing={sector.advancing}
        declining={sector.declining}
        unchanged={sector.unchanged}
        className="h-2 w-24"
      />
      <span className="w-6 text-xs tabular text-loss">{sector.declining}</span>
    </div>
  );
}

/**
 * A column of one period's move, each cell on the colour of its move so a
 * row reads across as a strip of weeks, months and years.
 *
 * @param palette - The heat colours, read once for the table.
 * @returns A builder of such a column from the move it shows.
 */
function heatColumn(palette: HeatPalette | null): (move: Move) => Column<SectorSummary> {
  return (move) => ({
    id: move.id,
    header: move.header,
    accessorFn: (row) => toNumber(move.of(row)) ?? Number.NEGATIVE_INFINITY,
    cell: ({ row }) => (
      <HeatCell value={move.of(row.original)} reach={move.reach} palette={palette} />
    ),
    meta: { align: "right" },
  });
}
