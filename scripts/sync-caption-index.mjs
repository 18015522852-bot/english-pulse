import { readdir, readFile, writeFile } from 'node:fs/promises'

const directory = 'src/data/captions'
const files = (await readdir(directory)).filter(file => file.endsWith('.json'))
const entries = await Promise.all(files.map(async file => JSON.parse(await readFile(`${directory}/${file}`, 'utf8'))))
const bySource = Object.fromEntries(entries.map(entry => [entry.sourceId, entry.captions]))
await writeFile('src/data/generated-captions.json', JSON.stringify(bySource, null, 2))
console.log(`Indexed ${entries.length} caption files.`)
