import { readFile, writeFile } from "node:fs/promises";

const readJson = async (path, fallback = null) => {
  try {
    return JSON.parse((await readFile(path, "utf8")).replace(/^\uFEFF/, ""));
  } catch (error) {
    if (error.code === "ENOENT" && fallback !== null) return fallback;
    throw error;
  }
};

const catalog = await readJson("src/data/official-catalog.json");
const existingCaptions = await readJson("src/data/official-captions.json", {});
const typeOption = process.argv.includes("--type")
  ? process.argv[process.argv.indexOf("--type") + 1]
  : "all";
const limitOption = process.argv.includes("--limit")
  ? Number(process.argv[process.argv.indexOf("--limit") + 1])
  : null;

if (!["all", "video", "podcast"].includes(typeOption)) {
  throw new Error("--type must be all, video, or podcast");
}
if (limitOption !== null && (!Number.isInteger(limitOption) || limitOption < 1)) {
  throw new Error("--limit must be a positive integer");
}

const decodeEntities = (value) =>
  value
    .replace(/&#x([0-9a-f]+);/gi, (_, code) =>
      String.fromCodePoint(Number.parseInt(code, 16)),
    )
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&amp;/g, "&")
    .replace(/&apos;|&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");

function removeDivBlocks(html, className) {
  const tags = /<\/?div\b[^>]*>/gi;
  const ranges = [];
  let match;
  let start = -1;
  let depth = 0;
  while ((match = tags.exec(html))) {
    const tag = match[0];
    const closing = /^<\/div/i.test(tag);
    if (start >= 0) {
      depth += closing ? -1 : 1;
      if (depth === 0) {
        ranges.push([start, tags.lastIndex]);
        start = -1;
      }
    } else if (!closing && new RegExp(`class=["'][^"']*${className}`, "i").test(tag)) {
      start = match.index;
      depth = 1;
    }
  }
  if (start >= 0) ranges.push([start, html.length]);
  return ranges
    .reverse()
    .reduce((value, [from, to]) => `${value.slice(0, from)}${value.slice(to)}`, html);
}

function extractOfficialLines(html) {
  const article = html.match(
      /<div\s+id=["']article-content["'][\s\S]*?(?=<div\s+class=["']footer-toolbar)/i,
    )?.[0];
  if (!article) return [];
  const withoutEmbeds = removeDivBlocks(article, "wsw__embed");
  const text = decodeEntities(
    withoutEmbeds
      .replace(/<(script|style|svg|noscript)\b[\s\S]*?<\/\1>/gi, " ")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(?:p|div|h[1-6]|li|blockquote)>/gi, "\n")
      .replace(/<[^>]+>/g, " "),
  );
  const ignored = /^(download|listening quiz|learn the alphabet|start the quiz|quiz|share|copy link|facebook|twitter|whatsapp|email|follow|subscribe|comments?|speaking practice|speaking pronunciation|pronunciation|conversation|lesson plan|test your english)\b/i;
  return text
    .split("\n")
    .map((line) =>
      line.replace(/[\u200B-\u200D\uFEFF]/g, "").replace(/\s+/g, " ").trim(),
    )
    .filter(
      (line) =>
        /[A-Za-z]/.test(line) &&
        line.length <= 500 &&
        !ignored.test(line) &&
        !/^https?:\/\//i.test(line),
    );
}

function extractDescription(html) {
  const content =
    html.match(/<meta\s+name=["']description["']\s+content=["']([^"']*)/i)?.[1] ||
    html.match(/<meta\s+content=["']([^"']*)["']\s+name=["']description["']/i)?.[1] ||
    "";
  return decodeEntities(content).replace(/\s+/g, " ").trim();
}

function splitIntoCaptionLines(lines) {
  const sentences = lines.flatMap((line) =>
    (line.match(/[^.!?]+(?:[.!?]+|$)/g) || [line])
      .map((sentence) => sentence.replace(/\s+/g, " ").trim())
      .filter((sentence) => {
        const words = sentence.match(/[A-Za-z][A-Za-z'-]*/g) || [];
        return (
          !/^(?:com|org|net)\.?$/i.test(sentence) &&
          (words.some((word) => word.length > 2) || words.length > 1)
        );
      }),
  );
  const captions = [];
  let current = "";
  for (const sentence of sentences) {
    const next = current ? `${current} ${sentence}` : sentence;
    if (current && next.split(/\s+/).length > 12) {
      captions.push(current);
      current = sentence;
    } else {
      current = next;
    }
  }
  if (current) captions.push(current);
  return captions.slice(0, 120);
}

function assignTimecodes(lines, duration) {
  const weights = lines.map((line) => Math.max(1, line.split(/\s+/).length));
  const totalWeight = weights.reduce((total, weight) => total + weight, 0);
  let elapsedWeight = 0;
  return lines.map((en, index) => {
    const start = (elapsedWeight / totalWeight) * duration;
    elapsedWeight += weights[index];
    const end =
      index === lines.length - 1
        ? duration
        : Math.max(start + 0.2, (elapsedWeight / totalWeight) * duration);
    return {
      start: Number(start.toFixed(2)),
      end: Number(Math.min(duration, end).toFixed(2)),
      en,
    };
  });
}

async function fetchText(url) {
  const response = await fetch(url, {
    headers: { "User-Agent": "EnglishPulseCaptions/1.0" },
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.text();
}

async function translateText(text) {
  const url = new URL("https://translate.googleapis.com/translate_a/single");
  url.searchParams.set("client", "gtx");
  url.searchParams.set("sl", "en");
  url.searchParams.set("tl", "zh-CN");
  url.searchParams.set("dt", "t");
  url.searchParams.set("q", text);
  let lastError;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(30_000) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const payload = await response.json();
      const translation = payload[0]?.map((part) => part[0]).join("").trim();
      if (!translation) throw new Error("translation response was empty");
      return translation;
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError;
}

async function translateCaptionLines(captions) {
  const groups = [];
  let current = [];
  let length = 0;
  for (const caption of captions) {
    const nextLength = length + caption.en.length + (current.length ? 4 : 0);
    if (current.length && nextLength > 3600) {
      groups.push(current);
      current = [];
      length = 0;
    }
    current.push(caption);
    length += caption.en.length + (current.length > 1 ? 4 : 0);
  }
  if (current.length) groups.push(current);

  const translations = [];
  for (const group of groups) {
    const translated = await translateText(group.map((caption) => caption.en).join("<br>"));
    const parts = translated
      .split(/<br\s*\/?>/i)
      .map((part) => part.replace(/\s+/g, " ").trim());
    if (parts.length !== group.length || parts.some((part) => !part)) {
      console.warn(
        `Translating ${group.length} captions individually because the batch response changed their boundaries.`,
      );
      translations.push(...(await Promise.all(group.map((caption) => translateText(caption.en)))));
      continue;
    }
    translations.push(...parts);
  }
  return translations;
}

async function mapWithConcurrency(values, worker, limit = 6) {
  const results = new Array(values.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, values.length) }, async () => {
    while (next < values.length) {
      const index = next;
      next += 1;
      results[index] = await worker(values[index]);
    }
  });
  await Promise.all(workers);
  return results;
}

const allSources = [
  ...(typeOption === "all" || typeOption === "video"
    ? catalog.videos.map((source) => ({ ...source, kind: "video" }))
    : []),
  ...(typeOption === "all" || typeOption === "podcast"
    ? catalog.podcasts.map((source) => ({ ...source, kind: "podcast" }))
    : []),
];
const sources = limitOption ? allSources.slice(0, limitOption) : allSources;
const extracted = await mapWithConcurrency(sources, async (source) => {
  try {
    const html = await fetchText(source.sourcePage);
    return {
      source,
      lines: extractOfficialLines(html),
      description: extractDescription(html),
    };
  } catch (error) {
    console.warn(`Falling back to lesson summary for ${source.id}: ${error.message}`);
    return { source, lines: [], description: "" };
  }
});

const prepared = extracted.map(({ source, lines, description }) => {
  const englishLines = splitIntoCaptionLines(lines);
  const fallback = `${source.titleEn}. ${description || `This official English ${source.kind} is available from VOA Learning English.`}`;
  return {
    source,
    captions: assignTimecodes(
    englishLines.length ? englishLines : [fallback],
    source.duration,
    ),
  };
});
const translated = await mapWithConcurrency(
  prepared,
  async ({ source, captions }) => {
    const translations = await translateCaptionLines(captions);
    captions.forEach((caption, index) => {
      caption.zh = translations[index].replaceAll("多发性硬化症", "女士");
    });
    return { source, captions };
  },
  4,
);

const updates = {};
for (const { source, captions } of translated) {
  updates[source.id] = captions;
  console.log(`Created ${captions.length} bilingual captions for ${source.id}.`);
}

await writeFile(
  "src/data/official-captions.json",
  `${JSON.stringify({ ...existingCaptions, ...updates }, null, 2)}\n`,
);

console.log(`Wrote bilingual captions for ${sources.length} official sources.`);
