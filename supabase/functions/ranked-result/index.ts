import { apiError, body, json, preflight } from "../_shared/http.ts";
import { authenticate, profileJson, seasonJson } from "../_shared/server.ts";

Deno.serve(async (request) => {
  const early = preflight(request);
  if (early) return early;
  try {
    const payload = await body(request);
    const { admin, user } = await authenticate(request);
    if (typeof payload.sessionId !== "string") throw new Error("INVALID_REQUEST");
    const { data, error } = await admin.rpc("get_ranked_result", {
      p_user_id: user.id,
      p_session_id: payload.sessionId,
    });
    if (error) throw error;
    return json(request, {
      sessionPointDelta: data.session_point_delta,
      correctCount: data.correct_count,
      profile: profileJson(data.profile),
      season: seasonJson(data.season),
      rankChange: data.rank_change ?? 0,
    });
  } catch (error) {
    return apiError(request, error);
  }
});
