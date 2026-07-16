import { pipeline } from '@huggingface/transformers'
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { spawnSync } from 'node:child_process'
import ffmpegPath from 'ffmpeg-static'

const [input, output = 'content/transcripts/erica.asr.json'] = process.argv.slice(2)
if (!input) throw new Error('Usage: node scripts/transcribe.mjs <audio-or-video-path> [output.json]')

const result = spawnSync(ffmpegPath, ['-v', 'error', '-i', input, '-f', 'f32le', '-ac', '1', '-ar', '16000', '-'], {
  encoding: null,
  maxBuffer: 1024 * 1024 * 1024,
})
if (result.status !== 0) throw new Error(result.stderr.toString() || 'ffmpeg could not decode input')
const samples = new Float32Array(result.stdout.buffer, result.stdout.byteOffset, result.stdout.byteLength / 4)

const transcriber = await pipeline('automatic-speech-recognition', 'Xenova/whisper-tiny.en', {
  dtype: 'q8',
})

const transcript = await transcriber(samples, {
  chunk_length_s: 30,
  stride_length_s: 5,
  return_timestamps: true,
})

await mkdir(dirname(output), { recursive: true })
await writeFile(output, JSON.stringify(transcript, null, 2))
