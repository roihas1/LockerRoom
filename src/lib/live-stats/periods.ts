import { he } from "@/config/strings";

/** Period numbers: 1-4 are quarters, 5-7 are overtimes 1-3. */
export const REGULATION_PERIODS = 4;
export const MAX_PERIOD = 7;

/** A period the scorer has ended, with the score at that moment. */
export type PeriodEnd = { period: number; teamScore: number; opponentScore: number };

/**
 * The period being played now, or null when the game has no open period.
 * Quarters open one after another. After Q4 (or an overtime) the next overtime only opens
 * when that period ended tied; a non-tied final period leaves nothing open.
 */
export function openPeriod(ends: readonly PeriodEnd[]): number | null {
  if (ends.length === 0) return 1;
  const last = lastPeriodEnd(ends)!;
  if (last.period < REGULATION_PERIODS) return last.period + 1;
  if (last.teamScore !== last.opponentScore) return null;
  return last.period < MAX_PERIOD ? last.period + 1 : null;
}

/**
 * The period the scorer closes with the on-screen button, or null when there is none.
 * A decided last period (Q4 or an overtime with no tie) is closed by Finish game instead, so the
 * button only appears for quarters 1-3 and for a tied Q4 or overtime that leads into the next overtime.
 */
export function periodButtonPeriod(ends: readonly PeriodEnd[], teamScore: number, opponentScore: number): number | null {
  const open = openPeriod(ends);
  if (open === null) return null;
  if (open >= REGULATION_PERIODS && teamScore !== opponentScore) return null;
  return open;
}

/**
 * The period a tap is recorded under. Taps with no open period (late corrections after a decided
 * Q4) belong to the last ended period.
 */
export function periodForNewEvent(ends: readonly PeriodEnd[]): number {
  return openPeriod(ends) ?? lastPeriodEnd(ends)!.period;
}

export function lastPeriodEnd(ends: readonly PeriodEnd[]): PeriodEnd | null {
  let last: PeriodEnd | null = null;
  for (const end of ends) if (!last || end.period > last.period) last = end;
  return last;
}

export type PeriodKind = { kind: "quarter"; number: number } | { kind: "overtime"; number: number };

export function periodKind(period: number): PeriodKind {
  return period <= REGULATION_PERIODS
    ? { kind: "quarter", number: period }
    : { kind: "overtime", number: period - REGULATION_PERIODS };
}

/** Hebrew name, e.g. "רבע 1" or "הארכה 1". */
export function periodName(period: number): string {
  const kind = periodKind(period);
  return kind.kind === "quarter" ? he.live.period.quarter(kind.number) : he.live.period.overtime(kind.number);
}

/** Short label for charts, e.g. "Q1" or "OT1". */
export function periodShortName(period: number): string {
  const kind = periodKind(period);
  return kind.kind === "quarter" ? he.live.period.quarterShort(kind.number) : he.live.period.overtimeShort(kind.number);
}

/** The scorer's button label for ending a period, e.g. "סיום רבע 4" or "סיום הארכה 2". */
export function endPeriodLabel(period: number): string {
  return he.admin.liveStats.endPeriod(periodName(period));
}
