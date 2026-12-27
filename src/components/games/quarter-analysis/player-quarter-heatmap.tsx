"use client";

import { he } from "@/config/strings";
import { periodShortName } from "@/lib/live-stats/periods";
import { STAT_KEYS, type StatKey, type StatTotals } from "@/lib/stats/quarters";
import { cn } from "@/lib/utils/cn";
import { formatInt } from "@/lib/utils/numbers";
import { useUrlChoice } from "@/lib/utils/use-url-choice";
import type { Player } from "@/types/domain";

const statLabel: Record<StatKey, string> = {
  points: he.stats.pointsLong,
  rebounds: he.stats.reboundsLong,
  assists: he.stats.assistsLong,
  steals: he.stats.stealsLong,
  blocks: he.stats.blocksLong,
  turnovers: he.stats.turnoversLong,
};

/** Shade of a cell: 0 is blank, the biggest value in the table is the strongest shade. */
function shade(value: number, max: number): string {
  if (value <= 0 || max <= 0) return "transparent";
  const pct = 14 + Math.round((value / max) * 60);
  return `color-mix(in srgb, var(--color-team) ${pct}%, transparent)`;
}

/** Players as rows, quarters as columns; pick the stat to shade by. `perPeriod` lines up with `periods`. */
export function PlayerQuarterHeatmap({
  periods,
  players,
}: {
  periods: number[];
  players: { player: Player; perPeriod: StatTotals[] }[];
}) {
  const [chosen, setStat] = useUrlChoice("stat", STAT_KEYS);
  const stat = chosen ?? "points";

  const rows = players
    .map((row) => {
      const values = row.perPeriod.map((t) => t[stat]);
      return { player: row.player, values, total: values.reduce((sum, v) => sum + v, 0) };
    })
    .filter((row) => row.total > 0)
    .sort((a, b) => b.total - a.total);

  const max = Math.max(0, ...rows.flatMap((r) => r.values));

  return (
    <div className="card overflow-hidden">
      <div role="tablist" aria-label={he.live.analysis.selectStat} className="flex gap-1 overflow-x-auto border-b border-border px-2 pt-2 scrollbar-none">
        {STAT_KEYS.map((key) => {
          const active = key === stat;
          return (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setStat(key)}
              className={cn("shrink-0 rounded-t-lg px-3 py-2 text-sm font-semibold", active ? "bg-team/15 text-team" : "text-muted hover:text-text")}
            >
              {statLabel[key]}
            </button>
          );
        })}
      </div>

      {rows.length === 0 ? (
        <p className="p-4 text-sm text-muted">{he.live.analysis.noPeriods}</p>
      ) : (
        <div className="scroll-fade-x scrollbar-none">
          <table className="w-full min-w-[320px] text-sm" aria-label={he.live.analysis.playersSummary(statLabel[stat])}>
            <thead>
              <tr className="text-xs text-muted">
                <th scope="col" className="px-3 py-2 text-start font-semibold">
                  {he.live.analysis.player}
                </th>
                {periods.map((period) => (
                  <th key={period} scope="col" className="px-2 py-2 text-center font-semibold">
                    {periodShortName(period)}
                  </th>
                ))}
                <th scope="col" className="px-3 py-2 text-center font-semibold">
                  {he.stats.total}
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.player.id} className="border-t border-border">
                  <th scope="row" data-user-content className="px-3 py-2 text-start font-semibold">
                    {row.player.name}
                  </th>
                  {row.values.map((value, i) => (
                    <td key={periods[i]} className="num px-2 py-2 text-center" style={{ backgroundColor: shade(value, max) }}>
                      {value > 0 ? formatInt(value) : <span className="text-muted">0</span>}
                    </td>
                  ))}
                  <td className="num px-3 py-2 text-center font-bold">{formatInt(row.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
