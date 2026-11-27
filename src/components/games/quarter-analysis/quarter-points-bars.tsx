import { he } from "@/config/strings";
import { periodName } from "@/lib/live-stats/periods";
import type { PeriodPoints } from "@/lib/stats/quarters";
import { cn } from "@/lib/utils/cn";
import { formatInt } from "@/lib/utils/numbers";

/**
 * One tile per quarter or overtime: who won it and by how much, each side's points as a bar, and the
 * running score at its end. Bars share one scale across tiles so quarters can be compared at a glance.
 */
export function QuarterPointsBars({ rows }: { rows: PeriodPoints[] }) {
  if (rows.length === 0) return null;
  const max = Math.max(1, ...rows.flatMap((r) => [r.us, r.them]));

  return (
    <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {rows.map((row) => {
        const diff = row.us - row.them;
        return (
          <li key={row.period} className="card space-y-3 p-3">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-sm font-bold">{periodName(row.period)}</h4>
              <span
                className={cn(
                  "num rounded-full px-2 py-0.5 text-xs font-bold",
                  diff > 0 ? "bg-win/15 text-win" : diff < 0 ? "bg-loss/15 text-loss" : "bg-surface-3 text-muted",
                )}
              >
                <span aria-hidden dir={diff === 0 ? undefined : "ltr"}>
                  {diff > 0 ? `+${formatInt(diff)}` : diff < 0 ? formatInt(diff) : he.live.analysis.periodTie}
                </span>
                <span className="sr-only">
                  {diff > 0
                    ? he.live.analysis.periodWonBy(diff)
                    : diff < 0
                      ? he.live.analysis.periodLostBy(-diff)
                      : he.live.analysis.periodTie}
                </span>
              </span>
            </div>

            <dl className="space-y-1.5">
              <SideBar label={he.live.scoringUs} value={row.us} max={max} tone="team" />
              <SideBar label={he.live.scoringOpponent} value={row.them} max={max} tone="loss" />
            </dl>

            <p className="flex items-center justify-between gap-2 border-t border-border pt-2 text-xs text-muted">
              <span>{he.live.analysis.runningScore}</span>
              <span className="num text-sm font-bold" dir="ltr">
                <span className="text-text">{formatInt(row.endUs)}</span>
                <span aria-hidden>–</span>
                <span>{formatInt(row.endThem)}</span>
              </span>
            </p>
          </li>
        );
      })}
    </ol>
  );
}

function SideBar({ label, value, max, tone }: { label: string; value: number; max: number; tone: "team" | "loss" }) {
  return (
    <div className="grid grid-cols-[3rem_1fr_1.75rem] items-center gap-2">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="h-2 overflow-hidden rounded-full bg-surface-3">
        <div className={cn("h-full rounded-full", tone === "team" ? "bg-team" : "bg-loss/80")} style={{ width: `${(value / max) * 100}%` }} />
      </dd>
      <dd className="num text-end text-sm font-bold">{formatInt(value)}</dd>
    </div>
  );
}
