/**
 * The chart in the watchlist's Chart view: the instrument chosen in the list
 * beside it, drawn as the company page draws it, with other instruments laid
 * over it for comparison.
 *
 * What is charted may also be a sector's line or a formula over several
 * series (`src/lib/chartable.ts`, 2026-11-28). Both come from the platform
 * in an instrument's shape, so they are drawn the same way; what the
 * platform keeps only for an instrument is left off them: the forecast,
 * corporate actions and the reader's lists. **Drawings are kept on all
 * three** (the owner, on a sector's chart the day it shipped without them:
 * "tools are not coming now, lines, scale, etc"): the platform keeps one
 * against a chart's key whichever kind it is, and a sector's line is added
 * to each evening and never drawn again, so a line across it stays where
 * it was put. A drawing on a formula belongs to the formula as written. A
 * sector's line carries a mark saying how it is built and that long spans
 * read high.
 *
 * The same `PriceChart` as everywhere -- shape, scale, indicators, the
 * forecast band, Save image -- fed the same server-computed figures, so a
 * chart here and on the company page cannot disagree. Compared instruments
 * are drawn as lines; with any shown the axis reads in per cent from the
 * first session on screen, since prices of different companies on one price
 * axis make the cheaper ones flat lines along the bottom.
 */

import { type SyntheticEvent, useCallback, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import type { KnownSymbol, SearchHit } from "@/api/client";
import {
  fetchChartSeries,
  fetchCorporateActions,
  fetchExternalSymbols,
  fetchPriceBands,
} from "@/api/client";
import type { Series } from "@/components/Chart";
import { Chip } from "@/components/Chip";
import { Failed } from "@/components/Failed";
import { Hint } from "@/components/Hint";
import { InstrumentPicker } from "@/components/InstrumentPicker";
import { PriceChart } from "@/components/PriceChart";
import { RangeSelector } from "@/components/RangeSelector";
import { useChartRange } from "@/hooks/useChartRange";
import { useResource } from "@/hooks/useResource";
import { MOST_SERIES, PRICE_LINE, SERIES_COLOURS } from "@/lib/chartPalette";
import { actionMarkers } from "@/lib/chartMarkers";
import { type Chartable, chartableOf, formulaKey } from "@/lib/chartable";
import type { ChartSync } from "@/lib/chartSync";
import { formatDay, toNumber } from "@/lib/format";
import { ALL_SECTORS } from "@/lib/keptLists";
import { companyPath, keptListPath, populationPath } from "@/lib/paths";
import { PRICE_RANGES } from "@/lib/priceRanges";

/** How many instruments may be laid over the chart: the palette's colours, less the price's. */
const MOST_COMPARED = MOST_SERIES - 1;

/** How a sector's line is built and what it cannot say, behind a mark beside its name. */
const SECTOR_LINE_MEANING =
  "A sector has no price, so this line is built from its companies: each day's candle is their moves from the day before, each company counting by its market value today, on a level that started at 100. Over a year it tracks the exchange's sector indices closely. Further back it reads too high, because today's largest companies are the ones that grew and only companies still listed are counted. It differs from the list's median figures, which count every company once. It has no volume.";

/** What a formula's candle is, behind a mark beside it. */
const FORMULA_MEANING =
  "Worked out day by day over the days every name has. The open and close are exact. The high and low are approximate: the formula is applied to each name's open, high, low and close and the candle spans the results, but the names did not all peak at the same moment.";

interface WorkspaceChartProps {
  /** What is charted: an instrument's key, a sector's line or a formula (`chartableOf`). */
  instrumentKey: string;
  symbol: string;
  /**
   * Chart something else here, by its key: given, the chart offers a box to
   * type a formula into, as TradingView takes one in its symbol search.
   */
  onChart?: (key: string) => void;
  /** A group of charts this one keeps in step with, when laid out beside others. */
  sync?: ChartSync;
  /** How tall the price is drawn: shorter when several charts share the space. */
  height?: number;
  /** Something for the chart's own header, such as making it fill the view. */
  controls?: React.ReactNode;
  /** Whether the keyboard's drawing shortcuts reach it: of several, the active one. */
  takesKeys?: boolean;
}

/**
 * Render the chart, its range and its comparisons.
 *
 * @param props - The instrument charted.
 * @returns The chart.
 */
export function WorkspaceChart({
  instrumentKey,
  symbol,
  onChart,
  sync,
  height,
  controls,
  takesKeys = true,
}: WorkspaceChartProps): React.JSX.Element {
  const [sessions, setSessions] = useChartRange();
  const what = useMemo(() => chartableOf(instrumentKey), [instrumentKey]);
  // The platform keeps these for an instrument only.
  const instrument = what.kind === "company" || what.kind === "index";
  const loadChart = useCallback(
    () => fetchChartSeries(instrumentKey, sessions),
    [instrumentKey, sessions],
  );
  const chart = useResource(loadChart);
  const loadForecast = useCallback(
    () => (instrument ? fetchPriceBands(instrumentKey) : Promise.resolve(null)),
    [instrument, instrumentKey],
  );
  const forecast = useResource(loadForecast);

  // The way out to TradingView, beside Save image, for what TradingView has:
  // an instrument whose symbol there is on record. A sector's line exists
  // only here, and a formula's names are the platform's to resolve.
  const loadSymbols = useCallback(
    (): Promise<Record<string, KnownSymbol>> =>
      instrument ? fetchExternalSymbols([instrumentKey]) : Promise.resolve({}),
    [instrument, instrumentKey],
  );
  const onTradingView = useResource(loadSymbols).data?.[instrumentKey];

  // Kept as the reader moves down the list, as TradingView keeps a chart's
  // comparisons: "this company against the Nifty" is asked of each in turn.
  const [compared, setCompared] = useState<{ key: string; label: string }[]>([]);
  const loadCompared = useCallback(
    () => Promise.all(compared.map((one) => fetchChartSeries(one.key, sessions))),
    [compared, sessions],
  );
  const comparedFigures = useResource(loadCompared);
  const extra = useMemo<Extract<Series, { kind: "line" }>[]>(
    () =>
      compared.map((one, at) => ({
        kind: "line",
        label: one.label,
        // The first colour is the price's; comparisons take the rest in order.
        colour: SERIES_COLOURS[at + 1] ?? PRICE_LINE,
        points: (comparedFigures.data?.[at]?.points ?? []).flatMap((point) => {
          const value = toNumber(point.close);
          return value === null ? [] : [{ time: point.day, value }];
        }),
      })),
    [compared, comparedFigures.data],
  );

  // While comparing, every line from the first session all of them have.
  // Each is read in per cent from the first session shown, and a line that
  // began later started at nought beside a price already far from it (the
  // owner, 2026-11-08: an instrument with less history was "hard to
  // compare"). The whole history is back once the comparison is.
  const shared = useMemo(() => {
    const points = chart.data?.points ?? [];
    const mainFirst = points[0]?.day;
    const firsts = extra.flatMap((line) =>
      line.points[0] === undefined ? [] : [line.points[0].time],
    );
    if (mainFirst === undefined || firsts.length === 0) {
      return null;
    }
    const start = firsts.reduce((latest, day) => (day > latest ? day : latest), mainFirst);
    return {
      start,
      // Whether the price lost sessions to it, which the reader is told.
      cut: start > mainFirst,
      points: points.filter((point) => point.day >= start),
      extra: extra.map((line) => ({
        ...line,
        points: line.points.filter((point) => point.time >= start),
      })),
    };
  }, [chart.data, extra]);

  // Only a company has corporate actions; its bonuses and splits are marked.
  const company = what.kind === "company";
  const loadActions = useCallback(
    () => (company ? fetchCorporateActions(instrumentKey) : Promise.resolve([])),
    [company, instrumentKey],
  );
  const actions = useResource(loadActions);
  const markers = useMemo(() => actionMarkers(actions.data ?? []), [actions.data]);

  const add = (hit: SearchHit): void => {
    setCompared((now) =>
      now.some((one) => one.key === hit.key) || now.length >= MOST_COMPARED
        ? now
        : [...now, { key: hit.key, label: hit.label }],
    );
  };

  // The instrument and what is laid over it: what leads the bar over the
  // chart (`PriceChart`), the span going under the plot.
  const lead = (
    <>
      <Named what={what} symbol={symbol} />
      {onChart !== undefined && (
        <FormulaBox
          // Its own text per chart, started from the formula charted.
          key={instrumentKey}
          written={what.kind === "formula" ? what.formula : ""}
          onChart={onChart}
        />
      )}
      <div className="w-40">
        <InstrumentPicker
          label="Compare with"
          placeholder="Compare with…"
          kinds={["company", "index"]}
          excluded={[instrumentKey, ...compared.map((one) => one.key)]}
          onPick={add}
        />
      </div>
      {compared.map((one) => (
        <Chip
          key={one.key}
          removeLabel={`Stop comparing with ${one.label}`}
          onRemove={() => {
            setCompared((now) => now.filter((other) => other.key !== one.key));
          }}
        >
          {one.label}
        </Chip>
      ))}
      {compared.length > 0 && (
        <span className="text-xs text-muted-foreground">
          Read in per cent from the first session shown
          {shared?.cut === true && `, from ${formatDay(shared.start)}, the first every line has`}.
        </span>
      )}
    </>
  );

  return (
    <section aria-label={`${symbol}, charted`} className="space-y-3">
      {chart.error !== null ? (
        <>
          <div className="flex flex-wrap items-center gap-2">{lead}</div>
          <Failed message={chart.error} />
        </>
      ) : (
        <PriceChart
          // A fresh chart per instrument, so one company's zoom is not
          // carried over to the next.
          key={instrumentKey}
          points={shared?.points ?? chart.data?.points ?? null}
          forecast={forecast.data ?? null}
          loading={chart.loading}
          instrument={{
            label: symbol,
            symbol: onTradingView?.symbol,
            derived: onTradingView?.derived,
            linkReads: "service",
          }}
          extra={shared?.extra ?? extra}
          markers={markers}
          drawingsOf={instrumentKey}
          takesKeys={takesKeys}
          // Only an instrument can be put on a list.
          {...(instrument ? { listsOf: { instrumentKey, symbol } } : {})}
          lead={lead}
          trail={controls}
          range={
            <RangeSelector
              ranges={PRICE_RANGES}
              sessions={sessions}
              onChange={setSessions}
              label="History"
            />
          }
          {...(sync === undefined ? {} : { sync })}
          {...(height === undefined ? {} : { height })}
        />
      )}
    </section>
  );
}

/**
 * What is charted, named: a company or an index leading to its page, a
 * sector leading to its page with how its line is built and the way to its
 * companies, a formula as it was written.
 */
function Named({ what, symbol }: { what: Chartable; symbol: string }): React.JSX.Element {
  if (what.kind === "formula") {
    return (
      <span className="mr-2 flex items-center gap-1 text-lg font-semibold">
        {what.formula}
        <Hint term="how a formula is charted" text={FORMULA_MEANING} className="font-normal" />
      </span>
    );
  }
  if (what.kind === "sector") {
    return (
      <span className="mr-2 flex items-center gap-2">
        <Link
          to={populationPath("sector", what.sector)}
          className="text-lg font-semibold text-primary hover:underline"
        >
          {what.sector}
        </Link>
        <Hint term="how this line is built" text={SECTOR_LINE_MEANING} />
        <Link
          to={keptListPath(
            { kind: "sector", key: what.sector },
            { from: ALL_SECTORS, view: "chart" },
          )}
          className="text-xs text-primary hover:underline"
        >
          Its companies
        </Link>
      </span>
    );
  }
  return (
    <Link
      to={what.kind === "index" ? populationPath("index", what.key) : companyPath(what.key, symbol)}
      className="mr-2 text-lg font-semibold text-primary hover:underline"
    >
      {symbol}
    </Link>
  );
}

/**
 * A box to type a formula into, charted on Enter: `RELIANCE/TCS`, a
 * company against an index, a sector's share of another.
 */
function FormulaBox({
  written,
  onChart,
}: {
  written: string;
  onChart: (key: string) => void;
}): React.JSX.Element {
  const [typed, setTyped] = useState(written);
  const chart = (event: SyntheticEvent): void => {
    event.preventDefault();
    if (typed.trim() !== "") {
      onChart(formulaKey(typed));
    }
  };
  return (
    <form onSubmit={chart} className="flex items-center gap-1">
      <input
        aria-label="Formula to chart"
        placeholder="Formula: RELIANCE/TCS"
        title="Chart arithmetic over companies, indices and sectors: + - * / and brackets. Put a name with a space in square brackets, as [Nifty 50]. Press Enter."
        value={typed}
        onChange={(event) => {
          setTyped(event.target.value);
        }}
        // Its keys are typing: not the list's arrows or a drawing tool's.
        className="h-8 w-44 rounded-md border bg-background px-2 text-sm"
      />
    </form>
  );
}
