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
  searches: string[];
};

export type Article = {
  title: string;
  extract: string;
  intro: string;
  thumbnail?: string;
  url: string;
};

export type QuestionKind =
  | "year"
  | "date"
  | "number"
  | "location"
  | "occupation"
  | "role"
  | "classification"
  | "period"
  | "person";

export type Question = {
  id: string;
  kind: QuestionKind;
  prompt: string;
  options: string[];
  answer: string;
  eyebrow: string;
  optionType: string;
  sourceSentence: string;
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
  questions: Question[];
  usedGenreFallback: boolean;
};

export const GENRES: GenreConfig[] = [
  { id: "random", label: "おまかせ", categories: [], searches: [] },
  {
    id: "people",
    label: "人物",
    categories: ["人物", "日本の人物"],
    searches: ['incategory:"日本の男優"', 'incategory:"日本の女優"'],
  },
  {
    id: "history",
    label: "歴史",
    categories: ["歴史", "日本の歴史"],
    searches: ['incategory:"日本の城"', 'incategory:"戦国時代の戦い"'],
  },
  {
    id: "science",
    label: "科学・自然",
    categories: ["科学", "自然科学"],
    searches: ['incategory:"日本の物理学者"', 'incategory:"日本の化学者"'],
  },
  {
    id: "living",
    label: "生き物",
    categories: ["生物", "動物"],
    searches: ['incategory:"ネコ科"', 'incategory:"日本の哺乳類"'],
  },
  {
    id: "geography",
    label: "地理・場所",
    categories: ["地理", "日本の地理"],
    searches: ['incategory:"日本百名山"', 'incategory:"日本の湖沼"'],
  },
  {
    id: "culture",
    label: "文化・芸術",
    categories: ["文化", "芸術"],
    searches: ['incategory:"日本の映画作品"', 'incategory:"日本のアニメ映画"'],
  },
  {
    id: "sports",
    label: "スポーツ",
    categories: ["スポーツ", "球技"],
    searches: ['incategory:"日本の野球選手"', 'incategory:"日本のサッカー選手"'],
  },
];

export const QUESTION_COUNT = 3;
export const QUESTION_CANDIDATE_MIN = 5;
export const QUESTION_CANDIDATE_MAX = 8;

const FALLBACK_ARTICLES: Article[] = [
  {
    title: "東京タワー",
    extract:
      "東京タワーは、東京都港区芝公園にある電波塔である。高さは333メートルで、1958年12月23日に完工式が行われた。設計は「塔博士」と呼ばれた内藤多仲が担当した。建設には約22万人の作業員が関わり、約4000トンの鋼材が使われた。塔は航空法に基づく赤と白で塗り分けられ、地上150メートルと250メートルに展望台を備える。放送用アンテナを支える役割に加え、東京を代表する観光施設としても知られている。",
    intro:
      "東京タワーは、東京都港区芝公園にある電波塔である。高さは333メートルで、1958年12月23日に完工式が行われた。設計は「塔博士」と呼ばれた内藤多仲が担当した。建設には約22万人の作業員が関わり、約4000トンの鋼材が使われた。塔は航空法に基づく赤と白で塗り分けられ、地上150メートルと250メートルに展望台を備える。放送用アンテナを支える役割に加え、東京を代表する観光施設としても知られている。",
    url: "https://ja.wikipedia.org/wiki/%E6%9D%B1%E4%BA%AC%E3%82%BF%E3%83%AF%E3%83%BC",
  },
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

type QuestionCandidate = Question & { score: number };

type TermGroup = {
  id: string;
  kind: Extract<QuestionKind, "occupation" | "role" | "classification" | "period">;
  eyebrow: string;
  terms: string[];
  score: number;
};

type LocationGroup = {
  id: string;
  terms: string[];
  suffix: RegExp;
};

const TERM_GROUPS: TermGroup[] = [
  {
    id: "occupation",
    kind: "occupation",
    eyebrow: "職業",
    score: 108,
    terms: [
      "俳優", "女優", "声優", "歌手", "芸術家", "作曲家", "指揮者", "小説家", "作家",
      "漫画家", "画家", "彫刻家", "写真家", "映画監督", "脚本家", "政治家",
      "実業家", "科学者", "物理学者", "化学者", "生物学者", "数学者", "医師",
      "建築家", "教育者", "ジャーナリスト", "アナウンサー", "野球選手",
      "サッカー選手", "力士", "棋士",
    ],
  },
  {
    id: "role",
    kind: "role",
    eyebrow: "肩書",
    score: 102,
    terms: [
      "大統領", "首相", "内閣総理大臣", "知事", "市長", "将軍", "会長", "社長",
      "教授", "監督", "主将", "館長", "議長", "代表", "総裁", "長官",
    ],
  },
  {
    id: "period",
    kind: "period",
    eyebrow: "時代",
    score: 104,
    terms: [
      "縄文時代", "弥生時代", "古墳時代", "飛鳥時代", "奈良時代", "平安時代",
      "鎌倉時代", "室町時代", "戦国時代", "安土桃山時代", "江戸時代",
      "明治時代", "大正時代", "昭和時代", "平成時代", "令和時代",
    ],
  },
  {
    id: "facility",
    kind: "classification",
    eyebrow: "分類",
    score: 98,
    terms: [
      "寺院", "神社", "城郭", "宮殿", "博物館", "美術館", "劇場", "競技場",
      "電波塔", "展望塔", "給水塔", "灯台",
    ],
  },
  {
    id: "phenomenon",
    kind: "classification",
    eyebrow: "分類",
    score: 101,
    terms: ["発光現象", "気象現象", "天文現象", "地質現象", "自然現象", "物理現象"],
  },
  {
    id: "volcano",
    kind: "classification",
    eyebrow: "分類",
    score: 101,
    terms: ["活火山", "休火山", "死火山", "成層火山", "盾状火山", "海底火山"],
  },
  {
    id: "plant",
    kind: "classification",
    eyebrow: "分類",
    score: 99,
    terms: ["常緑樹", "落葉樹", "針葉樹", "広葉樹", "多年草", "一年草", "二年草"],
  },
  {
    id: "animal",
    kind: "classification",
    eyebrow: "分類",
    score: 99,
    terms: ["哺乳類", "鳥類", "爬虫類", "両生類", "魚類", "昆虫", "節足動物"],
  },
  {
    id: "space",
    kind: "classification",
    eyebrow: "分類",
    score: 99,
    terms: ["恒星", "惑星", "衛星", "彗星", "小惑星", "準惑星"],
  },
  {
    id: "game",
    kind: "classification",
    eyebrow: "分類",
    score: 98,
    terms: ["盤上遊戯", "ボードゲーム", "カードゲーム", "球技", "格闘技", "陸上競技"],
  },
  {
    id: "art",
    kind: "classification",
    eyebrow: "分類",
    score: 96,
    terms: ["小説", "映画", "テレビドラマ", "漫画", "アニメーション", "楽曲", "交響曲", "絵画", "彫刻"],
  },
  {
    id: "science-material",
    kind: "classification",
    eyebrow: "分類",
    score: 97,
    terms: ["元素", "化合物", "鉱物", "合金", "金属", "半導体", "有機物"],
  },
  {
    id: "element",
    kind: "classification",
    eyebrow: "物質",
    score: 94,
    terms: ["酸素", "窒素", "水素", "炭素", "ヘリウム", "ネオン", "アルゴン"],
  },
  {
    id: "color",
    kind: "classification",
    eyebrow: "色",
    score: 88,
    terms: ["赤色", "青色", "黄色", "緑色", "紫色", "白色", "黒色", "橙色"],
  },
  {
    id: "basic-color",
    kind: "classification",
    eyebrow: "色",
    score: 86,
    terms: ["赤", "青", "黄", "緑", "紫", "白", "黒", "橙"],
  },
  {
    id: "document",
    kind: "classification",
    eyebrow: "分類",
    score: 95,
    terms: ["地図", "図表", "写真", "文書", "辞書", "年表", "図鑑", "目録"],
  },
  {
    id: "flag",
    kind: "classification",
    eyebrow: "分類",
    score: 95,
    terms: ["国旗", "州旗", "市旗", "軍旗", "校旗", "船旗"],
  },
];

const LOCATION_GROUPS: LocationGroup[] = [
  {
    id: "prefecture",
    suffix: /(?:都|道|府|県)$/,
    terms: [
      "北海道", "青森県", "岩手県", "宮城県", "秋田県", "山形県", "福島県", "茨城県",
      "栃木県", "群馬県", "埼玉県", "千葉県", "東京都", "神奈川県", "新潟県",
      "富山県", "石川県", "福井県", "山梨県", "長野県", "岐阜県", "静岡県", "愛知県",
      "三重県", "滋賀県", "京都府", "大阪府", "兵庫県", "奈良県", "和歌山県",
      "鳥取県", "島根県", "岡山県", "広島県", "山口県", "徳島県", "香川県",
      "愛媛県", "高知県", "福岡県", "佐賀県", "長崎県", "熊本県", "大分県",
      "宮崎県", "鹿児島県", "沖縄県",
    ],
  },
  {
    id: "ward",
    suffix: /区$/,
    terms: [
      "千代田区", "中央区", "港区", "新宿区", "文京区", "台東区", "墨田区", "江東区",
      "品川区", "目黒区", "大田区", "世田谷区", "渋谷区", "中野区", "杉並区",
      "豊島区", "北区", "荒川区", "板橋区", "練馬区", "足立区", "葛飾区", "江戸川区",
    ],
  },
  {
    id: "city",
    suffix: /市$/,
    terms: [
      "札幌市", "仙台市", "さいたま市", "千葉市", "横浜市", "川崎市", "相模原市",
      "新潟市", "静岡市", "浜松市", "名古屋市", "京都市", "大阪市", "堺市",
      "神戸市", "岡山市", "広島市", "北九州市", "福岡市", "熊本市",
    ],
  },
  {
    id: "country",
    suffix: /(?:国|ランド|リア|ダ|ス|ン|ル|ー)$/,
    terms: [
      "アメリカ合衆国", "イギリス", "フランス", "ドイツ", "イタリア", "スペイン",
      "カナダ", "ブラジル", "メキシコ", "中国", "韓国", "インド", "タイ",
      "インドネシア", "オーストラリア", "ニュージーランド", "エジプト", "トルコ",
    ],
  },
  {
    id: "mountain",
    suffix: /(?:山|岳)$/,
    terms: ["富士山", "北岳", "奥穂高岳", "槍ヶ岳", "阿蘇山", "浅間山", "御嶽山", "大山"],
  },
  {
    id: "island",
    suffix: /(?:島|諸島|列島)$/,
    terms: ["佐渡島", "淡路島", "屋久島", "種子島", "奄美大島", "小笠原諸島", "伊豆諸島", "五島列島"],
  },
  {
    id: "river",
    suffix: /川$/,
    terms: ["信濃川", "利根川", "石狩川", "天塩川", "北上川", "阿武隈川", "木曽川", "最上川"],
  },
  {
    id: "lake",
    suffix: /湖$/,
    terms: ["琵琶湖", "霞ヶ浦", "サロマ湖", "猪苗代湖", "中海", "屈斜路湖", "宍道湖", "支笏湖"],
  },
];

const PERSON_DECOYS = [
  "伊藤博文", "福澤諭吉", "夏目漱石", "樋口一葉", "野口英世", "津田梅子",
  "渋沢栄一", "北里柴三郎", "平塚らいてう", "岡倉天心", "黒田清輝", "牧野富太郎",
  "本多光太郎", "内村鑑三", "新渡戸稲造", "高峰譲吉", "柳田國男", "南方熊楠",
];

const FOREIGN_PERSON_DECOYS = [
  "マリー・キュリー", "ルイ・パスツール", "ニコラ・テスラ", "クロード・モネ",
  "パブロ・ピカソ", "チャールズ・ダーウィン", "アイザック・ニュートン",
  "オードリー・ヘプバーン", "アントニ・ガウディ", "ヨハン・ゲーテ",
];

const API_ENDPOINT = "https://ja.wikipedia.org/w/api.php";
const REQUEST_TIMEOUT_MS = 4200;
const MAX_CATEGORY_REQUESTS = 3;
const MAX_CATEGORY_DEPTH = 2;
const MAX_TITLES = 30;
const MAX_ARTICLE_BATCHES = 1;
const MAX_SEARCH_REQUESTS = 2;
const MAX_RANDOM_ARTICLE_REQUESTS = 2;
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

export function articleFromWikiPage(page: WikiPage): Article {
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

function splitSentences(text: string): string[] {
  return (text.match(/[^。！？]+[。！？]?/g) ?? [])
    .map((sentence) => sentence.trim())
    .filter((sentence) => sentence.length >= 16)
    .map((sentence) => /[。！？]$/.test(sentence) ? sentence : `${sentence}。`);
}

function countOccurrences(text: string, value: string): number {
  if (!value) return 0;
  return text.split(value).length - 1;
}

function clozeExcerpt(sentence: string, answer: string): string {
  const index = sentence.indexOf(answer);
  const start = Math.max(0, index - 42);
  const end = Math.min(sentence.length, index + answer.length + 42);
  const excerpt = sentence.slice(start, end).replace(answer, "（　）");
  return `${start > 0 ? "…" : ""}${excerpt}${end < sentence.length ? "…" : ""}`;
}

function nearestDummies(answer: string, values: string[], displayedText: string): string[] {
  return [...new Set(values)]
    .filter((value) => value !== answer && !displayedText.includes(value))
    .sort((a, b) => Math.abs(a.length - answer.length) - Math.abs(b.length - answer.length))
    .slice(0, 3);
}

function optionsMatchType(question: Question): boolean {
  if (question.optionType === "year") {
    return question.options.every((option) => /^[0-9０-９]{3,4}年$/.test(option));
  }
  if (question.optionType === "date") {
    return question.options.every((option) =>
      /^(?:[0-9０-９]{3,4}年)?[0-9０-９]{1,2}月[0-9０-９]{1,2}日$/.test(option),
    );
  }
  if (question.optionType.startsWith("era-year:")) {
    const era = question.optionType.slice("era-year:".length);
    return question.options.every((option) =>
      new RegExp(`^${era}[0-9０-９]{1,2}年$`).test(option),
    );
  }
  if (question.optionType === "ratio") {
    return question.options.every((option) => /^[0-9０-９]{1,3}[:：][0-9０-９]{1,3}$/.test(option));
  }
  if (question.optionType.startsWith("number:")) {
    const unit = question.optionType.slice("number:".length);
    return question.options.every((option) => {
      const number = option.slice(0, -unit.length);
      return option.endsWith(unit) && /^[0-9０-９][0-9０-９,，]*(?:\.[0-9０-９]+)?$/.test(number);
    });
  }
  if (question.optionType.startsWith("term:")) {
    const group = TERM_GROUPS.find(({ id }) => `term:${id}` === question.optionType);
    return Boolean(group && question.options.every((option) => group.terms.includes(option)));
  }
  if (question.optionType.startsWith("location:")) {
    const group = LOCATION_GROUPS.find(({ id }) => `location:${id}` === question.optionType);
    return Boolean(group && question.options.every((option) => group.suffix.test(option)));
  }
  if (question.optionType === "person:japanese") {
    return question.options.every((option) => /^[一-龠々]{3,8}$/.test(option));
  }
  if (question.optionType === "person:katakana") {
    return question.options.every((option) => /^[ァ-ヴー]{2,}(?:・[ァ-ヴー]{2,})+$/.test(option));
  }
  return false;
}

export function isQualityQuestion(question: Question, displayedText: string): boolean {
  const uniqueOptions = new Set(question.options);
  const correctCount = question.options.filter((option) => option === question.answer).length;
  if (
    question.options.length !== 4 ||
    uniqueOptions.size !== 4 ||
    correctCount !== 1 ||
    !displayedText.includes(question.answer) ||
    question.prompt.includes(question.answer) ||
    !question.prompt.includes("（　）") ||
    countOccurrences(question.sourceSentence, question.answer) !== 1 ||
    !optionsMatchType(question)
  ) {
    return false;
  }

  const dummies = question.options.filter((option) => option !== question.answer);
  if (dummies.some((dummy) => displayedText.includes(dummy))) return false;

  if (!/^(?:year|date|era-year:|ratio|number:)/.test(question.optionType)) {
    const lengths = question.options.map((option) => option.length);
    const shortest = Math.min(...lengths);
    const longest = Math.max(...lengths);
    if (longest - shortest > Math.max(4, Math.ceil(shortest * 1.5))) return false;
  }

  return true;
}

function createCandidate({
  article,
  answer,
  distractors,
  kind,
  eyebrow,
  optionType,
  sentence,
  score,
}: {
  article: Article;
  answer: string;
  distractors: string[];
  kind: QuestionKind;
  eyebrow: string;
  optionType: string;
  sentence: string;
  score: number;
}): QuestionCandidate | null {
  if (
    answer.length < 1 ||
    article.title.includes(answer) ||
    countOccurrences(sentence, answer) !== 1
  ) {
    return null;
  }
  const selectedDummies = nearestDummies(answer, distractors, article.extract);
  if (selectedDummies.length !== 3) return null;

  const candidate: QuestionCandidate = {
    id: `${kind}-${answer}`,
    kind,
    eyebrow,
    prompt: `表示文「${clozeExcerpt(sentence, answer)}」の空欄に入るのは？`,
    answer,
    options: shuffle([answer, ...selectedDummies]),
    optionType,
    sourceSentence: sentence,
    score,
  };
  return isQualityQuestion(candidate, article.extract) ? candidate : null;
}

function normalizeDigits(value: string): string {
  return value
    .replace(/[０-９]/g, (digit) => String(digit.charCodeAt(0) - 0xfee0))
    .replace(/[，,]/g, "");
}

function applyDigitStyle(value: string, source: string): string {
  if (!/[０-９]/.test(source)) return value;
  return value.replace(/[0-9]/g, (digit) => String.fromCharCode(digit.charCodeAt(0) + 0xfee0));
}

function formatNumberLike(value: number, source: string): string {
  const normalized = normalizeDigits(source);
  const decimals = normalized.includes(".") ? normalized.split(".")[1].length : 0;
  let formatted = decimals > 0 ? value.toFixed(decimals) : String(Math.round(value));
  if (/[，,]/.test(source)) {
    const [integer, fraction] = formatted.split(".");
    formatted = `${Number(integer).toLocaleString("en-US")}${fraction ? `.${fraction}` : ""}`;
  }
  return applyDigitStyle(formatted, source);
}

function closeNumberDummies(numberText: string, unit: string): string[] {
  const value = Number(normalizeDigits(numberText));
  if (!Number.isFinite(value) || value < 4) return [];
  const values = [0.9, 1.1, 0.8, 1.2, 0.7, 1.3]
    .map((factor) => Math.max(1, value * factor))
    .map((next) => `${formatNumberLike(next, numberText)}${unit}`);
  return [...new Set(values)];
}

function yearDummies(answer: string): string[] {
  const numberText = answer.slice(0, -1);
  const year = Number(normalizeDigits(numberText));
  if (!Number.isFinite(year)) return [];
  return [-1, 1, -3, 3, -7, 7, -10, 10].map(
    (difference) => `${applyDigitStyle(String(year + difference), numberText)}年`,
  );
}

function eraYearDummies(answer: string): string[] {
  const match = answer.match(/^(明治|大正|昭和|平成|令和)([0-9０-９]{1,2})年$/);
  if (!match) return [];
  const value = Number(normalizeDigits(match[2]));
  if (!Number.isFinite(value)) return [];
  return [-1, 1, -3, 3, -5, 5]
    .map((difference) => value + difference)
    .filter((next) => next > 0)
    .map((next) => `${match[1]}${applyDigitStyle(String(next), match[2])}年`);
}

function ratioDummies(answer: string): string[] {
  const match = normalizeDigits(answer).match(/^(\d{1,3})[:：](\d{1,3})$/);
  if (!match) return [];
  const left = Number(match[1]);
  const right = Number(match[2]);
  const separator = answer.includes("：") ? "：" : ":";
  const variants = [
    [left + 1, right],
    [Math.max(1, left - 1), right],
    [left, right + 1],
    [left, Math.max(1, right - 1)],
    [right, left],
  ];
  return variants.map(([a, b]) =>
    applyDigitStyle(`${a}${separator}${b}`, answer),
  );
}

function dateDummies(answer: string): string[] {
  const normalized = normalizeDigits(answer);
  const fullDate = normalized.match(/^(\d{3,4})年(\d{1,2})月(\d{1,2})日$/);
  const monthDay = normalized.match(/^(\d{1,2})月(\d{1,2})日$/);
  if (!fullDate && !monthDay) return [];
  const includesYear = Boolean(fullDate);
  const year = Number(fullDate?.[1] ?? 2000);
  const month = Number(fullDate?.[2] ?? monthDay?.[1]);
  const day = Number(fullDate?.[3] ?? monthDay?.[2]);
  const base = Date.UTC(year, month - 1, day);
  return [-1, 1, -3, 3, -7, 7].map((difference) => {
    const date = new Date(base + difference * 86400000);
    const value = includesYear
      ? `${date.getUTCFullYear()}年${date.getUTCMonth() + 1}月${date.getUTCDate()}日`
      : `${date.getUTCMonth() + 1}月${date.getUTCDate()}日`;
    return applyDigitStyle(value, answer);
  });
}

function matchingSentence(sentences: string[], answer: string): { sentence: string; index: number } | null {
  const index = sentences.findIndex((sentence) => countOccurrences(sentence, answer) === 1);
  return index >= 0 ? { sentence: sentences[index], index } : null;
}

function numericCandidates(article: Article, sentences: string[]): QuestionCandidate[] {
  const candidates: QuestionCandidate[] = [];
  const seen = new Set<string>();
  const add = (
    answer: string,
    distractors: string[],
    kind: Extract<QuestionKind, "year" | "date" | "number">,
    eyebrow: string,
    optionType: string,
    baseScore: number,
  ) => {
    const key = `${optionType}:${answer}`;
    if (seen.has(key)) return;
    seen.add(key);
    const source = matchingSentence(sentences, answer);
    if (!source) return;
    const candidate = createCandidate({
      article,
      answer,
      distractors,
      kind,
      eyebrow,
      optionType,
      sentence: source.sentence,
      score: baseScore + (source.index < 2 ? 8 : 0),
    });
    if (candidate) candidates.push(candidate);
  };

  for (const match of article.extract.matchAll(/[0-9０-９]{3,4}年[0-9０-９]{1,2}月[0-9０-９]{1,2}日/g)) {
    add(match[0], dateDummies(match[0]), "date", "年月日", "date", 116);
  }
  for (const match of article.extract.matchAll(/(?<![0-9０-９年])[0-9０-９]{1,2}月[0-9０-９]{1,2}日/g)) {
    add(match[0], dateDummies(match[0]), "date", "月日", "date", 112);
  }
  for (const match of article.extract.matchAll(/[0-9０-９]{3,4}年/g)) {
    add(match[0], yearDummies(match[0]), "year", "年代", "year", 113);
  }
  for (const match of article.extract.matchAll(/(?:明治|大正|昭和|平成|令和)[0-9０-９]{1,2}年/g)) {
    const era = match[0].match(/^(明治|大正|昭和|平成|令和)/)?.[0];
    if (era) add(match[0], eraYearDummies(match[0]), "year", "元号", `era-year:${era}`, 109);
  }
  for (const match of article.extract.matchAll(/[0-9０-９]{1,3}[:：][0-9０-９]{1,3}/g)) {
    add(match[0], ratioDummies(match[0]), "number", "比率", "ratio", 102);
  }

  const numberPattern = /([0-9０-９][0-9０-９,，]*(?:\.[0-9０-９]+)?)(平方キロメートル|キロメートル|センチメートル|ミリメートル|メートル|キログラム|ヘクタール|万人|トン|km|cm|mm|kg|％|%|時間|種類|か国|ヶ国|人|種|回|個|件|校|基|枚|階|本|匹|頭|分|秒|点)/g;
  for (const match of article.extract.matchAll(numberPattern)) {
    const numberText = match[1];
    const unit = match[2];
    const answer = match[0];
    const isPeople = unit.includes("人");
    const isMeasurement = /メートル|km|cm|mm|kg|トン|ヘクタール/.test(unit);
    add(
      answer,
      closeNumberDummies(numberText, unit),
      "number",
      isPeople ? "人数" : isMeasurement ? "高さ・距離・量" : "数量",
      `number:${unit}`,
      isPeople || isMeasurement ? 114 : 103,
    );
  }
  return candidates;
}

function hasStandaloneOccurrence(text: string, answer: string, knownTerms: string[]): boolean {
  let remaining = text;
  for (const term of knownTerms
    .filter((candidate) => candidate.length > answer.length && candidate.includes(answer))
    .sort((a, b) => b.length - a.length)) {
    remaining = remaining.split(term).join("");
  }
  return remaining.includes(answer);
}

function termCandidates(article: Article, sentences: string[]): QuestionCandidate[] {
  const candidates: QuestionCandidate[] = [];
  const knownTerms = TERM_GROUPS.flatMap(({ terms }) => terms);
  for (const group of TERM_GROUPS) {
    for (const answer of [...group.terms].sort((a, b) => b.length - a.length)) {
      if (!hasStandaloneOccurrence(article.extract, answer, knownTerms)) continue;
      const sourceIndex = sentences.findIndex(
        (sentence) =>
          countOccurrences(sentence, answer) === 1 &&
          hasStandaloneOccurrence(sentence, answer, knownTerms),
      );
      if (sourceIndex < 0) continue;
      const source = { sentence: sentences[sourceIndex], index: sourceIndex };
      const candidate = createCandidate({
        article,
        answer,
        distractors: group.terms,
        kind: group.kind,
        eyebrow: group.eyebrow,
        optionType: `term:${group.id}`,
        sentence: source.sentence,
        score: group.score + (source.index < 2 ? 10 : 0),
      });
      if (candidate) candidates.push(candidate);
    }
  }
  return candidates;
}

function locationCandidates(article: Article, sentences: string[]): QuestionCandidate[] {
  const candidates: QuestionCandidate[] = [];
  const knownTerms = LOCATION_GROUPS.flatMap(({ terms }) => terms);
  for (const group of LOCATION_GROUPS) {
    for (const answer of [...group.terms].sort((a, b) => b.length - a.length)) {
      if (!hasStandaloneOccurrence(article.extract, answer, knownTerms)) continue;
      const sourceIndex = sentences.findIndex(
        (sentence) =>
          countOccurrences(sentence, answer) === 1 &&
          hasStandaloneOccurrence(sentence, answer, knownTerms),
      );
      if (sourceIndex < 0) continue;
      const source = { sentence: sentences[sourceIndex], index: sourceIndex };
      const candidate = createCandidate({
        article,
        answer,
        distractors: group.terms,
        kind: "location",
        eyebrow: "場所",
        optionType: `location:${group.id}`,
        sentence: source.sentence,
        score: 106 + (source.index < 2 ? 10 : 0),
      });
      if (candidate) candidates.push(candidate);
    }
  }
  return candidates;
}

function personCandidates(article: Article, sentences: string[]): QuestionCandidate[] {
  const candidates: QuestionCandidate[] = [];
  const pattern = /([一-龠々]{3,8})(?=が(?:担当|設計|造営|創設|設立|発見|発明|開発|制作|執筆|作曲|監督|指揮|率い|務め))/g;
  const excluded = new Set(["研究者", "作業員", "関係者", "創設者", "設計者", "開発者"]);
  for (const match of article.extract.matchAll(pattern)) {
    const answer = match[1];
    if (excluded.has(answer)) continue;
    const source = matchingSentence(sentences, answer);
    if (!source) continue;
    const candidate = createCandidate({
      article,
      answer,
      distractors: PERSON_DECOYS,
      kind: "person",
      eyebrow: "人物",
      optionType: "person:japanese",
      sentence: source.sentence,
      score: 109 + (source.index < 2 ? 8 : 0),
    });
    if (candidate) candidates.push(candidate);
  }
  const katakanaPattern = /(?:芸術家|建築家|作曲家|画家|写真家|映画監督|科学者|物理学者|化学者|生物学者|数学者)([ァ-ヴー]{2,}(?:・[ァ-ヴー]{2,})+)(?=が|は|によって)/g;
  for (const match of article.extract.matchAll(katakanaPattern)) {
    const answer = match[1];
    const source = matchingSentence(sentences, answer);
    if (!source) continue;
    const candidate = createCandidate({
      article,
      answer,
      distractors: FOREIGN_PERSON_DECOYS,
      kind: "person",
      eyebrow: "人物",
      optionType: "person:katakana",
      sentence: source.sentence,
      score: 109 + (source.index < 2 ? 8 : 0),
    });
    if (candidate) candidates.push(candidate);
  }
  return candidates;
}

export function makeQuestionCandidates(article: Article): Question[] {
  const sentences = splitSentences(article.extract);
  const all = [
    ...numericCandidates(article, sentences),
    ...locationCandidates(article, sentences),
    ...termCandidates(article, sentences),
    ...personCandidates(article, sentences),
  ];
  const unique = new Map<string, QuestionCandidate>();
  for (const candidate of all) {
    const key = `${candidate.optionType}:${candidate.answer}`;
    const current = unique.get(key);
    if (!current || candidate.score > current.score) unique.set(key, candidate);
  }

  const typeCounts = new Map<string, number>();
  const sentenceCounts = new Map<string, number>();
  const selected: QuestionCandidate[] = [];
  for (const candidate of [...unique.values()].sort((a, b) => b.score - a.score)) {
    const typeCount = typeCounts.get(candidate.optionType) ?? 0;
    const sentenceCount = sentenceCounts.get(candidate.sourceSentence) ?? 0;
    if (typeCount >= 2 || sentenceCount >= 2) continue;
    selected.push(candidate);
    typeCounts.set(candidate.optionType, typeCount + 1);
    sentenceCounts.set(candidate.sourceSentence, sentenceCount + 1);
    if (selected.length === QUESTION_CANDIDATE_MAX) break;
  }
  return selected;
}

export function makeQuestions(article: Article): Question[] {
  const candidates = makeQuestionCandidates(article);
  if (candidates.length < QUESTION_CANDIDATE_MIN) return [];

  const selected: Question[] = [];
  for (const candidate of candidates) {
    if (
      !selected.some((question) => question.kind === candidate.kind) &&
      !selected.some((question) => question.sourceSentence === candidate.sourceSentence)
    ) {
      selected.push(candidate);
    }
    if (selected.length === QUESTION_COUNT) break;
  }
  for (const candidate of candidates) {
    if (selected.length === QUESTION_COUNT) break;
    if (
      !selected.includes(candidate) &&
      !selected.some((question) => question.sourceSentence === candidate.sourceSentence)
    ) {
      selected.push(candidate);
    }
  }
  for (const candidate of candidates) {
    if (selected.length === QUESTION_COUNT) break;
    if (!selected.includes(candidate)) selected.push(candidate);
  }

  return selected.map((question, index) => ({
    ...question,
    id: `${question.kind}-${index + 1}`,
  }));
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
      headers: { "Api-User-Agent": "5-second-wikipedia/1.0" },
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

type PreparedArticle = {
  article: Article;
  questions: Question[];
};

function preparePages(pages: WikiPage[]): PreparedArticle | null {
  for (const page of shuffle(pages).filter(isValidArticlePage)) {
    const article = articleFromWikiPage(page);
    const questions = makeQuestions(article);
    if (questions.length === QUESTION_COUNT) return { article, questions };
  }
  return null;
}

function preparedFallback(): PreparedArticle {
  for (const article of FALLBACK_ARTICLES) {
    const questions = makeQuestions(article);
    if (questions.length === QUESTION_COUNT) return { article, questions };
  }
  throw new Error("No fallback article meets the question quality threshold");
}

async function fetchRandomArticle(fetchImpl: FetchLike): Promise<PreparedArticle> {
  for (let attempt = 0; attempt < MAX_RANDOM_ARTICLE_REQUESTS; attempt += 1) {
    try {
    const params = articleParams();
    params.set("generator", "random");
    params.set("grnnamespace", "0");
    params.set("grnlimit", "50");
    const data = (await fetchJson(params, fetchImpl)) as {
      query?: { pages?: Record<string, WikiPage> };
    };
      const prepared = preparePages(Object.values(data.query?.pages ?? {}));
      if (prepared) return prepared;
    } catch {
      // A failed bounded request simply moves to the next batch.
    }
  }
  return preparedFallback();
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
): Promise<PreparedArticle | null> {
  if (titles.length === 0) return null;
  const batchSize = 20;
  for (let batch = 0; batch < MAX_ARTICLE_BATCHES; batch += 1) {
    const batchTitles = titles.slice(batch * batchSize, (batch + 1) * batchSize);
    if (batchTitles.length === 0) break;
    try {
      const params = articleParams();
      params.set("titles", batchTitles.join("|"));
      const data = (await fetchJson(params, fetchImpl)) as {
        query?: { pages?: Record<string, WikiPage> };
      };
      const prepared = preparePages(Object.values(data.query?.pages ?? {}));
      if (prepared) return prepared;
    } catch {
      // Keep the retry count bounded and try the next title batch.
    }
  }
  return null;
}

async function fetchArticleBySearch(
  genre: GenreConfig,
  fetchImpl: FetchLike,
): Promise<PreparedArticle | null> {
  for (const search of genre.searches.slice(0, MAX_SEARCH_REQUESTS)) {
    try {
      const params = articleParams();
      params.set("generator", "search");
      params.set("gsrsearch", search);
      params.set("gsrnamespace", "0");
      params.set("gsrlimit", "50");
      const data = (await fetchJson(params, fetchImpl)) as {
        query?: { pages?: Record<string, WikiPage> };
      };
      const prepared = preparePages(Object.values(data.query?.pages ?? {}));
      if (prepared) return prepared;
    } catch {
      // Search is one bounded path; category traversal remains available.
    }
  }
  return null;
}

export async function fetchArticleForGenre(
  genreId: GenreId,
  fetchImpl: FetchLike = fetch,
): Promise<ArticleFetchResult> {
  const genre = GENRES.find((item) => item.id === genreId) ?? GENRES[0];
  if (genre.id === "random") {
    const prepared = await fetchRandomArticle(fetchImpl);
    return {
      ...prepared,
      usedGenreFallback: false,
    };
  }

  try {
    const searched = await fetchArticleBySearch(genre, fetchImpl);
    if (searched) return { ...searched, usedGenreFallback: false };

    const titles = await collectGenreTitles(genre, fetchImpl);
    const prepared = await fetchArticleByTitles(titles, fetchImpl);
    if (prepared) return { ...prepared, usedGenreFallback: false };
  } catch {
    // A genre miss deliberately falls through to the reliable random path.
  }

  const prepared = await fetchRandomArticle(fetchImpl);
  return {
    ...prepared,
    usedGenreFallback: true,
  };
}

export function getGenre(genreId: GenreId): GenreConfig {
  return GENRES.find((genre) => genre.id === genreId) ?? GENRES[0];
}
