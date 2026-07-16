import { pipeline } from '@huggingface/transformers'
import { readFile, writeFile } from 'node:fs/promises'

const [input, output] = process.argv.slice(2)
if (!input || !output) throw new Error('Usage: node scripts/translate-transcript.mjs <input.json> <output.json>')

const transcript = JSON.parse(await readFile(input, 'utf8'))
const translator = await pipeline('translation', 'Xenova/opus-mt-en-zh', { dtype: 'q8' })
const chunks = []
for (const chunk of transcript.chunks) {
  const text = chunk.text.trim()
  if (!text || chunk.timestamp[1] <= chunk.timestamp[0]) continue
  const result = await translator(text)
  chunks.push({ start: chunk.timestamp[0], end: chunk.timestamp[1], en: text, zh: result[0].translation_text })
}
await writeFile(output, JSON.stringify({ source: input, translationStatus: 'ai_generated_pending_review', chunks }, null, 2))
