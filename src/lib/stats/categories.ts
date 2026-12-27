import { he } from "@/config/strings";
import { formatAverage, formatInt } from "@/lib/utils/numbers";
import type { LeaderCategory } from "./leaders";

export const leaderMeta: Record<LeaderCategory, { label: string; unit: string; format: (v: number) => string }> = {
  points: { label: he.stats.pointsLong, unit: he.stats.points, format: formatAverage },
  assists: { label: he.stats.assistsLong, unit: he.stats.assists, format: formatAverage },
  rebounds: { label: he.stats.reboundsLong, unit: he.stats.rebounds, format: formatAverage },
  threes: { label: he.stats.threesLong, unit: he.stats.total, format: (v) => formatInt(v) },
  steals: { label: he.stats.stealsLong, unit: he.stats.steals, format: formatAverage },
  blocks: { label: he.stats.blocksLong, unit: he.stats.blocks, format: formatAverage },
  pir: { label: he.stats.pirLong, unit: he.stats.pir, format: formatAverage },
  potg: { label: he.stats.potgLong, unit: he.stats.total, format: (v) => formatInt(v) },
};
