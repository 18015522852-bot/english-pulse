import { readdir, readFile, writeFile } from "node:fs/promises";

const readJson = async (path) =>
  JSON.parse((await readFile(path, "utf8")).replace(/^\uFEFF/, ""));
const readDirectory = async (path) => {
  try {
    return await readdir(path);
  } catch (error) {
    if (error?.code === "ENOENT") return [];
    throw error;
  }
};
const [catalog, existingCaptions, videoFiles, audioFiles, podcastFiles] = await Promise.all([
  readJson("src/data/official-catalog.json"),
  readJson("src/data/official-captions.json"),
  readDirectory("src/data/official-asr"),
  readDirectory("src/data/official-audio-asr"),
  readDirectory("src/data/official-podcast-asr"),
]);
const entries = await Promise.all(
  [
    ...videoFiles
      .filter((file) => file.endsWith(".json"))
      .map((file) => `src/data/official-asr/${file}`),
    ...audioFiles
      .filter((file) => file.endsWith(".json"))
      .map((file) => `src/data/official-audio-asr/${file}`),
    ...podcastFiles
      .filter((file) => file.endsWith(".json"))
      .map((file) => `src/data/official-podcast-asr/${file}`),
  ].map(readJson),
);
const captionsBySource = Object.fromEntries(
  entries.map(({ sourceId, captions }) => [sourceId, captions]),
);
const missing = catalog.videos
  .map((source) => source.id)
  .filter((sourceId) => !captionsBySource[sourceId]);
if (missing.length) {
  throw new Error(`Missing time-coded transcriptions: ${missing.join(", ")}`);
}
const missingAudio = (catalog.audioLessons || [])
  .map((source) => source.id)
  .filter((sourceId) => !captionsBySource[sourceId]);
if (missingAudio.length) {
  console.warn(
    `Level 2 video captions still pending: ${missingAudio.join(", ")}`,
  );
}
const podcastDurations = new Map(
  entries
    .filter(({ sourceId }) => sourceId.startsWith("bbc-podcast-"))
    .map(({ sourceId, duration }) => [sourceId, duration]),
);
const levelTwoDurations = new Map(
  entries
    .filter(({ sourceId }) => sourceId.startsWith("voa-audio-"))
    .map(({ sourceId, duration }) => [sourceId, duration]),
);
catalog.podcasts = catalog.podcasts.map((source) => ({
  ...source,
  duration: podcastDurations.get(source.id) || source.duration,
}));
catalog.audioLessons = (catalog.audioLessons || []).map((source) => ({
  ...source,
  duration: levelTwoDurations.get(source.id) || source.duration,
}));
await writeFile(
  "src/data/official-catalog.json",
  `${JSON.stringify(catalog, null, 2)}\n`,
);
await writeFile(
  "src/data/official-captions.json",
  `${JSON.stringify({ ...existingCaptions, ...captionsBySource }, null, 2)}\n`,
);
console.log(
  `Merged time-coded bilingual captions for ${catalog.videos.length} official videos, ${(catalog.audioLessons || []).length} Level 2 videos, and ${podcastDurations.size} pure-audio BBC podcasts.`,
);
