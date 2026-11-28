/**
 * The one chart.
 *
 * Every chart in this application is this component with different series:
 * a price history, a comparison, an indicator over time, a backtest's
 * equity curve. Creating the chart, theming it, tearing it down, the empty
 * and loading states, the legend and the way out to TradingView are
 * decided here once, so a chart learned on one screen is already
 * understood on the next.
 *
 * Callers describe what to draw rather than how. A second, nearly
 * identical chart is a bug in this codebase rather than a shortcut -- it
 * is how two screens start disagreeing about what a falling price looks
 * like, and about which series is which colour.
 */

import {
  AreaSeries,
  BarSeries,
  BaselineSeries,
  CandlestickSeries,
  ColorType,
  CrosshairMode,
  HistogramSeries,
  type IChartApi,
  type IRange,
  type ISeriesApi,
  type LineWidth,
  LineSeries,
  LineStyle,
  type MouseEventParams,
  type PriceFormatCustom,
  PriceScaleMode,
  type SeriesMarker,
  type SeriesType,
  type Time,
  createChart,
  createSeriesMarkers,
} from "lightweight-charts";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { ImageDown, RotateCcw } from "lucide-react";

import type { ChartScale } from "@/components/ChartControls";
import type { ChartMarker } from "@/lib/chartMarkers";
import type { ChartSync, SyncedChart } from "@/lib/chartSync";

import { Hint } from "@/components/Hint";
import { TradingViewLink } from "@/components/TradingViewLink";
import { type CandleReading, candleReadings, writtenChange } from "@/lib/candleReading";
import { AVERAGE_WIDTH, FALL, NEUTRAL, PRICE_WIDTH, RISE, THRESHOLD } from "@/lib/chartPalette";
import { tokenColour, translucent } from "@/lib/tokenColour";
import { formatCount, formatDay, formatPrice, formatWhole } from "@/lib/format";
import { useTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";

/** How opaque volume bars are drawn: faint, under the price. */
const BAR_OPACITY = 0.35;

/** One session of a candle series. */
export interface Candle {
  time: string;
  open: number;
  high: number;
  low: number;
  close: number;
}

/** One point of a line or a bar. */
export interface Point {
  time: string;
  value: number;
  /** A per-bar colour, for a histogram whose bars mean two things. */
  color?: string;
  /**
   * The figures behind this one, written under it in the crosshair
   * reading. A derived value -- a ratio, a share, a spread -- loses what
   * it was computed from, and the raw counts are usually the thing a
   * reader wants back at the moment they ask about one session.
   */
  detail?: string;
}

/** A horizontal rule on a series, such as an oscillator's thresholds. */
export interface Threshold {
  value: number;
  label?: string;
}

/** What every series carries, whatever its shape. */
interface Common {
  label: string;
  /**
   * What the series is and how far to trust it, behind a mark beside its
   * legend entry: a forecast's range and record, which under every chart
   * took lines the chart was short of (the owner, 2026-11-08).
   */
  about?: React.ReactNode;
  /**
   * Which pane to draw in. Nought is the main one; anything else gets a
   * band of its own underneath, which is what an oscillator on a nought
   * to a hundred scale needs -- drawn over a price it would be a flat
   * line along the bottom.
   */
  pane?: number;
  /** Rules to draw across the series, such as 30 and 70 on an RSI. */
  thresholds?: Threshold[];
  /**
   * What this series' figures are, when they are not the chart's own.
   * A chart with panes can hold two units at once -- a percentage over an
   * oscillator -- and the unit belongs to the series rather than to the
   * frame around it.
   */
  scale?: Scale;
}

/** Something to draw, and what to call it. */
export type Series =
  | (Common & {
      kind: "candles";
      points: Candle[];
      /** Rising sessions drawn as outlines, falling ones filled. */
      hollow?: boolean;
    })
  | (Common & { kind: "ohlc"; points: Candle[] })
  | (Common & {
      kind: "baseline";
      points: Point[];
      /** Above it is drawn as a rise, below as a fall; the first point when absent. */
      base?: number;
      /** Pixels, one to four; the price's own when absent. */
      width?: number;
    })
  | (Common & {
      kind: "line";
      colour: string;
      points: Point[];
      /** Pixels, one to four; an average's hairline when absent. */
      width?: number;
      /** Drawn in dashes: a line that is not a record, such as a forecast. */
      dashed?: boolean;
    })
  | (Common & {
      kind: "area";
      colour: string;
      points: Point[];
      /** Pixels, one to four; the price's own when absent. */
      width?: number;
    })
  | (Common & { kind: "bars"; points: Point[] });

/**
 * What a chart's figures are, which decides how they are written: a price,
 * a change in per cent (signed), a count, a share in per cent (a level,
 * unsigned: 45.2% of contracts long did not rise by 45.2%), or a sum in
 * rupees crore (whole and grouped: the market's revenue on the price scale
 * read "15000000.00").
 */
export type Scale = "price" | "percent" | "count" | "share" | "crore";

/** What the crosshair is over, what each series was worth, and where it is. */
interface Hovered {
  day: string;
  figures: { label: string; colour: string; value: number; scale: Scale; detail?: string }[];
  /** Where in the plot the crosshair sits, and how big the plot is. */
  at: { x: number; y: number; width: number; height: number };
}

/** An instrument a chart draws, and how to leave for it. */
export interface ChartInstrument {
  label: string;
  /** What TradingView calls it, when this platform knows. */
  symbol?: string | undefined;
  /** Whether that symbol was guessed rather than confirmed. */
  derived?: boolean | undefined;
  /** What its link out reads: its label, or the service's name (`TradingViewLink`). */
  linkReads?: "label" | "service" | undefined;
}

interface ChartProps {
  series: Series[];
  /** The instruments drawn, offered as links out. */
  instruments?: ChartInstrument[];
  /** Extra readings beside the legend, such as each line's total return. */
  readings?: { label: string; value: string; tone?: "gain" | "loss" }[];
  loading?: boolean;
  /** What to say when there is nothing to draw. */
  empty?: string;
  /**
   * What the figures are, which decides how the axis and the crosshair
   * reading are written. A count is written whole: two decimal places on
   * a number of companies is noise pretending to be precision.
   */
  scale?: Scale;
  /** How tall each pane past the first is drawn. */
  paneHeight?: number;
  height?: number;
  /**
   * Lay the chart out as a trading screen does (the owner, 2026-11-08:
   * "something like how trading view does"): the legend over the plot's
   * top-left corner rather than a row above it, and under the plot one bar
   * holding `start` at its left (a range) and, at its right, the chart's
   * own actions and then `end` (the price axis's layout). The bar stays
   * while the chart is loading or empty, so a range can still be changed.
   * Absent, the legend and the actions are a row above the plot.
   */
  framed?: { start?: React.ReactNode; end?: React.ReactNode };
  /** How the price axis is laid out; by price unless asked. */
  priceScale?: ChartScale;
  /** Whether the price axis runs upside down. */
  inverted?: boolean;
  /**
   * Work done on the chart each time it is built -- markers, drawings, a
   * second chart kept in step -- given the chart and the first series
   * drawn, which is the price. The chart is rebuilt whenever what it
   * draws or the theme changes, so this is called again then; what it
   * returns is called when that build is torn down. Keep it stable
   * (`useCallback`), or the chart is rebuilt on every render.
   */
  decorate?: (
    chart: IChartApi,
    price: ISeriesApi<SeriesType> | undefined,
  ) => (() => void) | undefined;
  /** What a saved image is called; "chart" unless given. */
  imageName?: string;
  /** Marks on the first series, the price: trades, corporate actions. */
  markers?: ChartMarker[];
  /** A group of charts this one keeps in step with: crosshair and span. */
  sync?: ChartSync;
  className?: string;
}

const DEFAULT_HEIGHT = 360;

/** No marks, kept as one value so a chart without them is not rebuilt each render. */
const NO_MARKERS: ChartMarker[] = [];

/**
 * Hand marks to the library: in time order, as it requires, coloured by the
 * palette's rise and fall.
 *
 * @param markers - The marks, in any order.
 * @returns The library's markers.
 */
function libraryMarkers(markers: readonly ChartMarker[]): SeriesMarker<Time>[] {
  const colours = {
    gain: tokenColour(RISE),
    loss: tokenColour(FALL),
    neutral: tokenColour(NEUTRAL),
  };
  const shapes = { up: "arrowUp", down: "arrowDown", circle: "circle" } as const;
  return [...markers]
    .sort((one, other) => one.time.localeCompare(other.time))
    .map((one) => ({
      time: one.time,
      position: one.position === "above" ? "aboveBar" : "belowBar",
      shape: shapes[one.shape],
      color: colours[one.tone],
      text: one.text,
    }));
}

/** The library's mode for each way the price axis can be laid out. */
const SCALE_MODES: Record<ChartScale, PriceScaleMode> = {
  linear: PriceScaleMode.Normal,
  log: PriceScaleMode.Logarithmic,
  percent: PriceScaleMode.Percentage,
  indexed: PriceScaleMode.IndexedTo100,
};

/**
 * The most bars of empty space to leave at each end.
 *
 * Enough to be clearly a margin rather than a rounding error on a long
 * history. A short series gets a tenth of its length, and never less than
 * half a bar: six bars either side of four yearly points left the points
 * in the middle quarter of the chart.
 */
const EDGE_BARS = 6;

/** How tall a pane past the first is drawn. */
const DEFAULT_PANE_HEIGHT = 110;

/** The scale volume and other bar series are pinned to. */
const BAR_SCALE = "bars";

/**
 * Draw the series.
 *
 * @param props - What to draw, what to call it, and how tall.
 * @returns The chart, its legend, and the way out to TradingView.
 */
export function Chart({
  series,
  instruments = [],
  readings = [],
  loading = false,
  empty = "Nothing to draw",
  scale = "price",
  paneHeight = DEFAULT_PANE_HEIGHT,
  height = DEFAULT_HEIGHT,
  priceScale = "linear",
  inverted = false,
  decorate,
  imageName = "chart",
  markers = NO_MARKERS,
  sync,
  framed,
  className,
}: ChartProps): React.JSX.Element {
  const holder = useRef<HTMLDivElement>(null);
  const chart = useRef<IChartApi | null>(null);
  // The frame the chart opens in, so "reset" has something exact to
  // return to rather than re-fitting whatever happens to be drawn.
  const opening = useRef<{ from: number; to: number } | null>(null);
  // The heights the panes were last stretched for, so building a chart and
  // a change of height each stretch them once and not twice.
  const stretchedFor = useRef<{ height: number; paneHeight: number } | null>(null);
  const [moved, setMoved] = useState(false);
  // What the crosshair is over: the session, and each series' figure on
  // it. A chart of four lines is unreadable without this -- the axis says
  // what one of them was worth and leaves the rest to be guessed at.
  const [hovered, setHovered] = useState<Hovered | null>(null);
  const { appearance } = useTheme();
  const drawable = series.filter((one) => one.points.length > 0);
  // Each candle series' readings by session, for the legend's open, high,
  // low and close (the owner, 2026-11-09: "similar to trading view"):
  // worked out once per drawing, not on every pointer move.
  const candleFigures = useMemo(
    () =>
      new Map(
        series.flatMap((one) =>
          one.kind === "candles" || one.kind === "ohlc"
            ? [[one.label, candleReadings(one.points)] as const]
            : [],
        ),
      ),
    [series],
  );
  const hasBars = drawable.some((one) => one.kind === "bars");
  // The main plot keeps its height and each pane under it adds its own
  // band, rather than every pane carving room out of one fixed height:
  // two bands in 360 pixels left the middle pane about thirty tall.
  const lowerPanes = new Set(drawable.flatMap((one) => ((one.pane ?? 0) > 0 ? [one.pane] : [])))
    .size;
  const total = height + lowerPanes * paneHeight;

  useEffect(() => {
    const element = holder.current;
    if (element === null || drawable.length === 0) {
      return undefined;
    }

    // Read from the stylesheet as the chart is built, which is every time
    // the theme changes (`appearance` below): a canvas cannot follow a
    // token by itself.
    const text = tokenColour("var(--chart-text)");
    const grid = tokenColour("var(--chart-grid)");
    const crosshair = tokenColour("var(--chart-crosshair)");
    const created = createChart(element, {
      height: total,
      layout: {
        background: { type: ColorType.Solid, color: "transparent" },
        textColor: text,
        attributionLogo: false,
      },
      grid: {
        vertLines: { color: grid },
        horzLines: { color: grid },
      },
      rightPriceScale: {
        borderVisible: false,
        // Room at the bottom only when something is pinned there.
        scaleMargins: { top: 0.08, bottom: hasBars ? 0.26 : 0.08 },
      },
      timeScale: {
        borderVisible: false,
        // Both edges deliberately unpinned. Pinned, the chart stops dead
        // at the first and last session, which makes the newest bar sit
        // flush against the price scale with nowhere to put a crosshair
        // reading, and gives a reader no room to drag the series clear of
        // either end to look at it.
        fixLeftEdge: false,
        fixRightEdge: false,
        // Down from the library's half a pixel, so a long series opens
        // whole: twenty years of closes (a backtest from 2005, a fund's
        // Max) is over five thousand points, which at half a pixel apiece
        // would not fit, and the chart opened on only its last few years.
        minBarSpacing: 0.05,
      },
      // The library's own crosshair labels are a dark navy in both themes.
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: { color: crosshair, labelBackgroundColor: crosshair },
        horzLine: { color: crosshair, labelBackgroundColor: crosshair },
      },
      autoSize: true,
    });
    chart.current = created;

    // Kept by series so the crosshair can name what it is over. The
    // library hands back the series it drew, not the label we gave it.
    const named = new Map<ISeriesApi<SeriesType>, Series>();
    for (const one of drawable) {
      named.set(draw(created, one, scale), one);
    }
    const price = [...named.keys()][0];
    if (price !== undefined && markers.length > 0) {
      createSeriesMarkers(price, libraryMarkers(markers));
    }
    created.priceScale("right").applyOptions({
      mode: SCALE_MODES[priceScale],
      invertScale: inverted,
    });

    stretchPanes(created, height, paneHeight);
    stretchedFor.current = { height, paneHeight };

    if (hasBars) {
      created.priceScale(BAR_SCALE).applyOptions({
        // Its own scale, pinned to the bottom quarter: on one scale with
        // the price, volume is either invisible or it flattens the price
        // into a line.
        scaleMargins: { top: 0.8, bottom: 0 },
        borderVisible: false,
      });
    }
    // Framed with a margin at both ends rather than flush to the data, so
    // there is somewhere to drag to and the first and last sessions are
    // not pressed against the edges of the frame.
    const longest = Math.max(...drawable.map((one) => one.points.length));
    const edge = Math.max(0.5, Math.min(EDGE_BARS, longest / 10));
    const frame = { from: -edge, to: longest - 1 + edge };
    opening.current = frame;
    created.timeScale().setVisibleLogicalRange(frame);
    setMoved(false);

    // Watching the range rather than the pointer: a reader moves the
    // chart by dragging, by the wheel, by pinching and by the keyboard,
    // and all of them end here.
    const watch = (range: { from: number; to: number } | null): void => {
      setMoved(range !== null && !sameFrame(range, frame));
    };
    created.timeScale().subscribeVisibleLogicalRangeChange(watch);

    // What each series wrote under its points, by session. Built once
    // rather than searched on every pointer move: a full history is
    // thousands of points, and a hover would walk all of them.
    const detailed = new Map<string, Map<string, string>>();
    for (const one of drawable) {
      if (one.kind === "candles" || one.kind === "ohlc") {
        continue;
      }
      const byDay = new Map<string, string>();
      for (const point of one.points) {
        if (point.detail !== undefined) {
          byDay.set(point.time, point.detail);
        }
      }
      if (byDay.size > 0) {
        detailed.set(one.label, byDay);
      }
    }

    const follow = (event: MouseEventParams): void => {
      // Off the plot entirely: cleared rather than frozen on the last
      // session it saw, which would read as a reading of right now.
      //
      // The time is narrowed rather than stringified: the library's own
      // type also admits a business-day object, and every series here is
      // handed ISO dates.
      if (typeof event.time !== "string" || event.point === undefined) {
        setHovered(null);
        return;
      }
      const day = event.time;
      const { x, y } = event.point;
      setHovered({
        day,
        at: { x, y, width: element.clientWidth, height: element.clientHeight },
        figures: [...event.seriesData]
          .map(([series, point]) => ({
            series: named.get(series),
            value: figureOf(point),
          }))
          .flatMap(({ series, value }) => {
            if (series === undefined || value === null || series.kind === "bars") {
              return [];
            }
            const detail = detailed.get(series.label)?.get(day);
            return [
              {
                label: series.label,
                colour: colourOf(series),
                value,
                scale: series.scale ?? scale,
                ...(detail === undefined ? {} : { detail }),
              },
            ];
          }),
      });
    };
    created.subscribeCrosshairMove(follow);
    const undecorate = decorate?.(created, price);
    const unsync =
      sync === undefined || price === undefined ? undefined : joinSync(sync, created, price);

    return () => {
      unsync?.();
      undecorate?.();
      created.unsubscribeCrosshairMove(follow);
      created.timeScale().unsubscribeVisibleLogicalRangeChange(watch);
      created.remove();
      chart.current = null;
      opening.current = null;
      setHovered(null);
    };
    // `drawable` is rebuilt on every render; `series` is what a caller
    // actually changes, and is what this should redraw for. Not `total` or
    // `paneHeight`: a new height is a new proportion between the panes (the
    // effect below), not a new chart. The canvas follows its holder by itself
    // (`autoSize`), and a rebuild threw away the reader's zoom each time a
    // chart was given more room.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [series, appearance, scale, hasBars, priceScale, inverted, decorate, markers, sync]);

  useEffect(() => {
    const drawn = chart.current;
    const was = stretchedFor.current;
    if (drawn === null || (was?.height === height && was.paneHeight === paneHeight)) {
      return;
    }
    stretchPanes(drawn, height, paneHeight);
    stretchedFor.current = { height, paneHeight };
  }, [height, paneHeight]);

  const reset = useCallback(() => {
    const frame = opening.current;
    if (chart.current !== null && frame !== null) {
      chart.current.timeScale().setVisibleLogicalRange(frame);
    }
  }, []);

  // The plot as drawn, drawings and markers included, as a picture to keep
  // or send; the crosshair is left out, being wherever the pointer was.
  const saveImage = (): void => {
    const canvas = chart.current?.takeScreenshot(true, false);
    if (canvas === undefined) {
      return; // Unreachable: the button exists only while a chart is drawn.
    }
    const link = document.createElement("a");
    link.href = canvas.toDataURL("image/png");
    link.download = `${imageName}.png`;
    link.click();
  };

  // The pieces, laid out either as a trading screen frames them or in a
  // row above the plot.
  const placeholder =
    drawable.length === 0 ? (
      <div
        className={cn("rounded-lg border", loading && "animate-pulse bg-muted/40", className)}
        style={{ height }}
        role="img"
        aria-label={loading ? "Chart loading" : empty}
      >
        {!loading && (
          <p className="flex h-full items-center justify-center text-sm text-muted-foreground">
            {empty}
          </p>
        )}
      </div>
    ) : null;
  const legend = (
    <ul className="flex flex-wrap gap-x-5 gap-y-1 text-xs" aria-label="Series drawn">
      {drawable
        .filter((one) => one.kind !== "bars")
        .map((one) => (
          <li key={one.label} className="flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="h-0.5 w-3 rounded"
              style={
                one.kind === "line" || one.kind === "area"
                  ? { backgroundColor: one.colour }
                  : // Candles are both colours at once.
                    { backgroundImage: `linear-gradient(90deg, ${RISE} 50%, ${FALL} 50%)` }
              }
            />
            <span className="text-muted-foreground">{one.label}</span>
            {one.about !== undefined && <Hint text={one.about} term={one.label} />}
            {(one.kind === "candles" || one.kind === "ohlc") && (
              <CandleFigures
                reading={readingAt(candleFigures.get(one.label), one.points, hovered?.day)}
                scale={one.scale ?? scale}
              />
            )}
            {readings
              .filter((reading) => reading.label === one.label)
              .map((reading) => (
                <span
                  key={reading.label}
                  className={cn(
                    "tabular font-medium",
                    reading.tone === "gain" && "text-gain",
                    reading.tone === "loss" && "text-loss",
                  )}
                >
                  {reading.value}
                </span>
              ))}
          </li>
        ))}
    </ul>
  );
  const actions = (
    <div className="flex flex-wrap items-center gap-3">
      {moved && (
        // Offered only once there is something to undo: a reset that
        // is always on screen is a button that does nothing nearly
        // every time it is looked at.
        <button
          type="button"
          onClick={reset}
          className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground hover:underline"
        >
          <RotateCcw className="h-3 w-3" />
          Reset view
        </button>
      )}
      <button
        type="button"
        onClick={saveImage}
        className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground hover:underline"
      >
        <ImageDown aria-hidden="true" className="h-3 w-3" />
        Save image
      </button>
      {instruments.map((instrument) => (
        <TradingViewLink
          key={instrument.label}
          label={instrument.label}
          symbol={instrument.symbol}
          derived={instrument.derived}
          reads={instrument.linkReads}
        />
      ))}
    </div>
  );
  const reading = (
    <>
      {hovered !== null && hovered.figures.length > 0 && (
        // Over the plot rather than beside it: a reading that appears
        // in the margin makes the eye leave the line it is following.
        <div
          role="group"
          aria-label="Crosshair reading"
          className="pointer-events-none absolute z-10 whitespace-nowrap rounded-md border bg-popover/95 px-2.5 py-1.5 text-xs shadow-sm"
          style={placed(hovered.at)}
        >
          <div className="mb-0.5 text-muted-foreground">{formatDay(hovered.day)}</div>
          {hovered.figures.map((figure) => (
            <div key={figure.label}>
              <div className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="h-0.5 w-3 shrink-0 rounded"
                  style={{ backgroundColor: figure.colour }}
                />
                <span className="text-muted-foreground">{figure.label}</span>
                <span className="tabular ml-auto font-medium">
                  {written(figure.value, figure.scale)}
                </span>
              </div>
              {figure.detail !== undefined && (
                <div className="tabular pl-5 text-muted-foreground">{figure.detail}</div>
              )}
            </div>
          ))}
        </div>
      )}
    </>
  );
  const plot = (
    <div
      ref={holder}
      style={{ height: total }}
      data-testid="chart"
      className="motion-safe:animate-fade-in"
      // The conventional gesture, and the one somebody tries first. The
      // button above says it is there; this is how it is reached
      // without looking away from the chart.
      onDoubleClick={reset}
    />
  );

  if (framed !== undefined) {
    return (
      <div className={cn("space-y-1.5", className)}>
        {placeholder ?? (
          <div className="relative">
            {/* Over the plot's corner, as a trading screen keeps it; only its
                marks take the pointer, so the chart under it still pans. */}
            <div className="pointer-events-none absolute top-1 left-1 z-[5] max-w-[calc(100%-5rem)] rounded bg-background/70 px-1.5 py-0.5 [&_button]:pointer-events-auto">
              {legend}
            </div>
            {reading}
            {plot}
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <div className="flex flex-wrap items-center gap-2">{framed.start}</div>
          <div className="flex flex-wrap items-center gap-3">
            {placeholder === null && actions}
            {framed.end}
          </div>
        </div>
      </div>
    );
  }

  if (placeholder !== null) {
    return placeholder;
  }

  return (
    <div className={cn("space-y-2", className)}>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        {legend}
        {actions}
      </div>
      <div className="relative">
        {reading}
        {plot}
      </div>
    </div>
  );
}

/**
 * The library's dashed line style. Named through its enum, which the chart
 * stub therefore carries: typescript-eslint 8.72 refuses a bare number, or
 * a number asserted to the enum, where a `LineStyle` is expected.
 */
const DASHED = LineStyle.Dashed;

/**
 * Keep a chart in step with a group: put the group's crosshair and span on
 * it, and tell the group when the reader moves it.
 *
 * Only the reader's own moves are told -- the library reports the crosshair
 * the group put there too, and passing that on would echo -- except leaving
 * the plot, which every chart should follow.
 *
 * @param sync - The group.
 * @param chart - The chart.
 * @param price - Its price series, whose figure the crosshair sits on.
 * @returns What takes it out of the group, called when the chart is torn down.
 */
function joinSync(sync: ChartSync, chart: IChartApi, price: ISeriesApi<SeriesType>): () => void {
  const figures = new Map<string, number>();
  for (const point of price.data()) {
    const figure = figureOf(point);
    if (typeof point.time === "string" && figure !== null) {
      figures.set(point.time, figure);
    }
  }
  const member: SyncedChart = {
    showCrosshair: (day) => {
      const figure = day === null ? undefined : figures.get(day);
      if (day === null || figure === undefined) {
        // A session this chart has no bar for is shown as no crosshair.
        chart.clearCrosshairPosition();
      } else {
        chart.setCrosshairPosition(figure, day, price);
      }
    },
    showSpan: (span) => {
      chart.timeScale().setVisibleRange(span);
    },
  };
  const leave = sync.join(member);
  const moved = (event: MouseEventParams): void => {
    if (event.point === undefined) {
      sync.crosshairMoved(member, null);
    } else if (event.sourceEvent !== undefined) {
      sync.crosshairMoved(member, typeof event.time === "string" ? event.time : null);
    }
  };
  const spanned = (range: IRange<Time> | null): void => {
    if (range !== null && typeof range.from === "string" && typeof range.to === "string") {
      sync.spanChanged(member, { from: range.from, to: range.to });
    }
  };
  chart.subscribeCrosshairMove(moved);
  chart.timeScale().subscribeVisibleTimeRangeChange(spanned);
  return () => {
    leave();
    chart.unsubscribeCrosshairMove(moved);
    chart.timeScale().unsubscribeVisibleTimeRangeChange(spanned);
  };
}

/**
 * Share a chart's height between its panes: the main plot its own height,
 * every pane under it a fixed band.
 *
 * A band, not an equal share: an oscillator is read for its shape against
 * its thresholds, and half the chart is far more room than that needs. Set
 * as stretch factors in proportion to those heights, which the library
 * honours for every pane at once; `setHeight` on the second of two bands
 * took its room back from the first.
 *
 * @param chart - The chart, with its panes built.
 * @param height - The main plot's height.
 * @param paneHeight - Each lower pane's band.
 */
function stretchPanes(chart: IChartApi, height: number, paneHeight: number): void {
  chart.panes().forEach((pane, index) => {
    pane.setStretchFactor(index === 0 ? height : paneHeight);
  });
}

/**
 * A width as the library takes it: a whole number of pixels, one to four.
 *
 * @param width - Asked for, which may be the reader's own choice.
 * @param fallback - The series' own width, when none is asked for.
 * @returns The width, rounded and held within one to four.
 */
function lineWidthOf(width: number | undefined, fallback: LineWidth): LineWidth {
  if (width === undefined) {
    return fallback;
  }
  return Math.min(4, Math.max(1, Math.round(width))) as LineWidth;
}

/**
 * Add one series to a chart.
 *
 * @param chart - The chart to add it to.
 * @param series - What to draw.
 * @param scale - What the chart's figures are, unless the series says.
 */
function draw(chart: IChartApi, series: Series, scale: Scale): ISeriesApi<SeriesType> {
  const pane = series.pane ?? 0;
  const drawn = add(chart, series, series.scale ?? scale, pane);
  for (const threshold of series.thresholds ?? []) {
    drawn.createPriceLine({
      price: threshold.value,
      color: tokenColour(THRESHOLD),
      lineWidth: AVERAGE_WIDTH,
      lineStyle: DASHED,
      axisLabelVisible: true,
      title: threshold.label ?? "",
    });
  }
  return drawn;
}

/**
 * Read one point's figure, whatever shape of series it came from.
 *
 * @param point - The point the crosshair is over.
 * @returns Its figure -- a candle's close, anything else's value -- or
 *   null on a session the series has no point for.
 */
/**
 * The candle the legend reads: the one under the crosshair, else the latest.
 *
 * @param readings - The series' readings by session.
 * @param points - Its candles, oldest first.
 * @param day - The session under the crosshair; undefined off the plot.
 * @returns The reading, or undefined for a session the series has no candle on.
 */
function readingAt(
  readings: Map<string, CandleReading> | undefined,
  points: readonly { time: string }[],
  day: string | undefined,
): CandleReading | undefined {
  const session = day ?? points.at(-1)?.time;
  return session === undefined ? undefined : readings?.get(session);
}

/**
 * A candle's open, high, low and close and its change, as a trading screen
 * writes them over its chart's corner. The change carries its sign as well
 * as its colour, so it reads the same without the colour.
 */
function CandleFigures({
  reading,
  scale,
}: {
  reading: CandleReading | undefined;
  scale: Scale;
}): React.JSX.Element | null {
  if (reading === undefined) {
    return null;
  }
  // A change is a plain amount whatever the axis: the percent scale's own
  // writer signs its figures, and the sign is added once.
  const amount = (value: number): string => written(value, scale === "percent" ? "price" : scale);
  const prices: [string, number][] = [
    ["O", reading.open],
    ["H", reading.high],
    ["L", reading.low],
    ["C", reading.close],
  ];
  return (
    <span
      className="tabular flex flex-wrap items-baseline gap-x-2"
      aria-label="Open, high, low, close"
    >
      {prices.map(([letter, value]) => (
        <span key={letter}>
          <span className="text-muted-foreground">{letter}</span>{" "}
          <span className="font-medium">{written(value, scale)}</span>
        </span>
      ))}
      {reading.change !== null && (
        <span
          className={cn(
            "font-medium",
            reading.change > 0 && "text-gain",
            reading.change < 0 && "text-loss",
          )}
        >
          {writtenChange(reading.change, reading.percent, amount)}
        </span>
      )}
    </span>
  );
}

function figureOf(point: unknown): number | null {
  const found = point as { close?: number; value?: number };
  return found.close ?? found.value ?? null;
}

/**
 * The colour a series is drawn in.
 *
 * @param series - The series.
 * @returns Its colour, or the neutral one for shapes that carry none.
 */
function colourOf(series: Series): string {
  return series.kind === "line" || series.kind === "area" ? series.colour : NEUTRAL;
}

/**
 * Add one series and hand back what was added.
 *
 * @param chart - The chart to add it to.
 * @param series - What to draw.
 * @param scale - What this series' figures are.
 * @param pane - Which pane to draw in.
 * @returns The series, so rules can be drawn across it.
 */
function add(
  chart: IChartApi,
  series: Series,
  scale: Scale,
  pane: number,
): ReturnType<IChartApi["addSeries"]> {
  if (series.kind === "candles") {
    const up = tokenColour(RISE);
    const down = tokenColour(FALL);
    const candles = chart.addSeries(
      CandlestickSeries,
      series.hollow === true
        ? {
            // A rise drawn as its outline, a fall filled: the shape tells
            // the session's direction before its colour is read.
            upColor: "rgba(0, 0, 0, 0)",
            downColor: down,
            borderVisible: true,
            borderUpColor: up,
            borderDownColor: down,
            wickUpColor: up,
            wickDownColor: down,
          }
        : {
            upColor: up,
            downColor: down,
            borderVisible: false,
            wickUpColor: up,
            wickDownColor: down,
          },
      pane,
    );
    candles.setData(series.points);
    return candles;
  }

  if (series.kind === "ohlc") {
    const bars = chart.addSeries(
      BarSeries,
      { upColor: tokenColour(RISE), downColor: tokenColour(FALL), thinBars: false },
      pane,
    );
    bars.setData(series.points);
    return bars;
  }

  if (series.kind === "baseline") {
    const up = tokenColour(RISE);
    const down = tokenColour(FALL);
    const base = series.base ?? series.points[0]?.value ?? 0;
    const baseline = chart.addSeries(
      BaselineSeries,
      {
        baseValue: { type: "price", price: base },
        topLineColor: up,
        topFillColor1: translucent(up, 0.28),
        topFillColor2: translucent(up, 0.02),
        bottomLineColor: down,
        bottomFillColor1: translucent(down, 0.02),
        bottomFillColor2: translucent(down, 0.28),
        lineWidth: lineWidthOf(series.width, PRICE_WIDTH),
        ...priceFormat(scale),
      },
      pane,
    );
    baseline.setData(series.points);
    return baseline;
  }

  if (series.kind === "bars") {
    const bars = chart.addSeries(
      HistogramSeries,
      { priceFormat: { type: "volume" }, priceScaleId: BAR_SCALE },
      pane,
    );
    // Each bar's own colour, faint: volume is context for the price, not a
    // figure to compete with it. Resolved once per colour, not per bar.
    const shades = new Map<string, string>();
    const shade = (colour: string): string => {
      const known = shades.get(colour);
      if (known !== undefined) {
        return known;
      }
      const made = translucent(tokenColour(colour), BAR_OPACITY);
      shades.set(colour, made);
      return made;
    };
    bars.setData(
      series.points.map((point) =>
        point.color === undefined ? point : { ...point, color: shade(point.color) },
      ),
    );
    return bars;
  }

  if (series.kind === "area") {
    const colour = tokenColour(series.colour);
    const area = chart.addSeries(
      AreaSeries,
      {
        lineColor: colour,
        topColor: translucent(colour, 0.33),
        bottomColor: translucent(colour, 0.02),
        lineWidth: lineWidthOf(series.width, PRICE_WIDTH),
        ...priceFormat(scale),
      },
      pane,
    );
    area.setData(series.points);
    return area;
  }

  const line = chart.addSeries(
    LineSeries,
    {
      color: tokenColour(series.colour),
      lineWidth: lineWidthOf(series.width, AVERAGE_WIDTH),
      ...(series.dashed === true ? { lineStyle: DASHED } : {}),
      lastValueVisible: false,
      priceLineVisible: false,
      ...priceFormat(scale),
    },
    pane,
  );
  line.setData(series.points);
  return line;
}

/**
 * Whether two frames are the same, allowing for the chart's own rounding.
 *
 * The library reports the range it settled on rather than the one it was
 * given, and those differ by a fraction of a bar. Compared exactly, a
 * chart would announce itself as moved the moment it was drawn.
 *
 * @param one - A frame.
 * @param other - The frame to compare it against.
 * @returns Whether they are the same frame.
 */
function sameFrame(
  one: { from: number; to: number },
  other: { from: number; to: number },
): boolean {
  return Math.abs(one.from - other.from) < 0.5 && Math.abs(one.to - other.to) < 0.5;
}

/** How far the reading sits from the cursor. */
const READING_GAP = 14;

/**
 * Place the reading beside the cursor, on whichever side has room.
 *
 * Anchored to the far edge rather than the near one when the cursor is
 * past halfway, which flips it without anybody having to know how wide it
 * is -- and its width depends on the longest instrument name in it, so
 * nobody does until it has been drawn.
 *
 * @param at - Where the crosshair is, and how big the plot is.
 * @returns Where to put the reading.
 */
function placed(at: Hovered["at"]): React.CSSProperties {
  const past = { right: at.x > at.width / 2, bottom: at.y > at.height / 2 };
  return {
    left: past.right ? undefined : at.x + READING_GAP,
    right: past.right ? at.width - at.x + READING_GAP : undefined,
    top: past.bottom ? undefined : at.y + READING_GAP,
    bottom: past.bottom ? at.height - at.y + READING_GAP : undefined,
  };
}

/**
 * How the axis should format a scale.
 *
 * @param scale - What the figures are.
 * @returns The options to pass the library, which are none for a price --
 *   its own default. A count's axis is written whole, as its reading is:
 *   left to the default it read "40.00" people.
 */
function priceFormat(scale: Scale): {
  priceFormat?:
    { type: "percent" | "price"; precision?: number; minMove?: number } | PriceFormatCustom;
} {
  if (scale === "percent" || scale === "share") {
    return { priceFormat: { type: "percent" } };
  }
  if (scale === "crore") {
    return { priceFormat: { type: "custom", formatter: formatWhole, minMove: 1 } };
  }
  return scale === "count" ? { priceFormat: { type: "price", precision: 0, minMove: 1 } } : {};
}

/**
 * Write one figure the way its scale is read.
 *
 * @param value - The figure.
 * @param scale - What it is.
 * @returns The figure, written.
 */
function written(value: number, scale: Scale): string {
  if (scale === "percent") {
    return `${value > 0 ? "+" : ""}${value.toFixed(2)}%`;
  }
  if (scale === "share") {
    return `${value.toFixed(1)}%`;
  }
  if (scale === "crore") {
    return formatWhole(value);
  }
  // A count is whole: two decimal places on a number of companies is
  // noise pretending to be precision.
  return scale === "count" ? formatCount(Math.round(value)) : formatPrice(String(value));
}
