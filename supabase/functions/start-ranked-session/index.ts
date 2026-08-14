import { fetchArticleForGenre, GENRES, type GenreId, type Question } from "../../../app/wiki-game.ts";
import { apiError, body, json, preflight } from "../_shared/http.ts";
import { authenticate, profileJson, seasonJson } from "../_shared/server.ts";

function serverQuestions(questions: Question[]) {
  return questions.map((question, questionIndex) => {
    const options = question.options.map((text, optionIndex) => ({
      id: `q${questionIndex}-o${optionIndex}`,
      text,
    }));
    return {
      id: question.id,
      kind: question.kind,
      prompt: question.prompt,
      eyebrow: question.eyebrow,
      sourceSentence: question.sourceSentence,
      options,
      correctOptionId: options.find(({ text }) => text === question.answer)?.id,
    };
  });
}

function publicQuestions(questions: ReturnType<typeof serverQuestions>) {
  return questions.map(({ correctOptionId: _correctOptionId, sourceSentence: _sourceSentence, ...question }) => question);
}

Deno.serve(async (request) => {
  const early = preflight(request);
  if (early) return early;
  try {
    const payload = await body(request);
    const { admin, user } = await authenticate(request);
    const genreId = typeof payload.genreId === "string" && GENRES.some(({ id }) => id === payload.genreId)
      ? payload.genreId as GenreId
      : "random";
    const { data: profile, error: profileError } = await admin
      .from("player_profiles").select("user_id").eq("user_id", user.id).maybeSingle();
    if (profileError) throw profileError;
    if (!profile) throw new Error("NICKNAME_REQUIRED");

    // Reserve the attempt before the external Wikipedia request. This keeps a
    // single anonymous account from using article generation as an open proxy.
    const { error: reservationError } = await admin.rpc("reserve_ranked_start", {
      p_user_id: user.id,
    });
    if (reservationError) throw reservationError;

    const ready = await fetchArticleForGenre(genreId);
    const questions = serverQuestions(ready.questions);
    if (questions.some(({ correctOptionId }) => !correctOptionId)) throw new Error("INVALID_SESSION_PAYLOAD");
    const { data, error } = await admin.rpc("create_ranked_session", {
      p_user_id: user.id,
      p_genre_id: genreId,
      p_article: ready.article,
      p_questions: questions,
    });
    if (error) throw error;
    if (data.practice_mode) {
      return json(request, {
        practiceMode: true,
        reason: "daily-limit",
        remainingQuestions: 0,
        profile: profileJson(data.profile),
        season: seasonJson(data.season),
      });
    }
    return json(request, {
      practiceMode: false,
      sessionId: data.session_id,
      article: ready.article,
      questions: publicQuestions(questions),
      genreId,
      usedGenreFallback: ready.usedGenreFallback,
      remainingQuestions: data.remaining_questions,
      profile: profileJson(data.profile),
      season: seasonJson(data.season),
    });
  } catch (error) {
    return apiError(request, error);
  }
});
