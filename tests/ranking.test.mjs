import assert from "node:assert/strict";
import test from "node:test";

import { calculateAnswerPoints, currentJstSeason, POINT_RULES } from "../app/ranking.ts";

test("applies the documented base point rules", () => {
  assert.equal(calculateAnswerPoints({
    currentPoints: 0,
    currentStreak: 0,
    isCorrect: true,
    isFinalAnswer: false,
    correctCountBefore: 0,
  }).totalDelta, POINT_RULES.correct);
  const wrong = calculateAnswerPoints({
    currentPoints: 10,
    currentStreak: 3,
    isCorrect: false,
    isFinalAnswer: false,
    correctCountBefore: 1,
  });
  assert.equal(wrong.totalDelta, POINT_RULES.wrong);
  assert.equal(wrong.nextPoints, 0);
  assert.equal(wrong.nextStreak, 0);
});

test("awards streak bonuses only on positive multiples of five", () => {
  const fourth = calculateAnswerPoints({ currentPoints: 0, currentStreak: 3, isCorrect: true, isFinalAnswer: false, correctCountBefore: 0 });
  const fifth = calculateAnswerPoints({ currentPoints: 0, currentStreak: 4, isCorrect: true, isFinalAnswer: false, correctCountBefore: 0 });
  assert.equal(fourth.streakBonus, 0);
  assert.equal(fifth.streakBonus, 50);
  assert.equal(fifth.totalDelta, 150);
});

test("awards the perfect bonus exactly on a correct third answer", () => {
  const perfect = calculateAnswerPoints({ currentPoints: 200, currentStreak: 2, isCorrect: true, isFinalAnswer: true, correctCountBefore: 2 });
  const notPerfect = calculateAnswerPoints({ currentPoints: 100, currentStreak: 1, isCorrect: false, isFinalAnswer: true, correctCountBefore: 2 });
  assert.equal(perfect.perfectBonus, 100);
  assert.equal(perfect.totalDelta, 200);
  assert.equal(notPerfect.perfectBonus, 0);
});

test("matches the documented two-correct and perfect round examples", () => {
  const twoCorrect = [true, true, false].reduce((state, isCorrect, index) => {
    const result = calculateAnswerPoints({
      currentPoints: state.points,
      currentStreak: state.streak,
      isCorrect,
      isFinalAnswer: index === 2,
      correctCountBefore: state.correct,
    });
    return {
      points: result.nextPoints,
      streak: result.nextStreak,
      correct: state.correct + (isCorrect ? 1 : 0),
      delta: state.delta + result.totalDelta,
    };
  }, { points: 0, streak: 0, correct: 0, delta: 0 });
  const perfect = [true, true, true].reduce((state, isCorrect, index) => {
    const result = calculateAnswerPoints({
      currentPoints: state.points,
      currentStreak: state.streak,
      isCorrect,
      isFinalAnswer: index === 2,
      correctCountBefore: state.correct,
    });
    return {
      points: result.nextPoints,
      streak: result.nextStreak,
      correct: state.correct + 1,
      delta: state.delta + result.totalDelta,
    };
  }, { points: 0, streak: 0, correct: 0, delta: 0 });
  assert.equal(twoCorrect.delta, 170);
  assert.equal(perfect.delta, 400);
});

test("uses a YYYY-MM season in Japan time", () => {
  assert.equal(currentJstSeason(new Date("2026-01-31T15:30:00.000Z")), "2026-02");
});
