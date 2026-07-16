import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Bell,
  Bookmark,
  BookOpen,
  Check,
  ChevronRight,
  ChevronLeft,
  Clock3,
  Eye,
  Flame,
  Headphones,
  Mic2,
  Pause,
  Play,
  RotateCcw,
  Search,
  SkipBack,
  Sparkles,
  Volume2,
  X,
} from "lucide-react";
import officialCaptions from "./data/official-captions.json";
import officialCatalog from "./data/official-catalog.json";
import domesticMedia from "./data/domestic-media.json";
import "./App.css";

const Z = {
  brand: "\u771f\u5b9e\u82f1\u8bed\uff0c\u7528\u5728\u771f\u5b9e\u751f\u6d3b",
  navLibrary: "\u89c6\u9891\u5e93",
  navPodcast: "\u97f3\u9891\u7ec3\u4e60",
  navLearning: "\u6211\u7684\u5b66\u4e60",
  search: "\u641c\u7d22\u573a\u666f\u3001\u4e3b\u9898\u3001\u4eba\u7269...",
  clearSearch: "\u6e05\u9664\u641c\u7d22",
  noSearchResults: "\u6ca1\u6709\u627e\u5230\u5339\u914d\u7684\u5185\u5bb9\uff0c\u8bf7\u5c1d\u8bd5\u5176\u4ed6\u5173\u952e\u8bcd\u6216\u6e05\u9664\u7b5b\u9009\u3002",
  heroTag:
    "\u771f\u5b9e\u539f\u58f0 \u00b7 \u53cc\u8bed\u5b57\u5e55 \u00b7 \u8ddf\u8bfb\u7ec3\u4e60",
  heroOne: "\u7528\u771f\u5b9e\u89c6\u9891",
  heroTwo: "\u5b66\u4f1a\u751f\u6d3b\u82f1\u8bed",
  heroCopy:
    "\u4e0d\u80cc\u751f\u786c\u8bfe\u6587\u3002\u542c\u771f\u5b9e\u4eba\u7269\u600e\u4e48\u8bf4\uff0c\u518d\u7528\u4e2d\u82f1\u5b57\u5e55\u4e00\u53e5\u4e00\u53e5\u8ddf\u8bfb\u3002",
  browse: "\u770b\u4e00\u904d\uff0c\u8bf4\u4e00\u904d",
  videos: "\u53ef\u5b66\u82f1\u6587\u89c6\u9891",
  audioLessons: "\u82f1\u6587\u64ad\u5ba2",
  bilingualContent: "\u5df2\u914d\u53cc\u8bed\u5b57\u5e55\u5185\u5bb9",
  captions: "\u5b57\u5e55\u6a21\u5f0f",
  library: "\u5185\u5bb9\u5e93",
  libraryTitle: "\u6309\u771f\u5b9e\u573a\u666f\u7ec3\u82f1\u8bed",
  catalogNote:
    "\u6bcf\u8282\u4e3a\u72ec\u7acb\u7ec3\u4e60\uff0c\u53ef\u76f4\u63a5\u64ad\u653e\u3001\u5207\u6362\u5b57\u5e55\u548c\u67e5\u8bcd\u3002\u5b98\u65b9\u6765\u6e90\u6761\u76ee\u4fdd\u7559\u539f\u59cb\u9875\u4e0e\u64ad\u653e\u65b9\u5f0f\uff0c\u5b57\u5e55\u72b6\u6001\u4f1a\u5355\u72ec\u6807\u6ce8\u3002",
  nowLearning: "\u6b63\u5728\u5b66\u4e60",
  syncCaption: "\u540c\u6b65\u5b57\u5e55",
  tapCaption: "\u70b9\u51fb\u53e5\u5b50\u8df3\u8f6c\u64ad\u653e",
  captionReady:
    "\u4e2d\u82f1\u6587\u540c\u6b65\u5b57\u5e55\u5df2\u52a0\u8f7d\uff0c\u70b9\u51fb\u4efb\u4e00\u53e5\u5373\u53ef\u5b9a\u4f4d\u64ad\u653e\u3002",
  captionPending:
    "\u6b64\u771f\u4eba\u7247\u6bb5\u6b63\u5728\u8fdb\u884c\u539f\u58f0\u8f6c\u5f55\u4e0e\u4e2d\u6587\u5b57\u5e55\u751f\u6210\u3002",
  audioCaptionPending:
    "\u8fd9\u6bb5\u672c\u5730\u97f3\u9891\u7ec3\u4e60\u7684\u9010\u53e5\u5b57\u5e55\u6b63\u5728\u6821\u5bf9\u4e2d\u3002",
  officialCaptionPending:
    "\u672c\u8282\u4f7f\u7528\u5b98\u65b9\u6765\u6e90\uff0c\u5b57\u5e55\u4e0e\u4e2d\u6587\u7ffb\u8bd1\u5c1a\u672a\u5bfc\u5165\u3002",
  translationPending: "\u4e2d\u6587\u7ffb\u8bd1\u5f85\u5bfc\u5165",
  save: "\u6536\u85cf\u672c\u8282",
  saved: "\u5df2\u6536\u85cf",
  read: "\u6717\u8bfb\u672c\u8282",
  practice: "\u5f00\u53e3\u7ec3\u4e60",
  practiceTitle:
    "\u64ad\u653e\u4e00\u53e5\uff0c\u6682\u505c\uff0c\u6a21\u4eff\u539f\u58f0\u7684\u8bed\u901f\u548c\u8bed\u8c03\u3002",
  practiceCopy:
    "\u70b9\u51fb\u53f3\u4fa7\u5b57\u5e55\u7684\u5c0f\u55c7\u53ed\u53ef\u5355\u53e5\u6717\u8bfb\uff1b\u70b9\u51fb\u4efb\u610f\u82f1\u6587\u5355\u8bcd\u67e5\u770b\u91ca\u4e49\u4e0e\u53d1\u97f3\u3002",
  playSegment: "\u64ad\u653e\u5f53\u524d\u7247\u6bb5",
  reset: "\u56de\u5230\u7247\u6bb5\u5f00\u5934",
  source: "\u5185\u5bb9\u6765\u6e90\u4e0e\u72b6\u6001",
  sourceTitle:
    "\u5168\u90e8\u53ef\u64ad\u653e\u89c6\u9891\u6765\u81ea\u5df2\u5bfc\u5165\u7684\u771f\u4eba\u82f1\u8bed\u539f\u7247",
  sourceCopy:
    "\u89c6\u9891\u4f7f\u7528\u516c\u5171\u9886\u57df\u539f\u7247\uff0c\u5df2\u8f6c\u7801\u4e3a H.264/AAC MP4\uff0c\u9002\u5408\u56fd\u5185\u6d4f\u89c8\u5668\u548c CDN \u5206\u53d1\u3002\u672c\u5730\u97f3\u9891\u7ec3\u4e60\u5355\u72ec\u6807\u6ce8\uff0c\u4e0d\u4f1a\u5192\u5145\u4e3a\u89c6\u9891\u8bfe\u7a0b\u6216\u6388\u6743\u64ad\u5ba2\u3002",
  all: "\u5168\u90e8",
  daily: "\u65e5\u5e38\u751f\u6d3b",
  conversation: "\u65e5\u5e38\u5bf9\u8bdd",
  work: "\u5de5\u4f5c\u804c\u573a",
  travel: "\u65c5\u884c",
  food: "\u7f8e\u98df",
  campus: "\u6821\u56ed",
  business: "\u5546\u52a1\u82f1\u8bed",
  fitness: "\u5065\u8eab",
  technology: "\u79d1\u6280",
  audio: "\u97f3\u9891\u7ec3\u4e60",
  slowEnglish: "VOA\u6162\u901f\u82f1\u8bed",
  realVideo: "\u82f1\u6587\u89c6\u9891",
  realAudio: "\u82f1\u6587\u64ad\u5ba2",
  officialPodcast: "VOA\u5b98\u65b9\u64ad\u5ba2",
  officialAudio: "VOA\u8bfe\u7a0b\u97f3\u9891",
  bbcPodcast: "BBC Learning English \u5b98\u65b9\u64ad\u5ba2",
  officialSource: "\u5b98\u65b9\u6765\u6e90",
  openOfficial: "\u5728\u5b98\u65b9\u9875\u9762\u64ad\u653e",
  viewOfficial: "\u67e5\u770b\u5b98\u65b9\u6765\u6e90",
  officialStreamCopy:
    "\u672c\u8282\u4f7f\u7528 VOA Learning English \u5b98\u65b9\u9875\u9762\u58f0\u660e\u7684\u5a92\u4f53\u6d41\uff0c\u97f3\u89c6\u9891\u4e0d\u7531\u672c\u7ad9\u5b58\u50a8\u6216\u5206\u53d1\u3002",
  officialFeedCopy:
    "\u672c\u8282\u4f7f\u7528 VOA Learning English \u5b98\u65b9 RSS \u64ad\u5ba2\u6d41\uff0c\u97f3\u9891\u7531\u539f\u5e73\u53f0\u63d0\u4f9b\u3002",
  bbcPodcastCopy:
    "\u672c\u8282\u4f7f\u7528 BBC Learning English \u5b98\u65b9\u9875\u9762\u63d0\u4f9b\u7684\u72ec\u7acb MP3 \u97f3\u9891\uff0c\u76f4\u63a5\u4ece BBC \u7684\u5b98\u65b9\u57df\u540d\u52a0\u8f7d\uff0c\u4e0d\u662f\u4ece\u89c6\u9891\u62bd\u53d6\u7684\u58f0\u8f68\u3002",
  subtitleGenerating: "\u5b57\u5e55\u751f\u6210\u4e2d",
  bilingual: "\u53cc\u8bed\u5b57\u5e55",
  wordLookup: "\u5355\u8bcd\u67e5\u8be2",
  addWord: "\u52a0\u5165\u751f\u8bcd\u672c",
  wordAdded: "\u5df2\u52a0\u5165\u751f\u8bcd\u672c",
  wordHint:
    "\u5148\u542c\u539f\u89c6\u9891\uff0c\u518d\u8ddf\u8bfb\u8fd9\u4e2a\u8bcd\u5728\u53e5\u5b50\u91cc\u7684\u91cd\u97f3\u3002",
  wordLookupLoading: "\u6b63\u5728\u67e5\u8be2\u4e2d\u6587\u91ca\u4e49...",
  wordLookupFailed:
    "\u6682\u65f6\u65e0\u6cd5\u67e5\u8be2\u7ffb\u8bd1\uff0c\u8bf7\u68c0\u67e5\u7f51\u7edc\u540e\u91cd\u8bd5\u3002",
  retryLookup: "\u91cd\u65b0\u67e5\u8be2",
  savedLessons: "\u5df2\u6536\u85cf\u8bfe\u7a0b",
  savedWords: "\u751f\u8bcd\u672c",
  continueLearning: "\u7ee7\u7eed\u5b66\u4e60",
  noSavedLessons:
    "\u8fd8\u6ca1\u6709\u6536\u85cf\u7684\u8bfe\u7a0b\uff0c\u53ef\u4ee5\u5728\u5b57\u5e55\u533a\u6536\u85cf\u5e38\u5b66\u7684\u5185\u5bb9\u3002",
  noSavedWords:
    "\u70b9\u51fb\u5b57\u5e55\u4e2d\u7684\u82f1\u6587\u5355\u8bcd\u5373\u53ef\u52a0\u5165\u751f\u8bcd\u672c\u3002",
  previousPage: "\u4e0a\u4e00\u9875",
  nextPage: "\u4e0b\u4e00\u9875",
  resetFilters: "\u91cd\u7f6e\u7b5b\u9009",
  mediaUnavailable:
    "\u97f3\u89c6\u9891\u6682\u65f6\u65e0\u6cd5\u52a0\u8f7d\u3002\u8bf7\u91cd\u8bd5\uff0c\u6216\u5728\u5b98\u65b9\u9875\u9762\u64ad\u653e\u3002",
  backToLibrary: "\u8fd4\u56de\u5185\u5bb9\u5e93",
  pageStatus: (page, total, count) =>
    `${count} \u8282 \u00b7 \u7b2c ${page} / ${total} \u9875`,
};

const _LOCAL_VIDEO_SOURCES = [
  [
    "erica",
    "\u827e\u4e3d\u5361\u7684\u771f\u5b9e\u6545\u4e8b",
    "A Weekly Conversation: On the Line with Erica",
    "Daily",
    "\u4eba\u751f\u6545\u4e8b",
    "Erica \u4e0e\u4e3b\u6301\u4eba",
    "/media/erica-real-conversation.mp4",
    170.88,
    "real-conversation",
    "B1",
  ],
  [
    "michele",
    "\u7c73\u6b47\u5c14\u7684\u65e5\u5e38\u4ea4\u6d41",
    "On the Line with Michele",
    "Daily",
    "\u751f\u6d3b\u5206\u4eab",
    "Michele \u4e0e\u4e3b\u6301\u4eba",
    "/media/library/michele.mp4",
    147.68,
    "coffee",
    "A2",
  ],
  [
    "samir-neal",
    "\u8428\u7c73\u5c14\u4e0e\u5c3c\u5c14\u7684\u5bf9\u8bdd",
    "On the Line with Samir and Neal",
    "Conversation",
    "\u670b\u53cb\u4ea4\u6d41",
    "Samir, Neal \u4e0e\u4e3b\u6301\u4eba",
    "/media/library/samir-neal.mp4",
    175.22,
    "street",
    "B1",
  ],
  [
    "tammy",
    "\u5854\u7c73\u7684\u751f\u6d3b\u5206\u4eab",
    "On the Line with Tammy",
    "Daily",
    "\u751f\u6d3b\u5206\u4eab",
    "Tammy \u4e0e\u4e3b\u6301\u4eba",
    "/media/library/tammy.mp4",
    189.95,
    "skyline",
    "A2",
  ],
  [
    "mike-store",
    "\u8fc8\u514b\u7684\u5546\u5e97\u65e5\u5e38",
    "Mike at W. S. Jenks and Son",
    "Daily",
    "\u5546\u5e97\u4e0e\u5de5\u4f5c",
    "Mike \u4e0e\u4e3b\u6301\u4eba",
    "/media/library/mike-store.mp4",
    147.76,
    "work",
    "B1",
  ],
  [
    "jocelyn",
    "\u4e54\u65af\u6797\u7684\u771f\u5b9e\u5bf9\u8bdd",
    "On the Line with Jocelyn",
    "Conversation",
    "\u4eba\u7269\u4ea4\u6d41",
    "Jocelyn \u4e0e\u4e3b\u6301\u4eba",
    "/media/library/jocelyn.mp4",
    149.02,
    "pod-blue",
    "B1",
  ],
  [
    "susie",
    "\u6765\u81ea\u5fb7\u5dde\u7684\u82cf\u897f",
    "Susie from Texas",
    "Daily",
    "\u4eba\u7269\u8bbf\u8c08",
    "Susie \u4e0e\u4e3b\u6301\u4eba",
    "/media/library/susie.mp4",
    135.6,
    "fitness",
    "A2",
  ],
  [
    "louis",
    "\u8def\u6613\u65af\u8c08\u5de5\u4f5c\u4e0e\u793e\u533a",
    "On the Line with Louis",
    "Work",
    "\u5de5\u4f5c\u4ea4\u6d41",
    "Louis \u4e0e\u4e3b\u6301\u4eba",
    "/media/library/louis.mp4",
    161.16,
    "airport",
    "B2",
  ],
  [
    "eldraen",
    "\u57c3\u5c14\u5fb7\u96f7\u6069\u7684\u771f\u5b9e\u5bf9\u8bdd",
    "On the Line with Eldraen",
    "Conversation",
    "\u4eba\u7269\u6545\u4e8b",
    "Eldraen \u4e0e\u4e3b\u6301\u4eba",
    "/media/library/eldraen.mp4",
    141.58,
    "pod-red",
    "B1",
  ],
  [
    "moscow-post-vlog",
    "\u83ab\u65af\u79d1\u90ae\u5c40\u65e5\u5e38 Vlog",
    "Post Office Day in Moscow Vlog",
    "Vlog",
    "\u90ae\u5c40\u529e\u4e8b\u4e0e\u57ce\u5e02\u65e5\u5e38",
    "Easy Jokes",
    "/media/library/moscow-post-vlog-480p.mp4",
    578.35,
    "street",
    "B1",
    "Easy Jokes / Wikimedia Commons",
    "CC BY 3.0",
    "https://commons.wikimedia.org/wiki/File:How_I_sent_the_letter_at_Post_Office_in_Moscow_VLOG_-EJDay_101.webm",
  ],
  [
    "wikiindaba-vlog",
    "\u4e54\u5e03\u5185\u65af\u5821\u4f1a\u8bae\u73b0\u573a Vlog",
    "WikiIndaba 2024 Conference Vlog",
    "Vlog",
    "\u6d3b\u52a8\u73b0\u573a\u4e0e\u804c\u573a\u4ea4\u6d41",
    "Habib Mhenni",
    "/media/library/wikiindaba-vlog.mp4",
    705.42,
    "work",
    "B2",
    "Habib Mhenni / Wikimedia Commons",
    "CC BY-SA 4.0",
    "https://commons.wikimedia.org/wiki/File:Vlog_WikiIndaba_2024,_by_Habib_Mhenni.webm",
  ],
].map(
  ([
    id,
    title,
    titleEn,
    category,
    theme,
    person,
    file,
    duration,
    gradient,
    level,
    attribution,
    license,
    sourcePage,
  ]) => ({
    id,
    title,
    titleEn,
    category,
    theme,
    person,
    file,
    duration,
    gradient,
    level,
    attribution,
    license,
    sourcePage,
    cover: `/media/covers/${id}.jpg`,
  }),
);

const LEVEL_TWO_VIDEO_CATEGORIES = {
  "voa-audio-01": "Work",
  "voa-audio-02": "Work",
  "voa-audio-03": "Conversation",
  "voa-audio-04": "Daily",
  "voa-audio-05": "Travel",
  "voa-audio-06": "Daily",
  "voa-audio-07": "Travel",
  "voa-audio-08": "Food",
  "voa-audio-09": "Daily",
  "voa-audio-10": "Travel",
  "voa-audio-14": "Conversation",
  "voa-audio-20": "Work",
};
const withDomesticMedia = (source) => {
  const override = domesticMedia[source.id];
  if (!override) return source;
  return {
    ...source,
    file: override.file || source.file,
    cover: override.cover || source.cover,
  };
};
const LEVEL_TWO_VIDEO_SOURCES = (officialCatalog.audioLessons || []).map(
  (source) => ({
    ...source,
    category: LEVEL_TWO_VIDEO_CATEGORIES[source.id] || "Daily",
    theme: "VOA Lets Learn English - Level 2",
    delivery: "official-stream",
  }),
);
const SOURCES = [
  ...officialCatalog.videos,
  ...LEVEL_TWO_VIDEO_SOURCES,
].map(withDomesticMedia);
const OFFICIAL_AUDIO_SOURCES = officialCatalog.podcasts.map((source) => ({
  ...withDomesticMedia(source),
  category: source.category || "Daily",
}));
// Do not repeat a video's soundtrack in the podcast area. Each card below is
// an independent, official audio programme with its own transcript.
const AUDIO_SOURCES = OFFICIAL_AUDIO_SOURCES;

const categoryLabel = {
  All: Z.all,
  Daily: Z.daily,
  Conversation: Z.conversation,
  Vlog: "Vlog",
  Work: Z.work,
  Travel: Z.travel,
  Food: Z.food,
  Campus: Z.campus,
  Business: Z.business,
  Fitness: Z.fitness,
  Technology: Z.technology,
  Audio: Z.audio,
  SlowEnglish: Z.slowEnglish,
};
const categoryOrder = [
  "Daily",
  "Conversation",
  "Vlog",
  "Work",
  "Travel",
  "Food",
  "Campus",
  "Business",
  "Fitness",
  "Technology",
  "Audio",
  "SlowEnglish",
];
// Local clips remain archived until their speech transcripts receive a human review.
// Every published item uses the timed bilingual caption index.
const knownCaptions = officialCaptions;
const formatTime = (value) =>
  `${Math.floor(Math.max(0, value) / 60)}:${Math.floor(Math.max(0, value) % 60)
    .toString()
    .padStart(2, "0")}`;
const STORAGE_KEY = "english-pulse-learning-v1";
const wordLookupCache = new Map();
const hasChinese = (value) => /[\u4E00-\u9FFF]/.test(value || "");

async function translateDirectly(word, signal) {
  const url =
    "https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=zh-CN&dt=t&q=" +
    encodeURIComponent(word);
  const response = await fetch(url, { signal });
  if (!response.ok)
    throw new Error("Development translation request failed: " + response.status);
  const result = await response.json();
  return result[0]
    ?.map((part) => part[0])
    .join("")
    .trim();
}

async function fetchWordDetails(word, signal) {
  let translated;
  if (import.meta.env.MODE === "pages") {
    translated = await translateDirectly(word, signal);
  } else {
    try {
      const response = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: word }),
        signal,
      });
      if (!response.ok) throw new Error("Domestic translation request failed.");
      translated = (await response.json()).translation?.trim();
    } catch (error) {
      if (!import.meta.env.DEV) throw error;
      translated = await translateDirectly(word, signal);
    }
  }
  if (!translated) throw new Error("Translation response was empty.");
  return {
    ipa: "/" + word + "/",
    meaning: hasChinese(translated)
      ? translated
      : "\u4e13\u6709\u540d\u8bcd\uff1a" + translated,
  };
}

function loadLearningData() {
  if (typeof window === "undefined")
    return { savedLessonIds: [], positions: {}, words: {} };
  try {
    const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY));
    return {
      savedLessonIds: Array.isArray(stored?.savedLessonIds)
        ? stored.savedLessonIds
        : [],
      positions:
        stored?.positions && typeof stored.positions === "object"
          ? stored.positions
          : {},
      words:
        stored?.words && typeof stored.words === "object" ? stored.words : {},
    };
  } catch {
    return { savedLessonIds: [], positions: {}, words: {} };
  }
}

function buildLessons(kind, sources) {
  return sources.map((source) => {
    const subtitles = knownCaptions[source.captionSourceId || source.id] || [];
    return {
      id: `${kind}-${source.id}`,
      kind,
      source,
      start: 0,
      end: source.duration,
      duration: source.duration,
      subtitles,
      searchText: subtitles
        .map((caption) => (caption.en || "") + " " + (caption.zh || ""))
        .join(" ")
        .toLowerCase(),
      status: subtitles.length
        ? "ready"
        : source.captionStatus === "official-source"
          ? "official"
          : "generating",
    };
  });
}

const VIDEO_LESSONS = buildLessons("video", SOURCES).filter(
  (lesson) => lesson.subtitles.length >= 10,
);
const AUDIO_LESSONS = buildLessons("audio", AUDIO_SOURCES).filter(
  (lesson) => lesson.subtitles.length >= 10,
);
const ALL_LESSONS = [...VIDEO_LESSONS, ...AUDIO_LESSONS];
const LIBRARY_PAGE_SIZE = 9;

function App() {
  const [learningData, setLearningData] = useState(loadLearningData);
  const [mode, setMode] = useState("video");
  const [category, setCategory] = useState("All");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [view, setView] = useState("library");
  const [lesson, setLesson] = useState(VIDEO_LESSONS[0]);
  const [captionMode, setCaptionMode] = useState("both");
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(VIDEO_LESSONS[0].start);
  const [speed, setSpeed] = useState(1);
  const [mediaError, setMediaError] = useState(false);
  const [learningOpen, setLearningOpen] = useState(false);
  const [word, setWord] = useState(null);
  const mediaRef = useRef(null);
  const resumeRef = useRef(VIDEO_LESSONS[0].start);
  const transcriptRef = useRef(null);
  const lineRefs = useRef([]);

  const lessons = mode === "video" ? VIDEO_LESSONS : AUDIO_LESSONS;
  const categories = useMemo(
    () => [
      "All",
      ...categoryOrder.filter((key) =>
        lessons.some((item) => item.source.category === key),
      ),
    ],
    [lessons],
  );
  const selectedCaption = useMemo(() => {
    if (!lesson.subtitles.length) return -1;
    const active = lesson.subtitles.findIndex(
      (item) => currentTime >= item.start && currentTime < item.end,
    );
    if (active >= 0) return active;
    return lesson.subtitles.reduce(
      (latest, item, index) => (currentTime >= item.start ? index : latest),
      0,
    );
  }, [currentTime, lesson.subtitles]);
  const visible = useMemo(
    () =>
      lessons.filter((item) => {
        const matchCategory =
          category === "All" || item.source.category === category;
        const normalizedQuery = query.trim().toLowerCase();
        const haystack =
          [
            item.source.title,
            item.source.titleEn,
            item.source.theme,
            item.source.person,
            item.source.attribution || "",
            item.source.category,
            categoryLabel[item.source.category] || "",
            item.source.level || "",
            item.searchText,
          ]
            .join(" ")
            .toLowerCase();
        return (
          matchCategory &&
          (!normalizedQuery || haystack.includes(normalizedQuery))
        );
      }),
    [category, lessons, query],
  );
  const savedLessons = useMemo(
    () =>
      ALL_LESSONS.filter((item) =>
        learningData.savedLessonIds.includes(item.id),
      ),
    [learningData.savedLessonIds],
  );
  const totalPages = Math.max(1, Math.ceil(visible.length / LIBRARY_PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageItems = visible.slice(
    (currentPage - 1) * LIBRARY_PAGE_SIZE,
    currentPage * LIBRARY_PAGE_SIZE,
  );
  const savedWords = useMemo(
    () => Object.entries(learningData.words),
    [learningData.words],
  );
  const isSaved = learningData.savedLessonIds.includes(lesson.id);
  const sourceCopy =
    lesson.source.delivery === "official-stream"
      ? Z.officialStreamCopy
      : lesson.source.delivery === "official-feed"
        ? Z.officialFeedCopy
        : lesson.source.delivery === "bbc-podcast"
          ? Z.bbcPodcastCopy
        : Z.sourceCopy;

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(learningData));
  }, [learningData]);

  useEffect(() => {
    setPage(1);
  }, [mode, category, query]);

  useEffect(() => {
    const panel = transcriptRef.current;
    const line = lineRefs.current[selectedCaption];
    if (!panel || !line || selectedCaption < 0) return;
    const panelRect = panel.getBoundingClientRect();
    const lineRect = line.getBoundingClientRect();
    const lineTop = lineRect.top - panelRect.top + panel.scrollTop;
    const target = Math.max(0, lineTop - panel.clientHeight * 0.38);
    if (Math.abs(panel.scrollTop - target) > 2) {
      panel.scrollTo({
        top: target,
        behavior: selectedCaption === 0 ? "auto" : "smooth",
      });
    }
  }, [lesson.id, selectedCaption]);

  const choose = (
    next,
    { scrollToPlayer = true, openPlayer = true } = {},
  ) => {
    if (mode !== next.kind) {
      setMode(next.kind);
      setCategory("All");
      setQuery("");
      setPage(1);
    }
    const storedTime = learningData.positions[next.id];
    const nextTime = Number.isFinite(storedTime)
      ? storedTime >= next.end - 1
        ? next.start
        : Math.max(next.start, Math.min(next.end, storedTime))
      : next.start;
    resumeRef.current = nextTime;
    setLesson(next);
    setCurrentTime(nextTime);
    setPlaying(false);
    setMediaError(false);
    if (openPlayer) setView("player");
    lineRefs.current = [];
    transcriptRef.current?.scrollTo({ top: 0, behavior: "auto" });
    window.setTimeout(() => {
      if (!openPlayer || !mediaRef.current) return;
      mediaRef.current.currentTime = nextTime;
      mediaRef.current.pause();
      mediaRef.current.playbackRate = speed;
    }, 0);
    if (scrollToPlayer) {
      window.setTimeout(() => {
        window.scrollTo({ top: 0, behavior: "auto" });
      }, 0);
    }
  };

  const changeMode = (next) => {
    const nextLesson = next === "video" ? VIDEO_LESSONS[0] : AUDIO_LESSONS[0];
    setMode(next);
    setCategory("All");
    setQuery("");
    setPage(1);
    setView("library");
    choose(nextLesson, { scrollToPlayer: false, openPlayer: false });
  };
  const changeSearch = (value) => {
    setQuery(value);
    setPage(1);
    if (view !== "library") {
      mediaRef.current?.pause();
      setPlaying(false);
      setView("library");
      window.setTimeout(() => {
        document
          .getElementById("library")
          ?.scrollIntoView({ behavior: "auto", block: "start" });
      }, 0);
    }
  };
  const resetFilters = () => {
    setCategory("All");
    setQuery("");
    setPage(1);
  };
  const changePage = (nextPage) => {
    setPage(nextPage);
    document
      .getElementById("library")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const returnToLibrary = () => {
    mediaRef.current?.pause();
    setPlaying(false);
    setView("library");
    window.setTimeout(() => {
      const library = document.getElementById("library");
      if (!library) return;
      window.scrollTo({
        top: Math.max(0, library.offsetTop - 16),
        behavior: "auto",
      });
    }, 0);
  };
  const seek = (time) => {
    const target = Math.max(lesson.start, Math.min(lesson.end, time));
    resumeRef.current = target;
    setCurrentTime(target);
    if (mediaRef.current) mediaRef.current.currentTime = target;
  };
  const togglePlay = () => {
    const media = mediaRef.current;
    if (!media) return;
    if (playing) {
      media.pause();
      setPlaying(false);
    } else {
      media
        .play()
        .then(() => setPlaying(true))
        .catch(() => setPlaying(false));
    }
  };
  const changeSpeed = () => {
    const next = speed === 2 ? 0.5 : Number((speed + 0.25).toFixed(2));
    setSpeed(next);
    if (mediaRef.current) mediaRef.current.playbackRate = next;
  };
  const pronounce = (text) => {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";
    utterance.rate = 0.82;
    window.speechSynthesis.speak(utterance);
  };
  const onProgress = (event) => {
    const time = event.currentTarget.currentTime;
    const position = Math.min(lesson.end, time);
    resumeRef.current = position;
    setLearningData((data) =>
      Math.abs((data.positions[lesson.id] ?? 0) - position) < 0.8
        ? data
        : { ...data, positions: { ...data.positions, [lesson.id]: position } },
    );
    if (time >= lesson.end) {
      event.currentTarget.pause();
      setPlaying(false);
      setCurrentTime(lesson.end);
    } else {
      setCurrentTime(time);
    }
  };
  const toggleSaved = () =>
    setLearningData((data) => ({
      ...data,
      savedLessonIds: data.savedLessonIds.includes(lesson.id)
        ? data.savedLessonIds.filter((id) => id !== lesson.id)
        : [...data.savedLessonIds, lesson.id],
    }));
  const saveWord = (selectedWord) =>
    setLearningData((data) => ({
      ...data,
      words: { ...data.words, [selectedWord.word]: selectedWord },
    }));

  return (
    <main>
      <header className="topbar">
        <a className="brand" href="#top">
          <span className="brand-mark">e</span>
          <span>
            English<span>Pulse</span>
          </span>
        </a>
        <nav className="main-nav">
          <a href="#library" onClick={() => changeMode("video")}>
            {Z.navLibrary}
          </a>
          <a href="#library" onClick={() => changeMode("audio")}>
            {Z.navPodcast}
          </a>
          <button
            className="nav-button"
            onClick={() => setLearningOpen((value) => !value)}
            aria-expanded={learningOpen}
          >
            <BookOpen size={15} />
            {Z.navLearning}
          </button>
        </nav>
        <div className="search" role="search">
          <Search size={18} />
          <input
            aria-label={Z.search}
            value={query}
            onChange={(event) => changeSearch(event.target.value)}
            placeholder={Z.search}
          />
          {query ? (
            <button
              aria-label={Z.clearSearch}
              className="search-clear"
              onClick={() => changeSearch("")}
              title={Z.clearSearch}
              type="button"
            >
              <X size={15} />
            </button>
          ) : null}
        </div>
        <button className="icon-button" aria-label="notifications">
          <Bell size={19} />
          <i />
        </button>
        <button className="profile">{Z.all[0]}</button>
      </header>

      {view === "library" ? (
        <>
      <section className="masthead" id="top">
        <div className="mast-copy">
          <span className="eyebrow">
            <Sparkles size={14} />
            {Z.heroTag}
          </span>
          <h1>
            {Z.heroOne}
            <br />
            <em>{Z.heroTwo}</em>
          </h1>
          <p>{Z.heroCopy}</p>
        </div>
        <div className="mast-scribble">
          {Z.browse.split("\uff0c")[0]}
          <br />
          {Z.browse.split("\uff0c")[1]}
          <span>\u2197</span>
        </div>
        <div className="mast-art">
          <div className="orb orb-one" />
          <div className="orb orb-two" />
          <div className="tape">
            REAL
            <br />
            SPEECH
          </div>
          <div className="wave-art">~ ~ ~</div>
        </div>
      </section>

      <section className="stats-bar section-width">
        <Stat value={String(VIDEO_LESSONS.length)} label={Z.videos} />
        <Stat value={String(AUDIO_LESSONS.length)} label={Z.audioLessons} />
        <Stat value={String(ALL_LESSONS.length)} label={Z.bilingualContent} />
        <Stat value="3" label={Z.captions} />
      </section>

      {learningOpen && (
        <LearningPanel
          savedLessons={savedLessons}
          savedWords={savedWords}
          positions={learningData.positions}
          onChoose={(next) => {
            setLearningOpen(false);
            choose(next);
          }}
          onSpeak={pronounce}
        />
      )}

      <section className="library-section section-width" id="library">
        <div className="library-heading">
          <div>
            <span className="eyebrow red">
              <Flame size={14} />
              {Z.library}
            </span>
            <h2>{Z.libraryTitle}</h2>
          </div>
          <div className="mode-switch">
            <button
              className={mode === "video" ? "selected" : ""}
              onClick={() => changeMode("video")}
            >
              <Play size={15} fill="currentColor" />
              {`${Z.realVideo} ${VIDEO_LESSONS.length}`}
            </button>
            <button
              className={mode === "audio" ? "selected" : ""}
              onClick={() => changeMode("audio")}
            >
              <Headphones size={15} />
              {`${Z.navPodcast} ${AUDIO_LESSONS.length}`}
            </button>
          </div>
        </div>
        <div className="filter-row">
          <div className="category-row chinese-categories">
            {categories.map((key) => (
              <button
                className={category === key ? "category active" : "category"}
                key={key}
                onClick={() => {
                  setCategory(key);
                  setPage(1);
                }}
              >
                {categoryLabel[key]}
              </button>
            ))}
          </div>
          {category !== "All" || query ? (
            <button
              className="reset-filters"
              onClick={resetFilters}
              title={Z.resetFilters}
              type="button"
            >
              <RotateCcw size={14} />
              {Z.resetFilters}
            </button>
          ) : null}
        </div>
        <p className="catalog-note">{Z.catalogNote}</p>
        {visible.length ? (
          <>
            <div className="card-grid">
              {pageItems.map((item) => (
                <LessonCard
                  item={item}
                  key={item.id}
                  onClick={() => choose(item)}
                />
              ))}
            </div>
            {totalPages > 1 ? (
              <nav className="pagination" aria-label="\u5185\u5bb9\u5206\u9875">
                <span className="pagination-status">
                  {Z.pageStatus(currentPage, totalPages, visible.length)}
                </span>
                <button
                  aria-label={Z.previousPage}
                  className="pagination-button"
                  disabled={currentPage === 1}
                  onClick={() => changePage(currentPage - 1)}
                  title={Z.previousPage}
                >
                  <ChevronLeft size={18} />
                </button>
                <button
                  aria-label={Z.nextPage}
                  className="pagination-button"
                  disabled={currentPage === totalPages}
                  onClick={() => changePage(currentPage + 1)}
                  title={Z.nextPage}
                >
                  <ChevronRight size={18} />
                </button>
              </nav>
            ) : null}
          </>
        ) : (
          <div className="empty">
            <Headphones size={25} />
            <p>
              {query.trim()
                ? Z.noSearchResults
                : "\u8be5\u5206\u7c7b\u6b63\u5728\u5f15\u5165\u6709\u6388\u6743\u7684\u5b8c\u6574\u539f\u7247\uff0c\u5e76\u5b8c\u6210\u82f1\u6587\u8f6c\u5f55\u548c\u4e2d\u6587\u5b57\u5e55\u6821\u5bf9\u3002"}
            </p>
            {category !== "All" || query ? (
              <button className="empty-reset" onClick={resetFilters}>
                <RotateCcw size={15} />
                {Z.resetFilters}
              </button>
            ) : null}
          </div>
        )}
      </section>
        </>
      ) : null}

      {view === "player" ? (
        <>
      <section className="learning-section" id="player">
        <div className="section-width">
          <div className="section-heading learn-heading">
            <div className="learn-title">
              <button
                aria-label={Z.backToLibrary}
                className="player-back"
                onClick={returnToLibrary}
                title={Z.backToLibrary}
              >
                <ArrowLeft size={18} />
              </button>
              <div>
                <span className="eyebrow coral">
                  <Headphones size={14} />
                  {Z.nowLearning}
                </span>
                <h2>{lesson.source.title}</h2>
              </div>
            </div>
            <span className="lesson-count">{`${lesson.kind === "video" ? Z.realVideo : Z.realAudio} \u00b7 ${categoryLabel[lesson.source.category]} \u00b7 ${formatTime(lesson.duration)}`}</span>
          </div>
          <div className="lesson-player">
            <div className="video-surface">
              {lesson.kind === "video" ? (
                <video
                  ref={mediaRef}
                  src={lesson.source.file}
                  playsInline
                  preload="metadata"
                  onLoadedMetadata={(event) => {
                    event.currentTarget.currentTime = resumeRef.current;
                    event.currentTarget.playbackRate = speed;
                  }}
                  onTimeUpdate={onProgress}
                  onPause={() => setPlaying(false)}
                  onPlay={() => setPlaying(true)}
                  onError={() => setMediaError(true)}
                />
              ) : (
                <AudioSurface
                  mediaRef={mediaRef}
                  lesson={lesson}
                  onProgress={onProgress}
                  speed={speed}
                  startTime={resumeRef.current}
                  onPause={() => setPlaying(false)}
                  onPlay={() => setPlaying(true)}
                  onError={() => setMediaError(true)}
                />
              )}
              <>
              <div className="progress-control">
                <input
                  aria-label="调整播放进度"
                  type="range"
                  min="0"
                  max={lesson.duration}
                  step="0.1"
                  value={Math.max(0, currentTime - lesson.start)}
                  onChange={(event) =>
                    seek(lesson.start + Number(event.target.value))
                  }
                />
              </div>
              <div className="clip-bar">
                <button onClick={() => seek(lesson.start)}>
                  <SkipBack size={15} />
                  {Z.reset}
                </button>
                <span>{`${formatTime(currentTime - lesson.start)} / ${formatTime(lesson.duration)}`}</span>
                <button onClick={() => seek(currentTime - 3)}>-3s</button>
                <button
                  aria-label={playing ? "pause" : "play"}
                  onClick={togglePlay}
                >
                  {playing ? (
                    <Pause size={15} fill="currentColor" />
                  ) : (
                    <Play size={15} fill="currentColor" />
                  )}
                </button>
                <button onClick={() => seek(currentTime + 3)}>+3s</button>
                <button onClick={changeSpeed}>{`${speed}x`}</button>
              </div>
              {mediaError ? (
                <div className="media-error" role="alert">
                  {Z.mediaUnavailable}
                  {lesson.source.sourcePage ? (
                    <a
                      href={lesson.source.sourcePage}
                      rel="noreferrer"
                      target="_blank"
                    >
                      {Z.viewOfficial}
                    </a>
                  ) : null}
                </div>
              ) : null}
              </>
            </div>
            <aside className="subtitle-panel">
              <div className="subtitle-head">
                <div>
                  <span className="small-title">{Z.syncCaption}</span>
                  <h3>{Z.tapCaption}</h3>
                </div>
                {lesson.subtitles.length ? (
                  <CaptionToggle mode={captionMode} onChange={setCaptionMode} />
                ) : null}
              </div>
              <div className="caption-status">
                <Check size={14} />
                {lesson.status === "ready"
                  ? Z.captionReady
                  : lesson.status === "official"
                    ? Z.officialCaptionPending
                    : lesson.kind === "audio"
                      ? Z.audioCaptionPending
                      : Z.captionPending}
              </div>
              <div className="transcript" ref={transcriptRef}>
                {lesson.subtitles.length ? (
                  lesson.subtitles.map((item, index) => (
                    <CaptionLine
                      key={`${item.start}-${index}`}
                      item={item}
                      index={index}
                      active={index === selectedCaption}
                      mode={captionMode}
                      start={lesson.start}
                      setRef={(node) => {
                        lineRefs.current[index] = node;
                      }}
                      onSeek={seek}
                      onWord={setWord}
                      onSpeak={pronounce}
                    />
                  ))
                ) : (
                  <div className="transcript-empty">
                    <Headphones size={26} />
                    <p>
                      {lesson.status === "official"
                        ? Z.officialCaptionPending
                        : lesson.kind === "audio"
                          ? Z.audioCaptionPending
                          : Z.captionPending}
                    </p>
                  </div>
                )}
              </div>
              <div className="transcript-footer">
                <button
                  className={isSaved ? "saved" : ""}
                  onClick={toggleSaved}
                >
                  <Bookmark
                    size={16}
                    fill={isSaved ? "currentColor" : "none"}
                  />
                  {isSaved ? Z.saved : Z.save}
                </button>
                {lesson.subtitles.length ? (
                  <button
                    onClick={() =>
                      pronounce(
                        lesson.subtitles.map((item) => item.en).join(" "),
                      )
                    }
                  >
                    <Volume2 size={16} />
                    {Z.read}
                  </button>
                ) : null}
              </div>
            </aside>
          </div>
          <section className="practice-notes">
            <div>
              <span className="eyebrow coral">
                <Mic2 size={14} />
                {Z.practice}
              </span>
              <h3>{Z.practiceTitle}</h3>
              <p>{Z.practiceCopy}</p>
            </div>
            <button onClick={togglePlay}>
              {playing ? (
                <Pause size={18} fill="currentColor" />
              ) : (
                <Play size={18} fill="currentColor" />
              )}
              {Z.playSegment}
            </button>
          </section>
        </div>
      </section>

      <section className="source-section section-width">
        <span className="eyebrow blue">
          <Clock3 size={14} />
          {Z.source}
        </span>
        <h2>{lesson.source.attribution || Z.sourceTitle}</h2>
        <p>
          {lesson.source.license
            ? `${lesson.source.license} · ${sourceCopy}`
            : sourceCopy}
        </p>
        {lesson.source.sourcePage ? (
          <a
            className="source-link"
            href={lesson.source.sourcePage}
            target="_blank"
            rel="noreferrer"
          >
            {lesson.source.delivery
              ? Z.viewOfficial
              : "\u67e5\u770b\u539f\u59cb\u6587\u4ef6\u4e0e\u8bb8\u53ef"}
          </a>
        ) : null}
      </section>
        </>
      ) : null}
      <footer>
        <a className="brand" href="#top">
          <span className="brand-mark">e</span>
          <span>
            English<span>Pulse</span>
          </span>
        </a>
        <p>{Z.brand}</p>
        <div>
          <a href="#library" onClick={() => changeMode("video")}>
            {Z.navLibrary}
          </a>
          <a href="#library" onClick={() => changeMode("audio")}>
            {Z.navPodcast}
          </a>
          <button
            className="footer-learning"
            onClick={() => setLearningOpen((value) => !value)}
          >
            {Z.navLearning}
          </button>
        </div>
      </footer>
      {word && (
        <WordCard
          word={word}
          added={Boolean(learningData.words[word])}
          onAdd={saveWord}
          onClose={() => setWord(null)}
          onSpeak={pronounce}
        />
      )}
    </main>
  );
}

function Stat({ value, label }) {
  return (
    <div>
      <strong>{value}</strong>
      <span>{label}</span>
    </div>
  );
}

function CaptionToggle({ mode, onChange }) {
  return (
    <div className="caption-toggle">
      <button
        className={mode === "en" ? "selected" : ""}
        onClick={() => onChange("en")}
      >
        EN
      </button>
      <button
        className={mode === "both" ? "selected" : ""}
        onClick={() => onChange("both")}
      >
        {"\u53cc"}
      </button>
      <button
        className={mode === "zh" ? "selected" : ""}
        onClick={() => onChange("zh")}
      >
        {"\u4e2d"}
      </button>
    </div>
  );
}

function AudioSurface({
  mediaRef,
  lesson,
  onProgress,
  speed,
  startTime,
  onPause,
  onPlay,
  onError,
}) {
  return (
    <div className="podcast-surface">
      <div className={`podcast-cover ${lesson.source.gradient}`}>
        {lesson.source.cover ? (
          <img
            alt=""
            className="podcast-cover-image"
            src={lesson.source.cover}
            onError={(event) => event.currentTarget.remove()}
          />
        ) : null}
        <Headphones size={46} />
        <span>
          {lesson.source.delivery === "bbc-podcast"
            ? Z.bbcPodcast
            : Z.realAudio}
        </span>
        <small>{lesson.source.theme}</small>
      </div>
      <audio
        key={lesson.id}
        controls
        ref={mediaRef}
        preload="auto"
        onLoadedMetadata={(event) => {
          event.currentTarget.currentTime = startTime;
          event.currentTarget.playbackRate = speed;
        }}
        onTimeUpdate={onProgress}
        onPause={onPause}
        onPlay={onPlay}
        onError={onError}
      >
        <source src={lesson.source.file} />
        {lesson.source.fallbackFile ? (
          <source src={lesson.source.fallbackFile} />
        ) : null}
      </audio>
    </div>
  );
}

function LessonCard({ item, onClick }) {
  const [coverFailed, setCoverFailed] = useState(false);
  const cover = coverFailed ? undefined : item.source.cover;

  return (
    <article className="episode-card">
      <button
        className={`cover ${item.source.gradient}${cover ? " has-cover" : ""}`}
        onClick={onClick}
      >
        {cover ? (
          <img
            alt=""
            className="cover-image"
            decoding="async"
            loading="lazy"
            src={cover}
            onError={() => setCoverFailed(true)}
          />
        ) : null}
        <span className="cover-overlay" />
        <span className="cover-tag">
          {item.kind === "video" ? Z.realVideo : Z.realAudio}
        </span>
        <span className="level">{item.source.level}</span>
        <span className="cover-play">
          {item.kind === "video" ? (
            <Play size={18} fill="currentColor" />
          ) : (
            <Headphones size={16} />
          )}
        </span>
        <span className="cover-duration">{formatTime(item.duration)}</span>
        <i className="cover-shape one" />
        <i className="cover-shape two" />
        <b className="cover-letter">{item.source.title.slice(0, 1)}</b>
      </button>
      <div className="episode-info">
        <div>
          <h3>{item.source.title}</h3>
          <p>{`${categoryLabel[item.source.category]} \u00b7 ${item.source.theme}`}</p>
          <small>{item.source.person}</small>
          {item.source.license ? (
            <small className="license-note">{`${item.source.license} · ${item.source.attribution}`}</small>
          ) : null}
        </div>
        <button
          className="save-icon"
          onClick={onClick}
          aria-label={Z.continueLearning}
        >
          <ChevronRight size={18} />
        </button>
      </div>
      <div className="episode-foot">
        <span>
          <Eye size={14} />
          {item.kind === "video" ? Z.realVideo : Z.realAudio}
        </span>
        <span>
          {item.status === "ready"
            ? Z.bilingual
            : item.status === "official"
              ? Z.translationPending
              : Z.subtitleGenerating}
        </span>
      </div>
    </article>
  );
}

function CaptionLine({
  item,
  index,
  active,
  mode,
  start,
  setRef,
  onSeek,
  onWord,
  onSpeak,
}) {
  return (
    <div
      ref={setRef}
      onClick={() => onSeek(item.start)}
      className={active ? "line active-line" : "line"}
    >
      <time>{formatTime(item.start - start)}</time>
      <div>
        <p className={mode === "zh" ? "hide-caption" : ""}>
          {item.en.split(/(\s+)/).map((part, wordIndex) =>
            /[A-Za-z]/.test(part) ? (
              <button
                className="word"
                key={wordIndex}
                onClick={(event) => {
                  event.stopPropagation();
                  onWord(part.replace(/[^A-Za-z'-]/g, "").toLowerCase());
                }}
              >
                {part}
              </button>
            ) : (
              part
            ),
          )}
        </p>
        <small className={mode === "en" ? "hide-caption" : ""}>{item.zh}</small>
      </div>
      <button
        className="line-play"
        onClick={(event) => {
          event.stopPropagation();
          onSpeak(item.en);
        }}
        aria-label={`speak line ${index + 1}`}
      >
        <Volume2 size={14} />
      </button>
    </div>
  );
}

function WordCard({ word, added, onAdd, onClose, onSpeak }) {
  const words = useMemo(() => ({
    grow: ["/gro\u028a/", "\u6210\u957f"],
    money: ["/\u02c8m\u028cni/", "\u91d1\u94b1"],
    lottery: [
      "/\u02c8l\u0251\u02d0t\u0259ri/",
      "\u5f69\u7968\uff1b\u62bd\u5956",
    ],
    vaccine: ["/v\u00e6k\u02c8si\u02d0n/", "\u75ab\u82d7"],
    community: [
      "/k\u0259\u02c8mju\u02d0n\u0259ti/",
      "\u793e\u533a\uff1b\u7fa4\u4f53",
    ],
    together: [
      "/t\u0259\u02c8ge\u00f0\u0259r/",
      "\u4e00\u8d77\uff1b\u5171\u540c",
    ],
  }), []);
  const [ipa, meaning] = words[word] || [
    `/${word}/`,
    "\u7ed3\u5408\u539f\u89c6\u9891\u8bed\u5883\u7406\u89e3",
  ];
  const [detail, setDetail] = useState({
    ipa,
    meaning,
    loading: !words[word],
    failed: false,
  });
  const [lookupNonce, setLookupNonce] = useState(0);

  useEffect(() => {
    const offline = words[word];
    if (offline) {
      setDetail({
        ipa: offline[0],
        meaning: offline[1],
        loading: false,
        failed: false,
      });
      return undefined;
    }
    const cached = wordLookupCache.get(word);
    if (cached) {
      setDetail(cached);
      return undefined;
    }
    const controller = new AbortController();
    setDetail({
      ipa: "/" + word + "/",
      meaning: Z.wordLookupLoading,
      loading: true,
      failed: false,
    });
    fetchWordDetails(word, controller.signal)
      .then((nextDetail) => {
        const resolved = { ...nextDetail, loading: false, failed: false };
        wordLookupCache.set(word, resolved);
        setDetail(resolved);
      })
      .catch((error) => {
        if (error.name === "AbortError") return;
        setDetail({
          ipa: "/" + word + "/",
          meaning: Z.wordLookupFailed,
          loading: false,
          failed: true,
        });
      });
    return () => controller.abort();
  }, [word, lookupNonce, words]);

  return (
    <aside className="word-card" role="dialog">
      <button className="close-word" onClick={onClose} aria-label="close">
        <X size={18} />
      </button>
      <p className="small-title">{Z.wordLookup}</p>
      <h2>{word}</h2>
      <button className="pronounce" onClick={() => onSpeak(word)}>
        <Volume2 size={18} />
        {detail.ipa}
      </button>
      <p className={detail.loading ? "translation loading" : "translation"}>
        {detail.meaning}
      </p>
      {detail.failed ? (
        <button
          className="retry-lookup"
          onClick={() => setLookupNonce((value) => value + 1)}
        >
          {Z.retryLookup}
        </button>
      ) : null}
      <div className="example">{Z.wordHint}</div>
      <button
        className={added ? "add-word added-word" : "add-word"}
        disabled={detail.loading || detail.failed}
        onClick={() => {
          onAdd({ word, ipa: detail.ipa, meaning: detail.meaning });
          onClose();
        }}
      >
        <Check size={16} />
        {added ? Z.wordAdded : Z.addWord}
      </button>
    </aside>
  );
}

function LearningPanel({
  savedLessons,
  savedWords,
  positions,
  onChoose,
  onSpeak,
}) {
  return (
    <section className="learning-panel">
      <div className="section-width">
        <div className="learning-panel-head">
          <div>
            <span className="eyebrow coral">
              <BookOpen size={14} />
              {Z.navLearning}
            </span>
            <h2>{Z.navLearning}</h2>
          </div>
          <span>{`${savedLessons.length} ${Z.savedLessons} \u00b7 ${savedWords.length} ${Z.savedWords}`}</span>
        </div>
        <div className="learning-grid">
          <div>
            <h3>{Z.savedLessons}</h3>
            {savedLessons.length ? (
              <div className="saved-lesson-list">
                {savedLessons.map((item) => (
                  <button key={item.id} onClick={() => onChoose(item)}>
                    <span>
                      <strong>{item.source.title}</strong>
                      <small>{`${item.kind === "video" ? Z.realVideo : Z.realAudio} \u00b7 ${formatTime(positions[item.id] || 0)} / ${formatTime(item.duration)}`}</small>
                    </span>
                    <ChevronRight size={17} />
                  </button>
                ))}
              </div>
            ) : (
              <p className="learning-empty">{Z.noSavedLessons}</p>
            )}
          </div>
          <div>
            <h3>{Z.savedWords}</h3>
            {savedWords.length ? (
              <div className="word-list">
                {savedWords.map(([name, detail]) => (
                  <button key={name} onClick={() => onSpeak(name)}>
                    <span>{name}</span>
                    <small>{detail.meaning}</small>
                    <Volume2 size={14} />
                  </button>
                ))}
              </div>
            ) : (
              <p className="learning-empty">{Z.noSavedWords}</p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export default App;
