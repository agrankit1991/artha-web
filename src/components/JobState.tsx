/**
 * How a scheduled job stands: failing, with missed slots, running or healthy.
 *
 * One badge with an icon and the state's name, so the state never rests on
 * colour: the error colour for a job whose latest attempt failed (never a
 * fall's red, which means a price went down), caution for one that succeeds
 * now but left a slot's data uncollected, and neutral for the two states
 * that need nothing done. The names are `JOB_STATE_WORDS`, so the page's
 * counts and its table cannot word a state two ways.
 */

import { CheckCircle2, Loader2, TriangleAlert, XCircle } from "lucide-react";

import type { JobHealthState } from "@/api/client";
import { Badge } from "@/components/ui/badge";
import { JOB_STATE_WORDS } from "@/lib/dataHealth";
import type { Icon } from "@/lib/entities";
import { cn } from "@/lib/utils";

/** What each state is drawn as and tinted. */
const LOOKS: Record<JobHealthState, { icon: Icon; tint: string }> = {
  failing: { icon: XCircle, tint: "border-destructive/40 bg-destructive/10 text-destructive" },
  missed: { icon: TriangleAlert, tint: "border-caution/40 bg-caution/10 text-caution" },
  running: {
    icon: Loader2,
    tint: "border-border text-muted-foreground [&>svg]:motion-safe:animate-spin",
  },
  healthy: { icon: CheckCircle2, tint: "border-border bg-muted text-foreground" },
};

/**
 * Render the badge.
 *
 * @param props - The job's state, as the platform judged it.
 * @returns The badge: an icon and the state's name.
 */
export function JobState({ state }: { state: JobHealthState }): React.JSX.Element {
  const { icon: Mark, tint } = LOOKS[state];
  return (
    <Badge variant="outline" className={cn("gap-1", tint)}>
      <Mark aria-hidden="true" className="h-3 w-3" />
      {JOB_STATE_WORDS[state].label}
    </Badge>
  );
}
