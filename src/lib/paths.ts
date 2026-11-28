/**
 * Where every screen lives.
 *
 * One module, so no path is spelled out twice and nothing has to import
 * the application shell to link to a page -- which would make every page
 * that links anywhere depend on the thing that renders all of them.
 *
 * Keys carry bars and spaces (`NSE_INDEX|Nifty 50`, `NSE_EQ|INE002A01018`),
 * so they are encoded into a path rather than laid into it raw.
 */

import type { KeptSource } from "@/api/client";
import type { Scope } from "@/components/ScopeSelector";
import { keptParams } from "@/lib/keptLists";

/** The screens reachable from the navigation. */
export const PATHS = {
  overview: "/",
  breadth: "/breadth",
  marketPhase: "/phase",
  calendar: "/calendar",
  economy: "/economy",
  news: "/news",
  earnings: "/earnings",
  flows: "/flows",
  deals: "/deals",
  indices: "/indices",
  screen: "/screen",
  scans: "/scans",
  strategies: "/strategies",
  strategyYears: "/strategies/years",
  backtests: "/backtests",
  compare: "/compare",
  futures: "/futures",
  movers: "/movers/top-gainers",
  watchlists: "/watchlists",
  sectors: "/sectors",
  ipos: "/ipos",
  funds: "/funds",
  profile: "/profile",
  visitors: "/visitors",
  dataHealth: "/data-health",
  // Outside the navigation and open to someone signed out: where a reset
  // link from the owner leads.
  resetPassword: "/reset-password",
} as const;

/**
 * Where a population's own page is: a slug of its name, as in the
 * previous project, never the provider's key.
 *
 * @param kind - Whether it is an index or a sector.
 * @param key - The index's instrument key, or the sector's name.
 * @returns Something like `/index/nifty-50` or `/sector/it-software`.
 */
export function populationPath(kind: "index" | "sector", key: string): string {
  // An index's key carries its name after the segment (`NSE_INDEX|Nifty 50`);
  // a sector's key is its name.
  const name = kind === "index" ? key.slice(key.lastIndexOf("|") + 1) : key;
  return `/${kind}/${slug(name)}`;
}

/**
 * Where a company's own page is: its trading symbol, as in the previous
 * project, never the provider's key.
 *
 * @param instrumentKey - Either exchange's listing; both reach one page.
 * @param symbol - The listing's trading symbol.
 * @returns Something like `/company/RELIANCE`, or `/company/INE…` for a
 *   company that trades only on the BSE.
 */
export function companyPath(instrumentKey: string, symbol: string): string {
  // The NSE symbol where the company trades there. A BSE-only company goes by
  // its ISIN, which its key carries, because seven BSE symbols belong to a
  // different company on the NSE and the platform resolves a bare symbol to
  // the NSE one.
  const reference = instrumentKey.startsWith("NSE_EQ|")
    ? symbol
    : instrumentKey.slice(instrumentKey.lastIndexOf("|") + 1);
  return `/company/${encodeURIComponent(reference)}`;
}

/**
 * Write a name as an address segment: lower case, words joined by hyphens.
 *
 * The platform matches only the letters and digits, in order, so this can
 * change its punctuation without breaking an address already shared.
 *
 * @param name - An index's or a sector's name.
 * @returns Something like `nifty-50` or `it-software`.
 */
export function slug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Where the news feed is, filtered to one company when asked.
 *
 * The symbol travels with the key because the feed shows what it is
 * filtered to, and a page arriving with only a key would either print the
 * key at a reader or fetch a whole list of companies to name one.
 *
 * @param instrumentKey - The company to filter to, if any.
 * @param symbol - What that company is called.
 * @returns The path.
 */
export function newsPath(instrumentKey?: string, symbol?: string): string {
  if (instrumentKey === undefined) {
    return PATHS.news;
  }
  const query = new URLSearchParams({ instrument: instrumentKey });
  if (symbol !== undefined) {
    query.set("symbol", symbol);
  }
  return `${PATHS.news}?${query.toString()}`;
}

/**
 * Where a mutual fund scheme's own page is.
 *
 * @param schemeCode - AMFI's identifier for the scheme.
 * @returns The path.
 */
export function fundPath(schemeCode: string): string {
  return `/fund/${encodeURIComponent(schemeCode)}`;
}

/**
 * Where a thing a search found lives.
 *
 * Stated once beside the other paths so a search result and a table row
 * lead to the same page for the same thing.
 *
 * @param hit - What was found: its kind, its key, and its label, which
 *   for a company is its symbol.
 * @returns The path.
 */
export function hitPath(hit: {
  kind: "company" | "index" | "sector" | "fund";
  key: string;
  label: string;
}): string {
  switch (hit.kind) {
    case "company":
      // A company hit is labelled with its symbol.
      return companyPath(hit.key, hit.label);
    case "index":
      return populationPath("index", hit.key);
    case "sector":
      return populationPath("sector", hit.key);
    case "fund":
      return fundPath(hit.key);
  }
}

/**
 * Where a public offering's own page is.
 *
 * @param ipoId - The provider's identifier for the offering.
 * @returns The path.
 */
export function ipoPath(ipoId: string): string {
  return `/ipo/${encodeURIComponent(ipoId)}`;
}

/**
 * The page of one watchlist.
 *
 * @param watchlistId - Which list.
 * @returns The path, with the list chosen in the query.
 */
export function watchlistPath(watchlistId: number): string {
  return `${PATHS.watchlists}?list=${String(watchlistId)}`;
}

/**
 * The watchlist page showing one of the lists the platform keeps.
 *
 * @param source - Which kept list.
 * @param opened - The list it is opened from, for the way back, and the
 *   view to show it in; neither by default, the reader's last view then.
 * @returns The path, with the list named in the query as `keptParams` spells it.
 */
export function keptListPath(
  source: KeptSource,
  opened: { from?: KeptSource; view?: "table" | "chart" } = {},
): string {
  const query = keptParams(new URLSearchParams(), source, opened.from ?? null);
  if (opened.view !== undefined) {
    query.set("view", opened.view);
  }
  return `${PATHS.watchlists}?${query.toString()}`;
}

/**
 * Build the path to an instrument charted in the watchlist page's Chart
 * view, beside the reader's first list.
 *
 * @param instrumentKey - The instrument to chart.
 * @returns The path, with the view and the instrument in the query.
 */
export function workspacePath(instrumentKey: string): string {
  return `${PATHS.watchlists}?${new URLSearchParams({ view: "chart", chart: instrumentKey }).toString()}`;
}

/**
 * A comparison with these instruments already on it.
 *
 * @param keys - The instrument keys, in the order to draw them.
 * @returns The path.
 */
export function comparePath(keys: string[]): string {
  const parameters = new URLSearchParams();
  for (const key of keys) {
    parameters.append("keys", key);
  }
  return `${PATHS.compare}?${parameters.toString()}`;
}

/**
 * The page of one futures contract.
 *
 * @param instrumentKey - The contract.
 * @returns The path.
 */
export function futurePath(instrumentKey: string): string {
  return `/future/${encodeURIComponent(instrumentKey)}`;
}

/**
 * The full ranking of one mover list within a population.
 *
 * @param list - Which list.
 * @param kind - The whole market, an index or a sector.
 * @param key - Which index or sector, or null for the whole market.
 * @returns The path, with the population in the query.
 */
export function moversPath(list: string, kind = "companies", key: string | null = null): string {
  const parameters = new URLSearchParams({ scope_kind: kind });
  if (key !== null) {
    parameters.set("scope_key", key);
  }
  return `/movers/${list}?${parameters.toString()}`;
}

/**
 * The population an address names, in the `scope_kind` and `scope_key`
 * that `moversPath` writes: an index or a sector by its key, or a whole
 * market. One reader of the convention, for every page that keeps its
 * population in the address.
 *
 * @param params - The address's query.
 * @returns The population; all companies when the address names none.
 */
export function scopeFromParams(params: URLSearchParams): Scope {
  const kind = params.get("scope_kind");
  const key = params.get("scope_key");
  if ((kind === "index" || kind === "sector") && key !== null) {
    return { kind, key };
  }
  return { kind: kind === "indices" ? "indices" : "companies", key: null };
}

/**
 * Write a population into an address's query, beside whatever else it holds.
 *
 * @param params - The query as it is.
 * @param scope - The population to name.
 * @returns A new query naming it.
 */
export function withScope(params: URLSearchParams, scope: Scope): URLSearchParams {
  const next = new URLSearchParams(params);
  next.set("scope_kind", scope.kind);
  if (scope.key === null) {
    next.delete("scope_key");
  } else {
    next.set("scope_key", scope.key);
  }
  return next;
}

/**
 * Where one kept backtest's page is.
 *
 * @param id - Its number.
 * @returns Something like `/backtest/12`.
 */
export function backtestPath(id: number): string {
  return `/backtest/${String(id)}`;
}

/**
 * Where one saved strategy's page is; `new` for a strategy not yet saved.
 *
 * @param id - Its number, or "new".
 * @returns Something like `/strategy/4`.
 */
export function strategyPath(id: number | "new"): string {
  return `/strategy/${String(id)}`;
}
