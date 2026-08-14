import assert from "node:assert/strict";

import {
  QUESTION_CANDIDATE_MAX,
  QUESTION_CANDIDATE_MIN,
  QUESTION_COUNT,
  articleFromWikiPage,
  isQualityQuestion,
  isValidArticlePage,
  makeQuestionCandidates,
  makeQuestions,
} from "../app/wiki-game.ts";

const fixtures = [
  { genre: "人物", title: "大橋巨泉" },
  { genre: "人物", title: "高野文子" },
  { genre: "科学・人物", title: "山岡次郎" },
  { genre: "地理・自然", title: "富士山" },
  { genre: "スポーツ", title: "古田敦也" },
  { genre: "文化・地図", title: "根岸及近傍図" },
  { genre: "文化・地理", title: "ニューファンドランド・ラブラドール州の旗" },
  { genre: "歴史", title: "太平洋戦争" },
  { genre: "生き物", title: "トキ" },
  { genre: "文化・映画", title: "千と千尋の神隠し" },
];

const params = new URLSearchParams({
  action: "query",
  prop: "extracts|info|pageprops",
  exintro: "1",
  exchars: "1800",
  explaintext: "1",
  inprop: "url",
  redirects: "1",
  format: "json",
  origin: "*",
  titles: fixtures.map(({ title }) => title).join("|"),
});
const response = await fetch(`https://ja.m.wikipedia.org/w/api.php?${params}`, {
  headers: { "Api-User-Agent": "5-second-wikipedia-quality-check/1.0" },
});
assert.equal(response.ok, true, `Wikipedia API returned ${response.status}`);
const data = await response.json();
const pages = Object.values(data.query?.pages ?? {});
assert.equal(pages.length, fixtures.length);

for (const [index, fixture] of fixtures.entries()) {
  const page = pages.find(({ title }) => title === fixture.title);
  assert.ok(page, `${fixture.title}: page was not returned`);
  assert.equal(isValidArticlePage(page), true, `${fixture.title}: unsuitable article`);

  const article = articleFromWikiPage(page);
  const candidates = makeQuestionCandidates(article);
  const questions = makeQuestions(article);
  assert.ok(
    candidates.length >= QUESTION_CANDIDATE_MIN &&
      candidates.length <= QUESTION_CANDIDATE_MAX,
    `${fixture.title}: candidate count ${candidates.length}`,
  );
  assert.equal(questions.length, QUESTION_COUNT);
  assert.equal(
    new Set(questions.map(({ sourceSentence }) => sourceSentence)).size,
    QUESTION_COUNT,
  );
  for (const question of questions) {
    assert.equal(isQualityQuestion(question, article.extract), true);
  }

  console.log(JSON.stringify({
    run: index + 1,
    genre: fixture.genre,
    title: fixture.title,
    candidateCount: candidates.length,
    questions: questions.map(({ kind, answer, optionType }) => ({
      kind,
      answer,
      optionType,
    })),
  }));
}

console.log(`Verified ${fixtures.length} unique Japanese Wikipedia articles.`);
