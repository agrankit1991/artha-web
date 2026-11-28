/**
 * How a list of companies did as a whole, beside its name: the median of
 * their moves today, over a month and over a year (the owner, 2026-11-28:
 * "I also want to see ... change % for list and for each section within the
 * list"). A list has no price of its own, so the figure is its members'
 * (`medianMove`).
 */

import { Delta } from "@/components/Delta";
import { Hint } from "@/components/Hint";
import { MEDIAN_MOVE_MEANING, medianMove } from "@/lib/medianMove";
import { cn } from "@/lib/utils";

/** The moves a listed company carries, whichever kind of list it is on. */
export interface MovedRow {
  change_percent: string | null;
  one_month: string | null;
  one_year: string | null;
}

/** The spans drawn, in the order and under the names the table's columns use. */
const SPANS: { label: string; of: (row: MovedRow) => string | null }[] = [
  { label: "Today", of: (row) => row.change_percent },
  { label: "1M", of: (row) => row.one_month },
  { label: "1Y", of: (row) => row.one_year },
];

interface ListMovesProps {
  /** The list's companies, as shown: a narrowed list is summed up as narrowed. */
  rows: MovedRow[];
  className?: string;
}

/**
 * Render the list's moves.
 *
 * @param props - The companies to sum up.
 * @returns The three figures with what they mean behind a mark, or nothing
 *   for a list with no companies.
 */
export function ListMoves({ rows, className }: ListMovesProps): React.JSX.Element | null {
  if (rows.length === 0) {
    return null;
  }
  return (
    <div className={cn("flex flex-wrap items-center gap-x-3 gap-y-1 text-xs", className)}>
      <dl aria-label="How the list moved" className="flex flex-wrap items-center gap-x-3 gap-y-1">
        {SPANS.map((span) => (
          <div key={span.label} className="flex items-center gap-1">
            <dt className="text-muted-foreground">{span.label}</dt>
            <dd>
              <Delta value={medianMove(rows.map(span.of))} />
            </dd>
          </div>
        ))}
      </dl>
      <Hint term="how the list moved" text={MEDIAN_MOVE_MEANING} />
    </div>
  );
}
