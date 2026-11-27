import { describe, expect, it } from "vitest";
import { insertEvent, removeEvent } from "./event-log";
import { appendEvents, buildLiveStatsFormData, type LiveStatsClientState } from "./form-data";

const state = (over: Partial<LiveStatsClientState> = {}): LiveStatsClientState => ({
  playedPlayerIds: [7],
  lines: {},
  teamScore: 0,
  opponentScore: 0,
  eventLog: [],
  periodEnds: [],
  ...over,
});

describe("appendEvents", () => {
  it("stamps each tap with the quarter it happened in", () => {
    const next = appendEvents(state(), [insertEvent(7, "points", 2)]);
    expect(next.eventLog[0]).toMatchObject({ kind: "points", period: 1 });
  });

  it("stamps taps after a quarter ended with the next quarter", () => {
    const s = state({ periodEnds: [{ period: 1, teamScore: 10, opponentScore: 8 }] });
    const next = appendEvents(s, [removeEvent(7, "points", 2)]);
    expect(next.eventLog[0]).toMatchObject({ op: "remove", period: 2 });
  });

  it("keeps a period a tap already carries", () => {
    const tagged = { ...insertEvent(7, "rebound", 1), period: 3 };
    const next = appendEvents(state(), [tagged]);
    expect(next.eventLog[0]!.period).toBe(3);
  });
});

describe("buildLiveStatsFormData", () => {
  it("always sends the ended periods so the server can sync game_periods", () => {
    const fd = buildLiveStatsFormData(4, state({ periodEnds: [{ period: 1, teamScore: 10, opponentScore: 8 }] }));
    expect(JSON.parse(fd.get("periodEnds") as string)).toEqual([{ period: 1, teamScore: 10, opponentScore: 8 }]);
  });
});
