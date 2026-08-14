import { apiError, body, json, preflight } from "../_shared/http.ts";
import { answerJson, authenticate } from "../_shared/server.ts";

Deno.serve(async (request) => {
  const early = preflight(request);
  if (early) return early;
  try {
    const payload = await body(request);
    const { scoped } = await authenticate(request);
    if (
      typeof payload.sessionId !== "string" ||
      !Number.isInteger(payload.questionIndex) ||
      typeof payload.selectedOptionId !== "string"
    ) throw new Error("INVALID_REQUEST");
    const { data, error } = await scoped.rpc("submit_ranked_answer", {
      p_session_id: payload.sessionId,
      p_question_index: payload.questionIndex,
      p_selected_option_id: payload.selectedOptionId,
    });
    if (error) throw error;
    return json(request, answerJson(data));
  } catch (error) {
    return apiError(request, error);
  }
});
