import { describe, expect, it } from "vitest";
import {
  endPeriodLabel,
  openPeriod,
  periodButtonPeriod,
  periodForNewEvent,
  periodKind,
  periodName,
  type PeriodEnd,
} from "./periods";

const end = (period: number, teamScore: number, opponentScore: number): PeriodEnd => ({ period, teamScore, opponentScore });
const tiedRegulation = [end(1, 10, 8), end(2, 20, 18), end(3, 30, 28), end(4, 40, 40)];

describe("openPeriod", () => {
  it("starts at quarter 1", () => {
    expect(openPeriod([])).toBe(1);
  });

  it("opens the next quarter after each one ends", () => {
    expect(openPeriod([end(1, 10, 8)])).toBe(2);
    expect(openPeriod([end(1, 10, 8), end(2, 20, 18), end(3, 30, 28)])).toBe(4);
  });

  it("opens nothing after a decided fourth quarter", () => {
    expect(openPeriod([end(1, 10, 8), end(2, 20, 18), end(3, 30, 28), end(4, 40, 30)])).toBeNull();
  });

  it("opens overtime 1 after a tied fourth quarter", () => {
    expect(openPeriod(tiedRegulation)).toBe(5);
  });

  it("keeps opening overtimes while each one ends tied, up to overtime 3", () => {
    const ot1 = end(5, 50, 50);
    const ot2 = end(6, 60, 60);
    const ot3 = end(7, 70, 70);
    expect(openPeriod([...tiedRegulation, ot1])).toBe(6);
    expect(openPeriod([...tiedRegulation, ot1, ot2])).toBe(7);
    expect(openPeriod([...tiedRegulation, ot1, ot2, ot3])).toBeNull();
  });

  it("opens nothing after a decided overtime", () => {
    expect(openPeriod([...tiedRegulation, end(5, 55, 50)])).toBeNull();
  });
});

describe("periodButtonPeriod", () => {
  const threeQuarters = [end(1, 10, 8), end(2, 20, 18), end(3, 30, 28)];

  it("shows the button for quarters 1 to 3 whatever the score", () => {
    expect(periodButtonPeriod([], 0, 0)).toBe(1);
    expect(periodButtonPeriod([end(1, 10, 8)], 12, 3)).toBe(2);
    expect(periodButtonPeriod([end(1, 10, 8), end(2, 20, 18)], 40, 10)).toBe(3);
  });

  it("hides the Q4 button when the score is not tied, so Finish game closes Q4", () => {
    expect(periodButtonPeriod(threeQuarters, 55, 49)).toBeNull();
  });

  it("shows the Q4 button when the score is tied", () => {
    expect(periodButtonPeriod(threeQuarters, 40, 40)).toBe(4);
  });

  it("shows the overtime 1 button only when Q4 was tied, and hides it when the game is decided", () => {
    expect(periodButtonPeriod(tiedRegulation, 70, 70)).toBe(5);
    expect(periodButtonPeriod(tiedRegulation, 70, 66)).toBeNull();
  });

  it("returns null when no period is open", () => {
    expect(periodButtonPeriod([end(1, 10, 8), end(2, 20, 18), end(3, 30, 28), end(4, 40, 30)], 40, 30)).toBeNull();
  });
});

describe("periodForNewEvent", () => {
  it("tags taps with the open period", () => {
    expect(periodForNewEvent([])).toBe(1);
    expect(periodForNewEvent([end(1, 10, 8)])).toBe(2);
  });

  it("tags late taps after a decided fourth quarter with the last period", () => {
    expect(periodForNewEvent([end(1, 10, 8), end(2, 20, 18), end(3, 30, 28), end(4, 40, 30)])).toBe(4);
  });
});

describe("period names", () => {
  it("names quarters and overtimes", () => {
    expect(periodName(1)).toBe("רבע 1");
    expect(periodName(4)).toBe("רבע 4");
    expect(periodName(5)).toBe("הארכה 1");
    expect(periodName(7)).toBe("הארכה 3");
  });

  it("labels the end button for the period being closed", () => {
    expect(endPeriodLabel(4)).toBe("סיום רבע 4");
    expect(endPeriodLabel(5)).toBe("סיום הארכה 1");
  });

  it("splits periods into quarters and overtimes", () => {
    expect(periodKind(3)).toEqual({ kind: "quarter", number: 3 });
    expect(periodKind(6)).toEqual({ kind: "overtime", number: 2 });
  });
});
