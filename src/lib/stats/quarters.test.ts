import { describe, expect, it } from "vitest";
import type { GameEvent, GamePeriod } from "@/types/domain";
import { flowStats, playerStatsByPeriod, pointsByPeriod, scoreFlow, teamStatsByPeriod, type FlowPoint } from "./quarters";

let nextId = 1;
const play = (over: Partial<GameEvent>): GameEvent => ({
  id: nextId++,
  gameId: 1,
  playerId: 7,
  kind: "points",
  value: 1,
  period: 1,
  createdAt: "2026-11-27T10:00:00Z",
  ...over,
});
const period = (p: number, teamScore: number, opponentScore: number): GamePeriod => ({
  gameId: 1,
  period: p,
  teamScore,
  opponentScore,
  endedAt: "2026-11-27T10:00:00Z",
});

describe("pointsByPeriod", () => {
  it("gives each period the points scored since the previous end", () => {
    expect(pointsByPeriod([period(2, 22, 15), period(1, 10, 4)])).toEqual([
      { period: 1, us: 10, them: 4, endUs: 10, endThem: 4 },
      { period: 2, us: 12, them: 11, endUs: 22, endThem: 15 },
    ]);
  });

  it("adds up to the confirmed score", () => {
    const rows = pointsByPeriod([period(1, 10, 4), period(2, 22, 15), period(3, 30, 33)]);
    expect(rows.reduce((s, r) => s + r.us, 0)).toBe(30);
    expect(rows.reduce((s, r) => s + r.them, 0)).toBe(33);
  });
});

describe("flowStats", () => {
  const flowOf = (margins: number[]): FlowPoint[] => margins.map((margin, index) => ({ index, margin, period: 1, us: 0, them: 0, play: null }));

  it("finds the biggest lead on each side and counts lead changes, ignoring ties", () => {
    expect(flowStats(flowOf([0, 2, -1, -3, 0, 1, 4]))).toEqual({ biggestLead: 4, biggestDeficit: 3, leadChanges: 2 });
  });

  it("reports no lead changes when one side led throughout", () => {
    expect(flowStats(flowOf([0, 2, 5, 3]))).toEqual({ biggestLead: 5, biggestDeficit: 0, leadChanges: 0 });
  });
});

describe("scoreFlow", () => {
  it("walks the plays in the order they happened, starting from 0:0", () => {
    // Events arrive newest first: +1 for us, then they score 3, then us +2.
    const events = [
      play({ kind: "points", value: 2 }),
      play({ kind: "opponent_points", value: 3, playerId: null }),
      play({ kind: "points", value: 1 }),
    ];
    expect(scoreFlow(events).map((p) => p.margin)).toEqual([0, 1, -2, 0]);
  });

  it("carries the running score and the play behind each point", () => {
    const events = [
      play({ kind: "points", value: 3, playerId: 9, period: 2 }),
      play({ kind: "opponent_points", value: 2, playerId: null, period: 1 }),
      play({ kind: "points", value: 1, playerId: 7, period: 1 }),
    ];
    const flow = scoreFlow(events);
    expect(flow[0]).toEqual({ index: 0, margin: 0, period: null, us: 0, them: 0, play: null });
    expect(flow.map((p) => [p.us, p.them])).toEqual([
      [0, 0],
      [1, 0],
      [1, 2],
      [4, 2],
    ]);
    expect(flow[3]).toMatchObject({ margin: 2, period: 2, play: { kind: "points", value: 3, playerId: 9 } });
    expect(flow[2]!.play).toEqual({ kind: "opponent_points", value: 2, playerId: null });
  });

  it("ignores plays that do not change the score", () => {
    const flow = scoreFlow([play({ kind: "rebound", value: 1 }), play({ kind: "points", value: 2 })]);
    expect(flow.map((p) => p.margin)).toEqual([0, 2]);
  });
});

describe("playerStatsByPeriod", () => {
  it("totals each player's stats per period", () => {
    const events = [
      play({ kind: "points", value: 2, period: 1 }),
      play({ kind: "points", value: 3, period: 2 }),
      play({ kind: "rebound", value: 1, period: 2 }),
      play({ kind: "points", value: 2, playerId: 8, period: 1 }),
    ];
    const byPlayer = playerStatsByPeriod(events);
    expect(byPlayer.get(7)?.get(1)).toMatchObject({ points: 2, rebounds: 0 });
    expect(byPlayer.get(7)?.get(2)).toMatchObject({ points: 3, rebounds: 1 });
    expect(byPlayer.get(8)?.get(1)).toMatchObject({ points: 2 });
  });

  it("leaves out plays from games without quarter marks and opponent points", () => {
    const events = [play({ period: null }), play({ kind: "opponent_points", playerId: null, period: 1 })];
    expect(playerStatsByPeriod(events).size).toBe(0);
  });
});

describe("teamStatsByPeriod", () => {
  it("sums the team and the opponent per period, in period order", () => {
    const events = [
      play({ kind: "points", value: 2, period: 1 }),
      play({ kind: "assist", value: 1, period: 1 }),
      play({ kind: "opponent_points", value: 3, playerId: null, period: 2 }),
      play({ kind: "turnover", value: 2, period: 2 }),
    ];
    const rows = teamStatsByPeriod(events, [period(2, 0, 0), period(1, 0, 0)]);
    expect(rows.map((r) => r.period)).toEqual([1, 2]);
    expect(rows[0]!.totals).toMatchObject({ points: 2, assists: 1, opponentPoints: 0 });
    expect(rows[1]!.totals).toMatchObject({ points: 0, turnovers: 2, opponentPoints: 3 });
  });
});
