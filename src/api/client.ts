/**
 * Typed client for the artha-platform API.
 *
 * Hand-written while the surface is small. Once it is broad enough to be
 * worth it, generate this from the OpenAPI schema the backend publishes --
 * that turns the contract into a build artifact rather than something two
 * repositories agree on by hand.
 *
 * Figures arrive as strings, not numbers. The platform computes in decimal
 * because binary floating point cannot represent most prices exactly, and
 * parsing them into JavaScript numbers at the boundary would throw that
 * away before anything had used it. They are parsed where they are
 * formatted or sorted, and nowhere else.
 */

import { chartableOf } from "@/lib/chartable";

/** Response from the platform's placeholder greeting endpoint. */
export interface Hello {
  message: string;
  service: string;
  version: string;
}

/** Someone who may sign in. */
export interface Account {
  account_id: number;
  email: string;
  display_name: string;
  is_owner: boolean;
}

/** The seven lists a market can be ranked into. */
export type MoverListName =
  | "top-gainers"
  | "top-losers"
  | "most-active"
  | "most-volatile"
  | "unusual-volume"
  | "near-52wk-high"
  | "near-52wk-low";

/** Which population a list is ranked within. */
export type ScopeKind = "companies" | "indices" | "sector" | "index";

/** One instrument's place in one list. */
export interface MoverRow {
  instrument_key: string;
  symbol: string;
  name: string;
  rank: number;
  value: string;
  streak: number;
  close: string | null;
  change_percent: string | null;
}

/** One list, ranked within one population. */
/**
 * Which companies a mover list ranks: every one, or only those big and
 * busy enough for a retail buyer (at least ₹1,000 crore of market value and
 * ₹10 crore traded a session, on the platform's latest figures).
 */
export type MoverUniverse = "all" | "liquid";

export interface MoverPanel {
  name: MoverListName;
  as_of: string | null;
  /** Which companies it ranked; always every one for the indices. */
  universe: MoverUniverse;
  rows: MoverRow[];
}

/** Every list for one population. */
export interface MoversResponse {
  scope_kind: ScopeKind;
  scope_key: string | null;
  panels: MoverPanel[];
}

/** A population that can be ranked. */
export interface ScopeOption {
  key: string;
  label: string;
}

/** What the scope selector can offer. */
export interface ScopeOptions {
  sectors: ScopeOption[];
  indices: ScopeOption[];
}

/** One session's breadth counts, and the shares taken from them. */
export interface BreadthSession {
  as_of: string;
  instruments: number;
  advancing: number;
  declining: number;
  unchanged: number;
  advancing_volume: number;
  declining_volume: number;
  new_highs: number;
  new_lows: number;
  above_sma_20: string | null;
  above_sma_50: string | null;
  above_sma_200: string | null;
  advance_decline_ratio: string | null;
  net_advance_percent: string | null;
  arms_index: string | null;
  advance_decline_line: string;
  mcclellan_oscillator: string | null;
}

/** What the share above the long average implies. */
export type BreadthRegime = "deep-risk-off" | "risk-off" | "mixed" | "risk-on" | "over-extended";

/** Where a session's shares stand in its population's own history. */
export interface BreadthPercentiles {
  sessions: number;
  above_sma_20: string | null;
  above_sma_50: string | null;
  above_sma_200: string | null;
}

/** One population's latest session, for a grid of many. */
export interface ScopeBreadth {
  scope_key: string;
  instruments: number;
  advancing: number;
  declining: number;
  above_sma_200: string | null;
  above_sma_50: string | null;
  /** The short reading, which turns first. */
  above_sma_20: string | null;
  regime: BreadthRegime | null;
  rotation: string | null;
}

/** Every population of one kind, on one session. */
export interface BreadthGrid {
  scope_kind: ScopeKind;
  as_of: string | null;
  compared_with: string | null;
  scopes: ScopeBreadth[];
}

/**
 * One population's shares above each moving average, session by session.
 *
 * Each list lines up with its response's `days`; an entry is null on a
 * session the population was not counted, which is not the same as none of
 * it above the average.
 */
export interface PopulationParticipation {
  scope_kind: ScopeKind;
  scope_key: string | null;
  above_sma_20: (string | null)[];
  above_sma_50: (string | null)[];
  above_sma_200: (string | null)[];
}

/** Several populations' participation over one run of sessions. */
export interface Participation {
  /** The sessions, oldest first. */
  days: string[];
  /** One per population asked for, in the order asked for. */
  populations: PopulationParticipation[];
}

/** One population's breadth: its latest session, its run, and its measures. */
export interface BreadthResponse {
  scope_kind: ScopeKind;
  scope_key: string | null;
  latest: BreadthSession | null;
  sessions: BreadthSession[];
  advance_decline_line: string | null;
  mcclellan_oscillator: string | null;
  mcclellan_summation: string | null;
  breadth_thrust: string | null;
  high_low_index: string | null;
  regime: BreadthRegime | null;
  percentiles: BreadthPercentiles | null;
}

/** The latest session, for one instrument. */
export interface DaySnapshot {
  open: string;
  high: string;
  low: string;
  close: string;
  previous_close: string | null;
  volume: number;
  change: string | null;
  change_percent: string | null;
  range_percent: string | null;
  gap_percent: string | null;
}

/** Price return over each trailing window, as a percentage. */
export interface TrailingReturns {
  one_week: string | null;
  one_month: string | null;
  three_months: string | null;
  six_months: string | null;
  one_year: string | null;
  year_to_date: string | null;
}

/** Where the price sits within its last year. */
export interface YearRange {
  high: string | null;
  high_day: string | null;
  low: string | null;
  low_day: string | null;
  from_high_percent: string | null;
  from_low_percent: string | null;
  max_drawdown_percent: string | null;
}

/** Moving averages and the streaks around them. */
export interface TrendSnapshot {
  sma_20: string | null;
  sma_50: string | null;
  sma_200: string | null;
  from_sma_50_percent: string | null;
  from_sma_200_percent: string | null;
  sessions_above_sma_200: number | null;
  consecutive_rises: number | null;
  consecutive_falls: number | null;
}

/** How traded the instrument is. */
export interface VolumeProfile {
  average_week: string | null;
  average_month: string | null;
  average_quarter: string | null;
  relative_to_average: string | null;
}

/** How much the price moves. */
export interface RiskSnapshot {
  average_true_range: string | null;
  deviation_20: string | null;
  volatility_month: string | null;
  volatility_year: string | null;
}

/** Oscillators, on their conventional settings. */
export interface MomentumSnapshot {
  rsi: string | null;
  macd: string | null;
  macd_signal: string | null;
  macd_histogram: string | null;
}

/** Every derived figure for one instrument, as of one session. */
export interface InstrumentOverview {
  instrument_key: string;
  as_of: string;
  sessions: number;
  day: DaySnapshot;
  returns: TrailingReturns;
  year_range: YearRange;
  trend: TrendSnapshot;
  volume: VolumeProfile;
  risk: RiskSnapshot;
  momentum: MomentumSnapshot;
}

/** One instrument an article was published for. */
export interface NewsMention {
  instrument_key: string;
  symbol: string;
}

/** Which articles a reader is asking for. */
export interface NewsQuery {
  /** Words to look for in the headline or the summary. */
  text?: string | null;
  /** Show only what was published for one instrument. */
  instrumentKey?: string | null;
  /** Show only what was published within this many days. */
  days?: number | null;
  limit?: number;
  offset?: number;
}

/** One page of the feed, and how much of it there is. */
export interface NewsPage {
  total: number;
  limit: number;
  offset: number;
  items: NewsItem[];
}

/** A company worth offering as a filter, and how much was written about it. */
export interface MentionedInstrument {
  instrument_key: string;
  symbol: string;
  name: string;
  articles: number;
}

/** One news article, with the instruments it concerns. */
export interface NewsItem {
  url: string;
  headline: string;
  summary: string;
  thumbnail_url: string | null;
  published_at: string;
  mentions: NewsMention[];
}

/** One session's close. */
export interface PricePoint {
  day: string;
  close: string;
}

/** One company in a population, as a list of them shows it. */
export interface Member {
  instrument_key: string;
  symbol: string;
  name: string;
  close: string | null;
  change_percent: string | null;
  volume: number | null;
  one_week: string | null;
  one_month: string | null;
  three_months: string | null;
  one_year: string | null;
  from_high_percent: string | null;
  from_low_percent: string | null;
  from_sma_200_percent: string | null;
  as_of: string | null;
}

/** How something did against one population it is measured by. */
export interface Comparison {
  /** The index standing for it, or null for a sector, which does not trade. */
  instrument_key: string | null;
  /** Which kind of population, so its own page can be reached. */
  scope_kind: ScopeKind;
  scope_key: string;
  label: string;
  role: string;
  returns: TrailingReturns;
  /** How far ahead the population was, in percentage points. */
  relative: TrailingReturns;
}

/** What a population returned, and how that reads against the market. */
export interface Performance {
  /** `index` is the index's own price; `members` the median of its companies. */
  basis: string;
  returns: TrailingReturns;
  against: Comparison[];
}

/** One index or sector, and what it holds. */
export interface Population {
  scope_kind: ScopeKind;
  scope_key: string;
  name: string;
  category: string | null;
  description: string | null;
  instrument_key: string | null;
  performance: Performance | null;
  members: Member[];
}

/** One instrument, as an outside service knows it. */
export interface KnownSymbol {
  instrument_key: string;
  symbol: string;
  /** True when the symbol was worked out from the ticker, not confirmed. */
  derived: boolean;
}

/** One session of an instrument, with the averages drawn over it. */
export interface ChartPoint {
  day: string;
  open: string;
  high: string;
  low: string;
  close: string;
  volume: number;
  sma_20: string | null;
  sma_50: string | null;
  sma_200: string | null;
  rsi: string | null;
}

/** One instrument's sessions, oldest first. */
export interface ChartSeries {
  instrument_key: string;
  points: ChartPoint[];
}

/** One instrument's closes over a window. */
export interface PriceSeries {
  instrument_key: string;
  points: PricePoint[];
}

/** Raised when the API responds with a non-2xx status. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }

  /** Whether this failure means "sign in", rather than "something broke". */
  get isUnauthorised(): boolean {
    return this.status === 401;
  }
}

/**
 * Send a request to the API and parse its JSON response.
 *
 * Paths are relative so the same code works behind Caddy in production and
 * behind Vite's dev proxy locally; there is deliberately no configurable
 * base URL to get wrong. Cookies are sent because the session is one.
 *
 * @param path - API path beginning with a slash.
 * @param init - Fetch options.
 * @returns The parsed JSON body, or undefined for an empty response.
 * @throws {ApiError} If the response status is not 2xx.
 */
async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    credentials: "same-origin",
    headers: {
      Accept: "application/json",
      ...(init?.body === undefined ? {} : contentType),
      ...asRecord(init?.headers),
    },
  });

  if (!response.ok) {
    throw new ApiError(response.status, await failureMessage(response));
  }

  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}

const contentType = { "Content-Type": "application/json" };

/**
 * Narrow fetch's several header shapes to the one that can be spread.
 *
 * @param headers - Headers as a caller gave them.
 * @returns A plain record, empty when there were none.
 */
function asRecord(headers: HeadersInit | undefined): Record<string, string> {
  if (headers === undefined) {
    return {};
  }
  return Object.fromEntries(new Headers(headers).entries());
}

/**
 * Read the platform's own explanation of a failure, if it gave one.
 *
 * The API answers with `{"detail": "..."}`, and that sentence is written for
 * a reader -- "that invitation is not valid" says more than the status code
 * ever will.
 *
 * @param response - The failed response.
 * @returns A message to show or throw.
 */
async function failureMessage(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { detail?: unknown };
    if (typeof body.detail === "string") {
      return body.detail;
    }
  } catch {
    // A failure with no JSON body at all -- a proxy error page, say. The
    // status is then the only thing there is to report.
  }
  return `request failed with status ${String(response.status)}`;
}

/** Query string for a scope, omitting the key when the scope takes none. */
function scopeQuery(kind: ScopeKind, key: string | null): string {
  const parameters = new URLSearchParams({ scope_kind: kind });
  if (key !== null) {
    parameters.set("scope_key", key);
  }
  return parameters.toString();
}

/**
 * Fetch the platform greeting, which identifies the service and its version.
 *
 * @returns The greeting payload.
 */
export function fetchHello(): Promise<Hello> {
  return request<Hello>("/api/hello");
}

/**
 * Fetch whoever is signed in.
 *
 * @returns The account.
 * @throws {ApiError} 401 when nobody is.
 */
export function fetchAccount(): Promise<Account> {
  return request<Account>("/api/me");
}

/**
 * Sign in and start a session.
 *
 * @param email - The address to sign in with.
 * @param password - The password.
 * @returns The account now signed in.
 */
export function signIn(email: string, password: string): Promise<Account> {
  return request<Account>("/api/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

/**
 * Shortest password the platform accepts. Said here, beside the requests
 * that carry a new one, so a form can say it before the platform refuses.
 */
export const MINIMUM_PASSWORD_LENGTH = 12;

/**
 * Create an account with an invitation, and sign it in.
 *
 * @param details - The code, the address, a display name and a password.
 * @returns The account, signed in.
 */
export function register(details: {
  invitation: string;
  email: string;
  display_name: string;
  password: string;
}): Promise<Account> {
  return request<Account>("/api/register", {
    method: "POST",
    body: JSON.stringify(details),
  });
}

/** A freshly minted invitation: the code is shown this once. */
export interface Invitation {
  code: string;
  expires_at: string;
}

/**
 * Mint a single-use invitation. Only the owner may.
 *
 * @param days - How long it stays open, one to thirty.
 * @returns The code and when it expires.
 */
export function createInvitation(days = 7): Promise<Invitation> {
  return request<Invitation>("/api/invitations", {
    method: "POST",
    body: JSON.stringify({ days }),
  });
}

/** A freshly minted password reset: the code is shown this once. */
export interface PasswordReset {
  code: string;
  /** The account the code resets, so the owner sees who the link is for. */
  email: string;
  expires_at: string;
}

/**
 * Mint a single-use code that lets an account choose a new password. Only
 * the owner may.
 *
 * The platform sends no email, so this is the only way a password is reset:
 * the owner passes the code on. The platform keeps only its fingerprint, and
 * minting withdraws the account's earlier unused code.
 *
 * @param accountId - Whose password the code resets.
 * @param hours - How long the code stays valid, 1 to 168.
 * @returns The code, the account's email and when the code expires.
 * @throws {ApiError} 404 for anyone but the owner, and for an unknown account.
 */
export function createPasswordReset(accountId: number, hours: number): Promise<PasswordReset> {
  return request<PasswordReset>("/api/password-resets", {
    method: "POST",
    body: JSON.stringify({ account_id: accountId, hours }),
  });
}

/**
 * Choose a new password with a reset code, and sign in.
 *
 * Spends the code and signs the account out everywhere else.
 *
 * @param code - The code from the reset link.
 * @param password - The new password, `MINIMUM_PASSWORD_LENGTH` characters or more.
 * @returns The account, signed in.
 * @throws {ApiError} 403 for a code that is unknown, used or expired (the
 *   platform does not say which); 422 for a password too short, which
 *   leaves the code unspent.
 */
export function redeemPasswordReset(code: string, password: string): Promise<Account> {
  return request<Account>("/api/password-reset", {
    method: "POST",
    body: JSON.stringify({ code, password }),
  });
}

/**
 * End the current session.
 *
 * @returns Nothing, once the session has been ended.
 */
export function signOut(): Promise<undefined> {
  return request<undefined>("/api/logout", { method: "POST" });
}

/** One account's use of the platform over a span. */
export interface PersonUse {
  account_id: number;
  name: string;
  email: string;
  joined_at: string;
  /** When they last used the platform at all, span or no span; null if never. */
  last_seen_at: string | null;
  active_days: number;
  /** Sittings: a pause of over thirty minutes starts a new one. */
  visits: number;
  page_views: number;
}

/** Use by nobody signed in, over a span. */
export interface AnonymousUse {
  /** Browsers, told apart by the identifier each keeps. */
  visitors: number;
  page_views: number;
}

/** One page's use over a span. */
export interface PageUse {
  path: string;
  page_views: number;
  /** Accounts that opened it. */
  people: number;
}

/** One Indian calendar day's use. */
export interface DayUse {
  day: string;
  people: number;
  anonymous_visitors: number;
  page_views: number;
}

/** Who used the platform over a span, and how. */
export interface Visitors {
  /** The span's first day, or null for everything recorded. */
  since: string | null;
  /** Every account, most pages opened first. */
  people: PersonUse[];
  anonymous: AnonymousUse;
  /** The pages opened most: one person's when one was asked for. */
  pages: PageUse[];
  /** Each day a page was opened, oldest first. */
  days: DayUse[];
}

/**
 * Tell the platform a page was opened.
 *
 * Sent whether or not anyone is signed in: the owner counts visits to the
 * sign-in page too. The platform attaches the account from the session
 * cookie itself, so nothing here says who.
 *
 * @param path - The page's address, without its query.
 * @param visitor - The identifier this browser keeps for itself.
 * @returns Nothing, once recorded.
 */
export function recordPageView(path: string, visitor: string): Promise<undefined> {
  return request<undefined>("/api/page-views", {
    method: "POST",
    body: JSON.stringify({ path, visitor }),
  });
}

/**
 * Fetch who used the platform, for the owner.
 *
 * @param days - How many days back, today included; nought for everything.
 * @param accountId - One person whose pages to rank, or null for everyone's.
 * @returns People, pages and days over the span.
 * @throws {ApiError} 404 for anyone but the owner.
 */
export function fetchVisitors(days: number, accountId: number | null): Promise<Visitors> {
  const parameters = new URLSearchParams({ days: String(days) });
  if (accountId !== null) {
    parameters.set("account_id", String(accountId));
  }
  return request<Visitors>(`/api/visitors?${parameters.toString()}`);
}

/** How a scheduled job stands over a span, in the order the platform ranks them: worst first. */
export type JobHealthState = "failing" | "missed" | "running" | "healthy";

/** How an attempt at one of a job's slots ended, or that it has not yet. */
export type AttemptStatus = "RUNNING" | "SUCCEEDED" | "FAILED";

/** One scheduled job's record over a span. */
export interface JobHealth {
  job_name: string;
  /**
   * `failing`: its latest attempt failed. `missed`: it succeeds now, but a
   * slot in the span ended with no success, so that data was not collected.
   */
  state: JobHealthState;
  /** Null for a job that has never succeeded. */
  last_succeeded_at: string | null;
  latest_status: AttemptStatus;
  /** Which slot the latest attempt was for, as the worker names it. */
  latest_slot: string;
  latest_started_at: string;
  /**
   * Attempts that failed in the span. Not a fault on its own: a slot is
   * retried, and one job fails by design every evening before it succeeds.
   */
  failed_attempts: number;
  /** Slots in the span that ended with no success: a fault whatever the state. */
  missed_slots: number;
  last_failed_at: string | null;
  last_error: string | null;
  /** What the latest successful run counted; its shape is the job's own, and may nest. */
  last_summary: Record<string, unknown> | null;
}

/** How every scheduled job has fared over a span. */
export interface DataHealth {
  /** When the platform read the run records. */
  as_of: string;
  /** The span judged, in days. */
  days: number;
  /**
   * The worker's latest start of any job, or null before its first. Between
   * 08:00 and 23:00 IST it starts one at least hourly, so a daytime value
   * hours old means the worker has stopped.
   */
  last_run_at: string | null;
  /** Worst first: failing, missed, running, healthy, then by name. */
  jobs: JobHealth[];
}

/**
 * Fetch how every scheduled job has fared, for the owner.
 *
 * @param days - How many days back to judge, 1 to 90.
 * @returns Every job, worst first, and when the worker last started one.
 * @throws {ApiError} 404 for anyone but the owner.
 */
export function fetchDataHealth(days: number): Promise<DataHealth> {
  return request<DataHealth>(`/api/data-health?days=${String(days)}`);
}

/**
 * Fetch every mover list for one population.
 *
 * @param kind - Which population to rank.
 * @param key - Which sector or index, for the kinds that name one.
 * @param limit - Rows per list.
 * @param universe - Every company, or only the liquid ones.
 * @returns Every list, each with its rows.
 */
export function fetchMovers(
  kind: ScopeKind,
  key: string | null,
  limit = 10,
  universe: MoverUniverse = "all",
): Promise<MoversResponse> {
  return request<MoversResponse>(
    `/api/movers?${scopeQuery(kind, key)}&limit=${String(limit)}&universe=${universe}`,
  );
}

/**
 * Fetch one mover list, as deep as it is kept.
 *
 * @param name - Which list.
 * @param kind - Which population to rank.
 * @param key - Which sector or index, for the kinds that name one.
 * @param limit - Rows to return.
 * @param universe - Every company, or only the liquid ones.
 * @returns The list, with its rows.
 */
export function fetchMoverList(
  name: MoverListName,
  kind: ScopeKind,
  key: string | null,
  limit = 100,
  universe: MoverUniverse = "all",
): Promise<MoverPanel> {
  return request<MoverPanel>(
    `/api/movers/${name}?${scopeQuery(kind, key)}&limit=${String(limit)}&universe=${universe}`,
  );
}

/**
 * Fetch one population's breadth, with the measures taken over it.
 *
 * @param kind - Which population to count.
 * @param key - Which sector or index, for the kinds that name one.
 * @param sessions - How many sessions of history to carry.
 * @returns The run and its measures.
 */
export function fetchBreadth(
  kind: ScopeKind,
  key: string | null,
  sessions = 250,
): Promise<BreadthResponse> {
  return request<BreadthResponse>(
    `/api/breadth?${scopeQuery(kind, key)}&sessions=${String(sessions)}`,
  );
}

/**
 * Fetch the sectors and indices that have mover lists.
 *
 * @returns What the scope selector can offer.
 */
export function fetchScopes(): Promise<ScopeOptions> {
  return request<ScopeOptions>("/api/movers/scopes");
}

/**
 * Fetch the derived figures for one instrument or several.
 *
 * @param keys - The instrument keys.
 * @returns The snapshots that exist, in instrument key order.
 */
export function fetchOverviews(
  keys: string[],
  asOf: string | null = null,
): Promise<InstrumentOverview[]> {
  const parameters = new URLSearchParams();
  if (asOf !== null) {
    parameters.set("as_of", asOf);
  }
  for (const key of keys) {
    parameters.append("keys", key);
  }
  return request<InstrumentOverview[]>(`/api/overviews?${parameters.toString()}`);
}

/**
 * Fetch a page of the market's news.
 *
 * @param query - Which articles, and which page of them.
 * @returns The page, with the total behind it.
 */
export function fetchNews(query: NewsQuery = {}): Promise<NewsPage> {
  const parameters = new URLSearchParams({
    limit: String(query.limit ?? 12),
    offset: String(query.offset ?? 0),
  });
  // Only what was actually asked for: an empty `q` is a request for
  // everything, and sending one would make every unfiltered page look
  // like a search.
  if (query.text != null && query.text.trim() !== "") {
    parameters.set("q", query.text.trim());
  }
  if (query.instrumentKey != null) {
    parameters.set("instrument_key", query.instrumentKey);
  }
  if (query.days != null) {
    parameters.set("days", String(query.days));
  }
  return request<NewsPage>(`/api/news?${parameters.toString()}`);
}

/**
 * Fetch the companies written about most, to offer as filters.
 *
 * @param days - Only count articles published within this many days.
 * @param limit - How many companies to return.
 * @returns The companies, most written about first.
 */
export function fetchNewsMentions(
  days: number | null = null,
  limit = 12,
): Promise<MentionedInstrument[]> {
  const parameters = new URLSearchParams({ limit: String(limit) });
  if (days !== null) {
    parameters.set("days", String(days));
  }
  return request<MentionedInstrument[]>(`/api/news/mentions?${parameters.toString()}`);
}

/**
 * Fetch closing prices for one instrument or several.
 *
 * Every series ends on the same session, so two lines drawn from one
 * response cover the same window.
 *
 * @param keys - The instrument keys.
 * @param sessions - How many sessions to carry.
 * @returns One series per key, in the order asked for.
 */
export function fetchSeries(keys: string[], sessions = 180): Promise<PriceSeries[]> {
  const parameters = new URLSearchParams({ sessions: String(sessions) });
  for (const key of keys) {
    parameters.append("keys", key);
  }
  return request<PriceSeries[]>(`/api/series?${parameters.toString()}`);
}

/**
 * Fetch every population of one kind, side by side.
 *
 * One request rather than one per sector: there are a hundred and
 * fifty-eight of them.
 *
 * @param kind - Which kind of population to lay out.
 * @param rotationSessions - How many sessions back to measure the turn from.
 * @returns The populations, broadest participation first.
 */
export function fetchBreadthGrid(kind: ScopeKind, rotationSessions = 5): Promise<BreadthGrid> {
  return request<BreadthGrid>(
    `/api/breadth/grid?scope_kind=${kind}&rotation_sessions=${String(rotationSessions)}`,
  );
}

/** A company's move over each period a heatmap can be coloured by, in per cent. */
export interface TileChanges {
  day: string | null;
  one_week: string | null;
  one_month: string | null;
  three_months: string | null;
  year_to_date: string | null;
  one_year: string | null;
}

/** One company on a heatmap. */
export interface HeatmapTile {
  instrument_key: string;
  symbol: string;
  name: string;
  /** What groups the tiles; null when its profile names none. */
  sector: string | null;
  close: string;
  /** In crore, from the platform's nightly snapshot; null when not valued. */
  market_cap: string | null;
  /** What changed hands on the latest session, in crore. */
  traded_value: string;
  changes: TileChanges;
}

/** A population's tiles, largest capitalisation first. */
export interface HeatmapTiles {
  scope_kind: ScopeKind;
  scope_key: string | null;
  as_of: string | null;
  tiles: HeatmapTile[];
}

/**
 * Fetch every company in a population as a heatmap draws it: one request
 * carrying the sector, both sizes and every period's move.
 *
 * @param kind - The whole market, an index or a sector.
 * @param key - Which index or sector.
 * @returns The tiles.
 */
export function fetchHeatmap(kind: ScopeKind, key: string | null): Promise<HeatmapTiles> {
  return request<HeatmapTiles>(`/api/heatmap?${scopeQuery(kind, key)}`);
}

/**
 * Fetch several populations' shares above their averages, day by day.
 *
 * One request for every column of the heatmap, carrying only the three
 * shares it colours by: twenty years of seven indices is under a megabyte
 * this way and seventeen as seven full breadth readings.
 *
 * @param populations - The populations, in the order they are drawn.
 * @param sessions - How many sessions back from the latest; more than the
 *   platform holds returns all it holds.
 * @returns The days, oldest first, and each population's shares on them.
 */
export function fetchParticipation(
  populations: readonly { kind: ScopeKind; key: string | null }[],
  sessions: number,
): Promise<Participation> {
  const parameters = new URLSearchParams({ sessions: String(sessions) });
  for (const population of populations) {
    parameters.append(
      "scope",
      population.key === null ? population.kind : `${population.kind}:${population.key}`,
    );
  }
  return request<Participation>(`/api/breadth/participation?${parameters.toString()}`);
}

/**
 * Fetch one instrument's sessions, with the averages drawn over them.
 *
 * Bars and averages from the same rows, which are the rows a rule reads:
 * a chart that computed its own averages would draw something subtly
 * different from what a signal fired on.
 *
 * @param key - The instrument.
 * @param sessions - How many sessions to carry.
 * @returns The sessions, oldest first.
 */
export function fetchFigures(key: string, sessions = 250): Promise<ChartSeries> {
  const parameters = new URLSearchParams({ key, sessions: String(sessions) });
  return request<ChartSeries>(`/api/figures?${parameters.toString()}`);
}

/** How many sessions of a sector's line the platform keeps: about six years. */
export const MOST_SECTOR_SESSIONS = 1500;

/**
 * Fetch what a chart draws of whatever its key names: an instrument's
 * stored figures, a sector's line, or a formula worked out over several
 * series. One shape for all three, so a chart need not know which it has.
 *
 * @param key - The chart's key (`src/lib/chartable.ts`).
 * @param sessions - How many sessions to carry; a sector's line is asked
 *   for no more than the platform keeps, whatever span was chosen.
 * @returns The sessions, oldest first. A formula the platform cannot read
 *   is refused with its reason, written for the person who typed it.
 */
export function fetchChartSeries(key: string, sessions = 250): Promise<ChartSeries> {
  const what = chartableOf(key);
  if (what.kind === "sector") {
    const parameters = new URLSearchParams({
      sector: what.sector,
      sessions: String(Math.min(sessions, MOST_SECTOR_SESSIONS)),
    });
    return request<ChartSeries>(`/api/sectors/bars?${parameters.toString()}`);
  }
  if (what.kind === "formula") {
    const parameters = new URLSearchParams({ expr: what.formula, sessions: String(sessions) });
    return request<ChartSeries>(`/api/figures/formula?${parameters.toString()}`);
  }
  return fetchFigures(key, sessions);
}

/** Where an instrument's price may be on one future session. */
export interface BandPoint {
  /** How many sessions past the close. */
  horizon: number;
  /** The trading date that lands on; null where the calendar does not reach it. */
  session: string | null;
  /** The 10th percentile of the price then. */
  low: string;
  /** The 50th: the middle of the forecast. */
  median: string;
  /** The 90th. */
  high: string;
}

/** How the model behind one horizon's band did on years it never saw. */
export interface BandRecord {
  horizon: number;
  /** The kind of band: `volatility-cone`, or learnt trees (`lightgbm-band…`). */
  method: string;
  trained_at: string;
  /** The first session its walk-forward test covered. */
  tested_from: string;
  /** Share of tested prices that ended inside the band, 0 to 1. */
  inside_band: number;
  below_low: number;
  above_high: number;
  /** Its quantile loss in the test, in percent: lower is better. */
  pinball_loss: number;
  /** The plain volatility band's loss in the same test, for comparison. */
  baseline_pinball_loss: number;
  /** How far the middle line missed on average, in percent. */
  median_error: number;
  /** How far "no change" missed, in percent. */
  zero_error: number;
}

/** An instrument's latest price bands, and the record of the model that drew them. */
export interface PriceBands {
  instrument_key: string;
  /** The session the bands start from. */
  as_of: string;
  /** That session's close, where every band starts. */
  close: string;
  model_version: string;
  /** One per horizon, shortest first. */
  points: BandPoint[];
  records: BandRecord[];
}

/**
 * Fetch where an instrument's price may be over the next sessions.
 *
 * Not every instrument has a forecast -- one too young, or of a kind no
 * model covers -- and that is an answer, not a failure.
 *
 * @param key - The instrument.
 * @returns Its bands, or null when it has none.
 * @throws {ApiError} For any failure other than having no bands.
 */
export async function fetchPriceBands(key: string): Promise<PriceBands | null> {
  const parameters = new URLSearchParams({ instrument_key: key });
  try {
    return await request<PriceBands>(`/api/price-bands?${parameters.toString()}`);
  } catch (failure) {
    if (failure instanceof ApiError && failure.status === 404) {
      return null;
    }
    throw failure;
  }
}

/**
 * Fetch what an outside service calls these instruments.
 *
 * One request for a screen's worth of links: an instrument the service
 * does not know is absent, which is what tells a screen not to offer a
 * link that would go nowhere.
 *
 * @param keys - The instruments.
 * @param provider - The outside service.
 * @returns The symbols that exist, by instrument key.
 */
export async function fetchExternalSymbols(
  keys: string[],
  provider = "tradingview",
): Promise<Record<string, KnownSymbol>> {
  const parameters = new URLSearchParams({ provider });
  for (const key of keys) {
    parameters.append("keys", key);
  }
  const found = await request<KnownSymbol[]>(`/api/external-symbols?${parameters.toString()}`);
  return Object.fromEntries(found.map((one) => [one.instrument_key, one]));
}

/**
 * Fetch one index or sector, and the companies it holds.
 *
 * One request for the whole of a page: what it is, the instrument it
 * trades as if it has one, how it is doing against the market, and every
 * company in it.
 *
 * @param kind - Whether it is an index or a sector.
 * @param key - Which one.
 * @returns The population.
 */
export function fetchPopulation(
  kind: "index" | "sector",
  key: string,
  asOf: string | null = null,
): Promise<Population> {
  const query = asOf === null ? "" : `?as_of=${asOf}`;
  return request<Population>(`/api/populations/${kind}/${encodeURIComponent(key)}${query}`);
}

/** One exchange a company trades on. */
export interface Listing {
  instrument_key: string;
  exchange: string;
  symbol: string;
}

/** An index a company currently belongs to. */
export interface Membership {
  instrument_key: string;
  name: string;
}

/** One company, and everything a page about it opens with. */
export interface Company {
  instrument_key: string;
  isin: string;
  symbol: string;
  name: string;
  description: string | null;
  sector: string | null;
  listings: Listing[];
  indices: Membership[];
  /** Its place by market capitalisation, 1 the largest; null before the nightly snapshot has it. */
  size_rank: number | null;
  size_bucket: SizeBucket | null;
  /** Nought to a hundred; null without a year of returns. */
  momentum_score: number | null;
  performance: Performance | null;
  peers: Member[];
}

/** Which statement a reported figure belongs to. */
export type StatementKind = "INCOME_STATEMENT" | "BALANCE_SHEET" | "CASH_FLOW" | "SHAREHOLDING";

/** Whether figures cover the group or the parent company alone. */
export type ReportingBasis = "CONSOLIDATED" | "STANDALONE" | "NOT_APPLICABLE";

/** The length of the period a figure covers. */
export type ReportingFrequency = "YEARLY" | "QUARTERLY";

/** One reported figure. */
export interface Figure {
  line_item: string;
  value: string;
  units: string;
}

/** One reporting period, and every figure reported for it. */
export interface Period {
  period_end: string;
  figures: Figure[];
}

/** One statement over the periods it was reported for. */
export interface Statement {
  statement: StatementKind;
  basis: ReportingBasis;
  frequency: ReportingFrequency;
  /** Every line item, in the order the statement reads. */
  line_items: string[];
  /** The periods, most recent first. */
  periods: Period[];
}

/** What kind of corporate event. */
export type CorporateActionKind = "DIVIDEND" | "BONUS" | "SPLIT" | "RIGHTS" | "OTHER";

/** One corporate event. */
export interface CorporateAction {
  kind: CorporateActionKind;
  label: string;
  ex_date: string;
  record_date: string | null;
  announced_on: string | null;
  amount: string | null;
  ratio: string | null;
}

/** The kinds of page a readable address can name. */
export type ReferenceKind = "company" | "index" | "sector";

/** What a readable address names. */
export interface Reference {
  kind: ReferenceKind;
  /** What every other request asks for it by: an instrument key, or a sector's name. */
  key: string;
  name: string;
}

/**
 * Ask the platform what a readable address names.
 *
 * @param kind - The kind of page the address is for.
 * @param reference - The address's last segment: a symbol, an ISIN, a
 *   slug, or an instrument key from an address bookmarked before readable
 *   ones existed.
 * @returns What it names.
 * @throws {ApiError} 404 when it names nothing listed today.
 */
export function fetchReference(kind: ReferenceKind, reference: string): Promise<Reference> {
  return request<Reference>(`/api/references/${kind}/${encodeURIComponent(reference)}`);
}

/**
 * Fetch one company: what it is, how it reads, and who it competes with.
 *
 * @param instrumentKey - Either exchange's listing. Both reach the same
 *   company, so a link built from a BSE row and one built from an NSE row
 *   land on one page.
 * @returns The company.
 */
export function fetchCompany(instrumentKey: string): Promise<Company> {
  return request<Company>(`/api/companies/${encodeURIComponent(instrumentKey)}`);
}

/**
 * Fetch what a company has reported.
 *
 * @param instrumentKey - The company's listing.
 * @returns One entry per statement, basis and frequency that has figures.
 */
export function fetchFundamentals(instrumentKey: string): Promise<Statement[]> {
  return request<Statement[]>(`/api/companies/${encodeURIComponent(instrumentKey)}/fundamentals`);
}

/**
 * Fetch a company's corporate events.
 *
 * @param instrumentKey - The company's listing.
 * @returns The events, most recent ex-date first.
 */
export function fetchCorporateActions(instrumentKey: string): Promise<CorporateAction[]> {
  return request<CorporateAction[]>(
    `/api/companies/${encodeURIComponent(instrumentKey)}/corporate-actions`,
  );
}

/** Where a public offering is in its life. */
export type IpoStatus = "UPCOMING" | "OPEN" | "CLOSED" | "LISTED";

/** Which board an offering is on. */
export type IssueType = "REGULAR" | "SME";

/** One public offering. */
export interface Offering {
  ipo_id: string;
  name: string;
  status: IpoStatus;
  issue_type: IssueType;
  symbol: string | null;
  isin: string | null;
  industry: string | null;
  /** How much is being raised, in crore. */
  issue_size: string | null;
  minimum_price: string | null;
  maximum_price: string | null;
  cut_off_price: string | null;
  face_value: string | null;
  /** Shares per lot: the smallest thing anybody can buy. */
  lot_size: number | null;
  minimum_quantity: number | null;
  bidding_start: string | null;
  bidding_end: string | null;
  listing_price: string | null;
  listing_exchange: string | null;
  /** Times subscribed, as published. */
  total_subscription: string | null;
  rhp_url: string | null;
  drhp_url: string | null;
  allotment_date: string | null;
  refund_initiation: string | null;
  listing_date: string | null;
  mandate_end: string | null;
}

/** One share class of one fund. */
export interface Scheme {
  scheme_code: string;
  name: string;
  amc: string | null;
  category: string | null;
  /** Direct or regular: the same fund with and without commission. */
  plan: string | null;
  option: string | null;
  isin_growth: string | null;
  isin_reinvestment: string | null;
  nav: string | null;
  nav_date: string | null;
  /** What it has returned; the long windows are yearly rates. */
  returns: SchemeReturns;
}

/** One page of schemes, and how many there are in all. */
export interface SchemePage {
  total: number;
  limit: number;
  offset: number;
  items: Scheme[];
}

/** What the schemes may be narrowed by. */
export interface SchemeFilters {
  categories: string[];
  fund_houses: string[];
}

/** What a scheme returned over each window. The long ones are annualised. */
export interface SchemeReturns {
  one_month: string | null;
  three_months: string | null;
  one_year: string | null;
  three_years: string | null;
  five_years: string | null;
}

/** One published value. */
export interface SchemeValue {
  nav_date: string;
  nav: string;
}

/** The one-year return as it stood on a day. */
export interface RollingReturn {
  nav_date: string;
  percent: string;
}

/**
 * A day a scheme's value per unit changed by a power of ten: a unit split,
 * a new face value, or a value published at the wrong scale. Values before
 * it are drawn in today's unit, so a split is not a fall.
 */
export interface NavRescale {
  /** The first value in the new unit. */
  nav_date: string;
  /** What the value was multiplied by: "0.1" for a 1:10 split. */
  factor: string;
}

/** One scheme, its record, and its values. */
export interface Fund {
  scheme: Scheme;
  returns: SchemeReturns;
  /** Each in the latest value's unit: as published unless a rescale came after it. */
  values: SchemeValue[];
  /** The one-year return on every day in the window it can be measured. */
  rolling: RollingReturn[];
  /** Every day its value changed unit, oldest first; none for almost every scheme. */
  rescales: NavRescale[];
}

/** What the scheme list can be ordered by, across every scheme, on the platform. */
export type FundSort =
  "name" | "nav" | "one_month" | "three_months" | "one_year" | "three_years" | "five_years";

/** A kind of fund a buyer asks for, gathered by the platform from AMFI's categories. */
export type FundGroup =
  | "large_cap"
  | "large_and_mid_cap"
  | "mid_cap"
  | "small_cap"
  | "flexi_cap"
  | "elss"
  | "sectoral"
  | "index"
  | "debt"
  | "hybrid"
  | "gold"
  | "international";

/** How one group of funds has done, in the middle. */
export interface FundGroupStanding {
  group: FundGroup;
  /** How many of its schemes are counted. */
  funds: number;
  /** The median one-year return of those with one. */
  one_year: string | null;
  /** The median three-year yearly rate of those with one. */
  three_years: string | null;
}

/** Which schemes a reader is asking for. */
export interface FundQuery {
  text?: string | null;
  category?: string | null;
  group?: FundGroup | null;
  amc?: string | null;
  /** Only schemes still publishing. */
  live?: boolean;
  /** Only each fund's direct growth plan, and schemes that name no plan. */
  onePerFund?: boolean;
  sort?: FundSort | null;
  descending?: boolean;
  limit?: number;
  offset?: number;
}

/**
 * Fetch every stored public offering.
 *
 * All of them: a year brings a few hundred, so searching and narrowing
 * happen here rather than over the wire, which makes them instant.
 *
 * @returns The offerings, most recent bidding first.
 */
export function fetchIpos(): Promise<Offering[]> {
  return request<Offering[]>("/api/ipos");
}

/**
 * Search the mutual fund schemes.
 *
 * @param query - What to look for, and which page of it.
 * @returns The page, each scheme carrying its latest value.
 */
export function fetchFunds(query: FundQuery = {}): Promise<SchemePage> {
  const parameters = new URLSearchParams({
    limit: String(query.limit ?? 25),
    offset: String(query.offset ?? 0),
  });
  // Only what was actually asked for: an empty filter is a request for
  // everything, and sending one would narrow nothing while looking as
  // though it had.
  if (query.text) {
    parameters.set("text", query.text);
  }
  if (query.category) {
    parameters.set("category", query.category);
  }
  if (query.group) {
    parameters.set("group", query.group);
  }
  if (query.amc) {
    parameters.set("amc", query.amc);
  }
  if (query.live === true) {
    parameters.set("live", "true");
  }
  if (query.onePerFund === true) {
    parameters.set("one_per_fund", "true");
  }
  if (query.sort) {
    parameters.set("sort", query.sort);
    parameters.set("order", query.descending === true ? "desc" : "asc");
  }
  return request<SchemePage>(`/api/funds?${parameters.toString()}`);
}

/**
 * Fetch what the schemes may be narrowed by.
 *
 * @returns The categories and the fund houses.
 */
export function fetchFundFilters(): Promise<SchemeFilters> {
  return request<SchemeFilters>("/api/funds/filters");
}

/**
 * Fetch how each group of funds has done, over the schemes the list shows.
 *
 * @param live - Only schemes still publishing.
 * @param onePerFund - Only each fund's direct growth plan, and schemes that name no plan.
 * @returns Every group, in the platform's order, with its count and median returns.
 */
export function fetchFundGroups(live: boolean, onePerFund: boolean): Promise<FundGroupStanding[]> {
  const parameters = new URLSearchParams();
  if (live) {
    parameters.set("live", "true");
  }
  if (onePerFund) {
    parameters.set("one_per_fund", "true");
  }
  const query = parameters.toString();
  return request<FundGroupStanding[]>(`/api/funds/groups${query === "" ? "" : `?${query}`}`);
}

/**
 * Fetch one scheme, its record and its published values.
 *
 * @param schemeCode - AMFI's identifier.
 * @param years - How much history to draw.
 * @returns The scheme.
 */
export function fetchFund(schemeCode: string, years = 5): Promise<Fund> {
  return request<Fund>(`/api/funds/${encodeURIComponent(schemeCode)}?years=${String(years)}`);
}

/** What kind of thing a search found, which decides where it leads. */
export type HitKind = "company" | "index" | "sector" | "fund";

/** One thing a search found. */
export interface SearchHit {
  kind: HitKind;
  /** What its page is reached by. */
  key: string;
  label: string;
  detail: string | null;
  /** Where a company or an index trades, preferred first; empty otherwise. */
  exchanges: string[];
  /** How an index's exchange classifies it, when it has said. */
  category: string | null;
  close: string | null;
  change_percent: string | null;
}

/**
 * Find companies, indices, sectors and schemes by a few letters.
 *
 * @param query - What was typed.
 * @param limit - How many to return.
 * @returns The best matches first, across every kind.
 */
export function fetchSearch(query: string, limit = 12): Promise<SearchHit[]> {
  const parameters = new URLSearchParams({ q: query, limit: String(limit) });
  return request<SearchHit[]>(`/api/search?${parameters.toString()}`);
}

/** One derived figure, with how it was derived. */
export interface Derived {
  value: string | null;
  /** The arithmetic in words, with the inputs it used. */
  derivation: string;
}

/** What a company is worth against what it earns, owns and pays. */
export interface CompanyValuation {
  as_of: string;
  price: string;
  /** In crore. */
  shares_outstanding: Derived;
  /** In crore. */
  market_cap: Derived;
  /** Standalone profit over the last four quarters, in crore. */
  earnings_ttm: Derived;
  eps_ttm: Derived;
  pe: Derived;
  /** Shareholders' funds, in crore. */
  book_value: Derived;
  pb: Derived;
  dividends_ttm: Derived;
  /** In per cent. */
  dividend_yield: Derived;
}

/**
 * Fetch what a company is worth against its earnings, book and payout.
 *
 * @param instrumentKey - The company's listing.
 * @returns The valuation, or null when the company has no price to value
 *   against.
 */
export function fetchValuation(instrumentKey: string): Promise<CompanyValuation | null> {
  return request<CompanyValuation | null>(
    `/api/companies/${encodeURIComponent(instrumentKey)}/valuation`,
  );
}

/** One index, as a list of every index shows it. */
export interface IndexSummary {
  instrument_key: string;
  symbol: string;
  name: string;
  /** What kind of index its exchange says it is; null when never described. */
  category: string | null;
  /** How many companies it holds today; nought when membership is unpublished. */
  constituents: number;
  as_of: string | null;
  close: string | null;
  change_percent: string | null;
  returns: TrailingReturns | null;
  from_high_percent: string | null;
}

/**
 * Fetch every index listed today, by name.
 *
 * @returns The indices.
 */
export function fetchIndices(): Promise<IndexSummary[]> {
  return request<IndexSummary[]>("/api/indices");
}

/** One sector, reduced to its companies' figures with every company counting once. */
export interface SectorSummary {
  sector: string;
  /** How many of its companies have a listing today. */
  companies: number;
  /** How many of those have figures: the sample every figure here is over. */
  measured: number;
  as_of: string | null;
  median_change_percent: string | null;
  advancing: number;
  declining: number;
  unchanged: number;
  returns: TrailingReturns;
  /** The middle momentum score among its companies that have one. */
  median_momentum: string | null;
  /**
   * Where the sector's line closed on its latest session: its companies'
   * moves weighted by their market value, chained from a hundred. Null for
   * a sector with no line; absent from a platform older than the line.
   */
  index_close?: string | null;
  /**
   * That session's move of the line. Not `median_change_percent`, which
   * counts every company once; the two can differ in sign.
   */
  index_change_percent?: string | null;
}

/**
 * Fetch every sector, by name.
 *
 * @returns The sectors.
 */
export function fetchSectors(): Promise<SectorSummary[]> {
  return request<SectorSummary[]>("/api/sectors");
}

/**
 * One sector's path through the rotation. Each list lines up with the
 * response's days; an entry is null, and `measured` nought, on a session
 * none of its members had figures for.
 */
export interface SectorPath {
  sector: string;
  /** How many of its companies have a listing today. */
  companies: number;
  /** The median member's return over the week to each session. */
  week: (string | null)[];
  /** The median member's return over the month to each session. */
  month: (string | null)[];
  /** How many members had figures on each session. */
  measured: number[];
}

/** Every sector's week and month over the latest sessions, laid out by column. */
export interface SectorRotation {
  /** The sessions, oldest first. */
  days: string[];
  sectors: SectorPath[];
}

/**
 * Fetch where every sector stood on each of the latest three months' sessions.
 *
 * @returns The sessions and each sector's path across them.
 */
export function fetchSectorRotation(): Promise<SectorRotation> {
  return request<SectorRotation>("/api/sectors/rotation");
}

/** One member of a population valued, with what its move was worth. */
export interface MemberValuation {
  instrument_key: string;
  symbol: string;
  name: string;
  close: string;
  change_percent: string | null;
  /** In crore; null when the share count is not held. */
  market_cap: string | null;
  pe: string | null;
  pb: string | null;
  /** Today's change in its capitalisation, in crore. */
  moved: string | null;
}

/**
 * A population valued, member by member and as a whole. The medians count
 * every member once and leave losses out; the money moved is a proxy for
 * index contribution, since real index weights are free-float and unheld.
 */
export interface PopulationValuation {
  scope_kind: ScopeKind;
  scope_key: string;
  as_of: string | null;
  /** How many members have a price. */
  companies: number;
  /** How many have a positive price-to-earnings. */
  valued: number;
  market_cap: string | null;
  pe_median: string | null;
  pb_median: string | null;
  members: MemberValuation[];
}

/**
 * Fetch a population valued.
 *
 * @param kind - An index or a sector.
 * @param key - Which one.
 * @returns The valuation.
 */
export function fetchPopulationValuation(
  kind: ScopeKind,
  key: string,
): Promise<PopulationValuation> {
  return request<PopulationValuation>(
    `/api/populations/${kind}/${encodeURIComponent(key)}/valuation`,
  );
}

/** One figure a screen may test, from the platform's registry. */
export interface ScreenField {
  name: string;
  label: string;
  group: string;
  unit:
    "price" | "percent" | "count" | "multiple" | "points" | "crore" | "ratio" | "score" | "rank";
  /** Which of a hit's records the path starts from: its daily figures, or its standing. */
  record: "figures" | "snapshot";
  /** The attributes to follow from that record to this figure. */
  path: string[];
}

/** How a figure is compared with a value. */
export type ScreenOperator = "gt" | "gte" | "lt" | "lte" | "eq";

/** One test of one figure. */
export interface ScreenCondition {
  field: string;
  operator: ScreenOperator;
  value: string;
}

/** One company that met the conditions, with every figure it has. */
export interface ScreenHit {
  instrument_key: string;
  symbol: string;
  name: string;
  sector: string | null;
  figures: InstrumentOverview;
  /** Its valuation and standing among the rest; null before the nightly snapshot has it. */
  snapshot: CompanySnapshot | null;
}

/** SEBI's size band, by rank of market capitalisation. */
export type SizeBucket = "LARGE" | "MID" | "SMALL" | "MICRO";

/** A company's valuation and standing among the rest, as of its latest session. */
export interface CompanySnapshot {
  instrument_key: string;
  as_of: string;
  /** Crore. */
  market_cap: string | null;
  pe: string | null;
  pb: string | null;
  /** Per cent. */
  dividend_yield: string | null;
  /** 1 is the largest. */
  size_rank: number | null;
  size_bucket: SizeBucket | null;
  /** Nought to a hundred. */
  momentum_score: number | null;
  /** Crore; over nought for a profitable company. */
  profit_ttm: string | null;
  /** The latest year's revenue over the year before, per cent. */
  revenue_growth: string | null;
  /**
   * Delivered as a share of traded for its NSE listing, per cent, on the
   * session `delivery_as_of`; null when NSE does not list it, or when that
   * session is more than five sessions behind the newest the platform's
   * delivery data holds -- the most the strategy lab carried a figure.
   */
  delivery_percent: string | null;
  /**
   * That share's mean over its last twenty published sessions, per cent;
   * null with fewer than twenty, and null with `delivery_percent` once it is
   * more than five sessions old.
   */
  delivery_percent_average: string | null;
  /**
   * The latest session with a published delivery figure, which
   * `delivery_percent` describes unless it has gone stale and is null; it
   * is kept then, to say how old the data is. Not always `as_of` or the
   * day's figures' session: the delivery file arrives late in the evening
   * and is not waited for.
   */
  delivery_as_of: string | null;
}

/** What a screen found. */
export interface ScreenPage {
  as_of: string | null;
  total: number;
  limit: number;
  offset: number;
  items: ScreenHit[];
}

/** What a screen asks for. */
export interface ScreenQuery {
  conditions: ScreenCondition[];
  scope_kind: ScopeKind;
  /** Which index or sector; ignored for the whole market. */
  scope_key: string;
  sort: string | null;
  order: "asc" | "desc";
  limit: number;
  offset: number;
}

/**
 * Fetch the figures a screen may test.
 *
 * @returns The fields, in the order a builder lists them.
 */
export function fetchScreenFields(): Promise<ScreenField[]> {
  return request<ScreenField[]>("/api/screen/fields");
}

/**
 * Count how many companies each of several screens finds over the whole
 * market, in one request: the scan catalogue asked the screen once per
 * scan before, thirty-two requests to draw one page.
 *
 * @param screens - Each screen's conditions, by a name of the caller's.
 * @returns Each screen's count, under the same names.
 */
export function fetchScreenCounts(
  screens: Record<string, readonly ScreenCondition[]>,
): Promise<Record<string, number>> {
  const asked = Object.fromEntries(
    Object.entries(screens).map(([name, conditions]) => [name, conditions.map(conditionText)]),
  );
  return request<{ counts: Record<string, number> }>("/api/screen/counts", {
    method: "POST",
    body: JSON.stringify({ screens: asked }),
  }).then((reply) => reply.counts);
}

/**
 * A condition as the platform reads one, `field:operator:value`: what a
 * screen sends and what a screen kept as a list stores.
 *
 * @param one - The condition.
 * @returns Its words.
 */
export function conditionText(one: ScreenCondition): string {
  return `${one.field}:${one.operator}:${one.value}`;
}

/**
 * Run a screen.
 *
 * @param query - The conditions, the population and the ordering.
 * @returns The page of companies that met every condition.
 */
export function fetchScreen(query: ScreenQuery): Promise<ScreenPage> {
  const parameters = new URLSearchParams({
    scope_kind: query.scope_kind,
    order: query.order,
    limit: String(query.limit),
    offset: String(query.offset),
  });
  if (query.scope_kind !== "companies") {
    parameters.set("scope_key", query.scope_key);
  }
  if (query.sort !== null) {
    parameters.set("sort", query.sort);
  }
  for (const one of query.conditions) {
    parameters.append("where", conditionText(one));
  }
  return request<ScreenPage>(`/api/screen?${parameters.toString()}`);
}

/** The most hits the platform returns for one screen request. */
const SCREEN_PAGE = 200;

/**
 * Collect the instruments a screen found, past the page the screener shows.
 *
 * The screener grows by fifty at a time, so the rows on screen are the
 * start of what met the conditions rather than all of it, and a list taken
 * from them would silently stop short. This asks for the same screen in the
 * platform's largest pages and keeps only the instruments.
 *
 * @param query - The conditions, the population and the ordering.
 * @param limit - The most instruments wanted.
 * @returns The instruments, in the screen's order; fewer than `limit` when
 *   fewer met the conditions.
 */
export async function fetchScreenKeys(
  query: Omit<ScreenQuery, "limit" | "offset">,
  limit: number,
): Promise<string[]> {
  const first = await fetchScreen({ ...query, limit: Math.min(limit, SCREEN_PAGE), offset: 0 });
  const wanted = Math.min(first.total, limit);
  // The first page told how many there are, so the rest can be asked for together.
  const offsets: number[] = [];
  for (let offset = SCREEN_PAGE; offset < wanted; offset += SCREEN_PAGE) {
    offsets.push(offset);
  }
  const rest = await Promise.all(
    offsets.map((offset) =>
      fetchScreen({ ...query, limit: Math.min(SCREEN_PAGE, wanted - offset), offset }),
    ),
  );
  return [first, ...rest].flatMap((page) => page.items.map((hit) => hit.instrument_key));
}

/** One watchlist, as the list of lists shows it. */
export interface WatchlistSummary {
  watchlist_id: number;
  name: string;
  description: string | null;
  /** How many instruments are on it; for a list kept updated, how many its source holds today. */
  items: number;
  created_at: string;
  /** The folder it sits in, or null at the top level. */
  folder_id: number | null;
  /**
   * The kept list it is kept updated from, whose rows it shows; null (or
   * absent) for a list of its own items.
   */
  source?: FollowedSource | null;
}

/**
 * One of the reader's lists as offered when choosing where to put a company.
 * Read from `/api/watchlists/choices`, which screens no source: a list kept
 * updated has no count there, where `/api/watchlists` works out what each one
 * holds today (about a second on production, 2026-11-10).
 */
export interface WatchlistChoice {
  watchlist_id: number;
  name: string;
  folder_id: number | null;
  /** Kept updated from a source, so it takes no adds. */
  followed: boolean;
  /** How many instruments are on it; null for a list kept updated. */
  items: number | null;
}

/**
 * Fetch the reader's lists as a menu offers them, oldest first.
 *
 * @returns The lists, named, with their own counts.
 */
export function fetchWatchlistChoices(): Promise<WatchlistChoice[]> {
  return request<WatchlistChoice[]>("/api/watchlists/choices");
}

/** The kept list a reader's list is kept updated from, as the platform holds it. */
export interface FollowedSource {
  kind: KeptKind;
  key: string;
  scope_kind: string;
  scope_key: string | null;
  universe: MoverUniverse;
  depth: number;
  where?: readonly string[];
  sort?: string | null;
  order?: "asc" | "desc";
}

/** A folder the reader groups watchlists in, one level up. */
export interface WatchlistFolder {
  folder_id: number;
  name: string;
  created_at: string;
}

/** Fetch the reader's folders, by name. */
export function fetchWatchlistFolders(): Promise<WatchlistFolder[]> {
  return request<WatchlistFolder[]>("/api/watchlist-folders");
}

/** Make a folder. */
export function createWatchlistFolder(name: string): Promise<WatchlistFolder> {
  return request<WatchlistFolder>("/api/watchlist-folders", {
    method: "POST",
    body: JSON.stringify({ name }),
  });
}

/** Rename a folder. */
export function renameWatchlistFolder(folderId: number, name: string): Promise<WatchlistFolder> {
  return request<WatchlistFolder>(`/api/watchlist-folders/${String(folderId)}`, {
    method: "PATCH",
    body: JSON.stringify({ name }),
  });
}

/** Delete a folder; the lists in it move to the top level, none is lost. */
export async function deleteWatchlistFolder(folderId: number): Promise<void> {
  await request<unknown>(`/api/watchlist-folders/${String(folderId)}`, { method: "DELETE" });
}

/** Put a watchlist in a folder, or back at the top level with null. */
export function moveWatchlist(
  watchlistId: number,
  folderId: number | null,
): Promise<WatchlistSummary> {
  return request<WatchlistSummary>(`/api/watchlists/${String(watchlistId)}/folder`, {
    method: "PUT",
    body: JSON.stringify({ folder_id: folderId }),
  });
}

/**
 * What kind of list the platform keeps: an index's companies, a sector's,
 * the indices of one category, a mover ranking, a strategy's picks today.
 */
export type KeptKind =
  | "index"
  | "sector"
  | "indices"
  /**
   * Every sector as a row, not as companies. The page's own: read from
   * `/api/sectors` (`fetchSectors`), never asked of `/api/kept-lists/rows`
   * and never saved as a list's source, since its rows are not instruments.
   */
  | "sectors"
  | "movers"
  | "strategy"
  | "screen";

/** One kept list, as the watchlist page's tree names it. */
export interface KeptListSummary {
  kind: KeptKind;
  key: string;
  /** Its name where the data gives one; null where the page names it. */
  name: string | null;
  /** How many it holds, where known without reading it. */
  count: number | null;
}

/** Every kept list, by kind. */
export interface KeptLists {
  indices: KeptListSummary[];
  sectors: KeptListSummary[];
  movers: KeptListSummary[];
  strategies: KeptListSummary[];
}

/** Fetch the catalogue of every list the platform keeps. */
export function fetchKeptLists(): Promise<KeptLists> {
  return request<KeptLists>("/api/kept-lists");
}

/** Which kept list: its kind, its key and, for a ranking, which companies it ranks. */
export interface KeptSource {
  kind: KeptKind;
  key: string;
  universe?: MoverUniverse;
  /** For a ranking within an index or a sector, the population ranked. */
  scope_kind?: string;
  scope_key?: string | null;
  /** For a ranking, how many of its top places; for a screen, how many of its matches. */
  depth?: number;
  /** For a screen, its conditions as `conditionText` writes them. */
  where?: readonly string[];
  /** For a screen, the figure it orders by; by symbol when null. */
  sort?: string | null;
  order?: "asc" | "desc";
}

/**
 * How deep a screen kept updated is read: the platform's `MOST_SCREENED`, so
 * a screen of more matches keeps its first two thousand in its order. Two
 * thousand since 2026-11-09, when the liquid rule was widened to 1,444
 * companies; a thousand from 2026-11-08 (921 then), five hundred before.
 */
export const MOST_SCREENED = 2000;

/** One instrument on a kept list, with its latest figures. */
export interface ListedInstrument {
  instrument_key: string;
  symbol: string;
  name: string;
  is_index: boolean;
  /** For an index, how many companies it holds; none means it cannot be opened. */
  constituents: number | null;
  /** Its place, where the list is a ranking or a strategy's picks. */
  rank: number | null;
  /** Whether a strategy holds it today, rather than waiting to. */
  held: boolean;
  close: string | null;
  change_percent: string | null;
  one_month: string | null;
  one_year: string | null;
  volume: number | null;
  as_of: string | null;
}

/** One kept list, read whole. */
export interface KeptListPage {
  kind: KeptKind;
  key: string;
  name: string | null;
  rows: ListedInstrument[];
}

/** Read one kept list whole, every instrument with its latest figures. */
export function fetchKeptList(source: KeptSource): Promise<KeptListPage> {
  const parameters = new URLSearchParams({ kind: source.kind, key: source.key });
  if (source.universe !== undefined) {
    parameters.set("universe", source.universe);
  }
  if (source.scope_kind !== undefined) {
    parameters.set("scope_kind", source.scope_kind);
  }
  if (source.scope_key != null) {
    parameters.set("scope_key", source.scope_key);
  }
  if (source.depth !== undefined) {
    parameters.set("depth", String(source.depth));
  }
  for (const one of source.where ?? []) {
    parameters.append("where", one);
  }
  if (source.sort != null) {
    parameters.set("sort", source.sort);
  }
  if (source.order !== undefined) {
    parameters.set("order", source.order);
  }
  return request<KeptListPage>(`/api/kept-lists/rows?${parameters.toString()}`);
}

/** One kept list holding a company today. */
export interface KeptHolding {
  kind: KeptKind;
  key: string;
  /** Its name where the data gives one; null for a ranking, which the page names. */
  name: string | null;
  /** The company's place, in a ranking or a strategy's picks. */
  rank: number | null;
  /** Whether a strategy would buy it today, as against its waiting. */
  held: boolean;
}

/**
 * Fetch the kept lists holding a company today: its indices, its sector,
 * the rankings it places in and the strategies picking it.
 *
 * @param instrumentKey - The company, by any of its listings.
 * @param universe - Whose rankings, as the reader shows the kept lists.
 * @returns The lists; none for an instrument that is not a company.
 */
export function fetchKeptListsHolding(
  instrumentKey: string,
  universe: MoverUniverse,
): Promise<KeptHolding[]> {
  const parameters = new URLSearchParams({ instrument_key: instrumentKey, universe });
  return request<KeptHolding[]>(`/api/kept-lists/holding?${parameters.toString()}`);
}

/** What a watchlist is made or changed from. */
export interface WatchlistDraft {
  name: string;
  description?: string | null;
}

/** What an item is added with, or changed to. */
export interface WatchlistItemDraft {
  instrument_key?: string;
  notes?: string | null;
  target_price?: string | null;
  stop_loss?: string | null;
  tags?: string[];
  /** Whether it is starred; sent with every change, since a change replaces the item. */
  featured?: boolean;
}

/** One instrument on a watchlist, with the reader's levels against its price. */
export interface WatchedInstrument {
  item_id: number;
  instrument_key: string;
  symbol: string;
  name: string;
  notes: string | null;
  target_price: string | null;
  stop_loss: string | null;
  tags: string[];
  added_on: string;
  close: string | null;
  change_percent: string | null;
  one_month: string | null;
  one_year: string | null;
  /** How far the target is from the close, in per cent; null when either is unknown. */
  to_target_percent: string | null;
  to_stop_percent: string | null;
  as_of: string | null;
  /** Starred by the reader; the platform lists starred items first. */
  featured: boolean;
  /** The close on the day it was added, or the last session before. */
  added_close: string | null;
  since_added_percent: string | null;
  volume: number | null;
  /** The heading it sits under; null for an item above the first heading. */
  section_id: number | null;
}

/** A named heading inside one watchlist, under which items are grouped. */
export interface WatchlistSection {
  section_id: number;
  name: string;
  /** Where it falls among the list's headings, first at the top. */
  position: number;
}

/** One watchlist read whole. */
export interface WatchlistPage {
  watchlist_id: number;
  name: string;
  description: string | null;
  created_at: string;
  /** None for a list kept updated, whose rows are its source's (`fetchKeptList`). */
  items: WatchedInstrument[];
  source?: FollowedSource | null;
  /** The list's headings in display order; absent for a list kept updated, which takes none. */
  sections?: WatchlistSection[];
}

/** Fetch the account's watchlists, oldest first. */
export function fetchWatchlists(): Promise<WatchlistSummary[]> {
  return request<WatchlistSummary[]>("/api/watchlists");
}

/** Fetch one watchlist with every instrument's figures beside the reader's levels. */
export function fetchWatchlist(watchlistId: number): Promise<WatchlistPage> {
  return request<WatchlistPage>(`/api/watchlists/${String(watchlistId)}`);
}

/** One watchlist's hold on an instrument: enough to show a star and to undo it. */
export interface HeldBy {
  watchlist_id: number;
  /** Null for a list kept updated, which holds it through its source and takes nothing off. */
  item_id: number | null;
}

/** Which of the account's watchlists hold an instrument, with each item's id. */
export function fetchWatchlistsHolding(instrumentKey: string): Promise<HeldBy[]> {
  return request<HeldBy[]>(
    `/api/watchlists/holding?instrument_key=${encodeURIComponent(instrumentKey)}`,
  );
}

/**
 * Which of the account's watchlists hold each instrument on any of them:
 * the lists' identifiers, oldest first. An instrument on none is absent.
 */
export type WatchlistMembership = Record<string, number[]>;

/**
 * Fetch the whole account's membership at once, so a count beside every
 * row of every table costs one request rather than one per table.
 */
export function fetchWatchlistMembership(): Promise<WatchlistMembership> {
  return request<WatchlistMembership>("/api/watchlists/membership");
}

/** What a watchlist is made from, with the instruments to put on it as it is made. */
export interface NewWatchlist extends WatchlistDraft {
  /** In the order they should appear; any the platform does not list are left off. */
  instrument_keys?: readonly string[];
  /** A kept list to keep it updated from instead; such a list takes no instruments. */
  source?: KeptSource;
}

/**
 * Make a watchlist, with instruments already on it when given: one request,
 * so a list saved from a page is never left behind empty.
 *
 * @returns The list; its `items` counts the instruments that went on.
 */
export function createWatchlist(draft: NewWatchlist): Promise<WatchlistSummary> {
  return request<WatchlistSummary>("/api/watchlists", {
    method: "POST",
    body: JSON.stringify(draft),
  });
}

/** What putting many instruments on a list did. */
export interface BatchAdded {
  /** Put on the list now. */
  added: number;
  /** On it before, left as they were with their notes and levels. */
  already: number;
  /** Not instruments the platform lists, so left off. */
  unknown: number;
}

/** Put many instruments on a watchlist at once, in the order given. */
export function addWatchlistItems(
  watchlistId: number,
  instrumentKeys: readonly string[],
): Promise<BatchAdded> {
  return request<BatchAdded>(`/api/watchlists/${String(watchlistId)}/items/batch`, {
    method: "POST",
    body: JSON.stringify({ instrument_keys: instrumentKeys }),
  });
}

/** Rename or redescribe a watchlist. */
export function updateWatchlist(
  watchlistId: number,
  draft: WatchlistDraft,
): Promise<WatchlistSummary> {
  return request<WatchlistSummary>(`/api/watchlists/${String(watchlistId)}`, {
    method: "PATCH",
    body: JSON.stringify(draft),
  });
}

/** Delete a watchlist and everything on it. */
export async function deleteWatchlist(watchlistId: number): Promise<void> {
  await request<unknown>(`/api/watchlists/${String(watchlistId)}`, { method: "DELETE" });
}

/** Put an instrument on a watchlist; a second add returns the existing item. */
export function addWatchlistItem(
  watchlistId: number,
  draft: WatchlistItemDraft,
): Promise<WatchedInstrument> {
  return request<WatchedInstrument>(`/api/watchlists/${String(watchlistId)}/items`, {
    method: "POST",
    body: JSON.stringify(draft),
  });
}

/** Change an item's notes, levels and tags. */
export function updateWatchlistItem(
  watchlistId: number,
  itemId: number,
  draft: WatchlistItemDraft,
): Promise<WatchedInstrument> {
  return request<WatchedInstrument>(
    `/api/watchlists/${String(watchlistId)}/items/${String(itemId)}`,
    {
      method: "PATCH",
      body: JSON.stringify(draft),
    },
  );
}

/** Take an item off a watchlist. */
export async function removeWatchlistItem(watchlistId: number, itemId: number): Promise<void> {
  await request<unknown>(`/api/watchlists/${String(watchlistId)}/items/${String(itemId)}`, {
    method: "DELETE",
  });
}

/** Add a heading to a list of the reader's own; the platform refuses a taken name. */
export function createWatchlistSection(
  watchlistId: number,
  name: string,
): Promise<WatchlistSection> {
  return request<WatchlistSection>(`/api/watchlists/${String(watchlistId)}/sections`, {
    method: "POST",
    body: JSON.stringify({ name }),
  });
}

/** Rename a heading. */
export function renameWatchlistSection(
  watchlistId: number,
  sectionId: number,
  name: string,
): Promise<WatchlistSection> {
  return request<WatchlistSection>(
    `/api/watchlists/${String(watchlistId)}/sections/${String(sectionId)}`,
    { method: "PATCH", body: JSON.stringify({ name }) },
  );
}

/** Delete a heading; its items stay on the list under no heading. */
export async function deleteWatchlistSection(
  watchlistId: number,
  sectionId: number,
): Promise<void> {
  await request<unknown>(`/api/watchlists/${String(watchlistId)}/sections/${String(sectionId)}`, {
    method: "DELETE",
  });
}

/** Put an item under a heading, or above them all with null. */
export async function putItemInSection(
  watchlistId: number,
  itemId: number,
  sectionId: number | null,
): Promise<void> {
  await request<unknown>(`/api/watchlists/${String(watchlistId)}/items/${String(itemId)}/section`, {
    method: "PUT",
    body: JSON.stringify({ section_id: sectionId }),
  });
}

/** One instrument, named. */
export interface InstrumentSummary {
  instrument_key: string;
  symbol: string;
  name: string;
  /** EQUITY, INDEX or FUTURE. */
  kind: string;
  exchange: string;
}

/**
 * Name the instruments behind a set of keys.
 *
 * @param keys - The keys, up to fifty.
 * @returns One summary per key that names something, in the order asked.
 */
export function fetchInstruments(keys: string[]): Promise<InstrumentSummary[]> {
  const parameters = new URLSearchParams();
  for (const key of keys) {
    parameters.append("keys", key);
  }
  return request<InstrumentSummary[]>(`/api/instruments?${parameters.toString()}`);
}

/** One futures contract with its latest figures. */
export interface ContractSummary {
  instrument_key: string;
  symbol: string;
  expiry: string;
  /** Calendar days from today; nought on the day, negative once past. */
  days_to_expiry: number;
  lot_size: number;
  as_of: string | null;
  close: string | null;
  change_percent: string | null;
  volume: number | null;
  /** Contracts outstanding after the latest session; null where unpublished. */
  open_interest: number | null;
  one_month: string | null;
}

/** One underlying with how many contracts run on it and the nearest one. */
export interface UnderlyingSummary {
  underlying_key: string;
  symbol: string;
  name: string;
  exchange: string;
  /** COMMODITY, DERIVATIVES or CURRENCY. */
  segment: string;
  contracts: number;
  nearest: ContractSummary;
}

/** One contract with the run it belongs to. */
export interface FutureContract {
  contract: ContractSummary;
  underlying: UnderlyingSummary;
  /** Every contract listed today on the same underlying, nearest first. */
  chain: ContractSummary[];
}

/** The families of futures. */
export type FuturesSegment = "COMMODITY" | "DERIVATIVES" | "CURRENCY";

/**
 * Fetch every underlying with futures listed today.
 *
 * @param segment - One family, or every family when omitted.
 * @returns The underlyings by symbol, each with its nearest contract.
 */
export function fetchFutures(segment?: FuturesSegment): Promise<UnderlyingSummary[]> {
  const parameters = new URLSearchParams();
  if (segment !== undefined) {
    parameters.set("segment", segment);
  }
  const query = parameters.toString();
  return request<UnderlyingSummary[]>(`/api/futures${query === "" ? "" : `?${query}`}`);
}

/**
 * Fetch one contract with its chain.
 *
 * @param instrumentKey - The contract.
 * @returns The contract, its underlying and every contract on it today.
 */
export function fetchFuture(instrumentKey: string): Promise<FutureContract> {
  return request<FutureContract>(`/api/futures/${encodeURIComponent(instrumentKey)}`);
}

/**
 * Fetch one instrument's figures over its recent sessions, oldest first.
 *
 * @param key - The instrument.
 * @param sessions - How many sessions back.
 * @returns The figures per session; fewer when fewer are held.
 */
export function fetchOverviewHistory(key: string, sessions = 60): Promise<InstrumentOverview[]> {
  const parameters = new URLSearchParams({ key, sessions: String(sessions) });
  return request<InstrumentOverview[]>(`/api/overviews/history?${parameters.toString()}`);
}

/** Who is buying or selling: foreign or domestic institutions. */
export type Participant = "FII" | "DII";

/** Which market the flow is in. DII is published for the cash market only. */
export type FlowSegment =
  "CASH" | "INDEX_FUTURES" | "STOCK_FUTURES" | "INDEX_OPTIONS" | "STOCK_OPTIONS";

/** A session's flows, or a month's. */
export type FlowPeriod = "DAY" | "MONTH";

/** One participant's buying and selling in one segment over one session or month. */
export interface InstitutionalFlow {
  participant: Participant;
  segment: FlowSegment;
  period: FlowPeriod;
  /** The session, or the first of the month. */
  day: string;
  /** Rupees crore, as every flow figure is. */
  buy_amount: string;
  sell_amount: string;
  net_amount: string;
  /** Contract counts; null for the cash market, which trades no contracts. */
  buy_contracts: number | null;
  sell_contracts: number | null;
  oi_contracts: number | null;
  oi_amount: string | null;
  long_contracts: number | null;
  short_contracts: number | null;
}

/** What an economic indicator's value counts. */
export type EconomicUnit = "usd_million" | "index" | "percent";

/** One period's value of an economic indicator. */
export interface EconomicPoint {
  /** The period's last day: the Friday a week's reserves are as on, or a month's or quarter's last day. */
  period_end: string;
  /** The value, a decimal string in the series' unit. */
  value: string;
}

/** One of India's economic indicators, described, with every period stored. */
export interface EconomicSeries {
  /** The indicator's stored code, such as `reserves_total` or `cpi_inflation`. */
  code: string;
  name: string;
  unit: EconomicUnit;
  frequency: "weekly" | "monthly" | "quarterly";
  /** The official body that publishes it. */
  publisher: "rbi" | "mospi";
  /** Exactly what is measured, the publisher's choices included. */
  measure: string;
  /** True when worked out by the platform from a published series (wholesale inflation). */
  derived: boolean;
  /** Every period stored, at its latest revision, oldest first. */
  points: EconomicPoint[];
}

/**
 * Fetch India's economic indicators: the RBI's weekly forex reserves and MoSPI's prices, output, growth and jobs.
 *
 * @returns Every indicator, described, in the platform's order; one with nothing stored yet has no points.
 */
export function fetchEconomy(): Promise<EconomicSeries[]> {
  return request<EconomicSeries[]>("/api/economy");
}

/**
 * Fetch institutional flows, newest first.
 *
 * @param period - Sessions or months.
 * @param sessions - How many distinct days to return at most.
 * @returns Every participant's every segment for each of those days.
 */
export function fetchFlows(
  period: FlowPeriod = "DAY",
  sessions = 60,
): Promise<InstitutionalFlow[]> {
  const parameters = new URLSearchParams({ period, sessions: String(sessions) });
  return request<InstitutionalFlow[]>(`/api/flows?${parameters.toString()}`);
}

/** One session's delivery for a company: how much of what traded changed hands for good. */
export interface DeliveryDay {
  session_date: string;
  traded_quantity: number;
  /** Null where the exchange published none, as for trade-for-trade shares. */
  delivered_quantity: number | null;
  delivery_percent: string | null;
}

/**
 * Fetch a company's delivery figures, newest first.
 *
 * @param instrumentKey - The company's listing.
 * @param sessions - How many sessions.
 * @returns One entry per session NSE published.
 */
export function fetchDelivery(instrumentKey: string, sessions = 60): Promise<DeliveryDay[]> {
  return request<DeliveryDay[]>(
    `/api/companies/${encodeURIComponent(instrumentKey)}/delivery?sessions=${String(sessions)}`,
  );
}

/** A bulk deal crosses half a per cent of a company's shares; a block deal is a single large trade. */
export type DealKind = "BULK" | "BLOCK";

/** One disclosed deal. */
export interface Deal {
  kind: DealKind;
  session_date: string;
  symbol: string;
  security_name: string;
  client_name: string;
  side: "BUY" | "SELL";
  quantity: number;
  price: string;
  /** Quantity times price, in rupees crore. */
  value_crore: string;
  /** The listing the symbol maps to, or null when it maps to none. */
  instrument_key: string | null;
}

/** What to narrow disclosed deals to. */
export interface DealQuery {
  kind?: DealKind;
  days?: number;
  instrumentKey?: string;
}

/**
 * Fetch disclosed deals, newest first.
 *
 * @param query - Which kind, how far back, and for which company.
 * @returns The deals.
 */
export function fetchDeals(query: DealQuery = {}): Promise<Deal[]> {
  const parameters = new URLSearchParams({ days: String(query.days ?? 30) });
  if (query.kind !== undefined) {
    parameters.set("kind", query.kind);
  }
  if (query.instrumentKey !== undefined) {
    parameters.set("instrument_key", query.instrumentKey);
  }
  return request<Deal[]>(`/api/deals?${parameters.toString()}`);
}

/** One company joining or leaving an index. */
export interface IndexChange {
  /** The first session it was a member, or the first it no longer was. */
  day: string;
  kind: "ADDED" | "REMOVED";
  isin: string;
  /** Its listing, or null when it no longer lists. */
  instrument_key: string | null;
  symbol: string;
  name: string;
}

/**
 * Fetch who joined and left an index since its record began, newest first.
 *
 * @param indexKey - The index.
 * @returns The changes; empty when nothing has changed.
 */
export function fetchIndexChanges(indexKey: string): Promise<IndexChange[]> {
  return request<IndexChange[]>(`/api/populations/index/${encodeURIComponent(indexKey)}/changes`);
}

/** One session the platform holds figures for. */
export interface SessionSummary {
  day: string;
  /** How many instruments have figures for it. */
  instruments: number;
}

/**
 * Fetch the most recent sessions, newest first.
 *
 * @param limit - How many.
 * @returns The sessions.
 */
export function fetchSessions(limit = 500): Promise<SessionSummary[]> {
  return request<SessionSummary[]>(`/api/sessions?limit=${String(limit)}`);
}

/** Where the latest reading of a ratio sits in its own history. */
export interface RangeReading {
  /** How many sessions had the ratio. */
  sample: number;
  low: string | null;
  high: string | null;
  median: string | null;
  /** The most recent reading, or null when today has none. */
  latest: string | null;
  /** The share of readings at or below the latest, in per cent. */
  percentile: string | null;
}

/** One session's price against the annual figures then public. */
export interface ValuationSession {
  day: string;
  price: string;
  /** Which financial year's figures applied; null before the first held year was public. */
  year_end: string | null;
  eps: string | null;
  /** Null for a loss-making year: a loss has no price-to-earnings. */
  pe: string | null;
  book_per_share: string | null;
  pb: string | null;
}

/**
 * A company's price-to-earnings and price-to-book over its sessions,
 * against the annual standalone statements. A year's figures apply from
 * sixty days after its end, the deadline for audited results.
 */
export interface CompanyValuationHistory {
  instrument_key: string;
  years: number;
  sessions: ValuationSession[];
  pe: RangeReading;
  pb: RangeReading;
}

/**
 * Fetch a company's valuation ratios over its sessions.
 *
 * @param instrumentKey - The company's listing.
 * @param years - How far back to reach, one to fifteen.
 * @returns The run, oldest first, with where today sits in it.
 */
export function fetchValuationHistory(
  instrumentKey: string,
  years = 10,
): Promise<CompanyValuationHistory> {
  return request<CompanyValuationHistory>(
    `/api/companies/${encodeURIComponent(instrumentKey)}/valuation/history?years=${String(years)}`,
  );
}

/** Which of the two statement series an earnings aggregate is taken over. */
export type Cadence = "annual" | "quarterly";

/** How one figure moved against a comparison period, over a constant sample. */
export interface GrowthFigure {
  /** How many companies reported in both periods. Always stated. */
  sample: number;
  /** The figure summed over the sample this period, in crore. */
  total: string;
  /** The same sample's figure in the comparison period. */
  before: string;
  /** The change in per cent, or null when the earlier total was nought or a loss. */
  percent: string | null;
  /** The share of the sample whose figure rose, in per cent. */
  growing: string;
}

/** One period of a population's earnings. */
export interface EarningsPeriod {
  period_end: string;
  /** How many companies reported this period at all. */
  reported: number;
  revenue: string | null;
  profit: string | null;
  revenue_yoy: GrowthFigure | null;
  profit_yoy: GrowthFigure | null;
  /** Quarterly only. */
  revenue_qoq: GrowthFigure | null;
  profit_qoq: GrowthFigure | null;
}

/** A population's earnings, period by period, most recent first. */
export interface Earnings {
  scope_kind: ScopeKind;
  scope_key: string;
  cadence: Cadence;
  /** How many companies the population holds; like for like, how many reported in every period summed. */
  companies: number;
  /** Whether only the companies reporting in every one of the latest periods are summed. */
  same_companies: boolean;
  periods: EarningsPeriod[];
}

/** One sector's latest period, for ranking sectors against each other. */
export interface SectorEarnings {
  sector: string;
  companies: number;
  period_end: string;
  revenue_yoy: GrowthFigure | null;
  profit_yoy: GrowthFigure | null;
}

/**
 * Fetch what a population earned, period by period.
 *
 * @param kind - The whole market, a sector or an index.
 * @param key - Which one; anything for the whole market.
 * @param cadence - Annual reaches back fifteen years; quarterly gives
 *   quarter-on-quarter and, where held, year-on-year.
 * @param sameCompanies - Sum only the companies that reported in every one of the
 *   latest periods, so growth compares like with like.
 * @returns The series, most recent first.
 */
export function fetchEarnings(
  kind: "companies" | "sector" | "index",
  key: string,
  cadence: Cadence = "annual",
  sameCompanies = false,
): Promise<Earnings> {
  const like = sameCompanies ? "&same_companies=true" : "";
  return request<Earnings>(
    `/api/earnings/${kind}/${encodeURIComponent(key)}?cadence=${cadence}${like}`,
  );
}

/**
 * Fetch every sector ranked by how its earnings grew in its latest period.
 *
 * @param cadence - Which series.
 * @returns The sectors, best revenue growth first.
 */
export function fetchSectorEarnings(cadence: Cadence = "annual"): Promise<SectorEarnings[]> {
  return request<SectorEarnings[]>(`/api/earnings/sectors?cadence=${cadence}`);
}

/** What a list of backtests shows of one. Percentages are in percent. */
export interface BacktestSummary {
  backtest_id: number;
  name: string;
  description: string;
  /** The index it was compared with, as the rules name it: `nifty500`. */
  benchmark: string;
  run_at: string;
  /** The last session of the history it read. */
  data_to: string;
  first_session: string;
  last_session: string;
  /** Compound yearly rate over the whole stretch. */
  cagr: number;
  max_drawdown: number;
  sharpe: number | null;
  /** The rate in the years after the split; null without one. */
  out_of_sample_cagr: number | null;
  /** The lead there over random picks under the same rules, in points. */
  out_of_sample_edge: number | null;
  /** Its weaker period's return per point of its deepest fall; lists open on it, highest first. */
  balance: number;
  /** Its rate after the split less the benchmark's, points a year; null without a split. */
  benchmark_lead: number | null;
}

/** One period of a backtest: in sample, out of sample, or the whole stretch. */
export interface BacktestPeriod {
  name: "whole" | "in-sample" | "out-of-sample";
  first_session: string;
  last_session: string;
  cagr: number | null;
  total_return: number | null;
  volatility: number | null;
  max_drawdown: number | null;
  sharpe: number | null;
  sortino: number | null;
  /** The average share of capital in stocks. */
  invested: number | null;
  trades: number;
  win_rate: number | null;
  average_trade: number | null;
  average_sessions: number | null;
  benchmark_cagr: number | null;
  /** What the verdict reads: the median calendar's rate, or the own calendar's. */
  judged_cagr: number | null;
  calendar_low: number | null;
  calendar_high: number | null;
  /** The median rate of random picks under the same rules. */
  random_median: number | null;
  /** The judged rate less that, in points. */
  edge: number | null;
  /** The share of random-pick runs the judged rate beat. */
  beaten: number | null;
  /** The share of the sessions each play was in force, by name. */
  played: Record<string, number>;
  /** Its detailed measures; null for a backtest kept before them. */
  detail?: BacktestPeriodDetail | null;
}

/** The longest run of steps moving one way. */
export interface BacktestStreak {
  /** Sessions, months or trades. */
  length: number;
  /** What it compounded to, in percent; for trades, their gains' sum. */
  change: number;
  start: string;
  end: string;
}

/** The deepest fall, from its high to its recovery. */
export interface BacktestDrawdownSpell {
  depth: number;
  peak: string;
  trough: string;
  /** The first session back at the high; null if never. */
  recovered: string | null;
  sessions_down: number;
  sessions_to_recover: number | null;
}

/** How the days, or the months, moved; percentages. */
export interface BacktestMoves {
  best: number;
  worst: number;
  /** The share of steps that rose. */
  rising: number;
  longest_rise: BacktestStreak | null;
  longest_fall: BacktestStreak | null;
}

/** What the trades won and lost; percentages per trade. */
export interface BacktestTradeOutcomes {
  largest_win: number | null;
  largest_loss: number | null;
  average_win: number | null;
  average_loss: number | null;
  /** The winners' gains over the losers' losses. */
  profit_factor: number | null;
  winning_streak: BacktestStreak | null;
  losing_streak: BacktestStreak | null;
}

/** How many companies were held at the closes. */
export interface BacktestHoldings {
  fewest: number;
  average: number;
  most: number;
}

/** A period's detailed measures. */
export interface BacktestPeriodDetail {
  deepest: BacktestDrawdownSpell | null;
  /** The longest unbroken run of sessions below a previous high. */
  longest_underwater: number;
  /** The share of sessions below one, in percent. */
  underwater: number;
  days: BacktestMoves;
  months: BacktestMoves | null;
  outcomes: BacktestTradeOutcomes;
  holdings: BacktestHoldings;
}

/** The playbook rerun with every strategy holding at most one number of companies. */
export interface BacktestBasket {
  slots: number;
  cagr: number | null;
  max_drawdown: number | null;
  sharpe: number | null;
  /** How many it held on average. */
  holdings: number;
  in_sample_cagr: number | null;
  out_of_sample_cagr: number | null;
}

/** The market in one calendar year; percentages. */
export interface MarketYear {
  year: number;
  nifty50: number | null;
  nifty500: number | null;
  nifty500_drawdown: number | null;
  /** The share of sessions the Nifty 50 closed above its 200-session average. */
  uptrend: number | null;
  /** The mean share of companies worth Rs 5,000 crore or more above their 200-session average. */
  breadth: number | null;
  vix: number | null;
}

/** The portfolio at one close. */
export interface BacktestEquityPoint {
  session: string;
  /** Its value, starting from one. */
  value: number;
  /** The share of it in stocks, in percent. */
  invested: number;
  /** The benchmark's close over its first in the run. */
  benchmark: number | null;
}

/** One calendar year of the whole run, in percent. */
export interface BacktestYear {
  year: number;
  playbook: number;
  benchmark: number | null;
  /** The playbook's deepest fall within the year; null for an older backtest, as are the rest. */
  max_drawdown?: number | null;
  holdings?: BacktestHoldings | null;
  trades?: number | null;
  win_rate?: number | null;
}

/** One sale: a whole holding, or part of one. */
export interface BacktestTrade {
  instrument_key: string;
  /** The symbol it trades under; null when no longer listed. */
  symbol: string | null;
  entered: string;
  exited: string;
  entry_price: number;
  exit_price: number;
  sessions: number;
  reason: string;
  gain_percent: number;
  /** The share of the purchase this sale sold. */
  portion: number;
  /** The shares sold for the backtest's capital; null for an older backtest, as are the weights. */
  shares?: number | null;
  /** The holding's share of the portfolio at its first close, in percent. */
  first_weight?: number | null;
  lowest_weight?: number | null;
  highest_weight?: number | null;
}

/** One strategy of a playbook, and when it is played. */
export interface BacktestPlay {
  name: string;
  /** The market condition it is played in; `1` for always. */
  when: string;
  /** Every setting of the strategy, as written. */
  rules: Record<string, unknown>;
}

/** One candidate on a backtest history's last session. */
export interface BacktestPick {
  rank: number;
  instrument_key: string;
  /** The symbol it trades under; null when no longer listed. */
  symbol: string | null;
  /** The playbook's ranking figure for it. */
  score: number;
  close: number;
  /** Whether it is within the slots today's exposure allows. */
  chosen: boolean;
}

/** What a playbook would hold on its history's last session. */
export interface BacktestPicks {
  as_of: string;
  /** `buy`, or why it would not: `gate shut`, `recovering`, `no exposure`, `no play`. */
  standing: string;
  /** The strategy in force; null while none is. */
  play: string | null;
  slots: number;
  room: number;
  candidates: BacktestPick[];
}

/** One kept backtest, whole. */
export interface BacktestDetail extends BacktestSummary {
  note: string;
  switch: string;
  plays: BacktestPlay[];
  periods: BacktestPeriod[];
  /** Null for a backtest kept before picks existed. */
  picks: BacktestPicks | null;
  years: BacktestYear[];
  equity: BacktestEquityPoint[];
  trades: BacktestTrade[];
  /** The rupees it started with, for the trades' shares. */
  capital?: number;
  /** The playbook at other basket sizes; empty for an older backtest. */
  baskets?: BacktestBasket[];
  /** The market in each calendar year; empty for an older backtest. */
  market?: MarketYear[];
  /** Its rules in plain words; null when the kept rules no longer read. */
  explanation?: StrategyExplanation | null;
}

/**
 * Fetch every kept backtest.
 *
 * @returns The backtests, the most recently run first.
 */
export function fetchBacktests(): Promise<BacktestSummary[]> {
  return request<BacktestSummary[]>("/api/backtests");
}

/**
 * Fetch one kept backtest whole.
 *
 * @param id - Its number.
 * @returns The backtest, or null when no backtest has that number.
 */
export async function fetchBacktest(id: number): Promise<BacktestDetail | null> {
  try {
    return await request<BacktestDetail>(`/api/backtests/${String(id)}`);
  } catch (failure) {
    if (failure instanceof ApiError && failure.status === 404) {
      return null;
    }
    throw failure;
  }
}

/** A backtest asked of a saved strategy. */
export interface StrategyRequest {
  request_id: number;
  status: "queued" | "running" | "done" | "failed";
  requested_at: string;
  started_at: string | null;
  finished_at: string | null;
  /** Why it failed. */
  error: string | null;
  /** The kept backtest it produced. */
  backtest_id: number | null;
}

/** The headline of a strategy's latest finished backtest. */
export interface StrategyResult {
  backtest_id: number;
  run_at: string;
  cagr: number;
  max_drawdown: number;
  out_of_sample_cagr: number | null;
  out_of_sample_edge: number | null;
  /** Its weaker period's return per point of its deepest fall; lists open on it, highest first. */
  balance: number;
  /** Its rate after the split less the benchmark's, points a year; null without a split. */
  benchmark_lead: number | null;
}

/** A saved strategy as the list shows it. */
export interface StrategySummary {
  strategy_id: number;
  name: string;
  /** Whether it plays several saved strategies, each in its market conditions. */
  combines: boolean;
  /** What it reaches for first, read by the platform from how it ranks. */
  style: StrategyStyle;
  updated_at: string;
  latest: StrategyRequest | null;
  result: StrategyResult | null;
}

/** A strategy's style, read from its rank (the platform's `artha.backtest.style`). */
export type StrategyStyle =
  "momentum" | "rebound" | "pullback" | "low_volatility" | "model" | "combination" | "other";

/** A saved strategy whole. */
export interface StrategyDetail extends StrategySummary {
  /** The TOML, as written. */
  text: string;
  created_at: string;
  /** Its newest backtest requests, newest first. */
  requests: StrategyRequest[];
}

/** What a strategy's text says, or why it cannot be read. */
export interface StrategyCheck {
  valid: boolean;
  message: string | null;
  name: string | null;
  combines: boolean;
  plays: { name: string; when: string }[];
  /** What it does in plain words; null when it cannot be read. */
  explanation?: StrategyExplanation | null;
}

/** One thing a strategy does, in words. */
export interface ExplanationPoint {
  /** What it is about: "Which companies", "When it sells". */
  topic: string;
  text: string;
  /** The conditions the sentence introduces, one to a line. */
  items: string[];
}

/** One strategy a combination plays, in words. */
export interface PlayExplanation {
  name: string;
  /** "while ...", or "otherwise" for a combination's fallback; null for a single strategy. */
  when: string | null;
  points: ExplanationPoint[];
}

/** A word the explanation uses that a reader may not know. */
export interface ExplanationTerm {
  word: string;
  meaning: string;
}

/** A strategy or a combination in plain words, for a reader who does not write rules. */
export interface StrategyExplanation {
  /** How a combination chooses its strategy; empty for a single strategy. */
  choosing: string[];
  plays: PlayExplanation[];
  terms: ExplanationTerm[];
}

/** What a rule may read and call. */
export interface StrategyLanguage {
  series: string[];
  functions: string[];
}

/**
 * Fetch every saved strategy with its latest backtest.
 *
 * @returns The strategies, by name.
 */
export function fetchStrategies(): Promise<StrategySummary[]> {
  return request<StrategySummary[]>("/api/strategies");
}

/**
 * What a reader draws on a chart, as the platform names it: a price across
 * the plot, a price from a session on, a line between two points, a ray, a
 * line through two points both ways, a session marked, or a zone.
 */
export type DrawingKind =
  "horizontal" | "horizontal-ray" | "trend" | "ray" | "extended" | "vertical" | "rectangle";

/** A session and a price on the stored, adjusted scale. */
export interface DrawingPoint {
  day: string;
  price: string;
}

/** One drawing on an instrument's chart, the reader's own. */
export interface ChartDrawing {
  drawing_id: number;
  instrument_key: string;
  kind: DrawingKind;
  points: DrawingPoint[];
  label: string | null;
  /** `#rrggbb`, or null for the colour every drawing is given. */
  colour: string | null;
  /** Pixels, one to four, or null for the width every drawing is given. */
  width: number | null;
  /** Fixed against being dragged. */
  locked: boolean;
  drawn_on: string;
}

/** What a drawing is changed to; its instrument and kind stay. */
export interface DrawingChange {
  points: DrawingPoint[];
  label: string | null;
  colour: string | null;
  width: number | null;
  locked: boolean;
}

/** Fetch the reader's drawings on an instrument, oldest first. */
export function fetchDrawings(instrumentKey: string): Promise<ChartDrawing[]> {
  const parameters = new URLSearchParams({ instrument_key: instrumentKey });
  return request<ChartDrawing[]>(`/api/drawings?${parameters.toString()}`);
}

/** Keep a drawing. */
export function createDrawing(
  instrumentKey: string,
  kind: DrawingKind,
  change: DrawingChange,
): Promise<ChartDrawing> {
  return request<ChartDrawing>("/api/drawings", {
    method: "POST",
    body: JSON.stringify({ instrument_key: instrumentKey, kind, ...change }),
  });
}

/** Move a drawing, or change its label, colour or lock. */
export function updateDrawing(drawingId: number, change: DrawingChange): Promise<ChartDrawing> {
  return request<ChartDrawing>(`/api/drawings/${String(drawingId)}`, {
    method: "PATCH",
    body: JSON.stringify(change),
  });
}

/** Delete one drawing. */
export async function deleteDrawing(drawingId: number): Promise<void> {
  await request<unknown>(`/api/drawings/${String(drawingId)}`, { method: "DELETE" });
}

/** Delete every drawing the reader has on an instrument. */
export async function deleteDrawings(instrumentKey: string): Promise<void> {
  const parameters = new URLSearchParams({ instrument_key: instrumentKey });
  await request<unknown>(`/api/drawings?${parameters.toString()}`, { method: "DELETE" });
}

/** How a kind of line is drawn: each part null for the chart's own. */
export interface LineStyleChange {
  /** `#rrggbb`. */
  colour: string | null;
  /** Pixels, one to four. */
  width: number | null;
}

/** One kind of line as the reader has it drawn, kept on their account. */
export interface LineStyle extends LineStyleChange {
  /** Which kind of line, as `src/lib/chartLines.ts` names it (`sma_50`). */
  line: string;
}

/** Fetch every line the reader has styled. */
export function fetchLineStyles(): Promise<LineStyle[]> {
  return request<LineStyle[]>("/api/line-styles");
}

/** Set how one kind of line is drawn; neither part set is the chart's own again. */
export function saveLineStyle(line: string, change: LineStyleChange): Promise<LineStyle> {
  return request<LineStyle>(`/api/line-styles/${encodeURIComponent(line)}`, {
    method: "PUT",
    body: JSON.stringify(change),
  });
}

/** Draw every line the chart's own way again. */
export async function forgetLineStyles(): Promise<void> {
  await request<unknown>("/api/line-styles", { method: "DELETE" });
}

/**
 * Fetch one saved strategy whole.
 *
 * @param id - Its number.
 * @returns The strategy, or null when none has that number.
 */
export async function fetchStrategy(id: number): Promise<StrategyDetail | null> {
  try {
    return await request<StrategyDetail>(`/api/strategies/${String(id)}`);
  } catch (failure) {
    if (failure instanceof ApiError && failure.status === 404) {
      return null;
    }
    throw failure;
  }
}

/**
 * Say whether a text can be backtested as written, without saving it.
 *
 * @param text - The TOML.
 * @returns What it says, or why it cannot be read.
 */
export function checkStrategy(text: string): Promise<StrategyCheck> {
  return request<StrategyCheck>("/api/strategies/check", {
    method: "POST",
    body: JSON.stringify({ text }),
  });
}

/**
 * Save a new strategy, under the name its text gives.
 *
 * @param text - The TOML.
 * @returns The strategy.
 */
export function createStrategy(text: string): Promise<StrategyDetail> {
  return request<StrategyDetail>("/api/strategies", {
    method: "POST",
    body: JSON.stringify({ text }),
  });
}

/**
 * Rewrite a saved strategy; renaming it is changing the name in its text.
 *
 * @param id - Its number.
 * @param text - The new TOML.
 * @returns The strategy as it now is.
 */
export function updateStrategy(id: number, text: string): Promise<StrategyDetail> {
  return request<StrategyDetail>(`/api/strategies/${String(id)}`, {
    method: "PUT",
    body: JSON.stringify({ text }),
  });
}

/**
 * Delete a saved strategy; the backtests it produced stay kept.
 *
 * @param id - Its number.
 */
export async function deleteStrategy(id: number): Promise<void> {
  await request<unknown>(`/api/strategies/${String(id)}`, { method: "DELETE" });
}

/**
 * Ask the backtester to run a saved strategy as it now is.
 *
 * @param id - Its number.
 * @returns The request, queued.
 */
export function runStrategy(id: number): Promise<StrategyRequest> {
  return request<StrategyRequest>(`/api/strategies/${String(id)}/backtests`, { method: "POST" });
}

/**
 * Fetch what a rule may read and call.
 *
 * @returns The series and functions.
 */
export function fetchStrategyLanguage(): Promise<StrategyLanguage> {
  return request<StrategyLanguage>("/api/strategies/language");
}

/** One strategy's calendar year. */
export interface StrategyYear {
  strategy_id: number;
  name: string;
  backtest_id: number;
  /** Its return that year, in percent. */
  change: number;
  max_drawdown: number | null;
  /** How many companies it held on average. */
  holdings: number | null;
  /** Its return that year per point of that year's deepest fall; the year is ranked by it. */
  balance: number | null;
}

/** How a trait separated the strategies having it from the rest, in one year. */
export interface TraitGap {
  trait: string;
  having: number;
  with_median: number;
  without_median: number;
  /** The difference, in points. */
  gap: number;
}

/** One calendar year: the market, every strategy best first, and what set the leaders apart. */
export interface YearReview {
  year: number;
  /** "good", "average" or "bad" by the Nifty 500's return. */
  kind: "good" | "average" | "bad" | null;
  market: MarketYear | null;
  strategies: StrategyYear[];
  led: TraitGap | null;
  lagged: TraitGap | null;
}

/**
 * Fetch what worked each year: every saved strategy's years beside the market's.
 *
 * @returns One review per year, newest first.
 */
export function fetchStrategyYears(): Promise<YearReview[]> {
  return request<YearReview[]>("/api/strategies/years");
}

// --- The market's phase ----------------------------------------------------

/** What kind of market a session was, by the platform's rules. */
export type MarketPhase = "falling" | "bottoming" | "recovering" | "broad_rise" | "narrowing";

/** A checklist signal's say about the market's direction. */
export type Verdict = "up" | "neutral" | "down";

/** The checklist's signals. */
export type SignalKey = "trend" | "breadth" | "short_breadth" | "highs_lows" | "vix" | "flows";

/** One session's phase and measures; shares are percent of companies worth Rs 5,000 crore or more. */
export interface MarketPhaseReading {
  as_of: string;
  /** Null when the session fits none of the five phases. */
  phase: MarketPhase | null;
  nifty50: number | null;
  /** The Nifty 50's 200-session average. */
  nifty50_average: number | null;
  /** Share above their own 200-session average. */
  breadth: number | null;
  breadth_month_ago: number | null;
  breadth_month_low: number | null;
  /** Share above their own 50-session average. */
  short_breadth: number | null;
  short_breadth_fortnight_ago: number | null;
  /** Share at a 52-week closing high. */
  highs: number | null;
  lows: number | null;
  vix: number | null;
  vix_average: number | null;
}

/** One line of the checklist: a figure, what it is read against, and the verdict. */
export interface PhaseSignal {
  key: SignalKey;
  value: number | null;
  reference: number | null;
  verdict: Verdict;
}

/** A run of sessions in one phase; null for sessions that fitted none. */
export interface PhaseSpell {
  phase: MarketPhase | null;
  first: string;
  last: string;
  sessions: number;
}

/** A phase's rule, as written in the strategy language and in words. */
export interface PhaseRule {
  phase: MarketPhase;
  /** The name a strategy reads it by: `market_bottoming`. */
  series: string;
  rule: string;
  words: string;
}

/** The market's phase today and over its history. */
export interface MarketPhaseView {
  /** Null before the platform first read the phases. */
  reading: MarketPhaseReading | null;
  signals: PhaseSignal[];
  /** How many sessions the flows signal adds up. */
  flow_sessions: number;
  spells: PhaseSpell[];
  rules: PhaseRule[];
}

/** Starts in a phase summarised, each past episode counted once. */
export interface PhaseStarts {
  episodes: number;
  /** The median episode's growth over the horizon, percent; null without episodes. */
  growth: number | null;
  /** Its lead over an equal-weight basket of liquid companies from the same days, points. */
  excess: number | null;
  /** The worst episode's growth. */
  worst: number | null;
  /** The share of episodes that beat the basket, percent. */
  beaten: number | null;
  yardstick: number | null;
  /** The Nifty 500's median growth from the same days. */
  benchmark: number | null;
  /** The median growth per point of the worst episode's loss; the list opens on it. */
  balance: number | null;
}

/** One past episode of a phase and what followed. */
export interface PhaseEpisode {
  first: string;
  last: string;
  starts: number;
  growth: number;
  yardstick: number;
  excess: number;
  benchmark: number | null;
}

/** One saved strategy's starts in a phase. */
export interface StrategyPhaseStarts {
  strategy_id: number;
  name: string;
  style: StrategyStyle;
  backtest_id: number | null;
  /** Its deepest fall over the whole backtest, percent. */
  max_drawdown: number | null;
  /** Every episode; null when its backtest holds none here (run before starts were measured). */
  every: PhaseStarts | null;
  /** Only the episodes after which the market rose. */
  rose: PhaseStarts | null;
  /** Only those after which it fell. */
  fell: PhaseStarts | null;
}

/** Which strategy to start in a phase: every saved strategy's starts there. */
export interface PhaseReview {
  phase: MarketPhase;
  months: number;
  sessions: number;
  /** The basket's and the index's starts, with every episode; null when none has starts. */
  market: (PhaseStarts & { listed: PhaseEpisode[] }) | null;
  strategies: StrategyPhaseStarts[];
}

/** A call to record on the latest session. */
export interface PhaseCallDraft {
  phase: MarketPhase;
  note: string;
  /** Each signal's verdict as judged: the automatic one or an override. */
  verdicts: Partial<Record<SignalKey, Verdict>>;
}

/** One entry in the reader's journal. */
export interface PhaseCall {
  call_id: number;
  made_at: string;
  as_of: string;
  phase: MarketPhase;
  note: string;
  /** What the rules read that session; null when it fitted none. */
  data_phase: MarketPhase | null;
  verdicts: Partial<Record<SignalKey, Verdict>>;
}

/**
 * Fetch the market's phase: the latest reading, its checklist, the history and the rules.
 *
 * @returns The phase.
 */
export function fetchMarketPhase(): Promise<MarketPhaseView> {
  return request<MarketPhaseView>("/api/market/phase");
}

/**
 * Fetch every saved strategy's starts in a phase.
 *
 * @param phase - The phase.
 * @param months - How long each start is followed: 3, 6 or 12.
 * @returns The review.
 */
export function fetchPhaseStrategies(phase: MarketPhase, months: number): Promise<PhaseReview> {
  const query = new URLSearchParams({ phase, months: String(months) });
  return request<PhaseReview>(`/api/market/phase/strategies?${query.toString()}`);
}

/**
 * Fetch the reader's journal of phase calls, the latest first.
 *
 * @returns The calls.
 */
export function fetchPhaseCalls(): Promise<PhaseCall[]> {
  return request<PhaseCall[]>("/api/market/phase/calls");
}

/**
 * Record the reader's call on the latest session.
 *
 * @param draft - The call.
 * @returns The call as kept.
 */
export function recordPhaseCall(draft: PhaseCallDraft): Promise<PhaseCall> {
  return request<PhaseCall>("/api/market/phase/calls", {
    method: "POST",
    body: JSON.stringify(draft),
  });
}

/**
 * Delete one of the reader's calls.
 *
 * @param callId - Which.
 */
export async function deletePhaseCall(callId: number): Promise<void> {
  await request<unknown>(`/api/market/phase/calls/${String(callId)}`, { method: "DELETE" });
}

/** Which part of the calendar an event belongs to; the page filters by it. */
export type EventGroup = "market" | "ipo" | "results" | "india" | "global";

/** What a calendar event is; each kind belongs to one group. */
export type EventKind =
  | "holiday"
  | "special_session"
  | "weekly_expiry"
  | "monthly_expiry"
  | "ipo_bidding"
  | "ipo_allotment"
  | "ipo_listing"
  | "results_deadline"
  | "results_meeting"
  | "policy_meeting"
  | "data_release"
  | "budget";

/** One event on the market calendar. */
export interface CalendarEvent {
  day: string;
  /** Its last day, for an event of several; null for a single day. */
  last_day: string | null;
  kind: EventKind;
  group: EventGroup;
  title: string;
  detail: string;
  /** Confirmed by its publisher or the exchange's data, or expected from a convention or rule. */
  certainty: "confirmed" | "expected";
  /** When on the day, in India's time, where known. */
  at: string | null;
  source: string | null;
  /** Where the date is published. */
  link: string | null;
  /** An offering's id for an IPO's events; a listing's instrument key for a company's. */
  subject: string | null;
  /** The company's trading symbol, for a company's event. */
  symbol: string | null;
}

/** How far one quarter's results season has come, as far as the platform holds results. */
export interface ResultsSeason {
  quarter_end: string;
  /** Its name, e.g. "Jul-Sep 2026". */
  quarter: string;
  /** The last day to publish, by SEBI's rule. */
  deadline: string;
  /** Companies whose results for the quarter are held. */
  held: number;
  /** Companies with the previous quarter's: roughly how many will report. */
  expected: number;
  /** Companies first held each week (the Monday starting it). */
  by_week: { week: string; companies: number }[];
}

/** A range of days on the market calendar. */
export interface CalendarView {
  start: string;
  end: string;
  events: CalendarEvent[];
  seasons: ResultsSeason[];
  /** When the hand-entered dates were last checked against their publishers. */
  announced_checked_on: string;
  /** When companies' statements were last fetched (India's date); null before the first fetch. */
  results_fetched_on: string | null;
  /** India's date of the earliest board meeting notice read: results days notified before it are missing. */
  notices_read_since: string | null;
}

/** One company whose results for a quarter are held. */
export interface SeasonCompany {
  isin: string;
  /** Its listing today, for a link; null when it has none. */
  instrument_key: string | null;
  symbol: string | null;
  name: string | null;
  /** The day its results were first held. */
  seen_on: string;
}

/**
 * Fetch the market calendar for a range of days.
 *
 * @param start - First day, as an ISO date.
 * @param end - Last day, inclusive; at most 120 days after the first.
 * @returns The events and the results seasons.
 */
export function fetchCalendar(start: string, end: string): Promise<CalendarView> {
  const query = new URLSearchParams({ start, end });
  return request<CalendarView>(`/api/calendar?${query.toString()}`);
}

/**
 * Fetch the companies whose results for a quarter are held, newest first.
 *
 * @param quarterEnd - The quarter's last day.
 * @returns The companies.
 */
export function fetchSeasonCompanies(quarterEnd: string): Promise<SeasonCompany[]> {
  return request<SeasonCompany[]>(`/api/calendar/results/${quarterEnd}`);
}
