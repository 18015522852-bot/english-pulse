import { mkdir, writeFile } from "node:fs/promises";

const VOA_BASE = "https://learningenglish.voanews.com";
const LEVEL_ONE_URL = `${VOA_BASE}/p/5644.html`;
const LEVEL_TWO_URL = `${VOA_BASE}/p/6765.html`;
const PODCAST_FEED_URL = `${VOA_BASE}/podcast/?zoneId=1689`;
const TARGET_COUNT = 50;
const gradients = [
  "street",
  "coffee",
  "skyline",
  "work",
  "pod-blue",
  "pod-red",
  "fitness",
  "airport",
];

const categoryByLesson = {
  1: "Daily",
  2: "Daily",
  3: "Daily",
  4: "Daily",
  5: "Daily",
  6: "Fitness",
  7: "Daily",
  8: "Work",
  9: "Daily",
  10: "Daily",
  11: "Daily",
  12: "Daily",
  13: "Daily",
  14: "Daily",
  15: "Daily",
  16: "Travel",
  17: "Daily",
  18: "Conversation",
  19: "Work",
  20: "Work",
  21: "Conversation",
  22: "Travel",
  23: "Conversation",
  24: "Daily",
  25: "Technology",
  26: "Fitness",
  27: "Conversation",
  28: "Daily",
  29: "Conversation",
  30: "Travel",
  31: "Fitness",
  32: "Daily",
  33: "Fitness",
  34: "Work",
  35: "Food",
  36: "Work",
  37: "Conversation",
  38: "Conversation",
  39: "Daily",
  40: "Travel",
  41: "Work",
  42: "Business",
  43: "Work",
  44: "Fitness",
  45: "Travel",
  46: "Daily",
  47: "Conversation",
  48: "Conversation",
  49: "Technology",
  50: "Campus",
  51: "Daily",
  52: "Daily",
};

const decodeEntities = (value) =>
  value
    .replace(/&#x([0-9a-f]+);/gi, (_, code) =>
      String.fromCodePoint(Number.parseInt(code, 16)),
    )
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&amp;/g, "&")
    .replace(/&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");

function attribute(tag, name) {
  return tag.match(new RegExp(`\\b${name}="([^"]*)"`, "i"))?.[1] ?? null;
}

function metaContent(html, property) {
  const expected = property.toLowerCase();
  for (const match of html.matchAll(/<meta\b[^>]*>/gi)) {
    const tag = match[0];
    const key = attribute(tag, "property") || attribute(tag, "name");
    if (key?.toLowerCase() === expected) {
      const content = attribute(tag, "content");
      if (content) return decodeEntities(content);
    }
  }
  return null;
}

function durationSeconds(value) {
  const match = value.match(/^(?:(\d+):)?(\d+):(\d+)$/);
  if (!match) throw new Error(`Unrecognised duration: ${value}`);
  return (
    Number(match[1] || 0) * 3600 + Number(match[2]) * 60 + Number(match[3])
  );
}

function isoDurationSeconds(value) {
  const match = value.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/);
  if (!match) throw new Error(`Unrecognised ISO duration: ${value}`);
  return (
    Number(match[1] || 0) * 3600 +
    Number(match[2] || 0) * 60 +
    Number(match[3] || 0)
  );
}

async function fetchText(url) {
  const response = await fetch(url, {
    headers: { "User-Agent": "EnglishPulseCatalog/1.0" },
  });
  if (!response.ok)
    throw new Error(`Request failed (${response.status}): ${url}`);
  return response.text();
}

async function mapWithConcurrency(items, task, limit = 6) {
  const results = new Array(items.length);
  let next = 0;
  const workers = Array.from(
    { length: Math.min(limit, items.length) },
    async () => {
      while (next < items.length) {
        const current = next;
        next += 1;
        results[current] = await task(items[current]);
      }
    },
  );
  await Promise.all(workers);
  return results;
}

function getLessonLinks(html) {
  const lessons = [];
  for (const match of html.matchAll(/<a\b[^>]*>/gi)) {
    const tag = match[0];
    const href = attribute(tag, "href");
    const title = attribute(tag, "title");
    const titleText = title ? decodeEntities(title).trim() : "";
    const number = Number(titleText.match(/^Lesson\s+(\d+):/i)?.[1]);
    if (href?.startsWith("/a/") && number && titleText) {
      lessons.push({
        number,
        title: titleText,
        sourcePage: `${VOA_BASE}${href}`,
      });
    }
  }
  return [...new Map(lessons.map((item) => [item.number, item])).values()].sort(
    (a, b) => a.number - b.number,
  );
}

async function loadVideo(item) {
  const html = await fetchText(item.sourcePage);
  const mediaId = html.match(/embed\/player\/0\/(\d+)\.html\?type=video/i)?.[1];
  if (!mediaId) {
    throw new Error(
      `Could not find an official video player for ${item.sourcePage}`,
    );
  }
  const embedUrl = `${VOA_BASE}/embed/player/0/${mediaId}.html?type=video`;
  const embedHtml = await fetchText(embedUrl);
  const isoDuration = embedHtml.match(/"duration":"(PT[^"]+)"/)?.[1];
  const file = decodeEntities(
    embedHtml.match(
      /<meta content="([^"]+)" name="twitter:player:stream"/i,
    )?.[1] || "",
  );
  if (!isoDuration || !file) {
    throw new Error(`Could not find playable media metadata for ${embedUrl}`);
  }
  const duration = isoDurationSeconds(isoDuration);
  return {
    id: `voa-video-${String(item.number).padStart(2, "0")}`,
    title: item.title,
    titleEn: item.title,
    category: categoryByLesson[item.number] || "Daily",
    theme: "VOA Lets Learn English - Level 1",
    person: "VOA Learning English",
    duration,
    gradient: gradients[(item.number - 1) % gradients.length],
    level: "A2",
    attribution: "VOA Learning English",
    sourcePage: item.sourcePage,
    cover: metaContent(html, "og:image") || metaContent(embedHtml, "og:image"),
    file,
    delivery: "official-stream",
    captionStatus: "official-source",
  };
}

async function loadAudioLesson(item) {
  const html = await fetchText(item.sourcePage);
  const mediaId = html.match(/embed\/player\/0\/(\d+)\.html\?type=video/i)?.[1];
  if (!mediaId) {
    throw new Error(
      `Could not find an official video player for ${item.sourcePage}`,
    );
  }
  const embedUrl = `${VOA_BASE}/embed/player/0/${mediaId}.html?type=video`;
  const embedHtml = await fetchText(embedUrl);
  const isoDuration = embedHtml.match(/"duration":"(PT[^"]+)"/)?.[1];
  const file = decodeEntities(
    embedHtml.match(
      /<meta content="([^"]+)" name="twitter:player:stream"/i,
    )?.[1] || "",
  );
  if (!isoDuration || !file) {
    throw new Error(`Could not find playable media metadata for ${embedUrl}`);
  }
  const duration = isoDurationSeconds(isoDuration);
  return {
    id: `voa-audio-${String(item.number).padStart(2, "0")}`,
    title: item.title,
    titleEn: item.title,
    category: "SlowEnglish",
    theme: "VOA Lets Learn English - Level 2 podcast",
    person: "VOA Learning English",
    duration,
    gradient: gradients[(item.number - 1) % gradients.length],
    level: "B1",
    attribution: "VOA Learning English",
    sourcePage: item.sourcePage,
    cover: metaContent(html, "og:image") || metaContent(embedHtml, "og:image"),
    file,
    delivery: "official-audio",
    captionStatus: "official-source",
  };
}

function readTag(xml, name) {
  return decodeEntities(
    xml
      .match(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`, "i"))?.[1]
      ?.trim() || "",
  );
}

function readEnclosure(xml) {
  return attribute(xml.match(/<enclosure\b[^>]*>/i)?.[0] || "", "url");
}

function readPodcastCover(xml) {
  return attribute(xml.match(/<itunes:image\b[^>]*>/i)?.[0] || "", "href");
}

function getPodcastItems(xml) {
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)]
    .slice(0, TARGET_COUNT)
    .map((match, index) => {
      const item = match[1];
      const title = readTag(item, "title");
      const sourcePage = readTag(item, "link");
      const duration = durationSeconds(readTag(item, "itunes:duration"));
      const file = readEnclosure(item);
      const cover = readPodcastCover(item);
      if (!title || !sourcePage || !file || !cover) {
        throw new Error(`Incomplete podcast item at index ${index}`);
      }
      return {
        id: `voa-podcast-${String(index + 1).padStart(2, "0")}`,
        title,
        titleEn: title,
        category: "SlowEnglish",
        theme: "VOA Learning English daily broadcast",
        person: "VOA Learning English",
        file,
        duration,
        gradient: gradients[index % gradients.length],
        level: "B1",
        attribution: "VOA Learning English",
        sourcePage,
        cover,
        delivery: "official-feed",
        captionStatus: "official-source",
      };
    });
}

async function loadPodcast(item) {
  const html = await fetchText(item.sourcePage);
  const officialStream = metaContent(html, "twitter:player:stream");
  return {
    ...item,
    // Prefer the stream declared by VOA's own embedded player over the RSS HQ variant.
    file: officialStream || item.file,
    fallbackFile:
      officialStream && officialStream !== item.file ? item.file : undefined,
    embedUrl: metaContent(html, "twitter:player"),
  };
}

const [lessonPage, levelTwoPage, podcastFeed] = await Promise.all([
  fetchText(LEVEL_ONE_URL),
  fetchText(LEVEL_TWO_URL),
  fetchText(PODCAST_FEED_URL),
]);
const videoCandidates = getLessonLinks(lessonPage);
const audioLessonCandidates = getLessonLinks(levelTwoPage);
const podcastCandidates = getPodcastItems(podcastFeed);
const [fetchedVideos, audioLessons, podcasts] = await Promise.all([
  mapWithConcurrency(videoCandidates, loadVideo),
  mapWithConcurrency(audioLessonCandidates, loadAudioLesson),
  mapWithConcurrency(podcastCandidates, loadPodcast),
]);
const videos = fetchedVideos
  .filter((item) => item.duration >= 300)
  .slice(0, TARGET_COUNT);

if (videos.length !== TARGET_COUNT || podcasts.length !== TARGET_COUNT) {
  throw new Error(
    `Expected ${TARGET_COUNT} videos and podcasts; got ${videos.length} videos and ${podcasts.length} podcasts.`,
  );
}

await mkdir("src/data", { recursive: true });
await writeFile(
  "src/data/official-catalog.json",
  `${JSON.stringify(
    {
      generatedAt: new Date().toISOString(),
      provenance: {
        videoProgram: LEVEL_ONE_URL,
        audioProgram: LEVEL_TWO_URL,
        podcastFeed: PODCAST_FEED_URL,
        note: "Official VOA players and RSS enclosures are referenced in place; no media is rehosted by this project.",
      },
      videos,
      audioLessons,
      podcasts,
    },
    null,
    2,
  )}\n`,
);

console.log(
  `Wrote ${videos.length} official videos, ${audioLessons.length} official audio lessons, and ${podcasts.length} official podcasts.`,
);
