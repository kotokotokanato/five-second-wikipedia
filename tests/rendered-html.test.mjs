import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import {
  GENRES,
  QUESTION_CANDIDATE_MAX,
  QUESTION_CANDIDATE_MIN,
  QUESTION_COUNT,
  fetchArticleForGenre,
  isQualityQuestion,
  isValidArticlePage,
  makeQuestionCandidates,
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

const QUALITY_TEXT =
  "記憶塔は、東京都港区にある電波塔である。高さは333メートルで、1958年12月23日に完工式が行われた。内藤多仲が設計を担当した。建設には約22万人が参加し、4000トンの鋼材が使われた。地上150メートルに展望台を備える。";

function article(title, extract) {
  return {
    title,
    extract,
    intro: extract,
    url: `https://ja.wikipedia.org/wiki/${encodeURIComponent(title)}`,
  };
}

function assertQuestionQuality(targetArticle, label = targetArticle.title) {
  const candidates = makeQuestionCandidates(targetArticle);
  const questions = makeQuestions(targetArticle);
  assert.ok(candidates.length >= QUESTION_CANDIDATE_MIN, `${label}: candidate count ${candidates.length}`);
  assert.ok(candidates.length <= QUESTION_CANDIDATE_MAX, `${label}: too many candidates`);
  assert.equal(questions.length, QUESTION_COUNT, `${label}: selected question count`);
  assert.equal(new Set(questions.map(({ sourceSentence }) => sourceSentence)).size, QUESTION_COUNT, `${label}: repeated source sentence`);
  for (const question of questions) {
    assert.equal(isQualityQuestion(question, targetArticle.extract), true);
    assert.ok(targetArticle.extract.includes(question.answer));
    assert.equal(question.prompt.includes(question.answer), false);
    assert.equal(new Set(question.options).size, 4);
    assert.ok(question.options.includes(question.answer));
    assert.ok(
      question.options
        .filter((option) => option !== question.answer)
        .every((option) => !targetArticle.extract.includes(option)),
    );
  }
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
  assert.ok(GENRES.slice(1).every((genre) => genre.searches.length >= 2));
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

test("builds five to eight typed candidates and selects three source-grounded questions", () => {
  const target = article("記憶塔", QUALITY_TEXT);
  assertQuestionQuality(target);
  assert.ok(makeQuestions(target).every((question) => !question.id.startsWith("subject")));
});

test("keeps year and measurement distractors close and uses the same unit", () => {
  const candidates = makeQuestionCandidates(article("記憶塔", QUALITY_TEXT));
  const yearText = "観測計画は、東京都で行われる自然現象の調査である。計画は2024年に始まり、48人が参加した。高さ333メートルの塔と4000キログラムの装置を使い、120件の記録を集めた。";
  const year = makeQuestionCandidates(article("観測計画", yearText))
    .find((question) => question.answer === "2024年");
  const height = candidates.find((question) => question.answer === "333メートル");
  assert.ok(year);
  assert.ok(height);
  assert.ok(year.options.every((option) => /^\d{4}年$/.test(option)));
  assert.ok(
    year.options
      .filter((option) => option !== year.answer)
      .every((option) => Math.abs(Number(option.slice(0, 4)) - 2024) <= 10),
  );
  assert.ok(height.options.every((option) => /^\d+メートル$/.test(option)));
  assert.ok(
    height.options
      .filter((option) => option !== height.answer)
      .every((option) => Math.abs(Number(option.replace("メートル", "")) - 333) / 333 <= 0.3),
  );
});

test("rejects an article that cannot supply five quality candidates", () => {
  const extract = "この項目は対象の概要と背景を説明している。関連する考え方も簡潔に紹介している。".repeat(10);
  assert.equal(makeQuestionCandidates(article("概要項目", extract)).length, 0);
  assert.deepEqual(makeQuestions(article("概要項目", extract)), []);
});

test("does not confuse embedded place names or vehicle names with the requested type", () => {
  const extract =
    "調査記録は、インドネシアで行われた自然現象の観測をまとめた文書である。芸術家クリストファー・プラットによって表紙が制作された。探査機ニュー・ホライズンズによって120件の画像が撮影され、2020年5月4日に48人が分析を始めた。装置の高さは18メートルである。";
  const candidates = makeQuestionCandidates(article("調査記録", extract));
  assert.ok(candidates.some(({ answer, optionType }) =>
    answer === "クリストファー・プラット" && optionType === "person:katakana",
  ));
  assert.equal(candidates.some(({ answer }) => answer === "ニュー・ホライズンズ"), false);
  assert.equal(candidates.some(({ answer }) => answer === "インド"), false);
});

test("generates quality questions for ten articles across different genres", () => {
  const fixtures = [
    article("研究者の記録", "佐藤花子は、日本の物理学者である。1972年5月14日に東京都で生まれた。研究チームは48人で、2020年までに120件の観測を行った。装置は高さ18メートルである。"),
    article("青葉城跡", "青葉城跡は、宮城県仙台市にある城郭である。1603年に伊達政宗が造営した。江戸時代には約4200人が城下で働き、石垣の高さは17メートルだった。1873年6月2日に主要建物が失われた。"),
    article("極地観測計画", "極地観測計画は、北海道で行われる自然現象の調査である。2024年6月15日に観測を開始し、45人の科学者が参加した。高さ120メートルの塔と4000キログラムの装置を使用する。"),
    article("アカモリネコ", "アカモリネコは、北海道に生息する哺乳類である。体長は85センチメートルで、体重は12キログラムほどになる。1965年5月3日に最初の調査が行われ、調査隊は30人だった。"),
    article("青葉水域", "青葉水域は、長野県にある人工湖である。1962年6月1日に完成し、面積は45平方キロメートル、最大水深は120メートルである。堤体には約4000トンの資材が使われた。管理には約80人の職員が関わっている。"),
    article("夏の記憶", "夏の記憶は、1988年7月9日にフランスで公開された映画である。上映時間は128分で、制作には約240人が参加した。撮影用の塔は高さ32メートルで、1990年に日本でも公開された。"),
    article("中央競技施設", "中央競技施設は、大阪府大阪市にある競技場である。1997年3月8日に完成し、収容人数は45000人である。屋根の高さは68メートルで、建設には約3200人が関わった。"),
    article("白波展示館", "白波展示館は、東京都千代田区にある美術館である。1970年10月4日に開館し、約1200点の絵画を収蔵する。建物は高さ24メートルで、改修には約160人が参加した。"),
    article("ミドリカカオ", "ミドリカカオは、インドネシアで栽培される常緑樹である。高さは20メートルになり、果実には約40個の種が入る。1753年8月12日に分類が記録され、現在は120種類が知られる。"),
    article("青い天体", "青い天体は、1930年2月18日に発見された準惑星である。直径は2400キロメートルで、観測には35人が参加した。太陽からの距離は約5900キロメートルと記録され、2015年7月14日に再観測された。"),
  ];
  assert.equal(fixtures.length, 10);
  for (const fixture of fixtures) assertQuestionQuality(fixture, fixture.title);
});

test("uses category members and rejects pages without three quality questions", async () => {
  const calls = [];
  const weakExtract = "日本の科学に関する十分な長さの記事本文である。".repeat(35);
  const strongExtract = `${QUALITY_TEXT}${"塔の構造や用途について詳しい説明が続く。".repeat(12)}`;
  const fetchMock = async (input) => {
    const url = new URL(input);
    calls.push(url);
    if (url.searchParams.get("generator") === "search") {
      return jsonResponse({ query: { pages: {} } });
    }
    if (url.searchParams.get("list") === "categorymembers") {
      return jsonResponse({
        query: {
          categorymembers: [
            { ns: 0, title: "弱い科学記事" },
            { ns: 0, title: "強い科学記事" },
            { ns: 14, title: "Category:自然科学の分野" },
          ],
        },
      });
    }
    return jsonResponse({
      query: {
        pages: {
          1: {
            title: "弱い科学記事",
            extract: weakExtract,
            fullurl: "https://ja.wikipedia.org/wiki/test-weak-science",
          },
          2: {
            title: "強い科学記事",
            extract: strongExtract,
            fullurl: "https://ja.wikipedia.org/wiki/test-science",
          },
        },
      },
    });
  };

  const result = await fetchArticleForGenre("science", fetchMock);
  assert.equal(result.usedGenreFallback, false);
  assert.equal(result.article.title, "強い科学記事");
  assert.equal(result.questions.length, QUESTION_COUNT);
  assert.ok(result.article.extract.length <= 600);
  assert.ok(result.article.intro.length >= result.article.extract.length);
  assert.ok(calls.some((url) => url.searchParams.get("list") === "categorymembers"));
  assert.ok(calls.some((url) => url.searchParams.get("titles")?.includes("強い科学記事")));
  assert.ok(calls.length <= 10);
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
  assert.equal(result.questions.length, QUESTION_COUNT);
  assertQuestionQuality(result.article);
  assert.ok(calls <= 10);
});

test("guards review content until all answers exist", async () => {
  const page = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");
  assert.match(page, /phase === "review" && article && answers\.length === QUESTION_COUNT/);
  assert.match(page, /setAnswers\(\(history\) =>/);
  assert.match(page, /selectedAnswer: option/);
  assert.match(page, /correctAnswer: currentQuestion\.answer/);
});
