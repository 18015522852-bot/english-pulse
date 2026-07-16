import { readFile, writeFile } from "node:fs/promises";

const SERIES_URL =
  "https://www.bbc.co.uk/learningenglish/english/features/6-minute-english";
const BBC_BASE = "https://www.bbc.co.uk";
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

const decodeEntities = (value) =>
  value
    .replace(/&amp;/g, "&")
    .replace(/&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)));

const stripTags = (value) =>
  decodeEntities(value.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim());

async function fetchText(url) {
  const response = await fetch(url, {
    headers: { "User-Agent": "EnglishPulseCatalog/1.0" },
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) throw new Error(`Request failed (${response.status}): ${url}`);
  return response.text();
}

function categoryFor(title) {
  const normalized = title.toLowerCase();
  if (/food|eat|vegan|tea|coffee|chocolate|barbecue|breakfast|diet/.test(normalized))
    return "Food";
  if (/work|job|office|career|salary|business|interview|money/.test(normalized))
    return "Work";
  if (/travel|holiday|tour|plane|flight|hotel|airport|journey/.test(normalized))
    return "Travel";
  if (/computer|internet|phone|digital|technology|robot|ai |artificial intelligence/.test(normalized))
    return "Technology";
  if (/sport|exercise|fitness|health|sleep|body/.test(normalized)) return "Fitness";
  if (/friend|family|love|conversation|talk|relationship/.test(normalized))
    return "Conversation";
  return "Daily";
}

function episodeLinks(html) {
  const seen = new Set();
  const links = [];
  for (const match of html.matchAll(/href="([^"]*\/ep-(\d{6}))"/gi)) {
    const sourcePage = new URL(match[1], BBC_BASE).toString();
    if (!seen.has(sourcePage)) {
      seen.add(sourcePage);
      links.push({ sourcePage, episode: match[2] });
    }
    if (links.length === TARGET_COUNT) break;
  }
  return links;
}

function parseEpisode(html, candidate, index) {
  const mp3 = html.match(/href="(https?:\/\/downloads\.bbc\.co\.uk\/[^"]+\.mp3)"/i)?.[1];
  const titleMarkup = [...html.matchAll(
    /<div id="heading-([^"]+)" class="widget widget-heading[^>]*>\s*<h3[^>]*>([\s\S]*?)<\/h3>/gi,
  )].find((match) => match[1] !== "6-minute-english")?.[2];
  const player = html.match(
    /widget-video[\s\S]*?<img\s+src="([^"]+)"[^>]*class="image-popout-video"/i,
  )?.[1];
  const title = titleMarkup ? stripTags(titleMarkup) : "";
  if (!mp3 || !title || !player) {
    throw new Error(`Incomplete BBC episode data: ${candidate.sourcePage}`);
  }
  return {
    id: `bbc-podcast-${String(index + 1).padStart(2, "0")}`,
    title,
    titleEn: title,
    category: categoryFor(title),
    theme: "BBC Learning English - 6 Minute English",
    person: "BBC Learning English",
    // The page's programme length is just over six minutes. Exact duration is
    // replaced with the decoded duration after transcription is complete.
    duration: 420,
    gradient: gradients[index % gradients.length],
    level: "B1",
    attribution: "BBC Learning English",
    sourcePage: candidate.sourcePage,
    cover: player,
    file: mp3.replace(/^http:/i, "https:"),
    delivery: "bbc-podcast",
    captionStatus: "official-source",
  };
}

async function mapWithConcurrency(items, task, limit = 5) {
  const result = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
        const current = next++;
        result[current] = await task(items[current], current);
      }
    }),
  );
  return result;
}

const catalog = JSON.parse(
  (await readFile("src/data/official-catalog.json", "utf8")).replace(/^\uFEFF/, ""),
);
const links = episodeLinks(await fetchText(SERIES_URL));
if (links.length !== TARGET_COUNT) {
  throw new Error(`Expected ${TARGET_COUNT} BBC episodes; found ${links.length}.`);
}
const podcasts = await mapWithConcurrency(links, async (candidate, index) =>
  parseEpisode(await fetchText(candidate.sourcePage), candidate, index),
);

catalog.podcasts = podcasts;
catalog.provenance = {
  ...catalog.provenance,
  podcastProgram: SERIES_URL,
};
catalog.generatedAt = new Date().toISOString();
await writeFile("src/data/official-catalog.json", `${JSON.stringify(catalog, null, 2)}\n`);
console.log(`Saved ${podcasts.length} BBC Learning English pure-audio podcasts.`);
