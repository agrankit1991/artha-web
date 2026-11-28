/**
 * The one table.
 *
 * Every list in this application is this component with different columns:
 * the mover panels, an index's constituents, a company list, a comparison.
 * Sorting, the empty and loading states, density, and the way a numeric cell
 * is aligned are decided here once, so a table learned on one screen is
 * already understood on the next.
 *
 * A second, nearly-identical table is a bug in this codebase rather than a
 * shortcut -- it is how two screens start disagreeing about what a falling
 * price looks like.
 */

import {
  type ColumnDef,
  type OnChangeFn,
  type Row as TableRowModel,
  type RowData,
  type SortingState,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";
import { Link } from "react-router-dom";
import { type ReactNode, useState } from "react";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Hint } from "@/components/Hint";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/**
 * How the first column is pinned in a full list.
 *
 * A rule drawn with a pseudo-element rather than a border: a real border
 * on a sticky cell scrolls away with the cell behind it and leaves the
 * column looking as though it is floating over nothing.
 */
const STICKY_COLUMN =
  "sticky left-0 z-20 bg-card after:absolute after:inset-y-0 after:right-0 after:w-px after:bg-border";

/** A column of one of this application's tables. */
export type Column<Row extends RowData> = ColumnDef<Row>;

/** What a column means for alignment: figures right, names left. */
export type ColumnAlignment = "left" | "right";

/** Extra column options this application adds to TanStack's own. */
export interface ColumnLayout {
  align?: ColumnAlignment;
  /**
   * Tint the column: for the one or two a reader is meant to compare
   * first, such as the latest years in a table of many.
   */
  emphasis?: boolean;
  /**
   * What the column means, behind a mark beside its header: every figure a
   * reader may not know is explained where it is read.
   */
  hint?: string;
}

/** One heading in a grouped table. */
export interface RowGroup {
  /** What `RowGroups.of` answers with for a row under this heading. */
  id: number;
  label: string;
  /** Controls beside the label, such as rename and delete for the heading. */
  action?: ReactNode;
}

/**
 * Headings a table's rows sit under, as a watchlist's sections do.
 *
 * Drawn only while no column is sorted: a sort ranks every row against
 * every other, so rows kept under their headings would no longer be in
 * the order the reader asked for.
 */
export interface RowGroups<Row extends RowData> {
  /** The headings in display order; one with no rows is still drawn. */
  list: RowGroup[];
  /** The id of the heading a row sits under, or null for a row above them all. */
  of: (row: Row) => number | null;
  /** What a heading with no rows says, in the caller's words for its rows. */
  empty: string;
  /**
   * A figure for the heading itself under a column, such as its rows' move
   * under the column of moves; null for a column that gets none. Never asked
   * for the first column, which is the heading's own: the label spans the
   * columns before the first figure, and the whole table when there is none.
   */
  summary?: (columnId: string, rows: Row[]) => ReactNode;
}

interface DataTableProps<Row extends RowData> {
  columns: Column<Row>[];
  rows: Row[];
  /** What to say when there is nothing, which is not the same as loading. */
  empty?: string;
  /** Whether the rows are still on their way. */
  loading?: boolean;
  /**
   * Called when a row is chosen, making rows clickable when given -- and
   * reachable by the keyboard, chosen with Enter or Space.
   */
  onSelect?: (row: Row) => void;
  /** Whether a row is the chosen one, so it can be shown as chosen. */
  selected?: (row: Row) => boolean;
  /** Rows to leave room for while loading, so the page does not jump. */
  placeholderRows?: number;
  /**
   * What the table lists, for a reader who cannot see the heading above
   * it. Worth giving wherever a screen carries more than one table.
   */
  label?: string;
  /**
   * Draw it as a full list rather than a panel: the header stays put as
   * the rows scroll under it and the first column stays put as the
   * figures scroll past it. A list of five hundred companies with a
   * dozen columns is unreadable without both -- by the third screen a
   * reader has lost which column they are in and which row they are on.
   */
  full?: boolean;
  /**
   * How tall a full list grows before it scrolls, as a CSS length
   * (`"32rem"`, `"70vh"`) or `"none"`. A length, not a class: a class built
   * from a variable is one Tailwind never generates, which is how three
   * tables once asked for a height and got none.
   */
  maxHeight?: string;
  /**
   * Where a row's own page is, if it has one. Given this, the first
   * column -- which is what a row is called -- becomes the link to it.
   *
   * The name rather than a chevron at the far end of a dozen columns. A
   * reader looking for a company looks at its name, and putting the way
   * in somewhere else means crossing the whole row to reach it, on a
   * table that scrolls sideways. It is also what a link looks like
   * everywhere else: the words for the thing.
   *
   * Null for a row with no page of its own -- a company no longer listed
   * -- whose name is then plain text rather than a link to nothing.
   */
  linkTo?: (row: Row) => string | null;
  /**
   * Sort on the server rather than in the browser.
   *
   * For a list that arrives a page at a time, sorting what has arrived
   * orders twenty-five rows of twenty thousand and says nothing about the
   * rest. Given this, the table shows the rows in the order they came, draws
   * the header marks from `sorting`, and reports a click to
   * `onSortingChange` so the caller can ask the platform for the list in
   * that order.
   */
  serverSorting?: {
    sorting: SortingState;
    onSortingChange: OnChangeFn<SortingState>;
  };
  /**
   * Headings to group the rows under while no column is sorted. A row under
   * none comes first with no heading; so does a row naming a heading not
   * in the list, so that no row is ever lost.
   */
  groups?: RowGroups<Row>;
}

/**
 * Render a sortable table.
 *
 * @param props - The columns, the rows, and what to do about neither.
 * @returns The table.
 */
export function DataTable<Row extends RowData>({
  columns,
  rows,
  empty = "Nothing to show",
  loading = false,
  onSelect,
  placeholderRows = 5,
  label,
  full = false,
  maxHeight = "70vh",
  linkTo,
  serverSorting,
  selected,
  groups,
}: DataTableProps<Row>): React.JSX.Element {
  const [sorting, setSorting] = useState<SortingState>([]);
  const table = useReactTable({
    data: rows,
    columns,
    state: { sorting: serverSorting?.sorting ?? sorting },
    onSortingChange: serverSorting?.onSortingChange ?? setSorting,
    manualSorting: serverSorting !== undefined,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  /** One data row, the same whether or not the table is grouped. */
  const renderRow = (row: TableRowModel<Row>): React.JSX.Element => (
    <TableRow
      key={row.id}
      onClick={
        onSelect
          ? () => {
              onSelect(row.original);
            }
          : undefined
      }
      // A row that can be chosen is reachable and chosen by the
      // keyboard as well as the pointer.
      tabIndex={onSelect ? 0 : undefined}
      onKeyDown={
        onSelect
          ? (event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                onSelect(row.original);
              }
            }
          : undefined
      }
      aria-current={selected?.(row.original) === true ? "true" : undefined}
      data-state={selected?.(row.original) === true ? "selected" : undefined}
      className={cn(
        onSelect &&
          "cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
        "data-[state=selected]:bg-primary/10",
      )}
    >
      {row.getVisibleCells().map((cell, position) => {
        const page = linkTo && position === 0 ? linkTo(row.original) : null;
        const drawn = flexRender(cell.column.columnDef.cell, cell.getContext());
        return (
          <TableCell
            key={cell.id}
            className={cn(
              alignmentOf(cell.column.columnDef) === "right" && "text-right tabular",
              emphasised(cell.column.columnDef) && "bg-primary/5",
              full && position === 0 && cn(STICKY_COLUMN, "bg-card"),
            )}
          >
            {page !== null ? (
              <Link
                to={page}
                viewTransition
                className="block hover:text-primary hover:underline"
                onClick={(event) => {
                  // Choosing a row and opening it are separate
                  // intentions, and a row may already do the first.
                  event.stopPropagation();
                }}
              >
                {drawn}
              </Link>
            ) : (
              drawn
            )}
          </TableCell>
        );
      })}
    </TableRow>
  );

  // Not read while placeholders stand in, as before grouping existed: reading
  // it then changed when the watchlist page's empty state settled, and its
  // test of that state failed (cause not traced further).
  const modelRows = loading ? [] : table.getRowModel().rows;
  // Headings only while the reader has not sorted: see `RowGroups`.
  const activeGroups =
    groups !== undefined && groups.list.length > 0 && table.getState().sorting.length === 0
      ? groups
      : null;
  const bodyRows =
    activeGroups === null
      ? modelRows.map(renderRow)
      : groupedRows(
          modelRows,
          activeGroups,
          renderRow,
          table.getVisibleLeafColumns().map((column) => ({
            id: column.id,
            right: alignmentOf(column.columnDef) === "right",
          })),
        );

  const body = (
    <Table aria-label={label}>
      <TableHeader>
        {table.getHeaderGroups().map((group) => (
          <TableRow key={group.id}>
            {group.headers.map((header, position) => {
              const alignment = alignmentOf(header.column.columnDef);
              const sorted = header.column.getIsSorted();
              return (
                <TableHead
                  key={header.id}
                  // The arrow is a shape; this is what it says to a screen reader.
                  {...(sorted === false
                    ? {}
                    : { "aria-sort": sorted === "asc" ? "ascending" : "descending" })}
                  className={cn(
                    alignment === "right" && "text-right",
                    emphasised(header.column.columnDef) && "text-primary",
                    full && "sticky top-0 z-30 bg-card",
                    full && position === 0 && STICKY_COLUMN,
                  )}
                >
                  <HeaderLabel
                    hint={hintOf(header.column.columnDef)}
                    term={
                      typeof header.column.columnDef.header === "string"
                        ? header.column.columnDef.header
                        : header.id
                    }
                    alignment={alignment}
                  >
                    {header.column.getCanSort() ? (
                      <button
                        type="button"
                        onClick={header.column.getToggleSortingHandler()}
                        className={cn(
                          "inline-flex items-center gap-1 hover:text-foreground",
                          alignment === "right" && "flex-row-reverse",
                        )}
                      >
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        <SortMark sorted={sorted} />
                      </button>
                    ) : (
                      flexRender(header.column.columnDef.header, header.getContext())
                    )}
                  </HeaderLabel>
                </TableHead>
              );
            })}
          </TableRow>
        ))}
      </TableHeader>
      <TableBody>
        {loading ? (
          <LoadingRows columns={columns.length} rows={placeholderRows} />
        ) : modelRows.length === 0 && activeGroups === null ? (
          <TableRow>
            <TableCell colSpan={columns.length} className="h-24 text-center text-muted-foreground">
              {empty}
            </TableCell>
          </TableRow>
        ) : (
          bodyRows
        )}
      </TableBody>
    </Table>
  );

  return full ? (
    <div className="relative w-full overflow-auto rounded-md border" style={{ maxHeight }}>
      {body}
    </div>
  ) : (
    body
  );
}

/**
 * Lay rows out under their headings: those under none first, then each
 * heading with its own rows, or `groups.empty` when it has none.
 *
 * @param rows - The table's rows in the order to keep within a heading.
 * @param groups - The headings and which one a row sits under.
 * @param renderRow - How one data row is drawn.
 * @param columns - The table's columns in order: each one's id, and whether
 *   its figures stand at the right.
 * @returns The table body's rows.
 */
function groupedRows<Row extends RowData>(
  rows: TableRowModel<Row>[],
  groups: RowGroups<Row>,
  renderRow: (row: TableRowModel<Row>) => React.JSX.Element,
  columns: { id: string; right: boolean }[],
): React.JSX.Element[] {
  const known = new Set(groups.list.map((group) => group.id));
  const under = (id: number | null) =>
    rows.filter((row) => {
      const of = groups.of(row.original);
      return id === null ? of === null || !known.has(of) : of === id;
    });
  return [
    ...under(null).map(renderRow),
    ...groups.list.flatMap((group) => {
      const own = under(group.id);
      const originals = own.map((row) => row.original);
      // The first column is the label's, so it is never asked for a figure.
      const figures = columns.map((column, position) => ({
        column,
        figure: position === 0 ? null : (groups.summary?.(column.id, originals) ?? null),
      }));
      const first = figures.findIndex((one) => one.figure !== null);
      const span = first === -1 ? columns.length : first;
      return [
        <TableRow key={`group-${String(group.id)}`} className="bg-muted/40 hover:bg-muted/40">
          {/* A heading is not a row of data: a header cell for the rows
              below it, so a screen reader announces the group they are in. */}
          <TableHead scope="rowgroup" colSpan={span}>
            <span className="inline-flex items-center gap-1 text-foreground">
              {group.label}
              {group.action}
            </span>
          </TableHead>
          {/* Each figure under its own column, as a row's would be. */}
          {figures.slice(span).map(({ column, figure }) => (
            <TableCell key={column.id} className={cn(column.right && "text-right tabular")}>
              {figure}
            </TableCell>
          ))}
        </TableRow>,
        ...(own.length === 0
          ? [
              <TableRow key={`group-${String(group.id)}-empty`}>
                <TableCell colSpan={columns.length} className="text-sm text-muted-foreground">
                  {groups.empty}
                </TableCell>
              </TableRow>,
            ]
          : own.map(renderRow)),
      ];
    }),
  ];
}

/**
 * A header with its column's hint beside it: beside, not inside, the sort
 * button, since a button inside a button is neither valid nor reachable.
 *
 * @param props - The header, the hint (none leaves the header as it is),
 *   what the hint explains, and the column's alignment.
 * @returns The header.
 */
function HeaderLabel({
  hint,
  term,
  alignment,
  children,
}: {
  hint: string | undefined;
  term: string;
  alignment: ColumnAlignment;
  children: React.ReactNode;
}): React.JSX.Element {
  if (hint === undefined) {
    return <>{children}</>;
  }
  return (
    <span
      className={cn("inline-flex items-center gap-1", alignment === "right" && "flex-row-reverse")}
    >
      {children}
      <Hint text={hint} term={term} side={alignment === "right" ? "start" : "end"} />
    </span>
  );
}

function hintOf(column: { meta?: unknown }): string | undefined {
  return (column.meta as ColumnLayout | undefined)?.hint;
}

/** Read the alignment a column declared, defaulting to the left. */
function alignmentOf(column: { meta?: unknown }): ColumnAlignment {
  const meta = column.meta as ColumnLayout | undefined;
  return meta?.align ?? "left";
}

/** Whether a column asked to be tinted. */
function emphasised(column: { meta?: unknown }): boolean {
  const meta = column.meta as ColumnLayout | undefined;
  return meta?.emphasis === true;
}

/** The mark on a sortable header, saying whether and which way it is sorted. */
function SortMark({ sorted }: { sorted: false | "asc" | "desc" }): React.JSX.Element {
  if (sorted === "asc") {
    return <ArrowUp className="size-3" />;
  }
  if (sorted === "desc") {
    return <ArrowDown className="size-3" />;
  }
  // Shown faintly rather than hidden: a header that only reveals it can be
  // sorted once hovered is a feature nobody discovers.
  return <ChevronsUpDown className="size-3 opacity-40" />;
}

/** Rows of grey while the real ones are on their way. */
function LoadingRows({ columns, rows }: { columns: number; rows: number }): React.JSX.Element {
  return (
    <>
      {Array.from({ length: rows }, (_unused, index) => (
        <TableRow key={index}>
          {Array.from({ length: columns }, (_also, cell) => (
            <TableCell key={cell}>
              <Skeleton className="h-4 w-full" />
            </TableCell>
          ))}
        </TableRow>
      ))}
    </>
  );
}
