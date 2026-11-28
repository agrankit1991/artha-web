/**
 * Every sector, on one list.
 *
 * A sector has no price of its own, so each row is its companies reduced:
 * how many rose and fell today, drawn as one split bar, and the median
 * member's return over each window. Equal-weighted throughout -- every
 * company counting once -- which is the reading that matches the breadth
 * counts and differs from any capitalisation-weighted sector index. Each
 * name leads to the sector's own page. The table itself is `SectorTable`,
 * which the watchlist page's "All sectors" list draws too.
 */

import { useCallback, useMemo } from "react";

import type { SectorSummary } from "@/api/client";
import { fetchSectorRotation, fetchSectors } from "@/api/client";
import { CardsLoading } from "@/components/CardsLoading";
import { Empty } from "@/components/Empty";
import { Failed } from "@/components/Failed";
import { Hint } from "@/components/Hint";
import { PageHeader } from "@/components/PageHeader";
import { PopulationCard } from "@/components/PopulationCard";
import { RotationChart } from "@/components/RotationChart";
import { RotationReplay } from "@/components/RotationReplay";
import { Companies, MEDIAN_RETURNS_MEANING, SectorTable, Split } from "@/components/SectorTable";
import { MomentumChip } from "@/components/Standing";
import { ViewModeToggle, useViewMode } from "@/components/ViewModeToggle";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useResource } from "@/hooks/useResource";
import { useSearchParam } from "@/hooks/useSearchParam";
import { formatDay, toNumber } from "@/lib/format";
import { populationPath } from "@/lib/paths";
import type { RotationPoint } from "@/lib/rotation";

/**
 * The fewest companies with figures a sector needs to be plotted. A median
 * of two or three companies swings by tens of per cent on one result, and
 * a plot scaled to reach those swings squeezes every real sector into a
 * knot at the middle; the list below still carries every sector.
 */
const PLOTTED_FROM = 10;

/**
 * Render the page.
 *
 * @returns The page.
 */
export function Sectors(): React.JSX.Element {
  const load = useCallback(() => fetchSectors(), []);
  const sectors = useResource(load);
  // Its own request, so the list does not wait on three months of every
  // sector; until it arrives the chart shows the latest session alone.
  const loadHistory = useCallback(() => fetchSectorRotation(), []);
  const history = useResource(loadHistory);
  // The letters live in the address, so a narrowed list survives Back.
  const [typed, setTyped] = useSearchParam("q");
  const [mode, setMode] = useViewMode("sectors");

  const shown = useMemo(() => {
    const letters = typed.trim().toLowerCase();
    return (sectors.data ?? []).filter(
      (one) => letters === "" || one.sector.toLowerCase().includes(letters),
    );
  }, [sectors.data, typed]);

  // Every sector is counted on the same session, so one date says it; the
  // latest, should one ever lag.
  const asOf = useMemo(
    () =>
      (sectors.data ?? [])
        .flatMap((one) => (one.as_of === null ? [] : [one.as_of]))
        .reduce<string | null>(
          (latest, day) => (latest === null || day > latest ? day : latest),
          null,
        ),
    [sectors.data],
  );

  const rotation = useMemo(
    () =>
      (sectors.data ?? []).flatMap((one): RotationPoint[] => {
        const week = toNumber(one.returns.one_week);
        const month = toNumber(one.returns.one_month);
        return one.measured < PLOTTED_FROM || week === null || month === null
          ? []
          : [
              {
                name: one.sector,
                href: populationPath("sector", one.sector),
                week,
                month,
                companies: one.measured,
              },
            ];
      }),
    [sectors.data],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Sectors"
        count={sectors.data === null ? undefined : `${String(sectors.data.length)} sectors`}
        identifiers={asOf === null ? undefined : <span>As of {formatDay(asOf)}</span>}
        description="Every sector, as its companies' figures with every company counting once: how many rose and fell today, and what the typical member returned. Each leads to its own page."
      />
      {sectors.error !== null && <Failed message={sectors.error} />}
      {sectors.error === null && rotation.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle as="h2">Rotation</CardTitle>
            <CardDescription>
              Each sector&apos;s median company over the past month against the past week, for the
              sectors with at least {PLOTTED_FROM} companies measured, since the median of a few
              swings too far to read. Slide through the past three months, or play them, to watch
              sectors move between the quarters; pointing at one draws its last two weeks. Each
              session counts the companies that traded on it. The list below has every sector.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {history.data !== null && history.data.days.length > 0 ? (
              <RotationReplay
                rotation={history.data}
                plottedFrom={PLOTTED_FROM}
                label="Sectors by the past month and the past week"
              />
            ) : (
              <div className="space-y-3">
                <RotationChart
                  points={rotation}
                  label="Sectors by the past month and the past week"
                />
                <p className="text-xs text-muted-foreground">
                  {history.error !== null
                    ? "The past three months could not be fetched, so only the latest session is shown."
                    : history.data === null
                      ? "Fetching the past three months to slide through..."
                      : "No past sessions are kept yet, so only the latest session is shown."}
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      )}
      {sectors.error === null && (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <Input
              type="search"
              aria-label="Find a sector"
              placeholder="Find a sector"
              value={typed}
              onChange={(event) => {
                setTyped(event.target.value);
              }}
              className="w-64"
            />
            {/* The total is in the header; here only what the letters leave. */}
            {sectors.data !== null && shown.length !== sectors.data.length && (
              <span className="text-xs text-muted-foreground">
                {String(shown.length)} of {String(sectors.data.length)}
              </span>
            )}
            <Hint term="median returns" text={MEDIAN_RETURNS_MEANING} />
            <ViewModeToggle mode={mode} onChange={setMode} modes={LAYOUTS} className="ml-auto" />
          </div>
          {mode === "cards" ? (
            <SectorCards sectors={sectors.data === null ? null : shown} />
          ) : (
            <SectorTable sectors={shown} loading={sectors.loading} />
          )}
        </>
      )}
    </div>
  );
}

/** A sector has no category to group by, so the page offers a list or cards. */
const LAYOUTS = ["list", "cards"] as const;

/**
 * The sectors as cards: the index list's card, with the split and the
 * momentum where an index has its level.
 *
 * @param props - The sectors shown, or null while they are on their way.
 * @returns The grid, or a word that nothing matched.
 */
function SectorCards({ sectors }: { sectors: SectorSummary[] | null }): React.JSX.Element {
  if (sectors?.length === 0) {
    return <Empty title="No sector matches" reason="Try fewer letters." />;
  }
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {sectors === null ? (
        <CardsLoading />
      ) : (
        sectors.map((one) => (
          <PopulationCard
            key={one.sector}
            name={one.sector}
            href={populationPath("sector", one.sector)}
            change={one.median_change_percent}
            identity={
              <span>
                <Companies sector={one} /> {one.companies === 1 ? "company" : "companies"}
              </span>
            }
            readings={[
              { label: "1W", value: one.returns.one_week },
              { label: "1M", value: one.returns.one_month },
              { label: "1Y", value: one.returns.one_year },
            ]}
          >
            <div className="flex items-center justify-between gap-3">
              <Split sector={one} />
              <MomentumChip score={toNumber(one.median_momentum)} />
            </div>
          </PopulationCard>
        ))
      )}
    </div>
  );
}
