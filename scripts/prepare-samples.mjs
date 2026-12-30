import { readFile, writeFile } from 'node:fs/promises'
import { strFromU8, unzipSync } from 'fflate'
import sharp from 'sharp'

// Rebuild only from the corresponding KomaYomi demo archive.
// Keep the lettering from each supplied edition. The frame coordinates below
// are measured on a 720-unit-wide grid regardless of the scan's resolution.
const source = process.argv[2]
if (!source) throw Error('Pass the path to demo-project.mnproj')
const archive = await readFile(source)
const json = (data) => JSON.parse(strFromU8(data))
const inventory = json(
  unzipSync(archive, { filter: (f) => f.name === 'manifest.json' })['manifest.json'],
).inventory
const selected = { 'gochiusa-14': '172', 'oomuroke-08': '106', 'yuruyuri-24': '199' }
const images = inventory.images.filter(
  (i) => selected[i.volume] === i.chapter && ['ja', 'zh', 'en'].includes(i.lang),
)
const path = (i) => 'pages/' + i.volume + '/' + i.chapter + '/' + i.pageIndex + '.json'
const keep = new Set(images.flatMap((i) => [path(i), i.asset]))
const files = unzipSync(archive, { filter: (f) => keep.has(f.name) })

// Frame all three editions together. Lettering, speech balloons and effects
// sometimes extend beyond the ruled panel in only one of the three scans.
function refineFrames(volume, page, frames) {
  if (volume === 'gochiusa-14') {
    if (page === 1) frames[2] = [38, 69, 324, 246] // Christmas sidebar
    if (page === 2) frames[2] = [358, 519, 322, 227] // OH!
    if (page === 4) frames[0] = [359, 40, 308, 248]
    if (page === 6) {
      frames[0] = [359, 36, 317, 252]
      frames[4] = [50, 44, 297, 244]
    }
    if (page === 7) {
      frames[1] = [375, 292, 326, 232] // Ta Da
      frames[4] = [65, 25, 320, 263] // Chapter heading
    }
    if (page === 8) {
      // Keep the page-wide publisher's footer outside both close-ups.
      frames[3] = [358, 755, 297, 216]
      frames[7] = [49, 755, 297, 216]
    }
  }
  if (volume === 'oomuroke-08' && page === 1) frames[0] = [59, 70, 629, 506]
  if (volume === 'yuruyuri-24') {
    // Follow each row separately on p.2. Keep the pair in a single wide shot on p.6.
    if (page === 2) frames.splice(1, 1, [57, 325, 604, 310], [57, 636, 655, 336])
    if (page === 6) frames.splice(3, 2, [56, 586, 608, 437])
  }
}

// Compare the same artwork, not the page edges. Different editions have
// different binding margins on recto and verso. These measurements from the
// supplied scans include the net alignment, so don't apply reader offsets twice.
function editionFrames(volume, page, lang, frames) {
  let sx = 1,
    sy = 1,
    dx = 0,
    dy = 0
  if (volume === 'oomuroke-08' && lang === 'zh') {
    sx = 1.0121
    sy = 1.0115
    dx = page === 1 ? -5.2 : page % 2 ? 5.7 : -14.4
    dy = page === 1 ? 9.2 : -0.4
  }
  if (volume === 'yuruyuri-24') {
    // Both translated covers put the title below the illustration and add
    // a masthead above. Include both in this single opening shot.
    if (page === 1) return [[32, 55, 656, 934]]
    sx = 1.0061
    sy = 1.006
    dx = page % 2 ? 7.75 : -12.4
    dy = 1.75
  }
  return frames.map(([x, y, w, h]) => [x * sx + dx, y * sy + dy, w * sx, h * sy].map(Math.round))
}

async function exportPage(image, stem) {
  const { width, height } = await sharp(files[image.asset])
    .webp({ quality: 93 })
    .toFile('public/demo/' + stem + '.webp')
  return { width, height, src: './demo/' + stem + '.webp' }
}

const catalog = {}
let n = 0
let variants = 0
for (const volume of Object.keys(selected)) {
  const pages = (catalog[volume] = [])
  const book = images.filter((i) => i.volume === volume)
  for (const image of book.filter((i) => i.lang === 'ja').sort((a, b) => a.pageIndex - b.pageIndex)) {
    if (image.pageIndex !== pages.length) throw Error('Missing page')
    const page = await exportPage(image, ++n)
    const { width, height } = page
    const frames = json(files[path(image)]).panels.map(({ rect: { x, y, w, h } }) =>
      [x * 720, (y * 720 * height) / width, w * 720, (h * 720 * height) / width].map(Math.round),
    )
    refineFrames(volume, image.pageIndex + 1, frames)
    const editions = {}
    for (const lang of ['zh', 'en']) {
      const scan = book.find((i) => i.pageIndex === image.pageIndex && i.lang === lang)
      if (!scan) continue
      editions[lang] = {
        ...(await exportPage(scan, n + '-' + lang)),
        frames: editionFrames(volume, image.pageIndex + 1, lang, frames),
      }
      variants++
    }
    pages.push({ ...page, frames, ...(Object.keys(editions).length ? { editions } : {}) })
  }
  console.log(
    volume,
    pages.length,
    pages.reduce((sum, p) => sum + p.frames.length, 0),
  )
}
if (n !== 30 || variants !== 56) throw Error('Unexpected page or edition count')
await writeFile('src/samples/panels.json', JSON.stringify(catalog) + '\n')
