import { describe, expect, it } from "vitest";
import type { GameEvent, GamePeriod } from "@/types/domain";
import { buildPlayRows } from "./period-rows";

const play = (id: number, period: number | null): GameEvent => ({
  id,
  gameId: 1,
  playerId: 7,
  kind: "points",
  value: 1,
  period,
  createdAt: "2026-11-27T10:00:00Z",
});
const end = (p: number, teamScore: number, opponentScore: number): GamePeriod => ({
  gameId: 1,
  period: p,
  teamScore,
  opponentScore,
  endedAt: "2026-11-27T10:00:00Z",
});

/** Compact view of the rows: "e3" for a play, "p1" for the end of period 1. */
const shape = (rows: ReturnType<typeof buildPlayRows>) =>
  rows.map((r) => (r.kind === "event" ? `e${r.event.id}` : `p${r.period.period}`));

describe("buildPlayRows", () => {
  it("returns plays unchanged when there are no quarter marks", () => {
    expect(shape(buildPlayRows([play(3, 1), play(2, 1), play(1, 1)], []))).toEqual(["e3", "e2", "e1"]);
  });

  it("puts the end of a quarter between the last play of it and the first play of the next", () => {
    // Newest first: e4 and e3 are in Q2, e2 and e1 in Q1.
    const events = [play(4, 2), play(3, 2), play(2, 1), play(1, 1)];
    const periods = [end(1, 10, 8)];
    expect(shape(buildPlayRows(events, periods))).toEqual(["e4", "e3", "p1", "e2", "e1"]);
  });

  it("shows the end of the newest quarter above its plays once it has ended", () => {
    const events = [play(2, 1), play(1, 1)];
    expect(shape(buildPlayRows(events, [end(1, 10, 8)]))).toEqual(["p1", "e2", "e1"]);
  });

  it("shows a quarter that had no plays between the two plays around it", () => {
    const events = [play(2, 3), play(1, 1)];
    const periods = [end(1, 10, 8), end(2, 14, 14)];
    // Q2 had no plays, but it still ended before the Q3 play, so its marker sits below that play.
    expect(shape(buildPlayRows(events, periods))).toEqual(["e2", "p2", "p1", "e1"]);
  });

  it("shows a quarter that ended before any play below the oldest play", () => {
    const events = [play(1, 2)];
    expect(shape(buildPlayRows(events, [end(1, 10, 8), end(2, 14, 14)]))).toEqual(["p2", "e1", "p1"]);
  });
});
