import { createClient, type SupabaseClient, type User } from "npm:@supabase/supabase-js@2.112.3";

function requiredEnv(name: string): string {
  const value = Deno.env.get(name);
  if (!value) throw new Error(`Missing server configuration: ${name}`);
  return value;
}

function bearer(request: Request): string {
  const value = request.headers.get("authorization") ?? "";
  if (!value.startsWith("Bearer ")) throw new Error("AUTH_REQUIRED");
  return value.slice("Bearer ".length);
}

export type AuthContext = {
  user: User;
  admin: SupabaseClient;
  scoped: SupabaseClient;
};

export async function authenticate(request: Request): Promise<AuthContext> {
  const url = requiredEnv("SUPABASE_URL");
  const anonKey = requiredEnv("SUPABASE_ANON_KEY");
  const serviceRoleKey = requiredEnv("SUPABASE_SERVICE_ROLE_KEY");
  const token = bearer(request);
  const admin = createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) throw new Error("AUTH_REQUIRED");
  const scoped = createClient(url, anonKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return { user: data.user, admin, scoped };
}

export function jstSeason(date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(date);
  const year = parts.find(({ type }) => type === "year")?.value;
  const month = parts.find(({ type }) => type === "month")?.value;
  return `${year}-${month}`;
}

export function cleanNickname(value: unknown): string {
  if (typeof value !== "string") throw new Error("INVALID_NICKNAME");
  const nickname = value.normalize("NFKC").trim();
  const length = Array.from(nickname).length;
  const ng = /(管理者|運営|公式|admin|moderator|死ね|殺す|fuck|sex)/iu;
  if (length < 1 || length > 12 || /[\u0000-\u001f\u007f<>]/u.test(nickname) || ng.test(nickname)) {
    throw new Error("INVALID_NICKNAME");
  }
  return nickname;
}

type Row = Record<string, unknown>;

export function profileJson(row: Row | null) {
  if (!row) return null;
  return {
    userId: row.user_id,
    nickname: row.nickname,
    totalPoints: row.total_points,
    currentStreak: row.current_streak,
    bestStreak: row.best_streak,
    totalAnswers: row.total_answers,
    totalCorrect: row.total_correct,
    totalPerfects: row.total_perfects,
  };
}

export function seasonJson(row: Row | null) {
  if (!row) return null;
  return {
    season: row.season,
    points: row.points,
    answers: row.answers,
    correct: row.correct,
    perfects: row.perfects,
    bestStreak: row.best_streak,
    rank: row.rank ?? null,
  };
}

export function answerJson(row: Row) {
  return {
    questionIndex: row.question_index,
    selectedOptionId: row.selected_option_id,
    selectedAnswer: row.selected_answer,
    correctOptionId: row.correct_option_id,
    correctAnswer: row.correct_answer,
    isCorrect: row.is_correct,
    basePoints: row.base_points,
    streakBonus: row.streak_bonus,
    perfectBonus: row.perfect_bonus,
    totalDelta: row.total_delta,
    sessionPointDelta: row.session_point_delta,
    sessionCompleted: row.session_completed,
    remainingQuestions: row.remaining_questions,
    profile: profileJson(row.profile as Row),
    season: seasonJson(row.season as Row),
    rankChange: row.rank_change ?? 0,
  };
}
