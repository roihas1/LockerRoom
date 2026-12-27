import { LiveBadge } from "@/components/common/live-badge";
import { Badge } from "@/components/ui/badge";
import { gameStatusLabels } from "@/config/labels";
import { he } from "@/config/strings";
import { gameResult } from "@/lib/stats/games";
import type { Game } from "@/types/domain";

export function ResultBadge({ game }: { game: Pick<Game, "status" | "teamScore" | "opponentScore"> & { isPractice?: boolean } }) {
  if (game.isPractice && game.status === "final") {
    return <Badge tone="warning">{he.games.practice}</Badge>;
  }
  const result = gameResult(game);
  if (result === "win") return <Badge tone="win">{he.result.win}</Badge>;
  if (result === "loss") return <Badge tone="loss">{he.result.loss}</Badge>;
  if (game.status === "live") return <LiveBadge />;
  if (game.status === "postponed" || game.status === "cancelled") return <Badge tone="warning">{gameStatusLabels[game.status]}</Badge>;
  // Scheduled is the default case, and the date on screen already says so.
  if (game.status === "scheduled") return null;
  return <Badge>{gameStatusLabels[game.status]}</Badge>;
}
