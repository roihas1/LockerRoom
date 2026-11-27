import { SectionHeader } from "@/components/common/section-header";
import { he } from "@/config/strings";
import { emptyTotals, playerStatsByPeriod, pointsByPeriod, scoreFlow, teamStatsByPeriod } from "@/lib/stats/quarters";
import type { GameEvent, GamePeriod, Player } from "@/types/domain";
import { PlayerQuarterHeatmap } from "./player-quarter-heatmap";
import { QuarterPointsBars } from "./quarter-points-bars";
import { ScoreFlowChart } from "./score-flow-chart";
import { TeamQuarterStats } from "./team-quarter-stats";

/**
 * Post-game analysis by quarter and overtime. Only shown for games that have quarter marks.
 * Everything is calculated from the play-by-play and the confirmed period scores.
 */
export function QuarterAnalysis({ events, periods, players }: { events: GameEvent[]; periods: GamePeriod[]; players: Player[] }) {
  if (periods.length === 0) return null;

  const periodNumbers = [...periods].map((p) => p.period).sort((a, b) => a - b);
  const playerNames = Object.fromEntries(players.map((p) => [p.id, p.name]));
  const byPlayer = playerStatsByPeriod(events);
  const heatRows = players
    .filter((p) => byPlayer.has(p.id))
    .map((player) => ({
      player,
      perPeriod: periodNumbers.map((period) => byPlayer.get(player.id)?.get(period) ?? emptyTotals()),
    }));

  return (
    <section className="space-y-4">
      <SectionHeader title={he.live.analysis.title} />

      <div className="space-y-2">
        <h3 className="text-sm font-bold">{he.live.analysis.points}</h3>
        <QuarterPointsBars rows={pointsByPeriod(periods)} />
      </div>

      <div className="space-y-2">
        <h3 className="text-sm font-bold">{he.live.analysis.flow}</h3>
        <div className="card p-4">
          <ScoreFlowChart flow={scoreFlow(events)} playerNames={playerNames} />
        </div>
      </div>

      <div className="space-y-2">
        <h3 className="text-sm font-bold">{he.live.analysis.players}</h3>
        <PlayerQuarterHeatmap periods={periodNumbers} players={heatRows} />
      </div>

      <div className="space-y-2">
        <h3 className="text-sm font-bold">{he.live.analysis.team}</h3>
        <TeamQuarterStats rows={teamStatsByPeriod(events, periods)} />
      </div>
    </section>
  );
}
