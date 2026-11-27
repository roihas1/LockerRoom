import type { GameEvent, GamePeriod } from "@/types/domain";

/** A row of the play-by-play list: a play, or the marker that a quarter/overtime ended. */
export type PlayRow = { kind: "event"; event: GameEvent } | { kind: "period"; period: GamePeriod };

/**
 * Interleaves quarter-end markers into the newest-first event list. A marker sits where the period changes:
 * between two plays of different periods, above the newest play when the newest period has ended, and below
 * the oldest play for periods that ended before any play was recorded.
 */
export function buildPlayRows(events: GameEvent[], periods: GamePeriod[]): PlayRow[] {
  if (periods.length === 0) return events.map((event) => ({ kind: "event", event }));
  const byPeriodDesc = [...periods].sort((a, b) => b.period - a.period);
  const rows: PlayRow[] = [];
  const endedBetween = (olderPeriod: number, newerPeriod: number) =>
    byPeriodDesc.filter((p) => p.period >= olderPeriod && p.period < newerPeriod);

  const newest = events[0]?.period ?? null;
  if (newest !== null) for (const p of byPeriodDesc) if (p.period >= newest) rows.push({ kind: "period", period: p });

  events.forEach((event, i) => {
    rows.push({ kind: "event", event });
    const older = events[i + 1];
    if (!older || event.period == null || older.period == null || event.period <= older.period) return;
    for (const p of endedBetween(older.period, event.period)) rows.push({ kind: "period", period: p });
  });

  const oldest = events.length ? events[events.length - 1]!.period : null;
  if (oldest !== null) for (const p of byPeriodDesc) if (p.period < oldest) rows.push({ kind: "period", period: p });
  return rows;
}
