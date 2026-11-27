import { z } from "zod";
import { zhe } from "@/lib/validation/he";

const liveCoreStat = z.coerce.number().int({ message: zhe.integer }).min(0, zhe.nonNegative).max(999, zhe.tooLarge);

const liveScore = z.coerce.number().int({ message: zhe.integer }).min(0, zhe.nonNegative).max(999, zhe.tooLarge);

const gameEventKindSchema = z.enum(["points", "rebound", "assist", "steal", "block", "turnover", "opponent_points"]);

/** 1-4 quarters, 5-7 overtimes 1-3. */
const periodNumberSchema = z.number().int().min(1).max(7);

export const pendingLiveEventSchema = z.discriminatedUnion("op", [
  z.object({
    id: z.string().min(1).max(64),
    op: z.literal("insert"),
    playerId: z.number().int().positive().nullable(),
    kind: gameEventKindSchema,
    value: z.number().int().positive().max(100),
    period: periodNumberSchema.nullable().optional(),
  }),
  z.object({
    id: z.string().min(1).max(64),
    op: z.literal("remove"),
    playerId: z.number().int().positive().nullable(),
    kind: gameEventKindSchema,
    amount: z.number().int().positive().max(999),
    period: periodNumberSchema.nullable().optional(),
  }),
]);

export const periodEndSchema = z.object({
  period: periodNumberSchema,
  teamScore: liveScore,
  opponentScore: liveScore,
});

export const livePlayerStatLineSchema = z.object({
  playerId: z.coerce.number().int().positive(zhe.invalidPlayer),
  points: liveCoreStat,
  rebounds: liveCoreStat,
  assists: liveCoreStat,
  turnovers: liveCoreStat,
  steals: liveCoreStat,
  blocks: liveCoreStat,
});

export const saveLiveStatsSchema = z
  .object({
    gameId: z.coerce.number().int().positive(),
    playedPlayerIds: z.array(z.coerce.number().int().positive()).default([]),
    lines: z.array(livePlayerStatLineSchema),
    teamScore: liveScore.optional(),
    opponentScore: liveScore.optional(),
    eventLog: z.array(pendingLiveEventSchema).max(500).default([]),
    // Optional so a payload without quarter data never touches game_periods.
    periodEnds: z.array(periodEndSchema).max(7).optional(),
  })
  .superRefine((data, ctx) => {
    // Periods end in order, starting at 1, with no gaps (the scorer can only end the open period).
    data.periodEnds?.forEach((end, index) => {
      if (end.period !== index + 1) {
        ctx.addIssue({ code: "custom", message: zhe.invalidPeriod, path: ["periodEnds"] });
      }
    });
    const played = new Set(data.playedPlayerIds);
    for (const line of data.lines) {
      if (!played.has(line.playerId)) {
        ctx.addIssue({ code: "custom", message: zhe.invalidPlayer, path: ["lines"] });
      }
    }
    const lineIds = new Set(data.lines.map((l) => l.playerId));
    for (const id of played) {
      if (!lineIds.has(id)) {
        ctx.addIssue({ code: "custom", message: zhe.required, path: ["lines"] });
      }
    }
  });

export type SaveLiveStatsInput = z.infer<typeof saveLiveStatsSchema>;

/** Parses a JSON form field. Missing → fallback; unreadable JSON → null (the schema then rejects it). */
function parseJsonField(raw: FormDataEntryValue | null, fallback: unknown): unknown {
  if (raw == null || raw === "") return fallback;
  if (typeof raw !== "string") return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function parseLiveStatsForm(formData: FormData) {
  const gameId = formData.get("gameId");
  const playedPlayerIds = formData.getAll("playedPlayerIds").map((v) => Number(v));
  const lineIds = [...new Set(playedPlayerIds)];

  const readStat = (playerId: number, key: string) => formData.get(`${key}_${playerId}`) ?? 0;

  const lines = lineIds.map((playerId) => ({
    playerId,
    points: readStat(playerId, "points"),
    rebounds: readStat(playerId, "rebounds"),
    assists: readStat(playerId, "assists"),
    turnovers: readStat(playerId, "turnovers"),
    steals: readStat(playerId, "steals"),
    blocks: readStat(playerId, "blocks"),
  }));

  const teamRaw = formData.get("teamScore");
  const opponentRaw = formData.get("opponentScore");
  const eventLog = parseJsonField(formData.get("eventLog"), []);
  // Missing periodEnds stays undefined, so the server leaves game_periods alone.
  const periodEnds = parseJsonField(formData.get("periodEnds"), undefined);

  return saveLiveStatsSchema.safeParse({
    gameId,
    playedPlayerIds: lineIds,
    lines,
    // Invalid JSON → fail schema (array expected); missing → [].
    eventLog: eventLog === null ? { invalid: true } : eventLog,
    ...(periodEnds === undefined ? {} : { periodEnds: periodEnds === null ? { invalid: true } : periodEnds }),
    ...(teamRaw !== null && teamRaw !== "" ? { teamScore: teamRaw } : {}),
    ...(opponentRaw !== null && opponentRaw !== "" ? { opponentScore: opponentRaw } : {}),
  });
}

export function parseLiveStatsPayload(input: FormData | Record<string, unknown>) {
  if (input instanceof FormData) {
    return parseLiveStatsForm(input);
  }
  return saveLiveStatsSchema.safeParse(input);
}
