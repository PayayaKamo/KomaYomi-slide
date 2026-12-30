import { aspect, type Caption, type Project, type Reading, type Shot } from '../core/types'
import panels from './panels.json'
import gochi from './gochiusa-14.json'
import oomuro from './oomuroke-08.json'
import yuru from './yuruyuri-24.json'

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

// The reading project's panels and hand-placed masks share a 720-unit wide grid.
// Optional colors specify the paper and ink. Margin notes do not widen a shot.
type Balloon = [
  x: number,
  y: number,
  w: number,
  h: number,
  zh: string,
  en: string,
  paper?: string | null,
  ink?: string | null,
  margin?: boolean,
]
const text = { 'gochiusa-14': gochi, 'oomuroke-08': oomuro, 'yuruyuri-24': yuru } as Record<
  SampleId,
  Balloon[][]
>
function panelFor(frames: number[][], [x, y, w, h]: Balloon) {
  let best = -Infinity,
    target = 0
  frames.forEach(([a, b, u, v], i) => {
    const overlap =
      Math.max(0, Math.min(x + w, a + u) - Math.max(x, a)) *
      Math.max(0, Math.min(y + h, b + v) - Math.max(y, b))
    const distance = Math.hypot(x + w / 2 - a - u / 2, y + h / 2 - b - v / 2)
    const score = overlap / (w * h) - distance / 10000
    if (score > best) {
      target = i
      best = score
    }
  })
  return target
}
function crop([x, y, w, h]: number[], boxes: Balloon[], ratio: number, scale: number) {
  let left = x,
    right = x + w,
    top = y,
    bottom = y + h
  for (const [a, b, u, v, , , , , margin] of boxes) {
    if (margin) continue
    left = Math.min(left, a)
    right = Math.max(right, a + u)
    top = Math.min(top, b)
    bottom = Math.max(bottom, b + v)
  }
  const width = Math.max(right - left, (bottom - top) * ratio) * 1.04
  return {
    x: ((left + right - width) / 2) * scale,
    y: ((top + bottom - width / ratio) / 2) * scale,
    width: width * scale,
  }
}

function translate(shot: Shot, box: Balloon, i: number, scale: number): Caption {
  const [x, y, w, h, zh, en, paper, ink, margin] = box
  const chinese = shot.reading === 'zh'
  const text = chinese ? zh : en
  return {
    id: shot.id + '-' + i,
    pageId: shot.pageId,
    shotId: shot.id,
    text,
    x: (x + w / 2) * scale,
    y: (y + h / 2) * scale,
    box: { width: w * scale, height: h * scale },
    vertical: chinese && w / h < 1.7,
    size: Math.round((Math.min(w, h) > 100 ? 24 : 18) * scale),
    color: ink ?? '#17151b',
    background: paper ?? '#ffffff',
    font: 'sans',
    bold: !chinese,
    effect: margin ? 'none' : 'type',
    delay: margin ? 0 : 0.24 + i * 0.32,
    duration: margin ? 0 : Math.min(1.35, 0.4 + text.length * (chinese ? 0.052 : 0.027)),
  }
}

export function demo(id: SampleId = 'gochiusa-14', mode: Mode = 'all'): Project {
  const { chapter, ratio } = samples.find((s) => s.id === id)!
  const pages = panels[id].map(({ width, height, src }, i) => ({
    id: 'p' + (i + 1),
    name: String(i + 1).padStart(2, '0') + '.webp',
    src,
    width,
    height,
  }))
  const shots: Shot[] = [],
    captions: Caption[] = []
  const order: readonly Reading[] = readings[mode]
  for (const reading of order) {
    panels[id].forEach(({ width, frames }, i) => {
      const page = pages[i],
        scale = width / 720
      const groups = frames.map(() => [] as Balloon[])
      for (const item of text[id][i]) groups[panelFor(frames, item)].push(item)
      frames.forEach((frame, j) => {
        const lines = groups[j]
        const letters = lines.reduce((sum, b) => sum + (b[8] ? 0 : b[4].length), 0)
        const shot: Shot = {
          id: reading + '-' + page.id + '-' + (j + 1),
          pageId: page.id,
          reading,
          name: reading.toUpperCase() + ' · ' + page.name.slice(0, 2) + '.' + (j + 1),
          ...crop(frame, lines, aspect(ratio), scale),
          move: j ? 1.05 : 0.8,
          hold: Math.round(Math.min(9, 2.2 + letters * 0.13) * 10) / 10,
          transition: j ? 'move' : i ? 'fade' : 'cut',
          curve: j % 2 ? 5 : -5,
          easing: 'smooth',
        }
        shots.push(shot)
        if (reading !== 'ja') {
          lines.forEach((line, n) => {
            const caption = translate(shot, line, n, scale)
            captions.push(caption)
            shot.hold = Math.max(
              shot.hold,
              Math.ceil((caption.delay + caption.duration + 1.2 - (shots.length > 1 ? shot.move : 0)) * 10) /
                10,
            )
          })
        }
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
