export const DAILY_RANKED_QUESTION_LIMIT = 30;

export const POINT_RULES = {
  correct: 100,
  wrong: -30,
  perfect: 100,
  streakEvery: 5,
  streakBonus: 50,
} as const;

export type PointCalculation = {
  basePoints: number;
  streakBonus: number;
  perfectBonus: number;
  totalDelta: number;
  nextPoints: number;
  nextStreak: number;
  isPerfect: boolean;
};

export function calculateAnswerPoints({
  currentPoints,
  currentStreak,
  isCorrect,
  isFinalAnswer,
  correctCountBefore,
}: {
  currentPoints: number;
  currentStreak: number;
  isCorrect: boolean;
  isFinalAnswer: boolean;
  correctCountBefore: number;
}): PointCalculation {
  const nextStreak = isCorrect ? currentStreak + 1 : 0;
  const basePoints = isCorrect ? POINT_RULES.correct : POINT_RULES.wrong;
  const streakBonus = isCorrect && nextStreak % POINT_RULES.streakEvery === 0
    ? POINT_RULES.streakBonus
    : 0;
  const isPerfect = isFinalAnswer && isCorrect && correctCountBefore === 2;
  const perfectBonus = isPerfect ? POINT_RULES.perfect : 0;
  const totalDelta = basePoints + streakBonus + perfectBonus;

  return {
    basePoints,
    streakBonus,
    perfectBonus,
    totalDelta,
    nextPoints: Math.max(0, currentPoints + totalDelta),
    nextStreak,
    isPerfect,
  };
}

export function formatPointDelta(value: number): string {
  return `${value >= 0 ? "+" : ""}${value} PT`;
}

export function currentJstSeason(date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(date);
  const year = parts.find(({ type }) => type === "year")?.value;
  const month = parts.find(({ type }) => type === "month")?.value;
  return `${year}-${month}`;
}
