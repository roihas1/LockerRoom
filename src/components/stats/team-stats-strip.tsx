import { StatTile } from "@/components/common/stat-tile";
import { he } from "@/config/strings";
import type { TeamSeasonAverages } from "@/lib/stats/aggregate";
import { formatAverage, formatPercent } from "@/lib/utils/numbers";

/** `detail` is for the stats page, where points already have their own tile above and free throws belong here. */
export function TeamStatsStrip({ averages, detail = false }: { averages: TeamSeasonAverages; detail?: boolean }) {
  const tiles = [
    { value: formatAverage(averages.ppg), label: he.stats.pointsLong, show: !detail },
    { value: formatAverage(averages.rpg), label: he.stats.reboundsLong, show: true },
    { value: formatAverage(averages.apg), label: he.stats.assistsLong, show: true },
    { value: formatAverage(averages.spg ?? 0), label: he.stats.stealsLong, show: averages.spg !== null },
    { value: formatAverage(averages.bpg ?? 0), label: he.stats.blocksLong, show: averages.bpg !== null },
    { value: formatPercent(averages.threePct), label: he.stats.threePct, show: averages.threePct !== null },
    { value: formatPercent(averages.fgPct), label: he.stats.fgPct, show: averages.fgPct !== null },
    { value: formatPercent(averages.ftPct), label: he.stats.ftPct, show: detail && averages.ftPct !== null },
  ];
  return (
    <div className="grid grid-cols-3 gap-2 md:grid-cols-4 lg:grid-cols-7">
      {tiles
        .filter((t) => t.show)
        .map((t) => (
          <StatTile key={t.label} value={t.value} label={t.label} />
        ))}
    </div>
  );
}
