import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Article, GenreId, QuestionKind } from "./wiki-game";

export type PlayerProfile = {
  userId: string;
  nickname: string;
  totalPoints: number;
  currentStreak: number;
  bestStreak: number;
  totalAnswers: number;
  totalCorrect: number;
  totalPerfects: number;
};

export type SeasonSummary = {
  season: string;
  points: number;
  answers: number;
  correct: number;
  perfects: number;
  bestStreak: number;
  rank: number | null;
};

export type RankedQuestion = {
  id: string;
  kind: QuestionKind;
  prompt: string;
  eyebrow: string;
  options: Array<{ id: string; text: string }>;
};

export type StartRankedSessionResponse = {
  practiceMode: false;
  sessionId: string;
  article: Article;
  questions: RankedQuestion[];
  genreId: GenreId;
  usedGenreFallback: boolean;
  remainingQuestions: number;
  profile: PlayerProfile;
  season: SeasonSummary;
};

export type DailyLimitResponse = {
  practiceMode: true;
  reason: "daily-limit";
  remainingQuestions: 0;
  profile: PlayerProfile;
  season: SeasonSummary;
};

export type AnswerSubmission = {
  questionIndex: number;
  selectedOptionId: string;
  selectedAnswer: string;
  correctOptionId: string;
  correctAnswer: string;
  isCorrect: boolean;
  basePoints: number;
  streakBonus: number;
  perfectBonus: number;
  totalDelta: number;
  sessionPointDelta: number;
  sessionCompleted: boolean;
  remainingQuestions: number;
  profile: PlayerProfile;
  season: SeasonSummary;
  rankChange: number;
};

export type LeaderboardEntry = {
  rank: number;
  userId: string;
  nickname: string;
  points: number;
  accuracy: number;
  perfects: number;
  bestStreak: number;
  isSelf: boolean;
};

export type LeaderboardResponse = {
  season: string;
  entries: LeaderboardEntry[];
  self: LeaderboardEntry | null;
};

export type ProfileResponse = {
  profile: PlayerProfile | null;
  season: SeasonSummary | null;
};

let client: SupabaseClient | null | undefined;

function config() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
  return url && key ? { url, key } : null;
}

export function isRankingConfigured(): boolean {
  return config() !== null;
}

function supabase(): SupabaseClient {
  if (client) return client;
  const settings = config();
  if (!settings) throw new Error("RANKING_NOT_CONFIGURED");
  client = createClient(settings.url, settings.key, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
    },
  });
  return client;
}

async function authenticatedClient(): Promise<SupabaseClient> {
  const api = supabase();
  const { data: { session }, error: sessionError } = await api.auth.getSession();
  if (sessionError) throw sessionError;
  if (!session) {
    const { error } = await api.auth.signInAnonymously();
    if (error) throw error;
  }
  return api;
}

async function invoke<T>(functionName: string, body?: Record<string, unknown>): Promise<T> {
  const api = await authenticatedClient();
  const { data, error } = await api.functions.invoke(functionName, { body: body ?? {} });
  if (error) throw error;
  return data as T;
}

export function getPlayerProfile(): Promise<ProfileResponse> {
  return invoke<ProfileResponse>("player-profile", { action: "get" });
}

export function saveNickname(nickname: string): Promise<ProfileResponse> {
  return invoke<ProfileResponse>("player-profile", { action: "update", nickname });
}

export function startRankedSession(genreId: GenreId): Promise<StartRankedSessionResponse | DailyLimitResponse> {
  return invoke("start-ranked-session", { genreId });
}

export function submitRankedAnswer(
  sessionId: string,
  questionIndex: number,
  selectedOptionId: string,
): Promise<AnswerSubmission> {
  return invoke("submit-ranked-answer", { sessionId, questionIndex, selectedOptionId });
}

export function getRankedResult(sessionId: string): Promise<{
  sessionPointDelta: number;
  correctCount: number;
  profile: PlayerProfile;
  season: SeasonSummary;
  rankChange: number;
}> {
  return invoke("ranked-result", { sessionId });
}

export function getLeaderboard(season?: string): Promise<LeaderboardResponse> {
  return invoke("leaderboard", season ? { season } : {});
}
