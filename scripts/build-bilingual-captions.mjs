import { pipeline } from "@huggingface/transformers";
import { mkdir, writeFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import ffmpegPath from "ffmpeg-static";

const sources = [
  ["erica", "public/media/erica-real-conversation.mp4"],
  ["michele", "public/media/library/michele.mp4"],
  ["samir-neal", "public/media/library/samir-neal.mp4"],
  ["tammy", "public/media/library/tammy.mp4"],
  ["mike-store", "public/media/library/mike-store.mp4"],
  ["jocelyn", "public/media/library/jocelyn.mp4"],
  ["susie", "public/media/library/susie.mp4"],
  ["louis", "public/media/library/louis.mp4"],
  ["eldraen", "public/media/library/eldraen.mp4"],
  ["moscow-post-vlog", "public/media/library/moscow-post-vlog-480p.mp4"],
  ["wikiindaba-vlog", "public/media/library/wikiindaba-vlog.mp4"],
];

function decode(file) {
  const result = spawnSync(
    ffmpegPath,
    ["-v", "error", "-i", file, "-f", "f32le", "-ac", "1", "-ar", "16000", "-"],
    { encoding: null, maxBuffer: 1024 * 1024 * 1024 },
  );
  if (result.status !== 0)
    throw new Error(result.stderr.toString() || `Could not decode ${file}`);
  return new Float32Array(
    result.stdout.buffer,
    result.stdout.byteOffset,
    result.stdout.byteLength / 4,
  );
}

function toLessons(chunks, duration) {
  const groups = Array.from({ length: 12 }, (_, index) => ({
    start: (index * duration) / 12,
    end: ((index + 1) * duration) / 12,
    parts: [],
  }));
  for (const chunk of chunks) {
    const [start, end] = chunk.timestamp;
    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start)
      continue;
    const group = groups[Math.min(11, Math.floor((start / duration) * 12))];
    if (chunk.text.trim()) group.parts.push(chunk.text.trim());
  }
  return groups.map((group) => ({
    start: Number(group.start.toFixed(2)),
    end: Number(group.end.toFixed(2)),
    en:
      group.parts.join(" ").replace(/\s+/g, " ").trim() ||
      "Listen to the original English in this segment.",
  }));
}

await mkdir("content/captions", { recursive: true });
const transcriber = await pipeline(
  "automatic-speech-recognition",
  "Xenova/whisper-tiny.en",
  { dtype: "q8" },
);
const translator = await pipeline("translation", "Xenova/opus-mt-en-zh", {
  dtype: "q8",
});

for (const [id, file] of sources) {
  console.log(`Captioning ${id}`);
  const samples = decode(file);
  const duration = samples.length / 16000;
  const transcript = await transcriber(samples, {
    chunk_length_s: 30,
    stride_length_s: 5,
    return_timestamps: true,
  });
  const captions = toLessons(transcript.chunks, duration);
  for (const caption of captions) {
    const result = await translator(caption.en);
    caption.zh = result[0].translation_text;
  }
  await writeFile(
    `content/captions/${id}.json`,
    JSON.stringify(
      { id, duration, status: "ai_generated_pending_review", captions },
      null,
      2,
    ),
  );
  console.log(`Finished ${id}`);
}
