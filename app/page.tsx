"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  GENRES,
  QUESTION_COUNT,
  fetchArticleForGenre,
  getGenre,
  type AnswerRecord,
  type Article,
  type ArticleFetchResult,
  type GenreId,
  type Question,
} from "./wiki-game";
import { formatPointDelta } from "./ranking";
import {
  getLeaderboard,
  getPlayerProfile,
  isRankingConfigured,
  saveNickname,
  startRankedSession,
  submitRankedAnswer,
  type AnswerSubmission,
  type LeaderboardResponse,
  type PlayerProfile,
  type SeasonSummary,
} from "./ranking-client";

type Phase =
  | "home"
  | "loading"
  | "reading"
  | "timesup"
  | "quiz"
  | "result"
  | "review"
  | "nickname"
  | "leaderboard";

type RoundMode = "ranked" | "practice";

type QuizQuestion = Omit<Question, "answer"> & {
  answer?: string;
  optionIds?: Record<string, string>;
};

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
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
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
  const [roundMode, setRoundMode] = useState<RoundMode>("practice");
  const [rankingEnabled] = useState(isRankingConfigured);
  const [profile, setProfile] = useState<PlayerProfile | null>(null);
  const [season, setSeason] = useState<SeasonSummary | null>(null);
  const [rankedSessionId, setRankedSessionId] = useState<string | null>(null);
  const [remainingQuestions, setRemainingQuestions] = useState<number | null>(null);
  const [lastPointEvent, setLastPointEvent] = useState<AnswerSubmission | null>(null);
  const [sessionPointDelta, setSessionPointDelta] = useState(0);
  const [rankChange, setRankChange] = useState(0);
  const [rankingNotice, setRankingNotice] = useState<string | null>(null);
  const [answerSubmitting, setAnswerSubmitting] = useState(false);
  const [nicknameDraft, setNicknameDraft] = useState("");
  const [nicknameError, setNicknameError] = useState<string | null>(null);
  const [pendingGenreId, setPendingGenreId] = useState<GenreId | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardResponse | null>(null);
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);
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
    if (!rankingEnabled) return;
    let cancelled = false;
    void getPlayerProfile()
      .then((response) => {
        if (cancelled) return;
        setProfile(response.profile);
        setSeason(response.season);
        if (response.profile) {
          setStreak(response.profile.currentStreak);
          setBest(response.profile.bestStreak);
          setNicknameDraft(response.profile.nickname);
        }
      })
      .catch(() => {
        if (!cancelled) setRankingNotice("ランキングサーバーに接続できないため、練習モードで遊べます");
      });
    return () => { cancelled = true; };
  }, [rankingEnabled]);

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

  const beginRound = useCallback(async (genreId: GenreId, activeProfile = profile) => {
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
    setRankedSessionId(null);
    setLastPointEvent(null);
    setSessionPointDelta(0);
    setRankChange(0);
    setAnswerSubmitting(false);
    setRankingNotice(null);

    if (rankingEnabled && activeProfile) {
      try {
        const ranked = await startRankedSession(genreId);
        setProfile(ranked.profile);
        setSeason(ranked.season);
        setRemainingQuestions(ranked.remainingQuestions);
        if (!ranked.practiceMode) {
          setRoundMode("ranked");
          setRankedSessionId(ranked.sessionId);
          setArticle(ranked.article);
          setQuestions(ranked.questions.map((question) => ({
            ...question,
            sourceSentence: "",
            optionType: question.kind,
            options: question.options.map(({ text }) => text),
            optionIds: Object.fromEntries(question.options.map(({ id, text }) => [text, id])),
          })));
          setUsedGenreFallback(ranked.usedGenreFallback);
          setCountdown(5);
          setPhase("reading");
          return;
        }
        setRankingNotice("本日のランク戦30問を完了しました。ここからは練習モードです");
      } catch {
        setRankingNotice("通信に失敗したため、この回は練習モードです");
      }
    } else if (!rankingEnabled) {
      setRankingNotice("ランキング設定前のため、現在は練習モードです");
    }

    setRoundMode("practice");
    const ready = prefetched.current?.genreId === genreId
      ? await prefetched.current.promise
      : await fetchArticleForGenre(genreId);
    prefetched.current = null;
    setArticle(ready.article);
    setQuestions(ready.questions);
    setUsedGenreFallback(ready.usedGenreFallback);
    setCountdown(5);
    setPhase("reading");
    prepareRound(genreId);
  }, [clearAnswerTimer, prepareRound, profile, rankingEnabled]);

  const requestStart = useCallback((genreId: GenreId) => {
    if (rankingEnabled && !profile) {
      setPendingGenreId(genreId);
      setNicknameDraft("");
      setNicknameError(null);
      setPhase("nickname");
      return;
    }
    void beginRound(genreId);
  }, [beginRound, profile, rankingEnabled]);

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
    setRankedSessionId(null);
    setLastPointEvent(null);
    setAnswerSubmitting(false);
  }, [clearAnswerTimer]);

  const advanceAfterAnswer = useCallback(() => {
    answerAdvanceTimer.current = window.setTimeout(() => {
      answerAdvanceTimer.current = null;
      if (questionIndex === questions.length - 1) {
        setPhase("result");
      } else {
        setQuestionIndex((value) => value + 1);
        setSelected(null);
        setLastPointEvent(null);
      }
    }, 720);
  }, [questionIndex, questions.length]);

  const answerQuestion = async (option: string) => {
    if (selected || answerSubmitting) return;
    const currentQuestion = questions[questionIndex];
    setSelected(option);

    if (roundMode === "ranked") {
      const optionId = currentQuestion.optionIds?.[option];
      if (!rankedSessionId || !optionId) return;
      setAnswerSubmitting(true);
      try {
        const result = await submitRankedAnswer(rankedSessionId, questionIndex, optionId);
        setQuestions((items) => items.map((item, index) => index === questionIndex
          ? { ...item, answer: result.correctAnswer }
          : item));
        setAnswers((history) => [
          ...history,
          {
            questionId: currentQuestion.id,
            prompt: currentQuestion.prompt,
            options: currentQuestion.options,
            selectedAnswer: option,
            correctAnswer: result.correctAnswer,
            isCorrect: result.isCorrect,
          },
        ]);
        setScore((value) => value + (result.isCorrect ? 1 : 0));
        setProfile(result.profile);
        setSeason(result.season);
        setStreak(result.profile.currentStreak);
        setBest(result.profile.bestStreak);
        setRemainingQuestions(result.remainingQuestions);
        setLastPointEvent(result);
        setSessionPointDelta(result.sessionPointDelta);
        setRankChange(result.rankChange);
        advanceAfterAnswer();
      } catch {
        setSelected(null);
        setRankingNotice("回答を送信できませんでした。もう一度選んでください");
      } finally {
        setAnswerSubmitting(false);
      }
      return;
    }

    const correct = option === currentQuestion.answer;

    setAnswers((history) => [
      ...history,
      {
        questionId: currentQuestion.id,
        prompt: currentQuestion.prompt,
        options: currentQuestion.options,
        selectedAnswer: option,
        correctAnswer: currentQuestion.answer ?? "",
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

    advanceAfterAnswer();
  };

  const submitNickname = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setNicknameError(null);
    try {
      const response = await saveNickname(nicknameDraft);
      if (!response.profile) throw new Error("profile");
      setProfile(response.profile);
      setSeason(response.season);
      setStreak(response.profile.currentStreak);
      setBest(response.profile.bestStreak);
      const nextGenre = pendingGenreId;
      setPendingGenreId(null);
      if (nextGenre) await beginRound(nextGenre, response.profile);
      else setPhase("home");
    } catch {
      setNicknameError("1〜12文字で、使用できる名前を入力してください");
    }
  };

  const openLeaderboard = async () => {
    setPhase("leaderboard");
    setLeaderboard(null);
    if (!rankingEnabled) return;
    setLeaderboardLoading(true);
    try {
      setLeaderboard(await getLeaderboard());
    } catch {
      setRankingNotice("世界ランキングを読み込めませんでした");
    } finally {
      setLeaderboardLoading(false);
    }
  };

  const resultMessage = useMemo(() => {
    if (score === QUESTION_COUNT) return "完全記憶";
    if (score >= 2) return "かなり覚えてる";
    if (score >= 1) return "うっすら記憶";
    return "何の記事だった？";
  }, [score]);

  const shareResult = async () => {
    const genre = getGenre(roundGenreId).label;
    const rankingText = roundMode === "ranked" && season
      ? `｜${formatPointDelta(sessionPointDelta)}｜世界${season.rank ?? "-"}位`
      : "｜練習モード";
    const text = `5秒Wikipedia｜${score}/${QUESTION_COUNT} 正解｜${streak}問連続正解｜${genre}${rankingText}\n「5秒でどこまで覚えられる？」`;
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
          {profile ? (
            <>
              <span><small>PT</small><strong>{profile.totalPoints}</strong></span>
              <button type="button" onClick={() => void openLeaderboard()}>
                <small>WORLD</small><strong>{season?.rank ? `${season.rank}位` : "—"}</strong>
              </button>
            </>
          ) : (
            <>
              <span><small>STREAK</small><strong>{streak}</strong></span>
              <span><small>BEST</small><strong>{best}</strong></span>
            </>
          )}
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

          <button className="primary-button home-start" onClick={() => requestStart(selectedGenreId)}>
            ゲーム開始 <span aria-hidden="true">→</span>
          </button>
          <div className="home-ranking-links">
            <button type="button" onClick={() => void openLeaderboard()}>世界ランキング</button>
            {profile && (
              <button
                type="button"
                onClick={() => {
                  setNicknameDraft(profile.nickname);
                  setPendingGenreId(null);
                  setNicknameError(null);
                  setPhase("nickname");
                }}
              >名前を変更</button>
            )}
          </div>
          <p className="tiny-note">
            {profile ? `${profile.nickname} · 本日のランク戦は最大30問` : "匿名・登録不要。名前を決めると世界ランキングに参加できます"}
          </p>
          {rankingNotice && <p className="ranking-notice" role="status">{rankingNotice}</p>}
        </section>
      )}

      {phase === "nickname" && (
        <section className="nickname-screen" aria-labelledby="nickname-title">
          <p className="kicker">PLAYER NAME</p>
          <h1 id="nickname-title">ランキングで使う名前</h1>
          <p>個人情報は入力せず、1〜12文字のニックネームにしてください。</p>
          <form onSubmit={submitNickname}>
            <label htmlFor="nickname">ニックネーム</label>
            <input
              id="nickname"
              value={nicknameDraft}
              onChange={(event) => setNicknameDraft(event.target.value)}
              minLength={1}
              maxLength={12}
              autoComplete="off"
              required
            />
            <span>{Array.from(nicknameDraft).length} / 12</span>
            {nicknameError && <p className="form-error" role="alert">{nicknameError}</p>}
            <button className="primary-button" type="submit">この名前で始める</button>
            <button className="text-button" type="button" onClick={goToGenreSelect}>戻る</button>
          </form>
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
              <span>ジャンル：{roundGenre.label} · {roundMode === "ranked" ? "ランク戦" : "練習"}</span>
              {roundMode === "ranked" && remainingQuestions !== null && (
                <span>本日あと{remainingQuestions}問</span>
              )}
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
          <p className={`mode-badge mode-${roundMode}`}>
            {roundMode === "ranked" ? `RANKED · 本日あと${remainingQuestions ?? "—"}問` : "PRACTICE"}
          </p>
          <p className="question-type">{question.eyebrow}</p>
          <h2 id="question-title">{question.prompt}</h2>
          <div className="options">
            {question.options.map((option, index) => {
              const isCorrect = selected !== null && Boolean(question.answer) && option === question.answer;
              const isWrong = selected === option && Boolean(question.answer) && option !== question.answer;
              return (
                <button
                  key={option}
                  className={`option ${isCorrect ? "correct" : ""} ${isWrong ? "wrong" : ""}`}
                  onClick={() => answerQuestion(option)}
                  disabled={selected !== null || answerSubmitting}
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
            {answerSubmitting && "判定中…"}
            {!answerSubmitting && selected && question.answer && (
              <>{selected === question.answer ? "正解" : "不正解"}{lastPointEvent ? ` · ${formatPointDelta(lastPointEvent.totalDelta)}` : ""}</>
            )}
          </p>
          {rankingNotice && <p className="quiz-notice" role="status">{rankingNotice}</p>}
        </section>
      )}

      {phase === "result" && article && (
        <section className="result-screen" aria-labelledby="result-title">
          <CheckeredMark small />
          <p className="kicker">FINISH · {roundGenre.label}</p>
          <div className="score-line"><strong>{score}</strong><span>/ {QUESTION_COUNT}</span></div>
          <h2 id="result-title">{resultMessage}</h2>
          <p className="result-streak">🔥 {streak}問連続正解 <span>BEST {best}</span></p>
          {roundMode === "ranked" && profile && season ? (
            <div className="ranking-result" aria-label="ランキング結果">
              <div><span>獲得PT</span><strong>{formatPointDelta(sessionPointDelta)}</strong></div>
              <div><span>合計PT</span><strong>{profile.totalPoints} PT</strong></div>
              <div><span>{season.season} 世界順位</span><strong>{season.rank ? `${season.rank}位` : "—"}</strong></div>
              <p>{rankChange > 0 ? `${rankChange}ランクアップ` : rankChange < 0 ? `${Math.abs(rankChange)}ランクダウン` : "順位キープ"} · 本日あと{remainingQuestions ?? 0}問</p>
            </div>
          ) : (
            <p className="practice-result">練習モードの結果は世界ランキングに反映されません</p>
          )}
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
            <button className="text-button" onClick={() => void openLeaderboard()}>
              世界ランキングを見る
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
            <button className="text-button" onClick={() => void openLeaderboard()}>
              世界ランキングを見る
            </button>
          </div>
        </section>
      )}

      {phase === "leaderboard" && (
        <section className="leaderboard-screen" aria-labelledby="leaderboard-title">
          <div className="leaderboard-heading">
            <p className="kicker">WORLD LEADERBOARD</p>
            <h1 id="leaderboard-title">世界ランキング</h1>
            <p>{leaderboard?.season ?? season?.season ?? "今月"} シーズン · 日本時間</p>
          </div>

          {!rankingEnabled && (
            <div className="ranking-empty">
              <h2>ランキングはセットアップ待ちです</h2>
              <p>Supabaseの公開設定を追加すると、匿名ランク戦が有効になります。ゲームは練習モードで遊べます。</p>
            </div>
          )}
          {leaderboardLoading && <p className="leaderboard-loading" aria-live="polite">ランキングを読み込んでいます…</p>}
          {rankingEnabled && !leaderboardLoading && leaderboard && (
            <>
              {leaderboard.self && (
                <div className="self-rank">
                  <span>YOUR RANK</span>
                  <strong>{leaderboard.self.rank}位</strong>
                  <b>{leaderboard.self.points} PT</b>
                </div>
              )}
              <div className="leaderboard-table" role="table" aria-label="世界ランキング上位100人">
                <div className="leaderboard-row leaderboard-labels" role="row">
                  <span role="columnheader">順位</span><span role="columnheader">名前</span><span role="columnheader">PT</span><span role="columnheader">正解率</span>
                </div>
                {leaderboard.entries.map((entry) => (
                  <div key={entry.userId} className={`leaderboard-row ${entry.isSelf ? "is-self" : ""}`} role="row">
                    <span role="cell">{entry.rank}</span>
                    <strong role="cell">{entry.nickname}</strong>
                    <b role="cell">{entry.points}</b>
                    <span role="cell">{entry.accuracy}%</span>
                  </div>
                ))}
              </div>
              {leaderboard.entries.length === 0 && <p className="ranking-empty">まだ記録がありません。最初の挑戦者になろう。</p>}
            </>
          )}
          <div className="leaderboard-actions">
            <button className="primary-button" onClick={goToGenreSelect}>ゲームに戻る</button>
            {profile && (
              <button
                className="secondary-button"
                onClick={() => {
                  setNicknameDraft(profile.nickname);
                  setPendingGenreId(null);
                  setNicknameError(null);
                  setPhase("nickname");
                }}
              >名前を変更</button>
            )}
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
