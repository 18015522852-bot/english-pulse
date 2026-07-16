import { pipeline } from "@huggingface/transformers";
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import ffmpegPath from "ffmpeg-static";

const catalog = JSON.parse(
  (await readFile("src/data/official-catalog.json", "utf8")).replace(/^\uFEFF/, ""),
);
const kindIndex = process.argv.indexOf("--kind");
const kind = kindIndex < 0 ? "video" : process.argv[kindIndex + 1];
const sourceCollection =
  kind === "video"
    ? catalog.videos
    : kind === "podcast"
      ? catalog.podcasts
      : kind === "audio"
        ? catalog.audioLessons
        : null;
if (!sourceCollection) throw new Error('Use --kind "video", "audio", or "podcast".');
const readOption = (name, fallback) => {
  const index = process.argv.indexOf(name);
  return index < 0 ? fallback : Number(process.argv[index + 1]);
};
const from = readOption("--from", 0);
const to = readOption("--to", sourceCollection.length);
const clipDuration = readOption(
  "--clip-duration",
  0,
);
const skipExisting = process.argv.includes("--skip-existing");
if (!Number.isInteger(from) || !Number.isInteger(to) || from < 0 || to <= from) {
  throw new Error("Use integer --from and --to values with 0 <= from < to.");
}
if (!Number.isFinite(clipDuration) || clipDuration < 0) {
  throw new Error("Use a non-negative --clip-duration.");
}
const sources = sourceCollection.slice(from, to);
if (!sources.length) throw new Error(`No official ${kind}s selected for transcription.`);
const outputDirectory =
  kind === "video"
    ? "src/data/official-asr"
    : kind === "audio"
      ? "src/data/official-audio-asr"
      : "src/data/official-podcast-asr";

function decode(file, maxDuration) {
  const args = ["-v", "error", "-i", file];
  if (maxDuration > 0) args.push("-t", String(maxDuration));
  args.push("-f", "f32le", "-ac", "1", "-ar", "16000", "-");
  const result = spawnSync(
    ffmpegPath,
    args,
    { encoding: null, maxBuffer: 128 * 1024 * 1024 },
  );
  if (result.status !== 0) {
    throw new Error(result.stderr.toString() || `Could not decode ${file}`);
  }
  return new Float32Array(
    result.stdout.buffer,
    result.stdout.byteOffset,
    result.stdout.byteLength / 4,
  );
}

const exists = async (path) => {
  try {
    await stat(path);
    return true;
  } catch {
    return false;
  }
};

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
      if (!response.ok)
        throw new Error(`Translation request failed: HTTP ${response.status}`);
      const payload = await response.json();
      const translation = payload[0]?.map((part) => part[0]).join("").trim();
      if (!translation) throw new Error("Translation response was empty.");
      return translation;
    } catch (error) {
      lastError = error;
      await new Promise((resolve) => setTimeout(resolve, 1_000 * (attempt + 1)));
    }
  }
  throw lastError;
}

async function translateCaptions(captions) {
  const translated = await translateText(captions.map((caption) => caption.en).join("<br>"));
  const parts = translated
    .split(/<br\s*\/?>/i)
    .map((part) => part.replace(/\s+/g, " ").trim());
  if (parts.length === captions.length && parts.every(Boolean)) return parts;
  const translations = new Array(captions.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: 3 }, async () => {
      while (next < captions.length) {
        const index = next++;
        translations[index] = await translateText(captions[index].en);
      }
    }),
  );
  return translations;
}

function toCaptions(chunks, duration) {
  let previousEnd = 0;
  return chunks
    .map((chunk) => {
      const [rawStart, rawEnd] = chunk.timestamp || [];
      const en = chunk.text?.replace(/\s+/g, " ").trim();
      const start = Math.max(previousEnd, Number(rawStart));
      const end = Math.min(duration, Number(rawEnd));
      previousEnd = Number.isFinite(end) ? end : previousEnd;
      return {
        start: Number(start.toFixed(2)),
        end: Number(end.toFixed(2)),
        en,
      };
    })
    .filter(
      (caption) =>
        caption.en &&
        Number.isFinite(caption.start) &&
        Number.isFinite(caption.end) &&
        caption.end > caption.start,
    );
}

await mkdir(outputDirectory, { recursive: true });
const transcriber = await pipeline(
  "automatic-speech-recognition",
  "Xenova/whisper-tiny.en",
  { dtype: "q8" },
);

for (const source of sources) {
  const outputPath = `${outputDirectory}/${source.id}.json`;
  if (skipExisting && (await exists(outputPath))) {
    console.log(`Skipping ${source.id}: time-coded captions already exist.`);
    continue;
  }
  console.log(`Transcribing ${source.id} (${source.titleEn})`);
  const samples = decode(source.file, clipDuration);
  const duration = samples.length / 16_000;
  const transcript = await transcriber(samples, {
    chunk_length_s: 30,
    stride_length_s: 5,
    return_timestamps: true,
  });
  const captions = toCaptions(transcript.chunks, duration);
  if (captions.length < 10) {
    console.error(
      `${source.id}: received ${captions.length} timed chunks from ${duration.toFixed(1)} seconds of audio.`,
    );
    throw new Error(`${source.id}: transcription produced too few timed captions.`);
  }
  const translations = await translateCaptions(captions);
  captions.forEach((caption, index) => {
    caption.zh = translations[index].replaceAll("多发性硬化症", "女士");
  });
  await writeFile(
    outputPath,
    `${JSON.stringify({ sourceId: source.id, duration, captions }, null, 2)}\n`,
  );
  console.log(`Finished ${source.id}: ${captions.length} time-coded captions.`);
}
