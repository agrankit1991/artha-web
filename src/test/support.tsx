/**
 * Shared test helpers.
 *
 * The platform is stubbed at `fetch`, which is the one boundary this
 * application has. Stubbing anything closer in -- the api module, say --
 * would test the components against a fiction the platform never sends.
 */

import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { type Mock, vi } from "vitest";

import { ThemeProvider } from "@/lib/theme";

import type {
  Account,
  BacktestDetail,
  BacktestPeriod,
  BacktestPeriodDetail,
  BacktestStreak,
  BacktestSummary,
  BandRecord,
  BreadthGrid,
  BreadthResponse,
  BreadthSession,
  ChartPoint,
  Company,
  CompanySnapshot,
  CompanyValuation,
  CompanyValuationHistory,
  Comparison,
  ContractSummary,
  CorporateAction,
  Derived,
  Earnings,
  EarningsPeriod,
  Fund as FundResponse,
  FundGroup,
  FundGroupStanding,
  FutureContract,
  GrowthFigure,
  HeatmapTile,
  HeldBy,
  IndexSummary,
  InstitutionalFlow,
  InstrumentOverview,
  InstrumentSummary,
  Member,
  MemberValuation,
  MentionedInstrument,
  MoverPanel,
  MoverRow,
  MoversResponse,
  NewsItem,
  NewsPage,
  Offering,
  Participation,
  Performance,
  Population,
  PopulationValuation,
  PriceBands,
  PriceSeries,
  Scheme,
  SchemePage,
  ScopeBreadth,
  ScopeOptions,
  ScreenField,
  ScreenHit,
  ScreenPage,
  SectorEarnings,
  SectorRotation,
  SectorSummary,
  Statement,
  StrategyDetail,
  StrategyExplanation,
  StrategyRequest,
  StrategyResult,
  StrategySummary,
  MarketPhaseView,
  PhaseCall,
  PhaseReview,
  PhaseStarts,
  StrategyPhaseStarts,
  StrategyYear,
  TrailingReturns,
  UnderlyingSummary,
  ValuationSession,
  WatchedInstrument,
  WatchlistPage,
  WatchlistChoice,
  WatchlistSummary,
  YearReview,
} from "@/api/client";

/** A reply the stubbed platform should give to a path. */
export interface Reply {
  status?: number;
  /** A fixed body, whatever was asked for. */
  body?: unknown;
  /**
   * A body worked out from the path, for an endpoint whose answer depends
   * on the query. A stub that always returns the first page answers a
   * different question from the platform and hides whatever depended on
   * the difference.
   */
  bodyFor?: (path: string, method: string) => unknown;
  /** A status worked out the same way, for a write that is refused where the read is not. */
  statusFor?: (path: string, method: string) => number;
}

/**
 * The stubbed `fetch`: callable as the application calls it -- always with a
 * relative path, since every request goes through `src/api/` -- and a mock
 * to assert on.
 */
export type PlatformStub = Mock<(input: string, init?: RequestInit) => Promise<Response>>;

/**
 * Stub `fetch` with a table of replies, matched by path prefix.
 *
 * @param replies - Path prefix to reply. A path with no entry answers 404,
 *   which is what an unexpected request should look like.
 * @returns The mock, so a test can assert on what was requested.
 */
export function stubPlatform(replies: Record<string, Reply>): PlatformStub {
  const mock = vi.fn((path: string, init?: RequestInit) => {
    const match = Object.keys(replies)
      .sort((a, b) => b.length - a.length)
      .find((prefix) => path.startsWith(prefix));
    const reply: Reply = match === undefined ? { status: 404 } : (replies[match] ?? {});
    const status = reply.statusFor?.(path, init?.method ?? "GET") ?? reply.status ?? 200;
    const body =
      reply.bodyFor === undefined ? reply.body : reply.bodyFor(path, init?.method ?? "GET");
    return Promise.resolve({
      ok: status >= 200 && status < 300,
      status,
      json: () => Promise.resolve(body === undefined ? {} : body),
    } as Response);
  });
  vi.stubGlobal("fetch", mock);
  return mock;
}

/** An account to be signed in as. */
export const ACCOUNT: Account = {
  account_id: 1,
  email: "tester@example.com",
  display_name: "Tester",
  is_owner: true,
};

/** Build a mover row. */
export function moverRow(overrides: Partial<MoverRow> = {}): MoverRow {
  return {
    instrument_key: "NSE_EQ|INE002A01018",
    symbol: "RELIANCE",
    name: "Reliance Industries",
    rank: 1,
    value: "8.250000",
    streak: 3,
    close: "1294.900000",
    change_percent: "8.250000",
    ...overrides,
  };
}

/** Build one mover list. */
export function panel(overrides: Partial<MoverPanel> = {}): MoverPanel {
  return {
    name: "top-gainers",
    as_of: "2026-09-18",
    universe: "liquid",
    rows: [moverRow()],
    ...overrides,
  };
}

/** Build a movers response carrying every list the API returns. */
export function moversResponse(panels: MoverPanel[] = [panel()]): MoversResponse {
  return { scope_kind: "companies", scope_key: null, panels };
}

/** Build the scope options. */
export function scopeOptions(overrides: Partial<ScopeOptions> = {}): ScopeOptions {
  return {
    sectors: [{ key: "IT - Software", label: "IT - Software" }],
    indices: [{ key: "NSE_INDEX|Nifty 50", label: "Nifty 50" }],
    ...overrides,
  };
}

/** Build an instrument's derived figures. */
export function overview(overrides: Partial<InstrumentOverview> = {}): InstrumentOverview {
  return {
    instrument_key: "NSE_INDEX|Nifty 50",
    as_of: "2026-09-18",
    sessions: 410,
    day: {
      open: "24700.000000",
      high: "24850.000000",
      low: "24690.000000",
      close: "24812.400000",
      previous_close: "24659.000000",
      volume: 0,
      change: "153.400000",
      change_percent: "0.620000",
      range_percent: "0.640000",
      gap_percent: "0.160000",
    },
    returns: {
      one_week: "1.100000",
      one_month: "2.400000",
      three_months: "5.900000",
      six_months: "9.200000",
      one_year: "14.300000",
      year_to_date: "11.700000",
    },
    year_range: {
      high: "25100.000000",
      high_day: "2026-08-04",
      low: "21400.000000",
      low_day: "2025-11-07",
      from_high_percent: "-1.150000",
      from_low_percent: "15.900000",
      max_drawdown_percent: "-8.200000",
    },
    trend: {
      sma_20: "24600.000000",
      sma_50: "24300.000000",
      sma_200: "23500.000000",
      from_sma_50_percent: "2.100000",
      from_sma_200_percent: "5.600000",
      sessions_above_sma_200: 61,
      consecutive_rises: 2,
      consecutive_falls: 0,
    },
    volume: {
      average_week: "0.00",
      average_month: "0.00",
      average_quarter: "0.00",
      relative_to_average: null,
    },
    risk: {
      average_true_range: "180.000000",
      deviation_20: "120.000000",
      volatility_month: "11.400000",
      volatility_year: "13.900000",
    },
    momentum: {
      rsi: "58.200000",
      macd: "42.000000",
      macd_signal: "38.000000",
      macd_histogram: "4.000000",
    },
    ...overrides,
  };
}

/** Build one session's breadth counts. */
export function breadthSession(overrides: Partial<BreadthSession> = {}): BreadthSession {
  return {
    as_of: "2026-09-18",
    instruments: 100,
    advancing: 60,
    declining: 35,
    unchanged: 5,
    advancing_volume: 600,
    declining_volume: 400,
    new_highs: 12,
    new_lows: 3,
    above_sma_20: "58.000000",
    above_sma_50: "54.000000",
    above_sma_200: "62.000000",
    advance_decline_ratio: "1.714286",
    net_advance_percent: "26.315789",
    arms_index: "0.857143",
    advance_decline_line: "1250",
    mcclellan_oscillator: "42.500000",
    ...overrides,
  };
}

/** The date a given number of days before the latest counted session. */
function sessionDay(daysBefore: number): string {
  const day = new Date("2026-09-18T00:00:00Z");
  day.setUTCDate(day.getUTCDate() - daysBefore);
  return day.toISOString().slice(0, 10);
}

/** Build a breadth reading with a run behind it. */
export function breadth(overrides: Partial<BreadthResponse> = {}): BreadthResponse {
  const length = 40;
  const sessions = Array.from({ length }, (_unused, index) =>
    breadthSession({
      as_of: sessionDay(length - 1 - index),
      advance_decline_line: String(1000 + index * 10),
      mcclellan_oscillator: index < length - 2 ? null : String(index),
    }),
  );
  return {
    scope_kind: "companies",
    scope_key: null,
    latest: sessions[sessions.length - 1] ?? null,
    sessions,
    advance_decline_line: "1390",
    mcclellan_oscillator: "39",
    mcclellan_summation: "500",
    breadth_thrust: "0.62",
    high_low_index: "80",
    regime: "risk-on",
    percentiles: {
      sessions: 6621,
      above_sma_20: "64.00",
      above_sma_50: "58.00",
      above_sma_200: "71.00",
    },
    ...overrides,
  };
}

/** Build one population's place in a grid. */
export function scopeBreadth(overrides: Partial<ScopeBreadth> = {}): ScopeBreadth {
  return {
    scope_key: "IT - Software",
    instruments: 42,
    advancing: 30,
    declining: 12,
    above_sma_200: "76.190000",
    above_sma_50: "61.900000",
    above_sma_20: "52.380000",
    regime: "over-extended",
    rotation: "4.500000",
    ...overrides,
  };
}

/** Build two headline indices' participation over two sessions. */
export function participation(overrides: Partial<Participation> = {}): Participation {
  return {
    days: ["2026-09-17", "2026-09-18"],
    populations: [
      {
        scope_kind: "index",
        scope_key: "NSE_INDEX|Nifty 50",
        above_sma_20: ["41.0", "45.0"],
        above_sma_50: ["52.0", "55.0"],
        above_sma_200: ["60.0", "62.0"],
      },
    ],
    ...overrides,
  };
}

/** Build a grid of populations. */
export function breadthGrid(overrides: Partial<BreadthGrid> = {}): BreadthGrid {
  return {
    scope_kind: "sector",
    as_of: "2026-09-18",
    compared_with: "2026-09-11",
    scopes: [
      scopeBreadth(),
      scopeBreadth({
        scope_key: "Pharmaceuticals",
        instruments: 61,
        advancing: 20,
        declining: 38,
        above_sma_200: "31.100000",
        above_sma_50: "24.500000",
        regime: "risk-off",
        rotation: "-8.200000",
      }),
    ],
    ...overrides,
  };
}

/** Build a news article. */
export function newsItem(overrides: Partial<NewsItem> = {}): NewsItem {
  return {
    url: "https://upstox.com/news/oil",
    headline: "Refiners lead the index higher",
    summary: "Crude eased overnight and the refiners opened strongly.",
    thumbnail_url: null,
    published_at: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
    mentions: [{ instrument_key: "NSE_EQ|INE002A01018", symbol: "RELIANCE" }],
    ...overrides,
  };
}

/** Build a page of the news feed. */
export function newsPage(overrides: Partial<NewsPage> = {}): NewsPage {
  return {
    total: 1,
    limit: 12,
    offset: 0,
    items: [newsItem()],
    ...overrides,
  };
}

/** Build a run of articles, each an hour older than the one before. */
export function newsItems(count: number): NewsItem[] {
  return Array.from({ length: count }, (_unused, index) =>
    newsItem({
      url: `https://upstox.com/news/a${String(index)}`,
      headline: `Headline ${String(index)}`,
      published_at: new Date(Date.now() - (index + 1) * 3_600_000).toISOString(),
    }),
  );
}

/** Build a company offered as a news filter. */
export function mentionedInstrument(
  overrides: Partial<MentionedInstrument> = {},
): MentionedInstrument {
  return {
    instrument_key: "NSE_EQ|INE467B01029",
    symbol: "TCS",
    name: "Tata Consultancy Services",
    articles: 12,
    ...overrides,
  };
}

/** Build a set of trailing returns. */
export function trailing(scale = 1): TrailingReturns {
  return {
    one_week: String(1 * scale),
    one_month: String(2 * scale),
    three_months: String(3 * scale),
    six_months: String(4 * scale),
    one_year: String(5 * scale),
    year_to_date: String(6 * scale),
  };
}

/** Trailing returns with no window computed, as a young listing has. */
export function blankReturns(): TrailingReturns {
  return {
    one_week: null,
    one_month: null,
    three_months: null,
    six_months: null,
    one_year: null,
    year_to_date: null,
  };
}

/** Build one company in a population. */
export function member(overrides: Partial<Member> = {}): Member {
  return {
    instrument_key: "NSE_EQ|INE002A01018",
    symbol: "RELIANCE",
    name: "Reliance Industries",
    close: "1294.900000",
    change_percent: "2.500000",
    volume: 9799528,
    one_week: "1.100000",
    one_month: "2.400000",
    three_months: "5.900000",
    one_year: "14.300000",
    from_high_percent: "-8.200000",
    from_low_percent: "15.900000",
    from_sma_200_percent: "5.600000",
    as_of: "2026-09-18",
    ...overrides,
  };
}

/** Build a comparison against one benchmark. */
export function comparison(overrides: Partial<Comparison> = {}): Comparison {
  return {
    instrument_key: "NSE_INDEX|Nifty 500",
    scope_kind: "index",
    scope_key: "NSE_INDEX|Nifty 500",
    label: "Nifty 500",
    role: "Whole market",
    returns: trailing(),
    relative: trailing(2),
    ...overrides,
  };
}

/** Build a population's performance. */
export function performance(overrides: Partial<Performance> = {}): Performance {
  return {
    basis: "index",
    returns: trailing(3),
    against: [comparison()],
    ...overrides,
  };
}

/** Build one index or sector. */
export function population(overrides: Partial<Population> = {}): Population {
  return {
    scope_kind: "index",
    scope_key: "NSE_INDEX|Nifty Bank",
    name: "Nifty Bank",
    category: "SECTORAL",
    description: "The most liquid and large capitalised Indian banking stocks.",
    instrument_key: "NSE_INDEX|Nifty Bank",
    performance: performance(),
    members: [member(), member({ instrument_key: "NSE_EQ|INE467B01029", symbol: "TCS" })],
    ...overrides,
  };
}

/** Build one company. */
export function company(overrides: Partial<Company> = {}): Company {
  return {
    instrument_key: "NSE_EQ|INE002A01018",
    isin: "INE002A01018",
    symbol: "RELIANCE",
    name: "Reliance Industries",
    description: "Refining, petrochemicals, retail and telecommunications.",
    sector: "Refineries",
    listings: [
      { instrument_key: "NSE_EQ|INE002A01018", exchange: "NSE", symbol: "RELIANCE" },
      { instrument_key: "BSE_EQ|INE002A01018", exchange: "BSE", symbol: "RELIANCE" },
    ],
    indices: [{ instrument_key: "NSE_INDEX|Nifty 50", name: "Nifty 50" }],
    size_rank: 1,
    size_bucket: "LARGE",
    momentum_score: 72,
    performance: {
      basis: "company",
      returns: trailing(),
      against: [
        comparison({
          instrument_key: null,
          scope_kind: "sector",
          scope_key: "Refineries",
          label: "Refineries",
          role: "Its sector",
        }),
        comparison(),
      ],
    },
    peers: [member({ instrument_key: "NSE_EQ|INE029A01011", symbol: "BPCL", name: "BPCL" })],
    ...overrides,
  };
}

/** Build one statement over two periods. */
export function statement(overrides: Partial<Statement> = {}): Statement {
  return {
    statement: "INCOME_STATEMENT",
    basis: "CONSOLIDATED",
    frequency: "YEARLY",
    line_items: ["Revenue", "Profit After Tax"],
    periods: [
      {
        period_end: "2026-03-31",
        figures: [
          { line_item: "Revenue", value: "120.000000", units: "crore" },
          { line_item: "Profit After Tax", value: "12.000000", units: "crore" },
        ],
      },
      {
        period_end: "2025-03-31",
        figures: [{ line_item: "Revenue", value: "100.000000", units: "crore" }],
      },
    ],
    ...overrides,
  };
}

/** Build one corporate event. */
export function corporateAction(overrides: Partial<CorporateAction> = {}): CorporateAction {
  return {
    kind: "DIVIDEND",
    label: "Dividend - Rs 6",
    ex_date: "2026-06-05",
    record_date: "2026-06-06",
    announced_on: "2026-05-01",
    amount: "6.000000",
    ratio: null,
    ...overrides,
  };
}

/** Build a company's valuation, on Reliance's real figures. */
export function valuation(overrides: Partial<CompanyValuation> = {}): CompanyValuation {
  const derived = (value: string | null, derivation: string): Derived => ({ value, derivation });
  return {
    as_of: "2026-09-16",
    price: "1240.000000",
    shares_outstanding: derived("1353.43", "Profit 43,851 crore ÷ EPS 32.40, standalone"),
    market_cap: derived("1678253.20", "Price 1,240.00 × 1,353.43 crore shares"),
    earnings_ttm: derived("39219.00", "Standalone net profit summed over four quarters"),
    eps_ttm: derived("28.98", "39,219 crore trailing profit ÷ 1,353.43 crore shares"),
    pe: derived("42.79", "Price 1,240.00 ÷ 28.98 trailing EPS"),
    book_value: derived("566235.00", "Shareholders' funds at Mar 2026"),
    pb: derived("2.96", "1,678,253 crore market cap ÷ 566,235 crore book value"),
    dividends_ttm: derived("6.00", "1 dividend(s) with an ex-date in the last year"),
    dividend_yield: derived("0.48", "6.00 per share ÷ price 1,240.00"),
    ...overrides,
  };
}

/** Build one public offering. */
export function offering(overrides: Partial<Offering> = {}): Offering {
  return {
    ipo_id: "veegaland-developers-limited-ipo",
    name: "Veegaland Developers IPO",
    status: "OPEN",
    issue_type: "REGULAR",
    symbol: "VEEGALAND",
    isin: "INE1JTV01015",
    industry: "Construction - Real Estate",
    issue_size: "210.00",
    minimum_price: "130.000000",
    maximum_price: "140.000000",
    cut_off_price: null,
    face_value: "10.000000",
    lot_size: 107,
    minimum_quantity: 107,
    bidding_start: "2026-09-10",
    bidding_end: "2026-09-15",
    listing_price: null,
    listing_exchange: "BSE,NSE",
    total_subscription: "15.66",
    rhp_url: "https://example.test/rhp.pdf",
    drhp_url: null,
    allotment_date: "2026-09-16",
    refund_initiation: "2026-09-17",
    listing_date: "2026-09-18",
    mandate_end: "2026-09-16",
    ...overrides,
  };
}

/** Build one mutual fund scheme. */
export function fundScheme(overrides: Partial<Scheme> = {}): Scheme {
  return {
    scheme_code: "120503",
    name: "Axis Bluechip Fund - Direct Plan - Growth",
    amc: "Axis Mutual Fund",
    category: "Open Ended Schemes(Equity Scheme - Large Cap Fund)",
    plan: "Direct Plan",
    option: "Growth Option",
    isin_growth: "INF846K01131",
    isin_reinvestment: null,
    nav: "62.500000",
    nav_date: "2026-09-18",
    returns: {
      one_month: "1.20",
      three_months: "4.50",
      one_year: "12.30",
      three_years: "10.00",
      five_years: null,
    },
    ...overrides,
  };
}

/** Build one page of schemes. */
export function schemePage(overrides: Partial<SchemePage> = {}): SchemePage {
  return {
    total: 1,
    limit: 25,
    offset: 0,
    items: [fundScheme()],
    ...overrides,
  };
}

/**
 * Every group of funds, as the platform orders them: mid caps at a 22.10%
 * yearly rate over three years, and no gold fund among those shown.
 */
export function fundGroups(): FundGroupStanding[] {
  const groups: FundGroup[] = [
    "large_cap",
    "large_and_mid_cap",
    "mid_cap",
    "small_cap",
    "flexi_cap",
    "elss",
    "sectoral",
    "index",
    "debt",
    "hybrid",
    "gold",
    "international",
  ];
  return groups.map((group) => ({
    group,
    funds: group === "gold" ? 0 : 20,
    one_year: group === "gold" ? null : group === "mid_cap" ? "8.50" : "5.00",
    three_years: group === "gold" ? null : group === "mid_cap" ? "22.10" : "12.00",
  }));
}

/** Build one scheme's record and values. */
export function fund(overrides: Partial<FundResponse> = {}): FundResponse {
  return {
    scheme: fundScheme(),
    returns: {
      one_month: "1.20",
      three_months: "4.50",
      one_year: "12.30",
      three_years: "10.00",
      five_years: null,
    },
    values: [
      { nav_date: "2026-09-16", nav: "61.000000" },
      { nav_date: "2026-09-17", nav: "61.800000" },
      { nav_date: "2026-09-18", nav: "62.500000" },
    ],
    rolling: [
      { nav_date: "2026-09-16", percent: "11.10" },
      { nav_date: "2026-09-17", percent: "11.90" },
      { nav_date: "2026-09-18", percent: "12.30" },
    ],
    rescales: [],
    ...overrides,
  };
}

/** A model's test record for one horizon: 79% inside, and a middle no better than no change. */
export function bandRecord(overrides: Partial<BandRecord> = {}): BandRecord {
  return {
    horizon: 20,
    method: "volatility-cone",
    trained_at: "2026-09-26T03:00:00+05:30",
    tested_from: "2012-01-01",
    inside_band: 0.79,
    below_low: 0.1,
    above_high: 0.11,
    pinball_loss: 2.5,
    baseline_pinball_loss: 2.5,
    median_error: 8.2,
    zero_error: 8.1,
    ...overrides,
  };
}

/** An instrument's bands from a close of 100 on 2026-09-10, five and twenty sessions ahead. */
export function priceBands(overrides: Partial<PriceBands> = {}): PriceBands {
  return {
    instrument_key: "NSE_EQ|INE002A01018",
    as_of: "2026-09-10",
    close: "100.0000",
    model_version: "2026-09-26",
    points: [
      { horizon: 5, session: "2026-09-17", low: "95.00", median: "100.50", high: "106.00" },
      { horizon: 20, session: "2026-10-08", low: "90.00", median: "101.00", high: "112.00" },
    ],
    records: [bandRecord({ horizon: 5 }), bandRecord()],
    ...overrides,
  };
}

/** Build a run of chart sessions, each a day after the last. */
export function chartPoints(count: number, start = "2026-09-01"): ChartPoint[] {
  const first = new Date(`${start}T00:00:00Z`);
  return Array.from({ length: count }, (_unused, index) => {
    const day = new Date(first);
    day.setUTCDate(first.getUTCDate() + index);
    return {
      day: day.toISOString().slice(0, 10),
      open: String(100 + index),
      high: String(104 + index),
      low: String(99 + index),
      close: String(103 + index),
      volume: 1_000_000 + index,
      sma_20: String(101 + index),
      sma_50: String(99 + index),
      sma_200: String(95 + index),
      rsi: "57.5",
    };
  });
}

/** Build a closing-price series of a given length. */
export function priceSeries(
  instrumentKey: string,
  closes: number[],
  start = "2026-03-02",
): PriceSeries {
  // Built in UTC throughout: local midnight serialised through
  // toISOString() lands on the previous day everywhere east of Greenwich,
  // which is where this application runs.
  const first = new Date(`${start}T00:00:00Z`);
  return {
    instrument_key: instrumentKey,
    points: closes.map((close, index) => {
      const day = new Date(first);
      day.setUTCDate(first.getUTCDate() + index);
      return { day: day.toISOString().slice(0, 10), close: close.toFixed(6) };
    }),
  };
}

/**
 * Render a page the way the application mounts one.
 *
 * Inside a router and the theme, because every page is: a table that links
 * to a row's own page needs somewhere for the link to point, and a chart
 * asks the theme what colour to draw its axes. A page rendered bare tests
 * a set of conditions the application never creates.
 *
 * @param ui - The page.
 * @returns What Testing Library returns.
 */
export function renderPage(
  ui: React.ReactElement,
  { at = "/" }: { at?: string } = {},
): ReturnType<typeof render> {
  return render(
    <MemoryRouter initialEntries={[at]}>
      <ThemeProvider>{ui}</ThemeProvider>
    </MemoryRouter>,
  );
}

/**
 * One growth figure, over a sample of forty.
 *
 * @param overrides - Fields to change.
 * @returns The figure.
 */
export function growthFigure(overrides: Partial<GrowthFigure> = {}): GrowthFigure {
  return {
    sample: 40,
    total: "1200.00",
    before: "1000.00",
    percent: "20.00",
    growing: "72.50",
    ...overrides,
  };
}

/**
 * One period of a population's earnings.
 *
 * @param overrides - Fields to change.
 * @returns The period.
 */
export function earningsPeriod(overrides: Partial<EarningsPeriod> = {}): EarningsPeriod {
  return {
    period_end: "2026-03-31",
    reported: 42,
    revenue: "1250.00",
    profit: "180.00",
    revenue_yoy: growthFigure(),
    profit_yoy: growthFigure({ percent: "-5.00", growing: "40.00" }),
    revenue_qoq: null,
    profit_qoq: null,
    ...overrides,
  };
}

/**
 * Three annual periods of a sector's earnings, most recent first, the
 * oldest with no comparison because nothing came before it.
 *
 * @param overrides - Fields to change.
 * @returns The series.
 */
export function earnings(overrides: Partial<Earnings> = {}): Earnings {
  return {
    scope_kind: "sector",
    scope_key: "IT - Software",
    cadence: "annual",
    companies: 92,
    same_companies: false,
    periods: [
      earningsPeriod(),
      earningsPeriod({ period_end: "2025-03-31", revenue: "1040.00", profit: "150.00" }),
      earningsPeriod({
        period_end: "2024-03-31",
        reported: 38,
        revenue: "900.00",
        profit: "120.00",
        revenue_yoy: null,
        profit_yoy: null,
      }),
    ],
    ...overrides,
  };
}

/**
 * One company on a heatmap: RELIANCE, a refiner, up 1.5% on the day.
 *
 * @param overrides - Fields to change.
 * @returns The tile.
 */
export function heatmapTile(overrides: Partial<HeatmapTile> = {}): HeatmapTile {
  return {
    instrument_key: "NSE_EQ|INE002A01018",
    symbol: "RELIANCE",
    name: "Reliance Industries",
    sector: "Refineries",
    close: "1240.00",
    market_cap: "1678254.00",
    traded_value: "1215.20",
    changes: {
      day: "1.50",
      one_week: "-2.00",
      one_month: "4.00",
      three_months: "6.00",
      year_to_date: "8.00",
      one_year: "12.00",
    },
    ...overrides,
  };
}

/**
 * One sector's latest period, for the ranking.
 *
 * @param overrides - Fields to change.
 * @returns The sector.
 */
export function sectorEarnings(overrides: Partial<SectorEarnings> = {}): SectorEarnings {
  return {
    sector: "IT - Software",
    companies: 92,
    period_end: "2026-03-31",
    revenue_yoy: growthFigure(),
    profit_yoy: growthFigure({ percent: "12.00" }),
    ...overrides,
  };
}

/**
 * One session of a valuation run.
 *
 * @param overrides - Fields to change.
 * @returns The session.
 */
export function valuationSession(overrides: Partial<ValuationSession> = {}): ValuationSession {
  return {
    day: "2026-09-16",
    price: "1240.00",
    year_end: "2026-03-31",
    eps: "32.40",
    pe: "38.27",
    book_per_share: "620.00",
    pb: "2.00",
    ...overrides,
  };
}

/**
 * Three sessions of a company's valuation run, the first before the
 * year's figures were public.
 *
 * @param overrides - Fields to change.
 * @returns The run.
 */
export function valuationHistory(
  overrides: Partial<CompanyValuationHistory> = {},
): CompanyValuationHistory {
  return {
    instrument_key: "NSE_EQ|INE002A01018",
    years: 10,
    sessions: [
      valuationSession({
        day: "2026-05-29",
        price: "1200.00",
        year_end: null,
        eps: null,
        pe: null,
        book_per_share: null,
        pb: null,
      }),
      valuationSession({ day: "2026-06-01", price: "1100.00", pe: "33.95", pb: "1.77" }),
      valuationSession(),
    ],
    pe: {
      sample: 2,
      low: "33.95",
      high: "38.27",
      median: "36.11",
      latest: "38.27",
      percentile: "100.00",
    },
    pb: {
      sample: 2,
      low: "1.77",
      high: "2.00",
      median: "1.89",
      latest: "2.00",
      percentile: "100.00",
    },
    ...overrides,
  };
}

/**
 * One index on the list of every index.
 *
 * @param overrides - Fields to change.
 * @returns The index.
 */
export function indexSummary(overrides: Partial<IndexSummary> = {}): IndexSummary {
  return {
    instrument_key: "NSE_INDEX|Nifty 50",
    symbol: "NIFTY 50",
    name: "Nifty 50",
    category: "BROAD_MARKET",
    constituents: 50,
    as_of: "2026-09-16",
    close: "25000.00",
    change_percent: "0.50",
    returns: trailing(),
    from_high_percent: "-3.10",
    ...overrides,
  };
}

/**
 * One institutional flow, a day of foreign buying and selling in the cash
 * market unless overridden.
 *
 * @param overrides - Whatever this test needs different.
 * @returns The flow.
 */
export function institutionalFlow(overrides: Partial<InstitutionalFlow> = {}): InstitutionalFlow {
  return {
    participant: "FII",
    segment: "CASH",
    period: "DAY",
    day: "2026-09-22",
    buy_amount: "9845.81",
    sell_amount: "13655.80",
    net_amount: "-3809.99",
    buy_contracts: null,
    sell_contracts: null,
    oi_contracts: null,
    oi_amount: null,
    long_contracts: null,
    short_contracts: null,
    ...overrides,
  };
}

/**
 * Three sessions of the sectors' rotation: software climbing from
 * improving into leading, banks slipping from leading into weakening, and
 * paper too thin to plot.
 *
 * @param overrides - Fields to change.
 * @returns The rotation.
 */
export function sectorRotation(overrides: Partial<SectorRotation> = {}): SectorRotation {
  return {
    days: ["2026-09-16", "2026-09-17", "2026-09-18"],
    sectors: [
      {
        sector: "Banks",
        companies: 40,
        week: ["2.00", "1.00", "-1.50"],
        month: ["5.00", "4.00", "3.00"],
        measured: [40, 40, 40],
      },
      {
        sector: "IT - Software",
        companies: 30,
        week: ["1.00", "2.00", "3.00"],
        month: ["-2.00", "-0.50", "1.50"],
        measured: [30, 30, 30],
      },
      {
        sector: "Paper",
        companies: 4,
        week: ["9.00", "9.00", "9.00"],
        month: ["9.00", "9.00", "9.00"],
        measured: [4, 4, 4],
      },
    ],
    ...overrides,
  };
}

/**
 * One sector on the list of every sector.
 *
 * @param overrides - Fields to change.
 * @returns The sector.
 */
export function sectorSummary(overrides: Partial<SectorSummary> = {}): SectorSummary {
  return {
    sector: "IT - Software",
    companies: 92,
    measured: 90,
    as_of: "2026-09-16",
    median_change_percent: "0.80",
    advancing: 60,
    declining: 25,
    unchanged: 5,
    returns: trailing(),
    median_momentum: "55",
    ...overrides,
  };
}

/**
 * One member of a population valued.
 *
 * @param overrides - Fields to change.
 * @returns The member.
 */
export function memberValuation(overrides: Partial<MemberValuation> = {}): MemberValuation {
  return {
    instrument_key: "NSE_EQ|INE002A01018",
    symbol: "RELIANCE",
    name: "Reliance Industries",
    close: "1240.00",
    change_percent: "1.50",
    market_cap: "1678254.00",
    pe: "38.27",
    pb: "2.96",
    moved: "24800.00",
    ...overrides,
  };
}

/**
 * A population of three valued: a riser, a faller and one with nothing reported.
 *
 * @param overrides - Fields to change.
 * @returns The valuation.
 */
export function populationValuation(
  overrides: Partial<PopulationValuation> = {},
): PopulationValuation {
  return {
    scope_kind: "index",
    scope_key: "NSE_INDEX|Nifty 50",
    as_of: "2026-09-16",
    companies: 3,
    valued: 2,
    market_cap: "2000000.00",
    pe_median: "30.00",
    pb_median: "4.00",
    members: [
      memberValuation(),
      memberValuation({
        instrument_key: "NSE_EQ|INE467B01029",
        symbol: "TCS",
        name: "Tata Consultancy Services",
        close: "3000.00",
        change_percent: "-2.50",
        market_cap: "321746.00",
        pe: "21.73",
        pb: "5.04",
        moved: "-8250.00",
      }),
      memberValuation({
        instrument_key: "NSE_EQ|INE000000001",
        symbol: "NEW",
        name: "Newly Listed",
        close: "100.00",
        change_percent: "0.00",
        market_cap: null,
        pe: null,
        pb: null,
        moved: null,
      }),
    ],
    ...overrides,
  };
}

/** The screenable figures a test needs: enough to build the presets from. */
export function screenFields(): ScreenField[] {
  return [
    {
      name: "close",
      label: "Close",
      group: "Session",
      unit: "price",
      record: "figures",
      path: ["day", "close"],
    },
    {
      name: "change_percent",
      label: "Change",
      group: "Session",
      unit: "percent",
      record: "figures",
      path: ["day", "change_percent"],
    },
    {
      name: "volume",
      label: "Volume",
      group: "Session",
      unit: "count",
      record: "figures",
      path: ["day", "volume"],
    },
    {
      name: "one_month",
      label: "1 month",
      group: "Returns",
      unit: "percent",
      record: "figures",
      path: ["returns", "one_month"],
    },
    {
      name: "one_year",
      label: "1 year",
      group: "Returns",
      unit: "percent",
      record: "figures",
      path: ["returns", "one_year"],
    },
    {
      name: "from_high_percent",
      label: "From 52-week high",
      group: "Range",
      unit: "percent",
      record: "figures",
      path: ["year_range", "from_high_percent"],
    },
    {
      name: "from_low_percent",
      label: "From 52-week low",
      group: "Range",
      unit: "percent",
      record: "figures",
      path: ["year_range", "from_low_percent"],
    },
    {
      name: "from_sma_50_percent",
      label: "From 50-day average",
      group: "Trend",
      unit: "percent",
      record: "figures",
      path: ["trend", "from_sma_50_percent"],
    },
    {
      name: "from_sma_200_percent",
      label: "From 200-day average",
      group: "Trend",
      unit: "percent",
      record: "figures",
      path: ["trend", "from_sma_200_percent"],
    },
    {
      name: "relative_volume",
      label: "Relative volume",
      group: "Volume",
      unit: "multiple",
      record: "figures",
      path: ["volume", "relative_to_average"],
    },
    {
      name: "rsi",
      label: "RSI (14)",
      group: "Momentum",
      unit: "points",
      record: "figures",
      path: ["momentum", "rsi"],
    },
    {
      name: "average_true_range",
      label: "Average true range (14)",
      group: "Risk",
      unit: "price",
      record: "figures",
      path: ["risk", "average_true_range"],
    },
  ];
}

/**
 * Some of the figures the strategy scans ask about, with the names,
 * groups and paths the platform's registry gives them.
 */
export function strategyFields(): ScreenField[] {
  return [
    {
      name: "momentum_12_1",
      label: "12-1 momentum",
      group: "Momentum",
      unit: "percent",
      record: "figures",
      path: ["momentum", "momentum_12_1"],
    },
    {
      name: "traded_value_average_20",
      label: "Value traded, 20-session average (before today)",
      group: "Volume",
      unit: "crore",
      record: "figures",
      path: ["volume", "traded_value_average_20"],
    },
    {
      name: "from_sma_150_percent",
      label: "From 150-day average",
      group: "Trend",
      unit: "percent",
      record: "figures",
      path: ["trend", "from_sma_150_percent"],
    },
    {
      name: "market_cap",
      label: "Market cap",
      group: "Valuation & standing",
      unit: "crore",
      record: "snapshot",
      path: ["market_cap"],
    },
    {
      name: "delivery_percent",
      label: "Delivery %",
      group: "Volume",
      unit: "percent",
      record: "snapshot",
      path: ["delivery_percent"],
    },
    {
      name: "delivery_percent_average",
      label: "Delivery %, 20-session average",
      group: "Volume",
      unit: "percent",
      record: "snapshot",
      path: ["delivery_percent_average"],
    },
  ];
}

/**
 * The Nifty 50's figures, with how far it closed from its 150-day
 * average -- what the strategies' market switch reads.
 *
 * @param fromAverage - The distance, per cent, or null for none.
 * @returns The index's overview.
 */
export function niftyFifty(fromAverage: string | null): InstrumentOverview {
  const figures = overview({ instrument_key: "NSE_INDEX|Nifty 50", as_of: "2026-09-23" });
  return {
    ...figures,
    trend: Object.assign({}, figures.trend, { from_sma_150_percent: fromAverage }),
  };
}

/**
 * A company's valuation and standing, with its delivery from the same
 * session as its figures.
 *
 * @param overrides - Fields to change.
 * @returns The snapshot.
 */
export function companySnapshot(overrides: Partial<CompanySnapshot> = {}): CompanySnapshot {
  return {
    instrument_key: "NSE_EQ|INE002A01018",
    as_of: "2026-09-22",
    market_cap: "1678254.55",
    pe: "24.31",
    pb: "2.10",
    dividend_yield: "0.40",
    size_rank: 1,
    size_bucket: "LARGE",
    momentum_score: 72,
    profit_ttm: "79020.00",
    revenue_growth: "7.10",
    delivery_percent: "61.20",
    delivery_percent_average: "55.40",
    delivery_as_of: "2026-09-22",
    ...overrides,
  };
}

/**
 * One company that met a screen.
 *
 * @param overrides - Fields to change.
 * @returns The hit.
 */
export function screenHit(overrides: Partial<ScreenHit> = {}): ScreenHit {
  return {
    instrument_key: "NSE_EQ|INE002A01018",
    symbol: "RELIANCE",
    name: "Reliance Industries",
    sector: "Refineries",
    figures: overview({ instrument_key: "NSE_EQ|INE002A01018" }),
    snapshot: null,
    ...overrides,
  };
}

/**
 * A page of one hit.
 *
 * @param overrides - Fields to change.
 * @returns The page.
 */
export function screenPage(overrides: Partial<ScreenPage> = {}): ScreenPage {
  return {
    as_of: "2026-09-16",
    total: 1,
    limit: 50,
    offset: 0,
    items: [screenHit()],
    ...overrides,
  };
}

/**
 * One watchlist on the list of lists.
 *
 * @param overrides - Fields to change.
 * @returns The list.
 */
export function watchlistSummary(overrides: Partial<WatchlistSummary> = {}): WatchlistSummary {
  return {
    watchlist_id: 1,
    name: "Long term",
    description: "Compounders",
    items: 2,
    created_at: "2026-09-01",
    folder_id: null,
    ...overrides,
  };
}

/**
 * A watchlist as a menu offers it (`/api/watchlists/choices`): the same list
 * as `watchlistSummary`, with a list kept updated marked and uncounted.
 *
 * @param overrides - Fields to change.
 * @returns The choice.
 */
export function watchlistChoice(overrides: Partial<WatchlistChoice> = {}): WatchlistChoice {
  return {
    watchlist_id: 1,
    name: "Long term",
    folder_id: null,
    followed: false,
    items: 2,
    ...overrides,
  };
}

/**
 * One instrument on a watchlist, with a target above and a stop below.
 *
 * @param overrides - Fields to change.
 * @returns The instrument.
 */
export function watchedInstrument(overrides: Partial<WatchedInstrument> = {}): WatchedInstrument {
  return {
    item_id: 11,
    instrument_key: "NSE_EQ|INE002A01018",
    symbol: "RELIANCE",
    name: "Reliance Industries",
    notes: "Retail listing ahead",
    target_price: "1500.00",
    stop_loss: "1100.00",
    tags: ["oil", "retail"],
    added_on: "2026-09-02",
    close: "1240.00",
    change_percent: "1.50",
    one_month: "4.20",
    one_year: "18.00",
    to_target_percent: "20.97",
    to_stop_percent: "-11.29",
    as_of: "2026-09-16",
    featured: false,
    added_close: "1200.00",
    since_added_percent: "3.33",
    volume: 9296079,
    section_id: null,
    ...overrides,
  };
}

/**
 * One watchlist read whole, with two instruments.
 *
 * @param overrides - Fields to change.
 * @returns The page.
 */
export function watchlistPage(overrides: Partial<WatchlistPage> = {}): WatchlistPage {
  return {
    watchlist_id: 1,
    name: "Long term",
    description: "Compounders",
    created_at: "2026-09-01",
    items: [
      watchedInstrument(),
      watchedInstrument({
        item_id: 12,
        instrument_key: "NSE_EQ|INE467B01029",
        symbol: "TCS",
        name: "Tata Consultancy Services",
        notes: null,
        target_price: null,
        stop_loss: null,
        tags: ["it"],
        close: null,
        change_percent: null,
        one_month: null,
        one_year: null,
        to_target_percent: null,
        to_stop_percent: null,
        as_of: null,
      }),
    ],
    ...overrides,
  };
}

/**
 * One list's hold on an instrument.
 *
 * @param overrides - Fields to change.
 * @returns The hold.
 */
export function heldBy(overrides: Partial<HeldBy> = {}): HeldBy {
  return { watchlist_id: 1, item_id: 11, ...overrides };
}

/**
 * One instrument, named.
 *
 * @param overrides - Fields to change.
 * @returns The instrument.
 */
export function instrumentSummary(overrides: Partial<InstrumentSummary> = {}): InstrumentSummary {
  return {
    instrument_key: "NSE_EQ|INE002A01018",
    symbol: "RELIANCE",
    name: "Reliance Industries",
    kind: "EQUITY",
    exchange: "NSE",
    ...overrides,
  };
}

/**
 * One futures contract, ten days from expiry.
 *
 * @param overrides - Fields to change.
 * @returns The contract.
 */
export function contractSummary(overrides: Partial<ContractSummary> = {}): ContractSummary {
  return {
    instrument_key: "MCX_FO|1",
    symbol: "CRUDEOIL26SEPFUT",
    expiry: "2026-10-02",
    days_to_expiry: 10,
    lot_size: 100,
    as_of: "2026-09-16",
    close: "6100.00",
    change_percent: "1.20",
    volume: 12000,
    open_interest: 12345,
    one_month: "4.50",
    ...overrides,
  };
}

/**
 * One underlying with two contracts on it.
 *
 * @param overrides - Fields to change.
 * @returns The underlying.
 */
export function underlyingSummary(overrides: Partial<UnderlyingSummary> = {}): UnderlyingSummary {
  return {
    underlying_key: "MCX_COM|294",
    symbol: "CRUDEOIL",
    name: "CRUDE OIL",
    exchange: "MCX",
    segment: "COMMODITY",
    contracts: 2,
    nearest: contractSummary(),
    ...overrides,
  };
}

/**
 * One contract with its two-contract chain.
 *
 * @param overrides - Fields to change.
 * @returns The contract page.
 */
export function futureContract(overrides: Partial<FutureContract> = {}): FutureContract {
  return {
    contract: contractSummary(),
    underlying: underlyingSummary(),
    chain: [
      contractSummary(),
      contractSummary({
        instrument_key: "MCX_FO|2",
        symbol: "CRUDEOIL26OCTFUT",
        expiry: "2026-11-02",
        days_to_expiry: 41,
        close: "6180.00",
        change_percent: "0.90",
        volume: null,
        open_interest: null,
        one_month: null,
      }),
    ],
    ...overrides,
  };
}

/**
 * A kept backtest's headline: S0010 as carded, split in 2018.
 *
 * @param overrides - Fields to change.
 * @returns The headline.
 */
export function backtestSummary(overrides: Partial<BacktestSummary> = {}): BacktestSummary {
  return {
    backtest_id: 7,
    name: "Momentum near the high",
    description: "12-1 momentum among stocks near their high.",
    benchmark: "nifty500",
    run_at: "2026-09-26T16:00:00+05:30",
    data_to: "2026-09-21",
    first_session: "2005-01-03",
    last_session: "2026-09-21",
    cagr: 26.8,
    max_drawdown: -34.4,
    sharpe: 1.2,
    out_of_sample_cagr: 30.4,
    out_of_sample_edge: 12.94,
    balance: 0.78,
    benchmark_lead: 19.9,
    ...overrides,
  };
}

/**
 * One period of a backtest.
 *
 * @param overrides - Fields to change.
 * @returns The period.
 */
export function backtestPeriod(overrides: Partial<BacktestPeriod> = {}): BacktestPeriod {
  return {
    name: "out-of-sample",
    first_session: "2018-01-01",
    last_session: "2026-09-21",
    cagr: 30.4,
    total_return: 880.0,
    volatility: 22.1,
    max_drawdown: -32.0,
    sharpe: 1.33,
    sortino: 1.8,
    invested: 69.7,
    trades: 821,
    win_rate: 45.9,
    average_trade: 3.1,
    average_sessions: 36,
    benchmark_cagr: 10.7,
    judged_cagr: 26.1,
    calendar_low: 18.0,
    calendar_high: 26.1,
    random_median: 13.1,
    edge: 12.94,
    beaten: 100,
    played: {},
    detail: periodDetail(),
    ...overrides,
  };
}

/**
 * A period's detailed measures: a recovered fall, streaks both ways, a held basket.
 *
 * @param overrides - Fields to change.
 * @returns The detail.
 */
export function periodDetail(overrides: Partial<BacktestPeriodDetail> = {}): BacktestPeriodDetail {
  const streak = (length: number, change: number): BacktestStreak => ({
    length,
    change,
    start: "2020-03-02",
    end: "2020-03-20",
  });
  return {
    deepest: {
      depth: -32.0,
      peak: "2020-01-15",
      trough: "2020-03-24",
      recovered: "2020-08-10",
      sessions_down: 48,
      sessions_to_recover: 96,
    },
    longest_underwater: 180,
    underwater: 61.5,
    days: {
      best: 7.2,
      worst: -9.1,
      rising: 53.4,
      longest_rise: streak(9, 11.2),
      longest_fall: streak(7, -12.5),
    },
    months: {
      best: 21.0,
      worst: -18.3,
      rising: 60.0,
      longest_rise: streak(6, 48.0),
      longest_fall: null,
    },
    outcomes: {
      largest_win: 291.0,
      largest_loss: -44.0,
      average_win: 22.5,
      average_loss: -8.6,
      profit_factor: 2.4,
      winning_streak: streak(8, 96.0),
      losing_streak: streak(11, -70.0),
    },
    holdings: { fewest: 0, average: 7.4, most: 10 },
    ...overrides,
  };
}

/**
 * A kept backtest, whole: three periods, two years, one play, two trades.
 *
 * @param overrides - Fields to change.
 * @returns The backtest.
 */
export function backtestDetail(overrides: Partial<BacktestDetail> = {}): BacktestDetail {
  return {
    ...backtestSummary(),
    note: "Equity history before 2026-09-16 holds only companies that still trade, so every figure is optimistic; judge a strategy by its edge over random picks. Only those that survived.",
    switch: "daily",
    plays: [
      {
        name: "Momentum near the high",
        when: "1",
        rules: {
          rank: "lag(close, 21) / lag(close, 252) - 1",
          slots: 20,
          rebalance: 21,
          target: { kind: "percent", value: 25, runner: null, portion: 0.5 },
        },
      },
    ],
    periods: [
      backtestPeriod({
        name: "whole",
        first_session: "2005-01-03",
        calendar_low: null,
        calendar_high: null,
        random_median: null,
        edge: null,
        beaten: null,
      }),
      backtestPeriod({
        name: "in-sample",
        last_session: "2017-12-29",
        first_session: "2005-01-03",
        calendar_low: 17.5,
      }),
      backtestPeriod(),
    ],
    picks: {
      as_of: "2026-09-25",
      standing: "buy",
      play: "Momentum near the high",
      slots: 2,
      room: 1,
      candidates: [
        {
          rank: 1,
          instrument_key: "NSE_EQ|INE001A01010",
          symbol: "CLIMBER",
          score: 0.83,
          close: 1520.5,
          chosen: true,
        },
        {
          rank: 2,
          instrument_key: "NSE_EQ|INE999Z01010",
          symbol: null,
          score: 0.41,
          close: 88,
          chosen: false,
        },
      ],
    },
    years: [
      {
        year: 2025,
        playbook: 16.7,
        benchmark: 6.7,
        max_drawdown: -12.1,
        holdings: { fewest: 6, average: 9.2, most: 10 },
        trades: 48,
        win_rate: 52.0,
      },
      { year: 2026, playbook: -22.8, benchmark: null },
    ],
    capital: 1_000_000,
    baskets: [
      {
        slots: 10,
        cagr: 28.8,
        max_drawdown: -25.3,
        sharpe: 1.4,
        holdings: 7.4,
        in_sample_cagr: 28.0,
        out_of_sample_cagr: 31.9,
      },
      {
        slots: 20,
        cagr: 26.7,
        max_drawdown: -34.4,
        sharpe: 1.2,
        holdings: 14.8,
        in_sample_cagr: 24.9,
        out_of_sample_cagr: 30.2,
      },
    ],
    market: [
      {
        year: 2025,
        nifty50: 10.5,
        nifty500: 6.7,
        nifty500_drawdown: -14.2,
        uptrend: 58.0,
        breadth: 44.0,
        vix: 14.1,
      },
    ],
    equity: [
      { session: "2026-09-18", value: 1, invested: 0, benchmark: 1 },
      { session: "2026-09-21", value: 1.02, invested: 95, benchmark: 1.01 },
    ],
    trades: [
      {
        instrument_key: "NSE_EQ|INE001A01010",
        symbol: "CLIMBER",
        entered: "2026-01-02",
        exited: "2026-02-02",
        entry_price: 100,
        exit_price: 125,
        sessions: 21,
        reason: "target",
        gain_percent: 24.6,
        portion: 0.5,
        shares: 1210.4,
        first_weight: 10.0,
        lowest_weight: 8.1,
        highest_weight: 17.6,
      },
      {
        instrument_key: "NSE_EQ|INE999Z01010",
        symbol: null,
        entered: "2026-01-02",
        exited: "2026-03-02",
        entry_price: 50,
        exit_price: 45,
        sessions: 40,
        reason: "stop",
        gain_percent: -10.4,
        portion: 1,
      },
    ],
    explanation: strategyExplanation(),
    ...overrides,
  };
}

/**
 * A single strategy in plain words: three topics, one with conditions listed, and two terms.
 *
 * @param overrides - Fields to change.
 * @returns The explanation.
 */
export function strategyExplanation(
  overrides: Partial<StrategyExplanation> = {},
): StrategyExplanation {
  return {
    choosing: [],
    plays: [
      {
        name: "Momentum near the high",
        when: null,
        points: [
          {
            topic: "Which companies",
            text: "It only looks at companies that pass all of these:",
            items: [
              "the average daily value traded over the last month is at least Rs 10 crore",
              "the market value is at least Rs 1,000 crore",
            ],
          },
          {
            topic: "How it picks",
            text: "It ranks them by the price's return from a year ago to a month ago, highest first, and holds the top 20, putting an equal share of the money into each.",
            items: [],
          },
          {
            topic: "When it sells",
            text: "It sells a holding once the price is below its 100-day average.",
            items: [],
          },
        ],
      },
    ],
    terms: [
      { word: "Trading days", meaning: "Days the exchange is open." },
      { word: "Moving average", meaning: "The average closing price over the last so many days." },
    ],
    ...overrides,
  };
}

/**
 * A backtest asked of a strategy, finished.
 *
 * @param overrides - Fields to change.
 * @returns The request.
 */
export function strategyRequest(overrides: Partial<StrategyRequest> = {}): StrategyRequest {
  return {
    request_id: 11,
    status: "done",
    requested_at: "2026-09-26T18:00:00+05:30",
    started_at: "2026-09-26T18:00:05+05:30",
    finished_at: "2026-09-26T18:01:45+05:30",
    error: null,
    backtest_id: 7,
    ...overrides,
  };
}

/**
 * The headline of a strategy's finished backtest.
 *
 * @param overrides - Fields to change.
 * @returns The headline.
 */
export function strategyResult(overrides: Partial<StrategyResult> = {}): StrategyResult {
  return {
    backtest_id: 7,
    run_at: "2026-09-26T18:01:45+05:30",
    cagr: 26.8,
    max_drawdown: -34.4,
    out_of_sample_cagr: 30.4,
    out_of_sample_edge: 12.94,
    balance: 0.78,
    benchmark_lead: 19.9,
    ...overrides,
  };
}

/**
 * A saved strategy as the list shows it, with a finished backtest.
 *
 * @param overrides - Fields to change.
 * @returns The strategy.
 */
export function strategySummary(overrides: Partial<StrategySummary> = {}): StrategySummary {
  return {
    strategy_id: 5,
    name: "Momentum near the high",
    combines: false,
    style: "momentum",
    updated_at: "2026-09-26T17:55:00+05:30",
    latest: strategyRequest(),
    result: strategyResult(),
    ...overrides,
  };
}

/**
 * A saved strategy whole.
 *
 * @param overrides - Fields to change.
 * @returns The strategy.
 */
export function strategyDetail(overrides: Partial<StrategyDetail> = {}): StrategyDetail {
  return {
    ...strategySummary(),
    text: 'name = "Momentum near the high"\nrank = "ret(close, 252)"\n',
    created_at: "2026-09-26T17:50:00+05:30",
    requests: [strategyRequest()],
    ...overrides,
  };
}

/**
 * One strategy's calendar year.
 *
 * @param overrides - Fields to change.
 * @returns The year.
 */
export function strategyYear(overrides: Partial<StrategyYear> = {}): StrategyYear {
  return {
    strategy_id: 5,
    name: "M23 · Momentum 10 · Nifty gate",
    backtest_id: 119,
    change: 52.9,
    max_drawdown: -11.8,
    holdings: 8.7,
    balance: 4.48,
    ...overrides,
  };
}

/**
 * One calendar year's review: an average market, a gated leader.
 *
 * @param overrides - Fields to change.
 * @returns The review.
 */
export function yearReview(overrides: Partial<YearReview> = {}): YearReview {
  return {
    year: 2025,
    kind: "average",
    market: {
      year: 2025,
      nifty50: 10.5,
      nifty500: 6.7,
      nifty500_drawdown: -14.2,
      uptrend: 58.0,
      breadth: 44.0,
      vix: 14.1,
    },
    strategies: [
      strategyYear(),
      strategyYear({
        strategy_id: 6,
        name: "M01 · Momentum 20",
        change: 39.9,
        holdings: null,
        max_drawdown: null,
      }),
    ],
    led: { trait: "a market gate", having: 90, with_median: 31.2, without_median: 18.0, gap: 13.2 },
    lagged: {
      trait: "a stop-loss",
      having: 12,
      with_median: 20.1,
      without_median: 29.4,
      gap: -9.3,
    },
    ...overrides,
  };
}

/**
 * The market's phase as 16 October 2026 read it: falling, with mixed signals.
 *
 * @param overrides - Fields to change.
 * @returns The phase.
 */
export function marketPhaseView(overrides: Partial<MarketPhaseView> = {}): MarketPhaseView {
  return {
    reading: {
      as_of: "2026-10-16",
      phase: "falling",
      nifty50: 23146.2,
      nifty50_average: 23900,
      breadth: 41,
      breadth_month_ago: 49,
      breadth_month_low: 37.8,
      short_breadth: 22.3,
      short_breadth_fortnight_ago: 17.9,
      highs: 1,
      lows: 2,
      vix: 13.2,
      vix_average: 14.1,
    },
    signals: [
      { key: "trend", value: 23146.2, reference: 23900, verdict: "down" },
      { key: "breadth", value: 41, reference: 49, verdict: "down" },
      { key: "short_breadth", value: 22.3, reference: 17.9, verdict: "neutral" },
      { key: "highs_lows", value: 1, reference: 2, verdict: "down" },
      { key: "vix", value: 13.2, reference: 14.1, verdict: "up" },
      { key: "flows", value: -3809.99, reference: null, verdict: "down" },
    ],
    flow_sessions: 10,
    spells: [
      { phase: "broad_rise", first: "2014-03-05", last: "2015-05-22", sessions: 300 },
      { phase: null, first: "2015-05-25", last: "2015-06-30", sessions: 26 },
      { phase: "bottoming", first: "2020-03-20", last: "2020-07-16", sessions: 80 },
      { phase: "recovering", first: "2020-07-17", last: "2020-10-12", sessions: 60 },
      { phase: "falling", first: "2026-09-28", last: "2026-10-16", sessions: 14 },
    ],
    rules: [
      {
        phase: "falling",
        series: "market_falling",
        rule: "nifty50 <= sma(nifty50, 200) and large_breadth < lag(large_breadth, 21)",
        words: "the Nifty 50 is at most its 200-day average and breadth is below a month ago",
      },
      {
        phase: "bottoming",
        series: "market_bottoming",
        rule: "nifty50 <= sma(nifty50, 200) and lowest(large_breadth, 21) < 0.4",
        words: "the Nifty 50 is at most its 200-day average and breadth turned up from a low",
      },
    ],
    ...overrides,
  };
}

/**
 * Starts in a phase, summarised.
 *
 * @param overrides - Fields to change.
 * @returns The summary.
 */
export function phaseStarts(overrides: Partial<PhaseStarts> = {}): PhaseStarts {
  return {
    episodes: 21,
    growth: 10.8,
    excess: 9.4,
    worst: -8.9,
    beaten: 66.7,
    yardstick: 11.2,
    benchmark: 7.4,
    balance: 1.21,
    ...overrides,
  };
}

/**
 * One saved strategy's starts in a phase.
 *
 * @param overrides - Fields to change.
 * @returns The strategy's starts.
 */
export function strategyPhaseStarts(
  overrides: Partial<StrategyPhaseStarts> = {},
): StrategyPhaseStarts {
  return {
    strategy_id: 5,
    name: "Momentum near the high",
    style: "momentum",
    backtest_id: 7,
    max_drawdown: -26.3,
    every: phaseStarts(),
    rose: phaseStarts({ episodes: 15, growth: 18.2, excess: 4.1, balance: 2.04 }),
    fell: phaseStarts({ episodes: 6, growth: -2.1, excess: 20.5, balance: -0.24 }),
    ...overrides,
  };
}

/**
 * Every saved strategy's starts in a phase.
 *
 * @param overrides - Fields to change.
 * @returns The review.
 */
export function phaseReview(overrides: Partial<PhaseReview> = {}): PhaseReview {
  return {
    phase: "bottoming",
    months: 6,
    sessions: 126,
    market: {
      ...phaseStarts(),
      listed: [
        {
          first: "2009-03-16",
          last: "2009-04-28",
          starts: 20,
          growth: 44.1,
          yardstick: 88.1,
          excess: -42.5,
          benchmark: 65.3,
        },
      ],
    },
    strategies: [
      strategyPhaseStarts(),
      strategyPhaseStarts({
        strategy_id: 6,
        name: "Rebound",
        style: "rebound",
        max_drawdown: -38.5,
        every: phaseStarts({ excess: 12.1, growth: 20.5, balance: 2.3 }),
        rose: phaseStarts({ episodes: 15, excess: 15.3, balance: 3.1 }),
        fell: phaseStarts({ episodes: 6, excess: -9.8, growth: -12, worst: -20, balance: -0.6 }),
      }),
      strategyPhaseStarts({
        strategy_id: 8,
        name: "Unmeasured",
        backtest_id: 9,
        every: null,
        rose: null,
        fell: null,
      }),
    ],
    ...overrides,
  };
}

/**
 * One entry in the reader's journal.
 *
 * @param overrides - Fields to change.
 * @returns The call.
 */
export function phaseCall(overrides: Partial<PhaseCall> = {}): PhaseCall {
  return {
    call_id: 1,
    made_at: "2026-10-16T21:00:00+05:30",
    as_of: "2026-10-16",
    phase: "bottoming",
    note: "breadth turning, bottom in",
    data_phase: "falling",
    verdicts: { short_breadth: "up" },
    ...overrides,
  };
}
