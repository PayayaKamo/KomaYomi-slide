import { aspect, type Caption, type Page, type Project, type Reading, type Shot } from '../core/types'
import panels from './panels.json'
import holds from './holds.json'

export const samples = [
  { id: 'gochiusa-14', chapter: 172, ratio: '4:3', position: '78%' },
  { id: 'oomuroke-08', chapter: 106, ratio: '1:1', position: '19%' },
  { id: 'yuruyuri-24', chapter: 199, ratio: '1:1', position: '39%' },
] as const
export type SampleId = keyof typeof panels
export const readings = {
  all: ['ja', 'zh', 'en'],
  zh: ['ja', 'zh'],
  en: ['ja', 'en'],
  'ja-only': ['ja'],
  'zh-only': ['zh'],
  'en-only': ['en'],
} as const
export type Mode = keyof typeof readings
export function galleryEntry(id: SampleId) {
  return { cover: panels[id][0].src, count: panels[id].length }
}

interface Artwork {
  src: string
  width: number
  height: number
  frames: number[][]
}
type Source = Artwork & { editions?: Partial<Record<Reading, Artwork>> }
function crop([x, y, w, h]: number[], ratio: number, scale: number) {
  const width = Math.max(w, h * ratio) * 1.04
  return { x: (x + (w - width) / 2) * scale, y: (y + (h - width / ratio) / 2) * scale, width: width * scale }
}

// The last two pages have no translated scans. Keep the single existing note
// on the penultimate page and preserve the logo on the last one.
function missingLine(shot: Shot, reading: Reading, scale: number): Caption {
  return {
    id: shot.id + '-0',
    pageId: shot.pageId,
    shotId: shot.id,
    text: reading === 'zh' ? '这让我怎么办啊……' : 'What am I supposed to do with these…?',
    x: 113.5 * scale,
    y: 753.5 * scale,
    box: { width: 75 * scale, height: 111 * scale },
    vertical: reading === 'zh',
    size: Math.round(18 * scale),
    color: '#17151b',
    background: '#ffffff',
    font: 'sans',
    bold: reading === 'en',
    effect: 'none',
    delay: 0,
    duration: 0,
  }
}

// The guide's two-shot exercise reuses the existing note and the unlettered
// edition fallback. Keep the three complete chapters unchanged.
export function revealExample(language: 'zh' | 'en'): Project {
  const book = demo('yuruyuri-24', 'ja-only')
  const pages = book.pages.slice(-2)
  const shots = book.shots.filter((s) => pages.some((pg) => pg.id === s.pageId))
  const note = missingLine(shots[0], language, pages[0].width / 720)
  return {
    ...book,
    name: 'yuruyuri-24 · JA → ' + language.toUpperCase(),
    pages,
    shots: [{ ...shots[0], transition: 'cut', move: 0, hold: 5.5 }, shots[1]],
    captions: [{ ...note, reveal: true, delay: 1.4, effect: 'fade', duration: 0.35 }],
  }
}

export function demo(id: SampleId = 'gochiusa-14', mode: Mode = 'all'): Project {
  const { chapter, ratio } = samples.find((s) => s.id === id)!
  const pages: Page[] = [],
    shots: Shot[] = [],
    captions: Caption[] = []
  const order: readonly Reading[] = readings[mode]
  for (const reading of order) {
    panels[id].forEach((source: Source, i) => {
      const artwork = source.editions?.[reading] ?? source
      const { src, width, height, frames } = artwork
      const group = 'p' + (i + 1)
      const pageId = reading + '-' + group
      const num = String(i + 1).padStart(2, '0')
      pages.push({ id: pageId, group, edition: reading, name: num + '.webp', width, height, src })
      frames.forEach((frame, j) => {
        const shot: Shot = {
          id: pageId + '-' + (j + 1),
          pageId,
          reading,
          panelId: group + '-' + (j + 1),
          name: reading.toUpperCase() + ' · ' + num + '.' + (j + 1),
          ...crop(frame, aspect(ratio), width / 720),
          move: j ? 1.05 : 0.8,
          hold: holds[id][i][j],
          transition: j ? 'move' : i ? 'fade' : 'cut',
          curve: j % 2 ? 5 : -5,
          easing: 'smooth',
        }
        shots.push(shot)
        if (reading !== 'ja' && artwork === source && id === 'yuruyuri-24' && i === 12 && j === 0)
          captions.push(missingLine(shot, reading, width / 720))
      })
    })
  }
  return {
    version: 1,
    name: id + ' · ' + chapter + ' · ' + order.join('-').toUpperCase(),
    ratio,
    pages,
    shots,
    captions,
  }
}
