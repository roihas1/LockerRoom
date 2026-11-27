import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { planRemoval, type SnapshotDiff } from "./diff";

type Client = SupabaseClient<Database>;

/** Newest events scanned when taking events back (a whole game is a few hundred taps). */
const REMOVAL_SCAN_LIMIT = 1000;
/** Events considered per player and kind when taking points back; matches what one undo burst can touch. */
const REMOVAL_PER_BUCKET = 50;

type EventKind = SnapshotDiff["inserts"][number]["kind"];
type StoredEvent = { id: number; value: number; period: number | null };

const bucketKey = (kind: string, playerId: number | null) => `${kind}:${playerId ?? "opponent"}`;

/**
 * Orders a bucket (newest first) so the events of the period being corrected come first, then the rest
 * in their usual newest-first order. Without a period the order is unchanged.
 */
function preferPeriod(bucket: StoredEvent[], period: number | null | undefined): StoredEvent[] {
  if (period == null) return bucket;
  return [...bucket.filter((e) => e.period === period), ...bucket.filter((e) => e.period !== period)];
}

/**
 * Writes a snapshot diff to game_events in at most four queries (clear, load, delete, insert), however many
 * stats changed. Play-by-play is a nice-to-have on top of the stats, so failures never fail the live save,
 * but every failing step is logged with the game id and the result tells the caller whether it all landed.
 */
export async function applyEventDiff(client: Client, gameId: number, diff: SnapshotDiff): Promise<boolean> {
  let ok = true;
  const failed = (step: string, error: { message: string } | null) => {
    if (!error) return;
    ok = false;
    console.error(`applyEventDiff ${step} failed (game ${gameId})`, error.message);
  };

  try {
    if (diff.clearedPlayerIds.length) {
      const { error } = await client.from("game_events").delete().eq("game_id", gameId).in("player_id", diff.clearedPlayerIds);
      failed("clear", error);
    }

    const reinserts: { game_id: number; player_id: number | null; kind: EventKind; value: number; period: number | null }[] = [];
    if (diff.removals.length) {
      const kinds = [...new Set(diff.removals.map((r) => r.kind))];
      const { data: events, error: loadError } = await client
        .from("game_events")
        .select("id, value, kind, player_id, period")
        .eq("game_id", gameId)
        .in("kind", kinds)
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(REMOVAL_SCAN_LIMIT);
      failed("load", loadError);

      // Rows arrive newest first, so every bucket keeps that order.
      const buckets = new Map<string, StoredEvent[]>();
      for (const event of events ?? []) {
        const key = bucketKey(event.kind, event.player_id);
        const stored: StoredEvent = { id: event.id, value: event.value, period: event.period ?? null };
        const bucket = buckets.get(key);
        if (bucket) bucket.push(stored);
        else buckets.set(key, [stored]);
      }

      const deleteIds: number[] = [];
      for (const removal of diff.removals) {
        const ordered = preferPeriod(buckets.get(bucketKey(removal.kind, removal.playerId)) ?? [], removal.period).slice(0, REMOVAL_PER_BUCKET);
        const plan = planRemoval(ordered, removal.amount);
        deleteIds.push(...plan.deleteIds);
        if (plan.reinsert > 0) {
          reinserts.push({
            game_id: gameId,
            player_id: removal.playerId,
            kind: removal.kind,
            value: plan.reinsert,
            period: removal.period ?? null,
          });
        }
      }
      if (deleteIds.length) {
        const { error } = await client.from("game_events").delete().in("id", deleteIds);
        failed("remove", error);
      }
    }

    const rows = [
      ...reinserts,
      ...diff.inserts.map((e) => ({ game_id: gameId, player_id: e.playerId, kind: e.kind, value: e.value, period: e.period ?? null })),
    ];
    if (rows.length) {
      const { error } = await client.from("game_events").insert(rows);
      failed("insert", error);
    }
  } catch (err) {
    ok = false;
    console.error(`applyEventDiff threw (game ${gameId})`, err);
  }
  return ok;
}
