import { createWriteStream, existsSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { spawnSync } from 'node:child_process'
import ffmpegPath from 'ffmpeg-static'

const allItems = JSON.parse(await readFile('content/public-domain-video-import.json', 'utf8'))
const requestedIds = process.argv.slice(2)
const items = requestedIds.length ? allItems.filter((item) => requestedIds.includes(item.id)) : allItems
if (!items.length) throw new Error('No matching public-domain video ids were requested')
const rawDir = 'tmp/public-domain-source'
const outputDir = 'public/media/library'
await mkdir(rawDir, { recursive: true })
await mkdir(outputDir, { recursive: true })

async function download(url, target) {
  if (existsSync(target)) return
  const response = await fetch(url)
  if (!response.ok || !response.body) throw new Error(`Download failed: ${response.status} ${url}`)
  const output = createWriteStream(target)
  await new Promise((resolve, reject) => {
    response.body.pipeTo(new WritableStream({
      write(chunk) { output.write(chunk) },
      close() { output.end(); resolve() },
      abort(error) { output.destroy(error); reject(error) },
    })).catch(reject)
  })
}

for (const item of items) {
  const raw = join(rawDir, `${item.id}.webm`)
  const target = join(outputDir, `${item.id}.mp4`)
  console.log(`Importing ${item.id}`)
  await download(item.sourceUrl, raw)
  if (!existsSync(target)) {
    const conversion = spawnSync(ffmpegPath, [
      '-y', '-i', raw, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '24',
      '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', target,
    ], { stdio: 'inherit' })
    if (conversion.status !== 0) throw new Error(`Transcode failed: ${item.id}`)
  }
  item.video = `/${target.replace(/^public/, '').replaceAll('\\', '/')}`
  item.status = 'playable'
}

const completed = allItems.map((item) => {
  const target = join(outputDir, `${item.id}.mp4`)
  return existsSync(target)
    ? { ...item, video: `/${target.replace(/^public/, '').replaceAll('\\', '/')}`, status: 'playable' }
    : { ...item, status: 'pending_import' }
})
await mkdir(dirname('content/generated/playable-video-library.json'), { recursive: true })
await writeFile('content/generated/playable-video-library.json', JSON.stringify(completed, null, 2))
console.log(`Imported ${items.length} playable public-domain video sources.`)
