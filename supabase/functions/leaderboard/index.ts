import { apiError, body, json, preflight } from "../_shared/http.ts";
import { authenticate, jstSeason } from "../_shared/server.ts";

function entry(row: Record<string, unknown>, userId: string) {
  return {
    rank: row.rank,
    userId: row.user_id,
    nickname: row.nickname,
    points: row.points,
    accuracy: Number(row.accuracy ?? 0),
    perfects: row.perfects,
    bestStreak: row.best_streak,
    isSelf: row.user_id === userId,
  };
}

Deno.serve(async (request) => {
  const early = preflight(request);
  if (early) return early;
  try {
    const payload = await body(request);
    const { admin, user } = await authenticate(request);
    const season = typeof payload.season === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(payload.season)
      ? payload.season
      : jstSeason();
    const { data, error } = await admin.rpc("get_world_leaderboard", {
      p_user_id: user.id,
      p_season: season,
      p_limit: 100,
    });
    if (error) throw error;
    return json(request, {
      season: data.season,
      entries: (data.entries ?? []).map((row: Record<string, unknown>) => entry(row, user.id)),
      self: data.self ? entry(data.self, user.id) : null,
    });
  } catch (error) {
    return apiError(request, error);
  }
});
