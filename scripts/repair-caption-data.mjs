import { readdir, readFile, writeFile } from "node:fs/promises";

const directories = [
  "src/data/official-asr",
  "src/data/official-audio-asr",
  "src/data/official-podcast-asr",
];
const hasChinese = (value) => /[\u4E00-\u9FFF]/.test(value || "");
const wait = (milliseconds) =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));

async function translateText(text) {
  let lastError;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    try {
      const url = new URL("https://translate.googleapis.com/translate_a/single");
      url.searchParams.set("client", "gtx");
      url.searchParams.set("sl", "en");
      url.searchParams.set("tl", "zh-CN");
      url.searchParams.set("dt", "t");
      url.searchParams.set("q", text);
      const response = await fetch(url, { signal: AbortSignal.timeout(30_000) });
      if (!response.ok) throw new Error(`Translation failed: HTTP ${response.status}`);
      const result = await response.json();
      const translation = result[0]?.map((part) => part[0]).join("").trim();
      if (translation && hasChinese(translation)) return translation;
      // Acronyms and product names can legitimately remain in English.
      return `\u4e13\u540d\u6216\u7f29\u7565\u8bed\uff1a${translation || text}`;
    } catch (error) {
      lastError = error;
      await wait(1_000 * (attempt + 1));
    }
  }
  throw lastError;
}

function splitLongCaption(caption) {
  const length = caption.end - caption.start;
  if (length <= 20) return [caption];
  const count = Math.ceil(length / 20);
  const words = caption.en.split(/\s+/).filter(Boolean);
  return Array.from({ length: count }, (_, index) => {
    const from = Math.floor((index * words.length) / count);
    const to = Math.floor(((index + 1) * words.length) / count);
    const start = caption.start + (length * index) / count;
    const end = caption.start + (length * (index + 1)) / count;
    return {
      ...caption,
      start: Number(start.toFixed(2)),
      end: Number(end.toFixed(2)),
      en: words.slice(from, to).join(" "),
    };
  });
}

let repairedTranslations = 0;
let repairedTimecodes = 0;
let splitCaptions = 0;

for (const directory of directories) {
  const files = (await readdir(directory)).filter((file) => file.endsWith(".json"));
  for (const file of files) {
    const path = `${directory}/${file}`;
    const entry = JSON.parse((await readFile(path, "utf8")).replace(/^\uFEFF/, ""));
    let previousStart = -1;
    const repaired = [];
    for (const original of entry.captions) {
      const caption = { ...original };
      caption.start = Math.max(previousStart, Math.max(0, Number(caption.start) || 0));
      caption.end = Math.min(entry.duration, Number(caption.end) || caption.start);
      if (caption.end <= caption.start) {
        caption.start = Math.max(0, Math.min(caption.start, entry.duration - 0.35));
        caption.end = Math.min(entry.duration, caption.start + 0.35);
        repairedTimecodes += 1;
      }
      if (!hasChinese(caption.zh)) {
        caption.zh = await translateText(caption.en);
        repairedTranslations += 1;
      }
      const parts = splitLongCaption(caption);
      splitCaptions += parts.length - 1;
      repaired.push(...parts);
      previousStart = caption.start;
    }
    await writeFile(path, `${JSON.stringify({ ...entry, captions: repaired }, null, 2)}\n`);
  }
}

console.log(
  `Repaired ${repairedTranslations} translations, ${repairedTimecodes} timecodes, and split ${splitCaptions} long captions.`,
);
