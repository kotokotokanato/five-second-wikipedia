export type GenreId =
  | "random"
  | "people"
  | "history"
  | "science"
  | "living"
  | "geography"
  | "culture"
  | "sports";

export type GenreConfig = {
  id: GenreId;
  label: string;
  categories: string[];
};

export type Article = {
  title: string;
  extract: string;
  intro: string;
  thumbnail?: string;
  url: string;
};

export type Question = {
  id: "subject" | "detail" | "fact" | "first" | "last";
  prompt: string;
  options: string[];
  answer: string;
  eyebrow: string;
};

export type AnswerRecord = {
  questionId: Question["id"];
  prompt: string;
  options: string[];
  selectedAnswer: string;
  correctAnswer: string;
  isCorrect: boolean;
};

export type ArticleFetchResult = {
  article: Article;
  usedGenreFallback: boolean;
};

export const GENRES: GenreConfig[] = [
  { id: "random", label: "おまかせ", categories: [] },
  { id: "people", label: "人物", categories: ["人物", "日本の人物"] },
  { id: "history", label: "歴史", categories: ["歴史", "日本の歴史"] },
  { id: "science", label: "科学・自然", categories: ["科学", "自然科学"] },
  { id: "living", label: "生き物", categories: ["生物", "動物"] },
  { id: "geography", label: "地理・場所", categories: ["地理", "日本の地理"] },
  { id: "culture", label: "文化・芸術", categories: ["文化", "芸術"] },
  { id: "sports", label: "スポーツ", categories: ["スポーツ", "球技"] },
];

export const QUESTION_COUNT = 5;

const FALLBACK_ARTICLES: Article[] = [
  {
    title: "金閣寺",
    extract:
      "金閣寺は、京都府京都市北区にある臨済宗相国寺派の寺院で、正式には鹿苑寺という。舎利殿「金閣」が特に有名なことから、一般には金閣寺の名で呼ばれる。室町幕府三代将軍の足利義満が造営した北山山荘を起源とし、義満の死後に寺院となった。池泉回遊式庭園を中心とする景観は北山文化を代表し、鏡湖池に映る金閣の姿でも知られる。現在の金閣は一九五〇年の火災後に再建されたもので、二階と三階の外壁には金箔が施されている。古都京都の文化財の一つとして世界遺産に登録されている。",
    intro:
      "金閣寺は、京都府京都市北区にある臨済宗相国寺派の寺院で、正式には鹿苑寺という。舎利殿「金閣」が特に有名なことから、一般には金閣寺の名で呼ばれる。室町幕府三代将軍の足利義満が造営した北山山荘を起源とし、義満の死後に寺院となった。池泉回遊式庭園を中心とする景観は北山文化を代表し、鏡湖池に映る金閣の姿でも知られる。現在の金閣は一九五〇年の火災後に再建されたもので、二階と三階の外壁には金箔が施されている。古都京都の文化財の一つとして世界遺産に登録されている。",
    url: "https://ja.wikipedia.org/wiki/%E9%87%91%E9%96%A3%E5%AF%BA",
  },
  {
    title: "小笠原諸島",
    extract:
      "小笠原諸島は、東京都の南方約一千キロメートルの太平洋上にある島々である。父島列島、母島列島、火山列島などからなり、行政上は東京都小笠原村に属する。大陸と陸続きになったことがない海洋島で、独自の進化を遂げた動植物が多い。そのため「東洋のガラパゴス」とも呼ばれ、二〇一一年に世界自然遺産へ登録された。中心となる父島へは東京の竹芝桟橋から定期船が運航している。温暖な気候と透明度の高い海に恵まれ、ホエールウォッチングやダイビングの場所としても知られている。",
    intro:
      "小笠原諸島は、東京都の南方約一千キロメートルの太平洋上にある島々である。父島列島、母島列島、火山列島などからなり、行政上は東京都小笠原村に属する。大陸と陸続きになったことがない海洋島で、独自の進化を遂げた動植物が多い。そのため「東洋のガラパゴス」とも呼ばれ、二〇一一年に世界自然遺産へ登録された。中心となる父島へは東京の竹芝桟橋から定期船が運航している。温暖な気候と透明度の高い海に恵まれ、ホエールウォッチングやダイビングの場所としても知られている。",
    url: "https://ja.wikipedia.org/wiki/%E5%B0%8F%E7%AC%A0%E5%8E%9F%E8%AB%B8%E5%B3%B6",
  },
  {
    title: "将棋",
    extract:
      "将棋は、二人で行う日本の盤上遊戯である。縦横に区切られた将棋盤と、王将、飛車、角行、金将、銀将、桂馬、香車、歩兵の駒を用いる。相手の王将を逃げられない状態にすることを目的とし、取った相手の駒を自分の駒として再び盤上に置ける点が大きな特徴である。多くの駒は敵陣に入ると成ることができ、動きが変化する。平安時代には日本に原型が伝わったとされ、江戸時代には家元制度のもとで発展した。現代では日本将棋連盟が公式戦を主催し、棋士による複数のタイトル戦が行われている。",
    intro:
      "将棋は、二人で行う日本の盤上遊戯である。縦横に区切られた将棋盤と、王将、飛車、角行、金将、銀将、桂馬、香車、歩兵の駒を用いる。相手の王将を逃げられない状態にすることを目的とし、取った相手の駒を自分の駒として再び盤上に置ける点が大きな特徴である。多くの駒は敵陣に入ると成ることができ、動きが変化する。平安時代には日本に原型が伝わったとされ、江戸時代には家元制度のもとで発展した。現代では日本将棋連盟が公式戦を主催し、棋士による複数のタイトル戦が行われている。",
    url: "https://ja.wikipedia.org/wiki/%E5%B0%86%E6%A3%8B",
  },
  {
    title: "オーロラ",
    extract:
      "オーロラは、主に高緯度地域の夜空に見られる発光現象である。太陽から放出された電子や陽子が地球の磁場に導かれ、上空の大気に含まれる酸素や窒素の原子・分子と衝突することで光が生じる。緑色が最もよく見られるが、赤、紫、青などに見えることもある。北半球では北極光、南半球では南極光とも呼ばれる。カーテン状、帯状、弧状など多様な形を取り、短い時間で大きく姿を変える場合がある。地球以外にも磁場と大気を持つ木星や土星などで観測されている。",
    intro:
      "オーロラは、主に高緯度地域の夜空に見られる発光現象である。太陽から放出された電子や陽子が地球の磁場に導かれ、上空の大気に含まれる酸素や窒素の原子・分子と衝突することで光が生じる。緑色が最もよく見られるが、赤、紫、青などに見えることもある。北半球では北極光、南半球では南極光とも呼ばれる。カーテン状、帯状、弧状など多様な形を取り、短い時間で大きく姿を変える場合がある。地球以外にも磁場と大気を持つ木星や土星などで観測されている。",
    url: "https://ja.wikipedia.org/wiki/%E3%82%AA%E3%83%BC%E3%83%AD%E3%83%A9",
  },
  {
    title: "富士山",
    extract:
      "富士山は、静岡県と山梨県にまたがる活火山である。標高は三七七六メートルで、日本で最も高い山として知られる。山頂部を中心に美しい円錐形をなし、古くから信仰や芸術の対象になってきた。最後に大規模な噴火をしたのは江戸時代の宝永年間で、南東斜面には宝永火口が残る。夏季には複数の登山道が開かれ、多くの登山者が山頂を目指す。文学や浮世絵にも繰り返し描かれ、海外の芸術にも影響を与えた。二〇一三年には「信仰の対象と芸術の源泉」として世界文化遺産に登録された。",
    intro:
      "富士山は、静岡県と山梨県にまたがる活火山である。標高は三七七六メートルで、日本で最も高い山として知られる。山頂部を中心に美しい円錐形をなし、古くから信仰や芸術の対象になってきた。最後に大規模な噴火をしたのは江戸時代の宝永年間で、南東斜面には宝永火口が残る。夏季には複数の登山道が開かれ、多くの登山者が山頂を目指す。文学や浮世絵にも繰り返し描かれ、海外の芸術にも影響を与えた。二〇一三年には「信仰の対象と芸術の源泉」として世界文化遺産に登録された。",
    url: "https://ja.wikipedia.org/wiki/%E5%AF%8C%E5%A3%AB%E5%B1%B1",
  },
  {
    title: "カカオ",
    extract:
      "カカオは、アオイ科の常緑樹とその種子を指す。中南米の熱帯地域を原産とし、現在は西アフリカや東南アジアなどでも広く栽培されている。幹や太い枝に直接花を付け、ラグビーボールに似た果実を実らせる。果実の中には白い果肉に包まれた種子が並び、この種子を発酵、乾燥、焙煎したものがカカオ豆である。カカオ豆はチョコレートやココアの主原料となる。栽培には高温多湿の気候と十分な雨量が必要で、収穫や発酵には多くの手作業が関わっている。",
    intro:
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

const SENTENCE_DECOYS = [
  "日本各地に残る伝統行事の一つで、毎年春に行われる。",
  "十九世紀にヨーロッパで考案され、その後世界へ広まった。",
  "太平洋の深海に生息する生物で、夜間に海面近くへ移動する。",
  "複数の部品から構成され、主に計測のために用いられる装置である。",
];

const NUMBER_DECOYS = [
  "十七世紀",
  "二〇〇一年",
  "三千メートル",
  "十二回",
  "百種類",
];

const API_ENDPOINT = "https://ja.wikipedia.org/w/api.php";
const REQUEST_TIMEOUT_MS = 4200;
const MAX_CATEGORY_REQUESTS = 3;
const MAX_CATEGORY_DEPTH = 2;
const MAX_TITLES = 30;
const EXCLUDED_TITLE = /(一覧|曖昧さ回避|索引|年表|の登場人物|のメカニック|のエピソード|作品一覧|Category:|特別:|Wikipedia:|Portal:)/;

type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

type WikiPage = {
  title?: string;
  extract?: string;
  fullurl?: string;
  thumbnail?: { source?: string };
  pageprops?: { disambiguation?: string };
};

type CategoryMember = {
  title?: string;
  ns?: number;
};

export function shuffle<T>(items: T[]): T[] {
  const next = [...items];
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
}

function normalizeText(text: string, maxLength: number): string {
  const clean = text
    .replace(/\[[0-9]+\]/g, "")
    .replace(/={2,}[^=]+={2,}/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (clean.length <= maxLength) return clean;
  const clipped = clean.slice(0, maxLength);
  const lastStop = Math.max(
    clipped.lastIndexOf("。"),
    clipped.lastIndexOf("！"),
    clipped.lastIndexOf("？"),
  );
  return lastStop >= Math.floor(maxLength * 0.55)
    ? clipped.slice(0, lastStop + 1)
    : `${clean.slice(0, maxLength - 1)}…`;
}

export function isValidArticlePage(page: WikiPage): boolean {
  const title = page.title ?? "";
  const text = normalizeText(page.extract ?? "", 1600);
  const isDisambiguation = Object.prototype.hasOwnProperty.call(
    page.pageprops ?? {},
    "disambiguation",
  );
  return (
    title.length > 1 &&
    text.length >= 300 &&
    !isDisambiguation &&
    !EXCLUDED_TITLE.test(title) &&
    !/(このページは.*曖昧さ回避|={2,})/.test(page.extract ?? "") &&
    ((page.extract ?? "").match(/→/g)?.length ?? 0) < 2
  );
}

function toArticle(page: WikiPage): Article {
  const intro = normalizeText(page.extract ?? "", 1500);
  return {
    title: page.title ?? "",
    extract: normalizeText(intro, 600),
    intro,
    thumbnail: page.thumbnail?.source,
    url:
      page.fullurl ??
      `https://ja.wikipedia.org/wiki/${encodeURIComponent(page.title ?? "")}`,
  };
}

function pickKeywords(article: Article): string[] {
  const stopWords = new Set([
    "こと", "もの", "ため", "日本", "現在", "地域", "一つ", "多く", "など",
    "知られ", "呼ばれ", "行われ", "記述", "登場", "初出", "特徴", "使用",
    "利用", "場合", "中心", "一般", "世界", "可能", "成功", "開発",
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
  return [...new Set(usable)];
}

function splitSentences(text: string): string[] {
  return (text.match(/[^。！？]+[。！？]?/g) ?? [])
    .map((sentence) => sentence.trim())
    .filter((sentence) => sentence.length >= 16)
    .map((sentence) => /[。！？]$/.test(sentence) ? sentence : `${sentence}。`);
}

function shortenSentence(sentence: string, maxLength = 68): string {
  if (sentence.length <= maxLength) return sentence;
  return `${sentence.slice(0, maxLength - 1).replace(/[、。]$/, "")}…`;
}

function fourOptions(answer: string, candidates: string[]): string[] {
  const unique = [...new Set(candidates)].filter((candidate) => candidate !== answer);
  return shuffle([answer, ...unique.slice(0, 3)]);
}

function numberDetail(text: string): { answer: string; options: string[] } | null {
  const match = text.match(/[0-9０-９]{1,4}(?:年|世紀|メートル|キロメートル|人|種類|種|回|個|つ|％|%)/);
  if (!match) return null;

  const answer = match[0];
  const digitText = answer.match(/[0-9０-９]+/)?.[0];
  if (!digitText) return null;
  const normalizedDigits = digitText.replace(/[０-９]/g, (digit) =>
    String(digit.charCodeAt(0) - 0xfee0),
  );
  const value = Number(normalizedDigits);
  if (!Number.isFinite(value)) return null;
  const suffix = answer.slice(digitText.length);
  const nearby = [
    Math.max(1, value - 1),
    value + 1,
    value + (value >= 100 ? 10 : 2),
  ].map((next) => `${next}${suffix}`);

  return {
    answer,
    options: fourOptions(answer, [...nearby, ...NUMBER_DECOYS]),
  };
}

export function makeQuestions(article: Article): Question[] {
  const titlePool = shuffle(
    [...FALLBACK_ARTICLES.map((item) => item.title), ...TITLE_DECOYS].filter(
      (title) => title !== article.title,
    ),
  );
  const keywords = pickKeywords(article);
  const keyword = keywords[Math.min(2, keywords.length - 1)] || article.title;
  const wordPool = shuffle(
    WORD_DECOYS.filter((word) => !article.extract.includes(word)),
  );
  const sentences = splitSentences(article.extract);
  const sentenceDecoys = [
    ...FALLBACK_ARTICLES.map((item) => shortenSentence(splitSentences(item.extract)[0] ?? item.extract)),
    ...SENTENCE_DECOYS,
  ];
  const firstSentence = shortenSentence(sentences[0] ?? article.extract);
  const middleSentence = shortenSentence(
    sentences[Math.min(Math.max(1, Math.floor(sentences.length / 2)), sentences.length - 1)] ??
      sentences[0] ??
      article.extract,
  );
  const lastSentence = shortenSentence(sentences.at(-1) ?? article.extract);
  const articleSentenceOptions = sentences.map((sentence) => shortenSentence(sentence));
  const detail = numberDetail(article.extract);

  return [
    {
      id: "subject",
      eyebrow: "主題",
      prompt: "記事の主題として最も近いものは？",
      answer: article.title,
      options: shuffle([article.title, ...titlePool.slice(0, 3)]),
    },
    {
      id: "detail",
      eyebrow: detail ? "数字・年代" : "用語",
      prompt: detail ? "本文に登場した数字・年代はどれ？" : "本文に登場した語句はどれ？",
      answer: detail?.answer ?? keyword,
      options: detail?.options ?? fourOptions(keyword, wordPool),
    },
    {
      id: "fact",
      eyebrow: "内容",
      prompt: "本文で説明されていた内容はどれ？",
      answer: middleSentence,
      options: fourOptions(middleSentence, sentenceDecoys),
    },
    {
      id: "first",
      eyebrow: "順序",
      prompt: "本文で最初に触れられていた内容はどれ？",
      answer: firstSentence,
      options: fourOptions(firstSentence, [
        ...articleSentenceOptions.slice(1),
        ...sentenceDecoys,
      ]),
    },
    {
      id: "last",
      eyebrow: "順序",
      prompt: "本文で最も後に触れられていた内容はどれ？",
      answer: lastSentence,
      options: fourOptions(lastSentence, [
        ...articleSentenceOptions.slice(0, -1),
        ...sentenceDecoys,
      ]),
    },
  ];
}

async function fetchJson(
  params: URLSearchParams,
  fetchImpl: FetchLike,
): Promise<unknown> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetchImpl(`${API_ENDPOINT}?${params}`, {
      signal: controller.signal,
    });
    if (!response.ok) throw new Error("Wikipedia request failed");
    return await response.json();
  } finally {
    clearTimeout(timeout);
  }
}

function articleParams(): URLSearchParams {
  return new URLSearchParams({
    action: "query",
    prop: "extracts|pageimages|info|pageprops",
    exintro: "1",
    exchars: "1800",
    explaintext: "1",
    pithumbsize: "900",
    inprop: "url",
    redirects: "1",
    format: "json",
    origin: "*",
  });
}

async function fetchRandomArticle(fetchImpl: FetchLike): Promise<Article> {
  try {
    const params = articleParams();
    params.set("generator", "random");
    params.set("grnnamespace", "0");
    params.set("grnlimit", "20");
    const data = (await fetchJson(params, fetchImpl)) as {
      query?: { pages?: Record<string, WikiPage> };
    };
    const pages = Object.values(data.query?.pages ?? {});
    const valid = shuffle(pages).find(isValidArticlePage);
    if (!valid) throw new Error("No suitable random article");
    return toArticle(valid);
  } catch {
    return FALLBACK_ARTICLES[Math.floor(Math.random() * FALLBACK_ARTICLES.length)];
  }
}

async function collectGenreTitles(
  genre: GenreConfig,
  fetchImpl: FetchLike,
): Promise<string[]> {
  const queue = shuffle(genre.categories).map((category) => ({
    category,
    depth: 0,
  }));
  const visited = new Set<string>();
  const titles = new Set<string>();
  let requestCount = 0;

  while (
    queue.length > 0 &&
    requestCount < MAX_CATEGORY_REQUESTS &&
    titles.size < MAX_TITLES
  ) {
    const next = queue.shift();
    if (!next || visited.has(next.category)) continue;
    visited.add(next.category);
    requestCount += 1;

    const params = new URLSearchParams({
      action: "query",
      list: "categorymembers",
      cmtitle: `Category:${next.category}`,
      cmnamespace: "0|14",
      cmtype: "page|subcat",
      cmlimit: "50",
      format: "json",
      origin: "*",
    });

    try {
      const data = (await fetchJson(params, fetchImpl)) as {
        query?: { categorymembers?: CategoryMember[] };
      };
      const members = shuffle(data.query?.categorymembers ?? []);
      for (const member of members) {
        if (member.ns === 0 && member.title && !EXCLUDED_TITLE.test(member.title)) {
          titles.add(member.title);
        }
        if (
          member.ns === 14 &&
          member.title &&
          next.depth < MAX_CATEGORY_DEPTH &&
          queue.length < 10
        ) {
          queue.push({
            category: member.title.replace(/^Category:/, ""),
            depth: next.depth + 1,
          });
        }
      }
    } catch {
      // One failed category does not prevent the remaining bounded attempts.
    }
  }

  return shuffle([...titles]).slice(0, MAX_TITLES);
}

async function fetchArticleByTitles(
  titles: string[],
  fetchImpl: FetchLike,
): Promise<Article | null> {
  if (titles.length === 0) return null;
  const params = articleParams();
  params.set("titles", titles.slice(0, 20).join("|"));
  const data = (await fetchJson(params, fetchImpl)) as {
    query?: { pages?: Record<string, WikiPage> };
  };
  const valid = shuffle(Object.values(data.query?.pages ?? {})).find(
    isValidArticlePage,
  );
  return valid ? toArticle(valid) : null;
}

export async function fetchArticleForGenre(
  genreId: GenreId,
  fetchImpl: FetchLike = fetch,
): Promise<ArticleFetchResult> {
  const genre = GENRES.find((item) => item.id === genreId) ?? GENRES[0];
  if (genre.id === "random") {
    return {
      article: await fetchRandomArticle(fetchImpl),
      usedGenreFallback: false,
    };
  }

  try {
    const titles = await collectGenreTitles(genre, fetchImpl);
    const article = await fetchArticleByTitles(titles, fetchImpl);
    if (article) return { article, usedGenreFallback: false };
  } catch {
    // A genre miss deliberately falls through to the reliable random path.
  }

  return {
    article: await fetchRandomArticle(fetchImpl),
    usedGenreFallback: true,
  };
}

export function getGenre(genreId: GenreId): GenreConfig {
  return GENRES.find((genre) => genre.id === genreId) ?? GENRES[0];
}
