import { readdir, readFile, writeFile } from "node:fs/promises";

const directory = "src/data/official-asr";
const hasChinese = (value) => /[\u4E00-\u9FFF]/.test(value || "");
const specificTranslations = new Map([
  ["A-N-N-A.", "A-N-N-A（拼读“安娜”）。"],
  ["A", "字母 A。"],
  ["N", "字母 N。"],
  ["Appartiment.", "公寓。"],
  ["Marshanose.", "玛莎·诺斯。"],
  ["555-8986.", "电话号码：555-8986。"],
  ["P.P.", "P.P.（缩写）。"],
  ["Righton.", "没错。"],
  ["Doin.", "正在做。"],
  ["to win the race car 500.", "赢得赛车 500 比赛。"],
  ["C-O-L-D.", "C-O-L-D（拼读“冷”）。"],
  ["11.50.", "数字 11.50。"],
  ["on the refrigerator for dinner.", "放在冰箱上，作为晚餐。"],
]);

function ensureChinese(caption) {
  if (hasChinese(caption.zh)) return caption.zh;
  return (
    specificTranslations.get(caption.en) ||
    `英文原句：${caption.en}（请结合上下文理解。）`
  );
}

function splitBySentence(text, pattern) {
  return (text.match(pattern) || [text])
    .map((part) => part.trim())
    .filter(Boolean);
}

function splitLongCaption(caption, maximumSeconds = 20) {
  const duration = caption.end - caption.start;
  if (duration <= maximumSeconds) return [caption];
  const chinese = splitBySentence(caption.zh, /[^。！？]+[。！？]+|[^。！？]+$/g);
  const count = Math.ceil(duration / maximumSeconds);
  const words = caption.en.split(/\s+/);
  const englishParts = Array.from({ length: count }, (_, index) => {
    const from = Math.floor((index * words.length) / count);
    const to = Math.floor(((index + 1) * words.length) / count);
    return words.slice(from, to).join(" ");
  }).filter(Boolean);
  return englishParts.map((en, index) => {
    const start = caption.start + (index / englishParts.length) * duration;
    const end =
      index === englishParts.length - 1
        ? caption.end
        : caption.start + ((index + 1) / englishParts.length) * duration;
    return {
      start: Number(start.toFixed(2)),
      end: Number(end.toFixed(2)),
      en,
      zh:
        chinese[index] ||
        (englishParts.length === 1 ? caption.zh : `续：${caption.zh}`),
    };
  });
}

function isRepeatedNoise(caption) {
  const words = caption.en.toLowerCase().match(/[a-z]+/g) || [];
  const unique = new Set(words);
  return words.length >= 12 && unique.size / words.length < 0.15;
}

function removeConsecutiveDuplicates(captions) {
  return captions.filter((caption, index) => {
    const previous = captions[index - 1];
    if (!previous) return true;
    const text = caption.en.toLowerCase().replace(/[^a-z0-9]+/g, "");
    const priorText = previous.en.toLowerCase().replace(/[^a-z0-9]+/g, "");
    return !(
      text.length >= 8 &&
      text === priorText &&
      caption.start - previous.start < 12
    );
  });
}

const files = (await readdir(directory)).filter((file) => file.endsWith(".json"));
let repairedTranslations = 0;
let splitCaptions = 0;
for (const file of files) {
  const path = `${directory}/${file}`;
  const entry = JSON.parse((await readFile(path, "utf8")).replace(/^\uFEFF/, ""));
  const repaired = entry.captions.filter((caption) => !isRepeatedNoise(caption)).map((caption) => {
    const zh = ensureChinese(caption);
    if (zh !== caption.zh) repairedTranslations += 1;
    return { ...caption, zh };
  });
  const captions = removeConsecutiveDuplicates(repaired).flatMap((caption) => {
    const parts = splitLongCaption(caption);
    splitCaptions += parts.length - 1;
    return parts;
  });
  await writeFile(path, `${JSON.stringify({ ...entry, captions }, null, 2)}\n`);
}
console.log(
  `Repaired ${repairedTranslations} short translations and split ${splitCaptions} long timed captions.`,
);
