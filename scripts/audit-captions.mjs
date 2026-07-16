import { readFile } from "node:fs/promises";

// Local clips are archived pending a human transcript review and are not
// part of the published library.
const localVideoDurations = {};

const readJson = async (path) =>
  JSON.parse((await readFile(path, "utf8")).replace(/^\uFEFF/, ""));
const [generatedCaptions, initialCaptions, officialCaptions, officialCatalog] = await Promise.all(
  [
    readJson("src/data/generated-captions.json"),
    readJson("src/data/initial-captions.json"),
    readJson("src/data/official-captions.json"),
    readJson("src/data/official-catalog.json"),
  ],
);

const captionsBySource = {
  ...generatedCaptions,
  ...officialCaptions,
  ...Object.fromEntries(
    initialCaptions.map(({ sourceId, captions }) => [sourceId, captions]),
  ),
};
const problems = [];
let totalCaptionLines = 0;
const hasChinese = (value) => /[\u4E00-\u9FFF]/.test(value || "");

for (const [sourceId, duration] of Object.entries(localVideoDurations)) {
  const captions = captionsBySource[sourceId];
  if (!Array.isArray(captions) || captions.length === 0) {
    problems.push(`${sourceId}: missing captions`);
    continue;
  }
  totalCaptionLines += captions.length;
  let previousStart = -1;
  for (const [index, line] of captions.entries()) {
    if (!line.en?.trim())
      problems.push(`${sourceId}:${index + 1}: missing English`);
    if (!line.zh?.trim())
      problems.push(`${sourceId}:${index + 1}: missing Chinese`);
    else if (!hasChinese(line.zh))
      problems.push(`${sourceId}:${index + 1}: Chinese translation has no Han characters`);
    if (!Number.isFinite(line.start) || !Number.isFinite(line.end)) {
      problems.push(`${sourceId}:${index + 1}: invalid timecode`);
      continue;
    }
    if (line.start < previousStart || line.end <= line.start) {
      problems.push(`${sourceId}:${index + 1}: invalid time range`);
    }
    if (line.start < 0 || line.end > duration + 0.1) {
      problems.push(`${sourceId}:${index + 1}: outside media duration`);
    }
    previousStart = line.start;
  }
}

let officialCaptionLines = 0;
for (const item of [...officialCatalog.videos, ...(officialCatalog.audioLessons || [])]) {
  const captions = captionsBySource[item.id];
  if (!Array.isArray(captions) || captions.length === 0) {
    problems.push(`${item.id}: missing bilingual captions`);
    continue;
  }
  officialCaptionLines += captions.length;
  if (item.id.startsWith("voa-video-") && captions.length < 10) {
    problems.push(`${item.id}: too few timed captions for video playback`);
  }
  let previousStart = -1;
  for (const [index, line] of captions.entries()) {
    if (!line.en?.trim()) problems.push(`${item.id}:${index + 1}: missing English`);
    if (!line.zh?.trim()) problems.push(`${item.id}:${index + 1}: missing Chinese`);
    else if (!hasChinese(line.zh))
      problems.push(`${item.id}:${index + 1}: Chinese translation has no Han characters`);
    if (!Number.isFinite(line.start) || !Number.isFinite(line.end)) {
      problems.push(`${item.id}:${index + 1}: invalid timecode`);
      continue;
    }
    if (line.start < previousStart || line.end <= line.start) {
      problems.push(`${item.id}:${index + 1}: invalid time range`);
    }
    if (line.start < 0 || line.end > item.duration + 0.1) {
      problems.push(`${item.id}:${index + 1}: outside media duration`);
    }
    if (item.id.startsWith("voa-video-") && line.end - line.start > 20.1) {
      problems.push(`${item.id}:${index + 1}: caption time range is too long`);
    }
    previousStart = line.start;
  }
}

const audioPracticeSources = officialCatalog.podcasts.map((item) => item.id);
const audioPracticeWithoutCaptions = audioPracticeSources.filter(
  (sourceId) => !captionsBySource[sourceId]?.length,
);
if (audioPracticeWithoutCaptions.length) {
  problems.push(
    `audio practice missing captions: ${audioPracticeWithoutCaptions.join(", ")}`,
  );
}

for (const item of officialCatalog.podcasts) {
  const captions = captionsBySource[item.id];
  if (!Array.isArray(captions) || captions.length < 10) continue;
  let previousStart = -1;
  for (const [index, line] of captions.entries()) {
    if (!line.en?.trim()) problems.push(`${item.id}:${index + 1}: missing English`);
    if (!line.zh?.trim()) problems.push(`${item.id}:${index + 1}: missing Chinese`);
    else if (!hasChinese(line.zh))
      problems.push(`${item.id}:${index + 1}: Chinese translation has no Han characters`);
    if (!Number.isFinite(line.start) || !Number.isFinite(line.end)) {
      problems.push(`${item.id}:${index + 1}: invalid timecode`);
      continue;
    }
    if (line.start < previousStart || line.end <= line.start) {
      problems.push(`${item.id}:${index + 1}: invalid time range`);
    }
    if (line.start < 0 || line.end > item.duration + 0.1) {
      problems.push(`${item.id}:${index + 1}: outside media duration`);
    }
    if (line.end - line.start > 20.1) {
      problems.push(`${item.id}:${index + 1}: caption time range is too long`);
    }
    previousStart = line.start;
  }
}

if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}

console.log(
  `Caption audit passed: ${Object.keys(localVideoDurations).length} bilingual local videos, ${totalCaptionLines} local caption lines, ${officialCatalog.videos.length + (officialCatalog.audioLessons || []).length} official videos with ${officialCaptionLines} automatic bilingual caption lines, and ${audioPracticeSources.length} captioned pure-audio podcasts.`,
);
