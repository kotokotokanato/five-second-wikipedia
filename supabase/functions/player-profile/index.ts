import { apiError, body, json, preflight } from "../_shared/http.ts";
import { authenticate, cleanNickname, jstSeason, profileJson, seasonJson } from "../_shared/server.ts";

Deno.serve(async (request) => {
  const early = preflight(request);
  if (early) return early;
  try {
    const payload = await body(request);
    const { admin, user } = await authenticate(request);
    const action = payload.action === "update" ? "update" : "get";

    if (action === "update") {
      const nickname = cleanNickname(payload.nickname);
      const { error: profileError } = await admin.from("player_profiles").upsert({
        user_id: user.id,
        nickname,
        updated_at: new Date().toISOString(),
      }, { onConflict: "user_id" });
      if (profileError) throw profileError;
      const { error: seasonError } = await admin.from("season_scores").upsert({
        user_id: user.id,
        season: jstSeason(),
      }, { onConflict: "user_id,season", ignoreDuplicates: true });
      if (seasonError) throw seasonError;
    }

    const [{ data: profile, error: profileError }, { data: leaderboard, error: rankError }] = await Promise.all([
      admin.from("player_profiles").select("*").eq("user_id", user.id).maybeSingle(),
      admin.rpc("get_world_leaderboard", { p_user_id: user.id, p_season: jstSeason(), p_limit: 1 }),
    ]);
    if (profileError) throw profileError;
    if (rankError) throw rankError;
    if (!profile) return json(request, { profile: null, season: null });

    const { data: season, error: seasonError } = await admin
      .from("season_scores").select("*").eq("user_id", user.id).eq("season", jstSeason()).maybeSingle();
    if (seasonError) throw seasonError;
    return json(request, {
      profile: profileJson(profile),
      season: seasonJson(season ? { ...season, rank: leaderboard?.self?.rank ?? null } : null),
    });
  } catch (error) {
    return apiError(request, error);
  }
});
