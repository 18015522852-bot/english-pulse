import { pipeline } from '@huggingface/transformers'
import { mkdir, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import ffmpegPath from 'ffmpeg-static'

const sources = [
  { id: 'erica', file: 'public/media/erica-real-conversation.mp4', category: '日常生活', theme: '个人故事', title: '艾丽卡的真实故事' },
  { id: 'michele', file: 'public/media/library/michele.mp4', category: '日常生活', theme: '日常交流', title: '米歇尔的电话对话' },
  { id: 'samir-neal', file: 'public/media/library/samir-neal.mp4', category: '日常对话', theme: '朋友交流', title: '萨米尔与尼尔的对话' },
  { id: 'tammy', file: 'public/media/library/tammy.mp4', category: '日常生活', theme: '生活分享', title: '塔米的生活分享' },
  { id: 'mike-store', file: 'public/media/library/mike-store.mp4', category: '日常生活', theme: '商店与工作', title: '迈克的商店日常' },
  { id: 'jocelyn', file: 'public/media/library/jocelyn.mp4', category: '日常生活', theme: '人物访谈', title: '乔斯林的日常交流' },
  { id: 'susie', file: 'public/media/library/susie.mp4', category: '日常生活', theme: '生活访谈', title: '来自德州的苏西' },
  { id: 'louis', file: 'public/media/library/louis.mp4', category: '工作职场', theme: '工作交流', title: '路易斯谈工作与社区' },
  { id: 'eldraen', file: 'public/media/library/eldraen.mp4', category: '日常对话', theme: '人物对话', title: '埃尔德雷恩的真实对话' },
]

function durationOf(file) {
  const probe = spawnSync(ffmpegPath, ['-hide_banner', '-i', file], { encoding: 'utf8' })
  const match = `${probe.stdout}\n${probe.stderr}`.match(/Duration:\s+(\d+):(\d+):(\d+(?:\.\d+)?)/)
  if (!match) throw new Error(`Unable to read duration for ${file}`)
  return Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3])
}

function samplesOf(file) {
  const decoded = spawnSync(ffmpegPath, ['-v', 'error', '-i', file, '-f', 'f32le', '-ac', '1', '-ar', '16000', '-'], { encoding: null, maxBuffer: 1024 * 1024 * 1024 })
  if (decoded.status !== 0) throw new Error(decoded.stderr.toString() || `Could not decode ${file}`)
  return new Float32Array(decoded.stdout.buffer, decoded.stdout.byteOffset, decoded.stdout.byteLength / 4)
}

function cleanChunks(chunks, duration) {
  return chunks
    .map((chunk) => ({ start: Number(chunk.timestamp[0]), end: Number(chunk.timestamp[1]), en: chunk.text.trim() }))
    .filter((chunk) => chunk.en && Number.isFinite(chunk.start) && Number.isFinite(chunk.end) && chunk.end > chunk.start && chunk.start < duration)
    .map((chunk) => ({ ...chunk, end: Math.min(duration, chunk.end) }))
    .filter((chunk) => chunk.end - chunk.start >= .8)
}

const transcriber = await pipeline('automatic-speech-recognition', 'Xenova/whisper-tiny.en', { dtype: 'q8' })
const translator = await pipeline('translation', 'Xenova/opus-mt-en-zh', { dtype: 'q8' })
const transcripts = {}

for (const source of sources) {
  if (!existsSync(source.file)) throw new Error(`Missing imported media: ${source.file}`)
  const duration = durationOf(source.file)
  console.log(`Transcribing ${source.id} (${Math.round(duration)} seconds)`)
  const result = await transcriber(samplesOf(source.file), { chunk_length_s: 30, stride_length_s: 5, return_timestamps: true })
  const englishChunks = cleanChunks(result.chunks, duration)
  const bilingual = []
  for (const chunk of englishChunks) {
    const translated = await translator(chunk.en)
    bilingual.push({ ...chunk, zh: translated[0].translation_text })
  }
  transcripts[source.id] = { duration, subtitleStatus: 'ai_generated_pending_review', chunks: bilingual }
}

const videos = []
const podcasts = []
for (const source of sources) {
  const transcript = transcripts[source.id]
  const clipCount = 12
  const clipDuration = transcript.duration / clipCount
  for (let index = 0; index < clipCount; index += 1) {
    const start = Number((index * clipDuration).toFixed(2))
    const end = Number((Math.min(transcript.duration, (index + 1) * clipDuration)).toFixed(2))
    const subtitle = transcript.chunks.filter((chunk) => chunk.end > start && chunk.start < end)
    const suffix = String(index + 1).padStart(2, '0')
    const entry = {
      id: `video-${source.id}-${suffix}`,
      sourceId: source.id,
      title: `${source.title} · 片段 ${suffix}`,
      category: source.category,
      theme: source.theme,
      type: 'video',
      source: 'Wikimedia Commons · 公共领域',
      sourceFile: `/${source.file.replace(/^public[\\/]/, '').replaceAll('\\', '/')}`,
      start, end, duration: Number((end - start).toFixed(1)),
      subtitles: subtitle,
      subtitleStatus: transcript.subtitleStatus,
    }
    videos.push(entry)
    podcasts.push({ ...entry, id: `podcast-${source.id}-${suffix}`, type: 'podcast', title: `${source.title} · 音频练习 ${suffix}` })
  }
}

await mkdir('src/data', { recursive: true })
await writeFile('src/data/catalog.json', JSON.stringify({ generatedAt: new Date().toISOString(), videos, podcasts, sources }, null, 2))
console.log(`Built ${videos.length} video lessons and ${podcasts.length} podcast lessons.`)
