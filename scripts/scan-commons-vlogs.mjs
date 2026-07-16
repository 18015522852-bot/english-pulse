import { readFile, writeFile } from 'node:fs/promises'

const input = JSON.parse(await readFile('commons-vlog-candidates.json', 'utf8'))
const titles = input.query.search
  .map(item => item.title)
  .filter(title => /\.(webm|ogv|mp4)$/i.test(title))

const results = []
for (let index = 0; index < titles.length; index += 20) {
  const batch = titles.slice(index, index + 20)
  const params = new URLSearchParams({
    action: 'query',
    titles: batch.join('|'),
    prop: 'videoinfo|imageinfo',
    viprop: 'url|size|duration|mediatype|commonmetadata',
    iiprop: 'extmetadata',
    format: 'json',
    origin: '*',
  })
  const response = await fetch(`https://commons.wikimedia.org/w/api.php?${params}`)
  if (!response.ok) throw new Error(`Commons API returned ${response.status}`)
  const payload = await response.json()
  for (const page of Object.values(payload.query?.pages ?? {})) {
    const video = page.videoinfo?.[0]
    const image = page.imageinfo?.[0]
    const software = Object.fromEntries((video?.commonmetadata ?? []).map(item => [item.name, item.value]))
    results.push({
      title: page.title,
      url: video?.url,
      duration: video?.duration ?? 0,
      size: video?.size ?? 0,
      license: image?.extmetadata?.UsageTerms?.value ?? '',
      language: image?.extmetadata?.LanguageCode?.value ?? '',
      categories: image?.extmetadata?.Categories?.value ?? '',
      software,
    })
  }
  console.log(`Scanned ${Math.min(index + batch.length, titles.length)} of ${titles.length}`)
}

const eligible = results.filter(item => {
  const license = item.license.toLowerCase()
  const allowedLicense = license.includes('public domain') || license.includes('creative commons attribution')
  const english = /english|eng/i.test(`${item.language} ${item.categories} ${item.title}`)
  return item.duration >= 300 && allowedLicense && english
})
await writeFile('content/generated/commons-vlog-scan.json', JSON.stringify({ scannedAt: new Date().toISOString(), results, eligible }, null, 2))
console.log(`Found ${eligible.length} eligible English Vlogs at least five minutes long.`)
console.table(eligible.map(item => ({
  title: item.title.replace('File:', '').slice(0, 70),
  minutes: (item.duration / 60).toFixed(1),
  license: item.license,
  sizeMB: (item.size / 1024 / 1024).toFixed(1),
})))
