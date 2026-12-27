import { StatTile } from "@/components/common/stat-tile";
import { he } from "@/config/strings";
import { teamGameTotals } from "@/lib/stats/aggregate";
import { formatInt, formatPercent } from "@/lib/utils/numbers";
import type { StatLine } from "@/types/domain";

export function TeamTotals({ lines }: { lines: StatLine[] }) {
  const t = teamGameTotals(lines);
  const tiles: { value: string; label: string; show: boolean }[] = [
    { value: formatPercent(t.fg.pct), label: he.stats.fgPct, show: t.fg.games > 0 },
    { value: formatPercent(t.three.pct), label: he.stats.threePct, show: t.three.games > 0 },
    { value: formatPercent(t.ft.pct), label: he.stats.ftPct, show: t.ft.games > 0 },
    { value: formatInt(t.rebounds), label: he.stats.reboundsLong, show: true },
    { value: formatInt(t.assists), label: he.stats.assistsLong, show: true },
    { value: formatInt(t.turnovers), label: he.stats.turnoversLong, show: t.turnovers !== null },
    { value: formatInt(t.steals), label: he.stats.stealsLong, show: t.steals !== null },
    { value: formatInt(t.blocks), label: he.stats.blocksLong, show: t.blocks !== null },
  ];
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {tiles
        .filter((x) => x.show)
        .map((x) => (
          <StatTile key={x.label} value={x.value} label={x.label} size="sm" />
        ))}
    </div>
  );
}
