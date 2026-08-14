"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  GENRES,
  QUESTION_COUNT,
  fetchArticleForGenre,
  getGenre,
  makeQuestions,
  type AnswerRecord,
  type Article,
  type ArticleFetchResult,
  type GenreId,
  type Question,
} from "./wiki-game";

type Phase =
  | "home"
  | "loading"
  | "reading"
  | "timesup"
  | "quiz"
  | "result"
  | "review";

type PrefetchedRound = {
  genreId: GenreId;
  promise: Promise<ArticleFetchResult>;
};

function CheckeredMark({ small = false }: { small?: boolean }) {
  return (
    <div className={`checkered-mark ${small ? "small" : ""}`} aria-hidden="true">
      {Array.from({ length: 16 }, (_, index) => <i key={index} />)}
      <span />
    </div>
  );
}

export default function Home() {
  const [phase, setPhase] = useState<Phase>("home");
  const [article, setArticle] = useState<Article | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<AnswerRecord[]>([]);
  const [selectedGenreId, setSelectedGenreId] = useState<GenreId>("random");
  const [roundGenreId, setRoundGenreId] = useState<GenreId>("random");
  const [usedGenreFallback, setUsedGenreFallback] = useState(false);
  const [countdown, setCountdown] = useState(5);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [best, setBest] = useState(0);
  const [copied, setCopied] = useState(false);
  const prefetched = useRef<PrefetchedRound | null>(null);
  const answerAdvanceTimer = useRef<number | null>(null);

  const prepareRound = useCallback((genreId: GenreId) => {
    prefetched.current = {
      genreId,
      promise: fetchArticleForGenre(genreId),
    };
  }, []);

  const clearAnswerTimer = useCallback(() => {
    if (answerAdvanceTimer.current !== null) {
      window.clearTimeout(answerAdvanceTimer.current);
      answerAdvanceTimer.current = null;
    }
  }, []);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const stored = Number(window.localStorage.getItem("five-second-wiki-best") ?? 0);
      setBest(Number.isFinite(stored) ? stored : 0);
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    prepareRound(selectedGenreId);
  }, [prepareRound, selectedGenreId]);

  useEffect(() => () => clearAnswerTimer(), [clearAnswerTimer]);

  useEffect(() => {
    if (phase !== "reading") return;
    const interval = window.setInterval(() => {
      setCountdown((value) => Math.max(1, value - 1));
    }, 1000);
    const timeout = window.setTimeout(() => setPhase("timesup"), 5000);
    return () => {
      window.clearInterval(interval);
      window.clearTimeout(timeout);
    };
  }, [phase]);

  useEffect(() => {
    if (phase !== "timesup") return;
    const timeout = window.setTimeout(() => setPhase("quiz"), 620);
    return () => window.clearTimeout(timeout);
  }, [phase]);

  const beginRound = useCallback(async (genreId: GenreId) => {
    clearAnswerTimer();
    setPhase("loading");
    setArticle(null);
    setQuestions([]);
    setAnswers([]);
    setScore(0);
    setQuestionIndex(0);
    setSelected(null);
    setCopied(false);
    setUsedGenreFallback(false);
    setRoundGenreId(genreId);

    const ready = prefetched.current?.genreId === genreId
      ? await prefetched.current.promise
      : await fetchArticleForGenre(genreId);
    prefetched.current = null;

    setArticle(ready.article);
    setQuestions(makeQuestions(ready.article));
    setUsedGenreFallback(ready.usedGenreFallback);
    setCountdown(5);
    setPhase("reading");
    prepareRound(genreId);
  }, [clearAnswerTimer, prepareRound]);

  const goToGenreSelect = useCallback(() => {
    clearAnswerTimer();
    setPhase("home");
    setArticle(null);
    setQuestions([]);
    setAnswers([]);
    setScore(0);
    setQuestionIndex(0);
    setSelected(null);
    setCopied(false);
    setUsedGenreFallback(false);
    prepareRound(selectedGenreId);
  }, [clearAnswerTimer, prepareRound, selectedGenreId]);

  const answerQuestion = (option: string) => {
    if (selected) return;
    const currentQuestion = questions[questionIndex];
    const correct = option === currentQuestion.answer;

    setSelected(option);
    setAnswers((history) => [
      ...history,
      {
        questionId: currentQuestion.id,
        prompt: currentQuestion.prompt,
        options: currentQuestion.options,
        selectedAnswer: option,
        correctAnswer: currentQuestion.answer,
        isCorrect: correct,
      },
    ]);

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

    answerAdvanceTimer.current = window.setTimeout(() => {
      answerAdvanceTimer.current = null;
      if (questionIndex === questions.length - 1) {
        setPhase("result");
      } else {
        setQuestionIndex((value) => value + 1);
        setSelected(null);
      }
    }, 720);
  };

  const resultMessage = useMemo(() => {
    if (score === QUESTION_COUNT) return "完全記憶";
    if (score >= 4) return "かなり覚えてる";
    if (score >= 3) return "記憶は上々";
    if (score >= 1) return "うっすら記憶";
    return "何の記事だった？";
  }, [score]);

  const shareResult = async () => {
    const genre = getGenre(roundGenreId).label;
    const text = `5秒Wikipedia｜${score}/${QUESTION_COUNT} 正解｜${streak}問連続正解｜${genre}\n「5秒でどこまで覚えられる？」`;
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
  const roundGenre = getGenre(roundGenreId);

  return (
    <main className={`game-shell phase-${phase}`}>
      <header className="topbar">
        <button className="wordmark" onClick={goToGenreSelect} aria-label="タイトル画面へ戻る">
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
          <CheckeredMark small />
          <p className="kicker">A 5-SECOND MEMORY RUN</p>
          <h1 id="home-title"><span>5秒</span>Wikipedia</h1>
          <p className="lead">Wikipediaを5秒で駆け抜けて、<br />記憶だけを頼りにゴールを目指そう。</p>

          <fieldset className="genre-picker">
            <legend>ジャンルを選択</legend>
            <div className="genre-options">
              {GENRES.map((genre) => (
                <button
                  key={genre.id}
                  type="button"
                  className={selectedGenreId === genre.id ? "selected" : ""}
                  aria-pressed={selectedGenreId === genre.id}
                  onClick={() => setSelectedGenreId(genre.id)}
                >
                  {genre.label}
                </button>
              ))}
            </div>
          </fieldset>

          <button className="primary-button home-start" onClick={() => beginRound(selectedGenreId)}>
            ゲーム開始 <span aria-hidden="true">→</span>
          </button>
          <p className="tiny-note">アカウント不要・同じジャンルで続けられます</p>
        </section>
      )}

      {phase === "loading" && (
        <section className="center-screen" aria-live="polite">
          <CheckeredMark />
          <p className="loading-copy">{roundGenre.label}から記事を選んでいます…</p>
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
            <div className="round-meta">
              <span>ジャンル：{roundGenre.label}</span>
              {usedGenreFallback && (
                <span className="genre-fallback" role="status">
                  ジャンル記事を取得できなかったため、おまかせから出題します
                </span>
              )}
            </div>
            <div className="wiki-heading">
              <p>フリー百科事典『ウィキペディア（Wikipedia）』</p>
              <h2>{article.title}</h2>
            </div>
            <div className="wiki-rule" />
            <div className="article-body">
              {article.thumbnail && (
                // Wikipedia images use dynamic external hosts, so a plain img is intentional.
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={article.thumbnail}
                  alt={`${article.title}の代表画像`}
                  className="article-image"
                />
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
            <span>QUESTION {questionIndex + 1} / {QUESTION_COUNT}</span>
            <div>{Array.from({ length: QUESTION_COUNT }, (_, index) => <i key={index} className={index <= questionIndex ? "active" : ""} />)}</div>
          </div>
          <p className="quiz-genre">ジャンル：{roundGenre.label}</p>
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
          <p className="kicker">FINISH · {roundGenre.label}</p>
          <div className="score-line"><strong>{score}</strong><span>/ {QUESTION_COUNT}</span></div>
          <h2 id="result-title">{resultMessage}</h2>
          <p className="result-streak">🔥 {streak}問連続正解 <span>BEST {best}</span></p>
          <div className="result-divider" />
          <p className="article-was">読んだ記事</p>
          <p className="result-article-title">{article.title}</p>
          <div className="result-actions">
            <button className="primary-button" onClick={() => setPhase("review")}>
              答え合わせ <span aria-hidden="true">→</span>
            </button>
            <button className="secondary-button" onClick={() => beginRound(roundGenreId)}>
              次の記事
            </button>
            <button className="text-button" onClick={goToGenreSelect}>
              ジャンルを変える
            </button>
            <button className="share-button" onClick={shareResult}>
              {copied ? "コピーしました" : "結果をシェア"}
            </button>
          </div>
        </section>
      )}

      {phase === "review" && article && answers.length === QUESTION_COUNT && (
        <section className="review-screen" aria-labelledby="review-title">
          <div className="review-heading">
            <p className="kicker">REVIEW · {roundGenre.label}</p>
            <h1 id="review-title">答え合わせ</h1>
            <p>時間制限はありません。記事と回答をゆっくり振り返れます。</p>
          </div>

          <article className="review-article">
            <div className="review-title-row">
              <div>
                <span>読んだ記事</span>
                <h2>{article.title}</h2>
              </div>
              {article.thumbnail && (
                // Wikipedia images use dynamic external hosts, so a plain img is intentional.
                // eslint-disable-next-line @next/next/no-img-element
                <img src={article.thumbnail} alt={`${article.title}の代表画像`} />
              )}
            </div>
            <div className="review-copy">
              <section>
                <h3>5秒間に表示された文章</h3>
                <p className="copy-note">この文章を表示し、クイズ生成にも使用しました。</p>
                <p>{article.extract}</p>
              </section>
              {article.intro !== article.extract && (
                <section>
                  <h3>記事冒頭（振り返り用）</h3>
                  <p>{article.intro}</p>
                </section>
              )}
            </div>
            <a className="source-link" href={article.url} target="_blank" rel="noreferrer">
              Wikipediaの元記事を読む <span aria-hidden="true">↗</span>
            </a>
            <p className="license-note">出典：Wikipedia（CC BY-SA）</p>
          </article>

          <section className="answer-review" aria-labelledby="answer-review-title">
            <h2 id="answer-review-title">{QUESTION_COUNT}問の回答</h2>
            <div className="answer-list">
              {answers.map((answer, index) => (
                <article key={answer.questionId} className={answer.isCorrect ? "is-correct" : "is-wrong"}>
                  <div className="answer-title">
                    <span>Q{index + 1}</span>
                    <h3>{answer.prompt}</h3>
                  </div>
                  <dl>
                    <div><dt>あなたの回答</dt><dd>{answer.selectedAnswer}</dd></div>
                    <div><dt>正解</dt><dd>{answer.correctAnswer}</dd></div>
                  </dl>
                  <p>{answer.isCorrect ? "○ 正解" : "× 不正解"}</p>
                </article>
              ))}
            </div>
          </section>

          <div className="review-actions">
            <button className="primary-button" onClick={() => beginRound(roundGenreId)}>
              次の記事 <span aria-hidden="true">→</span>
            </button>
            <button className="secondary-button" onClick={goToGenreSelect}>
              ジャンルを変える
            </button>
          </div>
        </section>
      )}

      <footer className="footer">
        <span>記事データ：<a href="https://ja.wikipedia.org/" target="_blank" rel="noreferrer">Wikipedia</a>（CC BY-SA）</span>
        <span>5秒で、どこまで覚えられる？</span>
      </footer>
    </main>
  );
}
