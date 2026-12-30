import { test, expect, vi } from 'vitest'
import { addReading, makeCaption, frame, makeShot, blank, demo } from '../src/core/model'
import { duration } from '../src/core/render'
import { cutOffText, excerpt } from '../src/core/excerpt'
import { videoPages } from '../src/core/video'
import { parseManifest } from '../src/core/manifest'

function story() {
  const p = blank('Guide')
  const pages = ['01', '02'].map((id) => ({ id, name: id, src: id + '.webp', width: 720, height: 1280 }))
  p.pages = pages
  p.shots = [pages[0], pages[0], pages[1]].map((pg) => makeShot(pg, p.ratio, frame(pg, p.ratio)))
  p.captions = p.shots.map((s, i) => makeCaption(pages[i === 2 ? 1 : 0], s.id, 'Layer ' + i, 100, 200, 300))
  p.captions.push(makeCaption(pages[0], null, 'First page', 100, 200, 300))
  return p
}

test('extracting a range keeps only its source images and applicable text', () => {
  const p = story(),
    copy = structuredClone(p)
  expect(excerpt(p, 'all', 1)).toBe(p)
  const clip = parseManifest(excerpt(p, 'range', 1, 1, 2))
  expect(clip.shots).toHaveLength(2)
  expect(clip.captions.map((c) => c.text)).toEqual(['Layer 1', 'Layer 2', 'First page'])
  expect(duration(clip)).toBe(5.2)
  const shot = excerpt(p, 'shot', 1)
  expect(shot.pages.map((pg) => pg.id)).toEqual(['01'])
  expect(shot.captions.map((c) => c.text)).toEqual(['Layer 1', 'First page'])
  expect(duration(shot)).toBe(2)
  expect(p).toEqual(copy)
})
test('a page uses the current reading even for a shared original. Full readings keep only their own images', () => {
  const p = addReading(story(), 'zh')
  const page = excerpt(p, 'page', 4)
  expect(page.shots.map((s) => s.reading)).toEqual(['zh', 'zh'])
  expect(page.captions.map((c) => c.text)).toEqual(['First page'])
  const book = demo('gochiusa-14')
  const zh = excerpt(book, 'zh', 0)
  expect(zh.pages).toHaveLength(8)
  expect(zh.shots).toHaveLength(61)
  expect(zh.pages.every((pg) => pg.edition === 'zh')).toBe(true)
  expect(zh.shots.every((s) => s.reading === 'zh')).toBe(true)
})
test('a standalone motion-only shot remains visible and timing warnings account for transitions and page text', () => {
  const p = story()
  p.shots[1].hold = 0
  expect(duration(excerpt(p, 'shot', 1))).toBe(1.2)
  p.shots[1].hold = 2
  p.captions[1].delay = 2.4
  p.captions[3].delay = 4.4
  expect(cutOffText(p)).toEqual([])
  expect(cutOffText(excerpt(p, 'shot', 1))).toEqual([0])
  p.captions[1].reveal = true
  expect(cutOffText(p)).toEqual([1])
})
test('the video encoder only retains images required for the current shot and an incoming fade', async () => {
  const p = story()
  const image = class {
    onload?: () => void
    set src(_v: string) {
      queueMicrotask(() => this.onload?.())
    }
  }
  vi.stubGlobal('Image', image)
  try {
    p.shots.push({ ...p.shots[1], id: 'last', transition: 'cut' })
    const { prepare, images } = videoPages(p, new AbortController().signal)
    expect(images.size).toBe(0)
    await prepare(0)
    expect([...images.keys()]).toEqual(['01'])
    await prepare(5.3)
    expect([...images.keys()]).toEqual(['01', '02'])
    await prepare(8.5)
    expect([...images.keys()]).toEqual(['01'])
  } finally {
    vi.unstubAllGlobals()
  }
})
