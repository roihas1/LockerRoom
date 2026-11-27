import { he } from "@/config/strings";
import type { GameEvent } from "@/types/domain";

/** Full Hebrew sentence for a play, e.g. "דני קלע שלשה". `playerName` is null when the play has no (known) player. */
export function eventCallout(event: Pick<GameEvent, "kind" | "value">, playerName: string | null): string {
  const c = he.live.eventCallout;
  const name = playerName ?? "—";
  switch (event.kind) {
    case "points":
      if (event.value === 1) return c.points1(name);
      if (event.value === 2) return c.points2(name);
      if (event.value === 3) return c.points3(name);
      return c.pointsN(name, event.value);
    case "opponent_points":
      if (event.value === 1) return c.opponent_points1;
      if (event.value === 2) return c.opponent_points2;
      if (event.value === 3) return c.opponent_points3;
      return c.opponent_pointsN(event.value);
    case "rebound":
      return c.rebound(name);
    case "assist":
      return c.assist(name);
    case "steal":
      return c.steal(name);
    case "block":
      return c.block(name);
    case "turnover":
      return c.turnover(name);
  }
}
