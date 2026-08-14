import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import {
  GENRES,
  fetchArticleForGenre,
  isValidArticlePage,
  makeQuestions,
} from "../app/wiki-game.ts";

async function render() {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request("http://localhost/", {
      headers: { accept: "text/html" },
    }),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );
}

function jsonResponse(value, status = 200) {
  return new Response(JSON.stringify(value), {
    status,
    headers: { "content-type": "application/json" },
  });
}

test("renders the genre picker as the initial screen", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /<title>5秒Wikipedia｜記憶ゲーム<\/title>/);
  assert.match(html, /ジャンルを選択/);
  assert.match(html, /おまかせ/);
  assert.match(html, /aria-pressed="true"/);
  assert.match(html, /ゲーム開始/);
  assert.doesNotMatch(html, /<button[^>]*>答え合わせ/);
});

test("defines all genres in one ordered configuration", () => {
  assert.deepEqual(
    GENRES.map(({ id, label }) => ({ id, label })),
    [
      { id: "random", label: "おまかせ" },
      { id: "people", label: "人物" },
      { id: "history", label: "歴史" },
      { id: "science", label: "科学・自然" },
      { id: "living", label: "生き物" },
      { id: "geography", label: "地理・場所" },
      { id: "culture", label: "文化・芸術" },
      { id: "sports", label: "スポーツ" },
    ],
  );
  assert.equal(GENRES[0].id, "random");
  assert.ok(GENRES.slice(1).every((genre) => genre.categories.length >= 2));
});

test("filters unsuitable Wikipedia pages", () => {
  const longExtract = "十分な長さを持つ通常の記事本文です。".repeat(30);
  assert.equal(
    isValidArticlePage({ title: "通常の記事", extract: longExtract }),
    true,
  );
  assert.equal(
    isValidArticlePage({ title: "短い記事", extract: "短い本文。" }),
    false,
  );
  assert.equal(
    isValidArticlePage({ title: "作品一覧", extract: longExtract }),
    false,
  );
  assert.equal(
    isValidArticlePage({
      title: "同名項目",
      extract: longExtract,
      pageprops: { disambiguation: "" },
    }),
    false,
  );
});

test("always generates five increasingly difficult four-choice questions", () => {
  const extract =
    "テスト記事は、科学技術と自然現象について説明する百科事典の記事である。".repeat(12);
  const questions = makeQuestions({
    title: "テスト記事",
    extract,
    intro: extract,
    url: "https://ja.wikipedia.org/wiki/test",
  });

  assert.equal(questions.length, 5);
  assert.deepEqual(questions.map((question) => question.id), [
    "subject",
    "detail",
    "fact",
    "first",
    "last",
  ]);
  for (const question of questions) {
    assert.equal(question.options.length, 4);
    assert.equal(new Set(question.options).size, 4);
    assert.ok(question.options.includes(question.answer));
  }
  assert.match(questions[3].prompt, /最初/);
  assert.match(questions[4].prompt, /最も後/);
});

test("turns remembered numbers into close distractors", () => {
  const extract =
    "観測計画は2024年に始まり、複数の地域で同じ方法が使われた。研究者は結果を比較し、翌年に報告をまとめた。".repeat(8);
  const questions = makeQuestions({
    title: "観測計画",
    extract,
    intro: extract,
    url: "https://ja.wikipedia.org/wiki/test-number",
  });
  const detail = questions.find((question) => question.id === "detail");
  assert.equal(detail?.answer, "2024年");
  assert.equal(detail?.options.length, 4);
  assert.ok(detail?.options.some((option) => option === "2023年"));
  assert.ok(detail?.options.some((option) => option === "2025年"));
});

test("uses category members for a selected genre", async () => {
  const calls = [];
  const extract = "日本の科学に関する十分な長さの記事本文である。".repeat(35);
  const fetchMock = async (input) => {
    const url = new URL(input);
    calls.push(url);
    if (url.searchParams.get("list") === "categorymembers") {
      return jsonResponse({
        query: {
          categorymembers: [
            { ns: 0, title: "科学記事" },
            { ns: 14, title: "Category:自然科学の分野" },
          ],
        },
      });
    }
    return jsonResponse({
      query: {
        pages: {
          1: {
            title: "科学記事",
            extract,
            fullurl: "https://ja.wikipedia.org/wiki/test-science",
          },
        },
      },
    });
  };

  const result = await fetchArticleForGenre("science", fetchMock);
  assert.equal(result.usedGenreFallback, false);
  assert.equal(result.article.title, "科学記事");
  assert.ok(result.article.extract.length <= 600);
  assert.ok(result.article.intro.length >= result.article.extract.length);
  assert.ok(calls.some((url) => url.searchParams.get("list") === "categorymembers"));
  assert.ok(calls.some((url) => url.searchParams.get("titles")?.includes("科学記事")));
  assert.ok(calls.length <= 4);
});

test("falls back to random without unbounded retries", async () => {
  let calls = 0;
  const fetchMock = async () => {
    calls += 1;
    throw new Error("offline");
  };

  const result = await fetchArticleForGenre("sports", fetchMock);
  assert.equal(result.usedGenreFallback, true);
  assert.ok(result.article.title.length > 0);
  assert.ok(result.article.extract.length >= 200);
  assert.equal(makeQuestions(result.article).length, 5);
  assert.ok(calls <= 5);
});

test("guards review content until all answers exist", async () => {
  const page = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");
  assert.match(page, /phase === "review" && article && answers\.length === QUESTION_COUNT/);
  assert.match(page, /setAnswers\(\(history\) =>/);
  assert.match(page, /selectedAnswer: option/);
  assert.match(page, /correctAnswer: currentQuestion\.answer/);
});
