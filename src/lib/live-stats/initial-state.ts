import { emptyLiveLine, type LiveStatsClientState } from "@/lib/live-stats/form-data";
import type { PeriodEnd } from "@/lib/live-stats/periods";
import type { LiveGameSnapshot } from "@/lib/live-stats/types";
import type { Game, GamePeriod, StatLine } from "@/types/domain";

export function buildLiveGameSnapshot(game: Game, lines: StatLine[], periods: GamePeriod[] = []): LiveGameSnapshot {
  const record: LiveGameSnapshot["lines"] = {};
  for (const line of lines) {
    record[line.playerId] = {
      playerId: line.playerId,
      points: line.points,
      rebounds: line.rebounds,
      assists: line.assists,
      turnovers: line.turnovers ?? 0,
      steals: line.steals ?? 0,
      blocks: line.blocks ?? 0,
    };
  }
  return {
    gameId: game.id,
    status: game.status,
    teamScore: game.teamScore,
    opponentScore: game.opponentScore,
    lines: record,
    periodEnds: [...periods]
      .sort((a, b) => a.period - b.period)
      .map((p) => ({ period: p.period, teamScore: p.teamScore, opponentScore: p.opponentScore })),
  };
}

export function clientStateFromSnapshot(snapshot: LiveGameSnapshot): LiveStatsClientState {
  const playedPlayerIds = Object.keys(snapshot.lines).map(Number);
  const lines: LiveStatsClientState["lines"] = {};
  for (const id of playedPlayerIds) {
    lines[id] = { ...snapshot.lines[id]! };
  }
  return {
    playedPlayerIds,
    lines,
    teamScore: snapshot.teamScore ?? 0,
    opponentScore: snapshot.opponentScore ?? 0,
    eventLog: [],
    periodEnds: snapshot.periodEnds.map((p: PeriodEnd) => ({ ...p })),
  };
}

export function emptyClientState(): LiveStatsClientState {
  return { playedPlayerIds: [], lines: {}, teamScore: 0, opponentScore: 0, eventLog: [], periodEnds: [] };
}

export function ensureLine(state: LiveStatsClientState, playerId: number): LiveStatsClientState {
  if (state.lines[playerId]) return state;
  return { ...state, lines: { ...state.lines, [playerId]: emptyLiveLine(playerId) } };
}
