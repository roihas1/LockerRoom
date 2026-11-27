"use client";

import { he } from "@/config/strings";
import { cn } from "@/lib/utils/cn";
import type { LiveStatsClientState } from "@/lib/live-stats/form-data";
import type { Player } from "@/types/domain";

/** Jersey ascending; players without a number go last, then by name. */
function byJersey(a: Player, b: Player): number {
  if (a.jerseyNumber == null && b.jerseyNumber == null) return a.name.localeCompare(b.name, "he");
  if (a.jerseyNumber == null) return 1;
  if (b.jerseyNumber == null) return -1;
  return a.jerseyNumber - b.jerseyNumber || a.name.localeCompare(b.name, "he");
}

/** Four compact cells per row: names stay visible together with the stat controls, even with a full roster. */
export function LiveStatsPlayerGrid({
  players,
  state,
  selectedId,
  onSelect,
}: {
  players: Player[];
  state: LiveStatsClientState;
  selectedId: number | null;
  onSelect: (playerId: number) => void;
}) {
  const playedPlayers = players.filter((p) => state.playedPlayerIds.includes(p.id)).slice().sort(byJersey);
  if (playedPlayers.length === 0) return null;

  return (
    <section aria-label={he.admin.liveStats.selectPlayer}>
      <ul className="grid grid-cols-4 gap-1.5">
        {playedPlayers.map((p) => {
          const selected = p.id === selectedId;
          const points = state.lines[p.id]?.points ?? 0;
          return (
            <li key={p.id}>
              <button
                type="button"
                aria-pressed={selected}
                onClick={() => onSelect(p.id)}
                className={cn(
                  "flex min-h-13 w-full flex-col items-center justify-center gap-0.5 rounded-xl border-2 bg-surface-2 px-1 py-1.5 transition-colors active:scale-[0.98]",
                  selected ? "border-team bg-team/10" : "border-border hover:border-team/50",
                )}
              >
                <span data-user-content className="w-full truncate text-center text-sm font-bold leading-tight">
                  {p.name}
                </span>
                <span className="flex items-baseline gap-1 leading-none text-muted">
                  <span className="num text-xs font-semibold">{p.jerseyNumber ?? "–"}</span>
                  <span className="num text-[0.65rem] font-medium">{points}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
