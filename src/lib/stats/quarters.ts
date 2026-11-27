import type { GameEvent, GameEventKind, GamePeriod } from "@/types/domain";

export type StatKey = "points" | "rebounds" | "assists" | "steals" | "blocks" | "turnovers";
export type StatTotals = Record<StatKey, number>;

export const STAT_KEYS: readonly StatKey[] = ["points", "rebounds", "assists", "steals", "blocks", "turnovers"];

const KIND_TO_STAT: Partial<Record<GameEventKind, StatKey>> = {
  points: "points",
  rebound: "rebounds",
  assist: "assists",
  steal: "steals",
  block: "blocks",
  turnover: "turnovers",
};

export function emptyTotals(): StatTotals {
  return { points: 0, rebounds: 0, assists: 0, steals: 0, blocks: 0, turnovers: 0 };
}

/**
 * Points scored by each side in each period, plus the running score at the end of that period.
 * Taken from the confirmed period scores, so totals match the result.
 */
export type PeriodPoints = { period: number; us: number; them: number; endUs: number; endThem: number };

export function pointsByPeriod(periods: GamePeriod[]): PeriodPoints[] {
  const sorted = [...periods].sort((a, b) => a.period - b.period);
  let prevUs = 0;
  let prevThem = 0;
  return sorted.map((p) => {
    const row = {
      period: p.period,
      us: p.teamScore - prevUs,
      them: p.opponentScore - prevThem,
      endUs: p.teamScore,
      endThem: p.opponentScore,
    };
    prevUs = p.teamScore;
    prevThem = p.opponentScore;
    return row;
  });
}

/** The scoring play behind a flow point. */
export type FlowPlay = { kind: "points" | "opponent_points"; value: number; playerId: number | null };

/**
 * One point of the score-flow line: the score (`us`:`them`) and margin (us minus them) right after the play at `index`.
 * The start of the game (index 0) has no play.
 */
export type FlowPoint = { index: number; margin: number; period: number | null; us: number; them: number; play: FlowPlay | null };

/**
 * Running score after every scoring play, in the order they happened. Index 0 is the start (0:0); each play adds one
 * point. `events` arrive newest first, so they are walked backwards.
 */
export function scoreFlow(events: GameEvent[]): FlowPoint[] {
  const chronological = [...events].reverse();
  let us = 0;
  let them = 0;
  const flow: FlowPoint[] = [{ index: 0, margin: 0, period: null, us: 0, them: 0, play: null }];
  for (const event of chronological) {
    if (event.kind === "points") us += event.value;
    else if (event.kind === "opponent_points") them += event.value;
    else continue;
    flow.push({
      index: flow.length,
      margin: us - them,
      period: event.period,
      us,
      them,
      play: { kind: event.kind, value: event.value, playerId: event.playerId },
    });
  }
  return flow;
}

/** Headline numbers of a score flow: our biggest lead, the opponent's biggest lead, and how often the lead changed hands. */
export type FlowStats = { biggestLead: number; biggestDeficit: number; leadChanges: number };

export function flowStats(flow: FlowPoint[]): FlowStats {
  let biggestLead = 0;
  let biggestDeficit = 0;
  let leadChanges = 0;
  let leader = 0;
  for (const { margin } of flow) {
    biggestLead = Math.max(biggestLead, margin);
    biggestDeficit = Math.max(biggestDeficit, -margin);
    const side = Math.sign(margin);
    // A tie is not a lead change; the lead changes when the other side goes ahead.
    if (side !== 0) {
      if (leader !== 0 && side !== leader) leadChanges++;
      leader = side;
    }
  }
  return { biggestLead, biggestDeficit, leadChanges };
}

/** Per-player totals for each period. Plays without a period (games before quarter marks) are left out. */
export function playerStatsByPeriod(events: GameEvent[]): Map<number, Map<number, StatTotals>> {
  const byPlayer = new Map<number, Map<number, StatTotals>>();
  for (const event of events) {
    const stat = KIND_TO_STAT[event.kind];
    if (!stat || event.playerId == null || event.period == null) continue;
    const periods = byPlayer.get(event.playerId) ?? new Map<number, StatTotals>();
    const totals = periods.get(event.period) ?? emptyTotals();
    totals[stat] += event.value;
    periods.set(event.period, totals);
    byPlayer.set(event.playerId, periods);
  }
  return byPlayer;
}

export type TeamPeriodTotals = StatTotals & { opponentPoints: number };

/** Team totals for each period that appears in `periods` (in order). */
export function teamStatsByPeriod(events: GameEvent[], periods: GamePeriod[]): { period: number; totals: TeamPeriodTotals }[] {
  const sorted = [...periods].sort((a, b) => a.period - b.period);
  const byPeriod = new Map<number, TeamPeriodTotals>();
  for (const p of sorted) byPeriod.set(p.period, { ...emptyTotals(), opponentPoints: 0 });
  for (const event of events) {
    if (event.period == null) continue;
    const totals = byPeriod.get(event.period);
    if (!totals) continue;
    if (event.kind === "opponent_points") totals.opponentPoints += event.value;
    const stat = KIND_TO_STAT[event.kind];
    if (stat) totals[stat] += event.value;
  }
  return sorted.map((p) => ({ period: p.period, totals: byPeriod.get(p.period)! }));
}
