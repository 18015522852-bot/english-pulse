import { pipeline } from "@huggingface/transformers";
import { mkdir, writeFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import ffmpegPath from "ffmpeg-static";

const sources = {
  erica: "public/media/erica-real-conversation.mp4",
  michele: "public/media/library/michele.mp4",
  "samir-neal": "public/media/library/samir-neal.mp4",
  tammy: "public/media/library/tammy.mp4",
  "mike-store": "public/media/library/mike-store.mp4",
  jocelyn: "public/media/library/jocelyn.mp4",
  susie: "public/media/library/susie.mp4",
  louis: "public/media/library/louis.mp4",
  eldraen: "public/media/library/eldraen.mp4",
  "moscow-post-vlog": "public/media/library/moscow-post-vlog-480p.mp4",
  "wikiindaba-vlog": "public/media/library/wikiindaba-vlog.mp4",
};

const sourceId = process.argv[2];
const file = sources[sourceId];
if (!file) throw new Error(`Unknown source id: ${sourceId}`);

const decoded = spawnSync(
  ffmpegPath,
  ["-v", "error", "-i", file, "-f", "f32le", "-ac", "1", "-ar", "16000", "-"],
  {
    encoding: null,
    maxBuffer: 1024 * 1024 * 1024,
  },
);
if (decoded.status !== 0)
  throw new Error(decoded.stderr.toString() || `Could not decode ${file}`);
const samples = new Float32Array(
  decoded.stdout.buffer,
  decoded.stdout.byteOffset,
  decoded.stdout.byteLength / 4,
);
const duration = samples.length / 16000;

const transcriber = await pipeline(
  "automatic-speech-recognition",
  "Xenova/whisper-tiny.en",
  { dtype: "q8" },
);
const transcript = await transcriber(samples, {
  chunk_length_s: 30,
  stride_length_s: 5,
  return_timestamps: true,
});
const chunks = transcript.chunks
  .map((chunk) => ({
    start: Number(chunk.timestamp[0]),
    end: Number(chunk.timestamp[1]),
    en: chunk.text.trim(),
  }))
  .filter(
    (chunk) =>
      chunk.en &&
      Number.isFinite(chunk.start) &&
      Number.isFinite(chunk.end) &&
      chunk.end > chunk.start &&
      chunk.start < duration,
  )
  .map((chunk) => ({ ...chunk, end: Math.min(chunk.end, duration) }));

const translator = await pipeline("translation", "Xenova/opus-mt-en-zh", {
  dtype: "q8",
});
const captions = [];
for (const chunk of chunks) {
  const translation = await translator(chunk.en);
  captions.push({ ...chunk, zh: translation[0].translation_text });
}

await mkdir("src/data/captions", { recursive: true });
await writeFile(
  `src/data/captions/${sourceId}.json`,
  JSON.stringify(
    {
      sourceId,
      duration,
      translationStatus: "ai_generated_pending_review",
      captions,
    },
    null,
    2,
  ),
);
console.log(`Created ${captions.length} bilingual captions for ${sourceId}.`);
