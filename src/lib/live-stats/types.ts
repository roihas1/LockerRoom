import type { GameStatus } from "@/types/domain";
import type { PeriodEnd } from "@/lib/live-stats/periods";

export type LiveStatField = "points" | "rebounds" | "assists" | "turnovers" | "steals" | "blocks";

export type LivePlayerTotals = {
  playerId: number;
  points: number;
  rebounds: number;
  assists: number;
  turnovers: number;
  steals: number;
  blocks: number;
};

/** Read model for loading the live scoring screen (fixture or Supabase). */
export type LiveGameSnapshot = {
  gameId: number;
  status: GameStatus;
  teamScore: number | null;
  opponentScore: number | null;
  /** Totals keyed by player id. */
  lines: Record<number, LivePlayerTotals>;
  /** Periods already ended, so a reloaded scoring screen resumes in the right quarter. */
  periodEnds: PeriodEnd[];
};

/** Full snapshot sent to the server on auto-save (Phase 2). */
export type ApplyLiveStatsInput = {
  gameId: number;
  playedPlayerIds: number[];
  lines: LivePlayerTotals[];
  teamScore: number;
  opponentScore: number;
  /** Every ended period, in order. Sent so game_periods always matches what the scorer sees. */
  periodEnds?: PeriodEnd[];
};

/** Alias: client queue items are full snapshots, not deltas. */
export type LivePatch = ApplyLiveStatsInput;

export type LiveSaveStatus = "idle" | "saving" | "saved" | "error" | "offline";
