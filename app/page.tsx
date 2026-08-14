"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

type Phase = "home" | "loading" | "reading" | "timesup" | "quiz" | "result";

type Article = {
  title: string;
  extract: string;
  thumbnail?: string;
  url: string;
};

type Question = {
  prompt: string;
  options: string[];
  answer: string;
  eyebrow: string;
};

const FALLBACK_ARTICLES: Article[] = [
  {
    title: "金閣寺",
    extract:
      "金閣寺は、京都府京都市北区にある臨済宗相国寺派の寺院で、正式には鹿苑寺という。舎利殿「金閣」が特に有名なことから、一般には金閣寺の名で呼ばれる。室町幕府三代将軍の足利義満が造営した北山山荘を起源とし、義満の死後に寺院となった。池泉回遊式庭園を中心とする景観は北山文化を代表し、鏡湖池に映る金閣の姿でも知られる。現在の金閣は一九五〇年の火災後に再建されたもので、二階と三階の外壁には金箔が施されている。古都京都の文化財の一つとして世界遺産に登録されている。",
    url: "https://ja.wikipedia.org/wiki/%E9%87%91%E9%96%A3%E5%AF%BA",
  },
  {
    title: "小笠原諸島",
    extract:
      "小笠原諸島は、東京都の南方約一千キロメートルの太平洋上にある島々である。父島列島、母島列島、火山列島などからなり、行政上は東京都小笠原村に属する。大陸と陸続きになったことがない海洋島で、独自の進化を遂げた動植物が多い。そのため「東洋のガラパゴス」とも呼ばれ、二〇一一年に世界自然遺産へ登録された。中心となる父島へは東京の竹芝桟橋から定期船が運航している。温暖な気候と透明度の高い海に恵まれ、ホエールウォッチングやダイビングの場所としても知られている。",
    url: "https://ja.wikipedia.org/wiki/%E5%B0%8F%E7%AC%A0%E5%8E%9F%E8%AB%B8%E5%B3%B6",
  },
  {
    title: "将棋",
    extract:
      "将棋は、二人で行う日本の盤上遊戯である。縦横に区切られた将棋盤と、王将、飛車、角行、金将、銀将、桂馬、香車、歩兵の駒を用いる。相手の王将を逃げられない状態にすることを目的とし、取った相手の駒を自分の駒として再び盤上に置ける点が大きな特徴である。多くの駒は敵陣に入ると成ることができ、動きが変化する。平安時代には日本に原型が伝わったとされ、江戸時代には家元制度のもとで発展した。現代では日本将棋連盟が公式戦を主催し、棋士による複数のタイトル戦が行われている。",
    url: "https://ja.wikipedia.org/wiki/%E5%B0%86%E6%A3%8B",
  },
  {
    title: "オーロラ",
    extract:
      "オーロラは、主に高緯度地域の夜空に見られる発光現象である。太陽から放出された電子や陽子が地球の磁場に導かれ、上空の大気に含まれる酸素や窒素の原子・分子と衝突することで光が生じる。緑色が最もよく見られるが、赤、紫、青などに見えることもある。北半球では北極光、南半球では南極光とも呼ばれる。カーテン状、帯状、弧状など多様な形を取り、短い時間で大きく姿を変える場合がある。地球以外にも磁場と大気を持つ木星や土星などで観測されている。",
    url: "https://ja.wikipedia.org/wiki/%E3%82%AA%E3%83%BC%E3%83%AD%E3%83%A9",
  },
  {
    title: "富士山",
    extract:
      "富士山は、静岡県と山梨県にまたがる活火山である。標高は三七七六メートルで、日本で最も高い山として知られる。山頂部を中心に美しい円錐形をなし、古くから信仰や芸術の対象になってきた。最後に大規模な噴火をしたのは江戸時代の宝永年間で、南東斜面には宝永火口が残る。夏季には複数の登山道が開かれ、多くの登山者が山頂を目指す。文学や浮世絵にも繰り返し描かれ、海外の芸術にも影響を与えた。二〇一三年には「信仰の対象と芸術の源泉」として世界文化遺産に登録された。",
    url: "https://ja.wikipedia.org/wiki/%E5%AF%8C%E5%A3%AB%E5%B1%B1",
  },
  {
    title: "カカオ",
    extract:
      "カカオは、アオイ科の常緑樹とその種子を指す。中南米の熱帯地域を原産とし、現在は西アフリカや東南アジアなどでも広く栽培されている。幹や太い枝に直接花を付け、ラグビーボールに似た果実を実らせる。果実の中には白い果肉に包まれた種子が並び、この種子を発酵、乾燥、焙煎したものがカカオ豆である。カカオ豆はチョコレートやココアの主原料となる。栽培には高温多湿の気候と十分な雨量が必要で、収穫や発酵には多くの手作業が関わっている。",
    url: "https://ja.wikipedia.org/wiki/%E3%82%AB%E3%82%AB%E3%82%AA",
  },
];

const TITLE_DECOYS = [
  "東京タワー",
  "屋久島",
  "囲碁",
  "流星群",
  "阿蘇山",
  "コーヒーノキ",
  "銀閣寺",
  "瀬戸内海",
  "チェス",
  "虹",
  "立山",
  "バニラ",
];

const WORD_DECOYS = [
  "天文台",
  "蒸気機関",
  "石灰岩",
  "交響曲",
  "サバンナ",
  "羅針盤",
  "印刷技術",
  "氷河",
  "人工衛星",
  "陶磁器",
  "海流",
  "温泉",
];

const LEAD_DECOYS = [
  "日本各地に残る伝統行事の一つで、毎年春に行われる。",
  "十九世紀にヨーロッパで考案され、その後世界へ広まった。",
  "太平洋の深海に生息する生物で、夜間に海面近くへ移動する。",
  "複数の部品から構成され、主に計測のために用いられる装置である。",
];

function shuffle<T>(items: T[]): T[] {
  const next = [...items];
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
}

function CheckeredMark({ small = false }: { small?: boolean }) {
  return (
    <div className={`checkered-mark ${small ? "small" : ""}`} aria-hidden="true">
      {Array.from({ length: 16 }, (_, index) => <i key={index} />)}
      <span />
    </div>
  );
}

function normalizeExtract(text: string): string {
  const clean = text
    .replace(/\[[0-9]+\]/g, "")
    .replace(/={2,}[^=]+={2,}/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (clean.length <= 600) return clean;
  const clipped = clean.slice(0, 600);
  const lastStop = Math.max(clipped.lastIndexOf("。"), clipped.lastIndexOf("！"), clipped.lastIndexOf("？"));
  return lastStop >= 320 ? clipped.slice(0, lastStop + 1) : `${clean.slice(0, 560)}…`;
}

function pickKeyword(article: Article): string {
  const stopWords = new Set([
    "こと",
    "もの",
    "ため",
    "日本",
    "現在",
    "地域",
    "一つ",
    "多く",
    "など",
    "知られ",
    "呼ばれ",
    "行われ",
    "記述",
    "登場",
    "初出",
    "特徴",
    "使用",
    "利用",
    "場合",
    "中心",
    "一般",
    "世界",
    "可能",
    "成功",
    "開発",
  ]);
  const candidates = article.extract.match(/[一-龠々]{2,10}|[ァ-ヴー]{3,24}|[A-Za-z]{4,24}/g) ?? [];
  const usable = candidates.filter(
    (word) =>
      !stopWords.has(word) &&
      word !== article.title &&
      !article.title.includes(word) &&
      word.length >= 3 &&
      word.length <= 12,
  );
  const unique = [...new Set(usable)];
  return unique[0] || article.title;
}

function makeQuestions(article: Article): Question[] {
  const titlePool = shuffle([
    ...FALLBACK_ARTICLES.map((item) => item.title),
    ...TITLE_DECOYS,
  ].filter((title) => title !== article.title));
  const keyword = pickKeyword(article);
  const wordPool = shuffle(WORD_DECOYS.filter((word) => !article.extract.includes(word)));
  const firstSentence = article.extract.split("。")[0].slice(0, 70) + "。";
  const leads = shuffle([
    ...FALLBACK_ARTICLES.map((item) => `${item.extract.split("。")[0].slice(0, 70)}。`),
    ...LEAD_DECOYS,
  ].filter((lead) => lead !== firstSentence));

  return [
    {
      eyebrow: "タイトル",
      prompt: "さっきの記事のタイトルは？",
      answer: article.title,
      options: shuffle([article.title, ...titlePool.slice(0, 3)]),
    },
    {
      eyebrow: "キーワード",
      prompt: "本文に登場した言葉はどれ？",
      answer: keyword,
      options: shuffle([keyword, ...wordPool.slice(0, 3)]),
    },
    {
      eyebrow: "書き出し",
      prompt: "記事の書き出しに近いものは？",
      answer: firstSentence,
      options: shuffle([firstSentence, ...leads.slice(0, 3)]),
    },
  ];
}

async function fetchRandomArticle(): Promise<Article> {
  const params = new URLSearchParams({
    action: "query",
    generator: "random",
    grnnamespace: "0",
    grnlimit: "20",
    prop: "extracts|pageimages|info|pageprops",
    exintro: "1",
    exchars: "1000",
    explaintext: "1",
    pithumbsize: "900",
    inprop: "url",
    format: "json",
    origin: "*",
  });
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 5500);
  try {
    const response = await fetch(`https://ja.wikipedia.org/w/api.php?${params}`, {
      signal: controller.signal,
    });
    if (!response.ok) throw new Error("Wikipedia request failed");
    const data = await response.json();
    const pages = Object.values(data?.query?.pages ?? {}) as Array<{
      title?: string;
      extract?: string;
      fullurl?: string;
      thumbnail?: { source?: string };
      pageprops?: { disambiguation?: string };
    }>;
    const valid = shuffle(pages).find((page) => {
      const title = page.title ?? "";
      const extract = normalizeExtract(page.extract ?? "");
      return (
        title.length > 1 &&
        extract.length >= 300 &&
        !page.pageprops?.disambiguation &&
        !/(一覧|曖昧さ回避|索引|年表|の登場人物|のメカニック|のエピソード|作品一覧)/.test(title) &&
        !/(このページは.*曖昧さ回避|={2,})/.test(page.extract ?? "") &&
        ((page.extract ?? "").match(/→/g)?.length ?? 0) < 2
      );
    });
    if (!valid?.title || !valid.extract) throw new Error("No suitable article");
    return {
      title: valid.title,
      extract: normalizeExtract(valid.extract),
      thumbnail: valid.thumbnail?.source,
      url: valid.fullurl || `https://ja.wikipedia.org/wiki/${encodeURIComponent(valid.title)}`,
    };
  } catch {
    return FALLBACK_ARTICLES[Math.floor(Math.random() * FALLBACK_ARTICLES.length)];
  } finally {
    window.clearTimeout(timeout);
  }
}

export default function Home() {
  const [phase, setPhase] = useState<Phase>("home");
  const [article, setArticle] = useState<Article | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [countdown, setCountdown] = useState(5);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [best, setBest] = useState(0);
  const [copied, setCopied] = useState(false);
  const prefetched = useRef<Article | null>(null);

  useEffect(() => {
    const stored = Number(window.localStorage.getItem("five-second-wiki-best") ?? 0);
    setBest(Number.isFinite(stored) ? stored : 0);
    fetchRandomArticle().then((item) => {
      prefetched.current = item;
    });
  }, []);

  useEffect(() => {
    if (phase !== "reading") return;
    const interval = window.setInterval(() => {
      setCountdown((value) => Math.max(1, value - 1));
    }, 1000);
    const timeout = window.setTimeout(() => {
      setPhase("timesup");
      window.setTimeout(() => setPhase("quiz"), 620);
    }, 5000);
    return () => {
      window.clearInterval(interval);
      window.clearTimeout(timeout);
    };
  }, [phase]);

  const beginRound = useCallback(async () => {
    setPhase("loading");
    setScore(0);
    setQuestionIndex(0);
    setSelected(null);
    setCopied(false);
    const nextArticle = prefetched.current ?? (await fetchRandomArticle());
    prefetched.current = null;
    setArticle(nextArticle);
    setQuestions(makeQuestions(nextArticle));
    setCountdown(5);
    setPhase("reading");
    fetchRandomArticle().then((item) => {
      prefetched.current = item;
    });
  }, []);

  const answerQuestion = (option: string) => {
    if (selected) return;
    const correct = option === questions[questionIndex].answer;
    setSelected(option);
    if (correct) {
      setScore((value) => value + 1);
      setStreak((value) => {
        const next = value + 1;
        if (next > best) {
          setBest(next);
          window.localStorage.setItem("five-second-wiki-best", String(next));
        }
        return next;
      });
    } else {
      setStreak(0);
    }
    window.setTimeout(() => {
      if (questionIndex === questions.length - 1) {
        setPhase("result");
      } else {
        setQuestionIndex((value) => value + 1);
        setSelected(null);
      }
    }, 720);
  };

  const resultMessage = useMemo(() => {
    if (score === 3) return "完全記憶";
    if (score === 2) return "かなり覚えてる";
    if (score === 1) return "うっすら記憶";
    return "何の記事だった？";
  }, [score]);

  const shareResult = async () => {
    const text = `5秒Wikipedia｜${score}/3 正解｜${streak}問連続正解\n「5秒でどこまで覚えられる？」`;
    try {
      if (navigator.share) {
        await navigator.share({ title: "5秒Wikipedia", text, url: window.location.href });
      } else {
        await navigator.clipboard.writeText(`${text}\n${window.location.href}`);
        setCopied(true);
      }
    } catch {
      try {
        await navigator.clipboard.writeText(`${text}\n${window.location.href}`);
        setCopied(true);
      } catch {
        setCopied(false);
      }
    }
  };

  const question = questions[questionIndex];

  return (
    <main className={`game-shell phase-${phase}`}>
      <header className="topbar">
        <button className="wordmark" onClick={() => setPhase("home")} aria-label="タイトル画面へ戻る">
          <span className="wordmark-number">5</span>
          <span className="wordmark-copy"><b>秒</b>Wikipedia</span>
        </button>
        <div className="stats" aria-label="記録">
          <span><small>STREAK</small><strong>{streak}</strong></span>
          <span><small>BEST</small><strong>{best}</strong></span>
        </div>
      </header>

      {phase === "home" && (
        <section className="home-screen" aria-labelledby="home-title">
          <CheckeredMark />
          <p className="kicker">A 5-SECOND MEMORY RUN</p>
          <h1 id="home-title"><span>5秒</span>Wikipedia</h1>
          <p className="lead">Wikipediaを5秒で駆け抜けて、<br />記憶だけを頼りにゴールを目指そう。</p>
          <button className="primary-button" onClick={beginRound}>
            走りはじめる <span aria-hidden="true">→</span>
          </button>
          <p className="tiny-note">アカウント不要・すぐ遊べます</p>
          <div className="run-route" aria-label="遊び方">
            <div className="route-stop start-stop">
              <small>START</small>
              <b>Wikipedia</b>
              <span>記事を5秒だけ読む</span>
            </div>
            <div className="route-path" aria-hidden="true">
              <i />
              <strong>5</strong>
              <i />
            </div>
            <div className="route-stop goal-stop">
              <small>GOAL</small>
              <b>3 Questions</b>
              <span>記憶だけで答える</span>
            </div>
          </div>
        </section>
      )}

      {phase === "loading" && (
        <section className="center-screen" aria-live="polite">
          <CheckeredMark />
          <p className="loading-copy">スタート地点を選んでいます…</p>
        </section>
      )}

      {phase === "reading" && article && (
        <section className="reading-screen" aria-label="5秒で記事を読む">
          <div className="timer-wrap" aria-live="polite">
            <span className="timer-label">TIME</span>
            <strong className="timer-number">{countdown}</strong>
            <div className="timer-track"><span key={countdown} /></div>
          </div>
          <article className="wiki-article">
            <div className="wiki-heading">
              <p>フリー百科事典『ウィキペディア（Wikipedia）』</p>
              <h2>{article.title}</h2>
            </div>
            <div className="wiki-rule" />
            <div className="article-body">
              {article.thumbnail && (
                <img src={article.thumbnail} alt="" className="article-image" />
              )}
              <p>{article.extract}</p>
            </div>
          </article>
          <p className="focus-note">覚えるのは、いまだけ。</p>
        </section>
      )}

      {phase === "timesup" && (
        <section className="timesup-screen" aria-live="assertive">
          <CheckeredMark />
          <p>5-SECOND RUN COMPLETE</p>
          <h2>覚えた？</h2>
        </section>
      )}

      {phase === "quiz" && question && (
        <section className="quiz-screen" aria-labelledby="question-title">
          <div className="quiz-progress">
            <span>QUESTION {questionIndex + 1} / 3</span>
            <div>{[0, 1, 2].map((index) => <i key={index} className={index <= questionIndex ? "active" : ""} />)}</div>
          </div>
          <p className="question-type">{question.eyebrow}</p>
          <h2 id="question-title">{question.prompt}</h2>
          <div className="options">
            {question.options.map((option, index) => {
              const isCorrect = selected !== null && option === question.answer;
              const isWrong = selected === option && option !== question.answer;
              return (
                <button
                  key={option}
                  className={`option ${isCorrect ? "correct" : ""} ${isWrong ? "wrong" : ""}`}
                  onClick={() => answerQuestion(option)}
                  disabled={selected !== null}
                >
                  <span>{String.fromCharCode(65 + index)}</span>
                  <b>{option}</b>
                  {isCorrect && <em>○</em>}
                  {isWrong && <em>×</em>}
                </button>
              );
            })}
          </div>
          <p className={`answer-flash ${selected ? "show" : ""}`} aria-live="polite">
            {selected && (selected === question.answer ? "正解" : "不正解")}
          </p>
        </section>
      )}

      {phase === "result" && article && (
        <section className="result-screen" aria-labelledby="result-title">
          <CheckeredMark small />
          <p className="kicker">FINISH</p>
          <div className="score-line"><strong>{score}</strong><span>/ 3</span></div>
          <h2 id="result-title">{resultMessage}</h2>
          <p className="result-streak">🔥 {streak}問連続正解 <span>BEST {best}</span></p>
          <div className="result-divider" />
          <p className="article-was">読んだ記事</p>
          <a className="article-link" href={article.url} target="_blank" rel="noreferrer">
            {article.title} <span>↗</span>
          </a>
          <button className="primary-button" onClick={beginRound}>
            もう一度走る <span aria-hidden="true">→</span>
          </button>
          <button className="share-button" onClick={shareResult}>
            {copied ? "コピーしました" : "結果をシェア"}
          </button>
        </section>
      )}

      <footer className="footer">
        <span>記事データ：<a href="https://ja.wikipedia.org/" target="_blank" rel="noreferrer">Wikipedia</a>（CC BY-SA）</span>
        <span>5秒で、どこまで覚えられる？</span>
      </footer>
    </main>
  );
}
