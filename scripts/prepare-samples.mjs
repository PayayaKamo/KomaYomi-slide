import { readFile, writeFile } from 'node:fs/promises'
import { strFromU8, unzipSync } from 'fflate'
import sharp from 'sharp'

// Rebuild only from the corresponding KomaYomi demo archive.
// Translations and reading order corrections are maintained separately.
const source = process.argv[2]
if (!source) throw Error('Pass the path to demo-project.mnproj')
const archive = await readFile(source)
const json = (data) => JSON.parse(strFromU8(data))
const inventory = json(
  unzipSync(archive, { filter: (f) => f.name === 'manifest.json' })['manifest.json'],
).inventory
const selected = { 'gochiusa-14': '172', 'oomuroke-08': '106', 'yuruyuri-24': '199' }
const images = inventory.images.filter((i) => i.lang === 'ja' && selected[i.volume] === i.chapter)
const path = (i) => 'pages/' + i.volume + '/' + i.chapter + '/' + i.pageIndex + '.json'
const keep = new Set(images.flatMap((i) => [path(i), i.asset]))
const files = unzipSync(archive, { filter: (f) => keep.has(f.name) })
const catalog = {}
let n = 0
for (const volume of Object.keys(selected)) {
  const pages = (catalog[volume] = [])
  for (const image of images.filter((i) => i.volume === volume).sort((a, b) => a.pageIndex - b.pageIndex)) {
    if (image.pageIndex !== pages.length) throw Error('Missing page')
    const { width, height } = await sharp(files[image.asset])
      .webp({ quality: 93 })
      .toFile('public/demo/' + ++n + '.webp')
    const frames = json(files[path(image)]).panels.map(({ rect: { x, y, w, h } }) =>
      [x * 720, (y * 720 * height) / width, w * 720, (h * 720 * height) / width].map(Math.round),
    )
    if (volume === 'yuruyuri-24') {
      // Follow each row separately on p.2. Keep the pair in a single wide shot on p.6.
      if (image.pageIndex === 1) frames.splice(1, 1, [57, 325, 604, 310], [57, 636, 655, 336])
      if (image.pageIndex === 5) frames.splice(3, 2, [56, 586, 608, 437])
    }
    pages.push({ width, height, src: './demo/' + n + '.webp', frames })
  }
  console.log(
    volume,
    pages.length,
    pages.reduce((sum, p) => sum + p.frames.length, 0),
  )
}
if (n !== 30) throw Error('Unexpected page count')
await writeFile('src/samples/panels.json', JSON.stringify(catalog) + '\n')
