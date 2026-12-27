import { he } from "@/config/strings";
import { periodShortName } from "@/lib/live-stats/periods";
import { STAT_KEYS, type StatKey, type TeamPeriodTotals } from "@/lib/stats/quarters";
import { formatInt } from "@/lib/utils/numbers";

type Row = { key: StatKey | "opponentPoints"; label: string };

const ROWS: Row[] = [
  ...STAT_KEYS.map((key) => ({
    key,
    label: {
      points: he.stats.pointsLong,
      rebounds: he.stats.reboundsLong,
      assists: he.stats.assistsLong,
      steals: he.stats.stealsLong,
      blocks: he.stats.blocksLong,
      turnovers: he.stats.turnoversLong,
    }[key],
  })),
  { key: "opponentPoints", label: he.live.analysis.opponentPoints },
];

/** Team totals per quarter, one column per period plus the game total. */
export function TeamQuarterStats({ rows }: { rows: { period: number; totals: TeamPeriodTotals }[] }) {
  if (rows.length === 0) return null;
  const total = (key: Row["key"]) => rows.reduce((sum, r) => sum + r.totals[key], 0);

  return (
    <div className="card scroll-fade-x scrollbar-none">
      <table className="w-full min-w-[320px] text-sm" aria-label={he.live.analysis.teamSummary}>
        <thead>
          <tr className="text-xs text-muted">
            <th scope="col" className="px-3 py-2 text-start font-semibold">
              {he.live.scoringUs}
            </th>
            {rows.map((r) => (
              <th key={r.period} scope="col" className="px-2 py-2 text-center font-semibold">
                {periodShortName(r.period)}
              </th>
            ))}
            <th scope="col" className="px-3 py-2 text-center font-semibold">
              {he.stats.total}
            </th>
          </tr>
        </thead>
        <tbody>
          {ROWS.map((row) => (
            <tr key={row.key} className="border-t border-border">
              <th scope="row" className="px-3 py-2 text-start font-semibold">
                {row.label}
              </th>
              {rows.map((r) => (
                <td key={r.period} className="num px-2 py-2 text-center">
                  {formatInt(r.totals[row.key])}
                </td>
              ))}
              <td className="num px-3 py-2 text-center font-bold">{formatInt(total(row.key))}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
