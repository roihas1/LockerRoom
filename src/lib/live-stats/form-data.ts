import type { PendingLiveEvent } from "@/lib/live-stats/event-log";
import { periodForNewEvent, type PeriodEnd } from "@/lib/live-stats/periods";
import type { LivePlayerTotals } from "@/lib/live-stats/types";

export type LiveStatsClientState = {
  playedPlayerIds: number[];
  lines: Record<number, LivePlayerTotals>;
  teamScore: number;
  opponentScore: number;
  /** Scorer taps not yet confirmed saved into game_events. */
  eventLog: PendingLiveEvent[];
  /** Periods the scorer has ended, in order (1-4 quarters, 5-7 overtimes). */
  periodEnds: PeriodEnd[];
};

export function emptyLiveLine(playerId: number): LivePlayerTotals {
  return { playerId, points: 0, rebounds: 0, assists: 0, turnovers: 0, steals: 0, blocks: 0 };
}

export function sumPlayedPoints(state: LiveStatsClientState): number {
  return state.playedPlayerIds.reduce((sum, id) => sum + (state.lines[id]?.points ?? 0), 0);
}

export function buildLiveStatsFormData(gameId: number, state: LiveStatsClientState): FormData {
  const fd = new FormData();
  fd.set("gameId", String(gameId));
  for (const playerId of state.playedPlayerIds) {
    fd.append("playedPlayerIds", String(playerId));
    const line = state.lines[playerId] ?? emptyLiveLine(playerId);
    fd.set(`points_${playerId}`, String(line.points));
    fd.set(`rebounds_${playerId}`, String(line.rebounds));
    fd.set(`assists_${playerId}`, String(line.assists));
    fd.set(`turnovers_${playerId}`, String(line.turnovers));
    fd.set(`steals_${playerId}`, String(line.steals));
    fd.set(`blocks_${playerId}`, String(line.blocks));
  }
  fd.set("teamScore", String(state.teamScore));
  fd.set("opponentScore", String(state.opponentScore));
  if (state.eventLog.length) fd.set("eventLog", JSON.stringify(state.eventLog));
  // Always sent: the server makes game_periods match exactly what the scorer has ended (undo included).
  fd.set("periodEnds", JSON.stringify(state.periodEnds));
  return fd;
}

export function cloneLiveStatsState(state: LiveStatsClientState): LiveStatsClientState {
  return {
    playedPlayerIds: [...state.playedPlayerIds],
    lines: Object.fromEntries(Object.entries(state.lines).map(([k, v]) => [Number(k), { ...v }])),
    teamScore: state.teamScore,
    opponentScore: state.opponentScore,
    eventLog: state.eventLog.map((e) => ({ ...e })),
    periodEnds: state.periodEnds.map((p) => ({ ...p })),
  };
}

/** Stamps every new tap with the period it happened in. Taps already carrying a period keep it. */
export function appendEvents(state: LiveStatsClientState, events: PendingLiveEvent[]): LiveStatsClientState {
  if (events.length === 0) return state;
  const period = periodForNewEvent(state.periodEnds);
  const stamped = events.map((e) => (e.period === undefined ? { ...e, period } : e));
  return { ...state, eventLog: [...state.eventLog, ...stamped] };
}
