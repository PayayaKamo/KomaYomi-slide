import { describe, it, expect } from 'vitest'
import { demo, readings, type Mode, type SampleId } from '../src/samples'
import { parseManifest } from '../src/core/manifest'
import { pageLayers, moveDuration } from '../src/core/render'
import { linkedShots } from '../src/core/readings'
import { addReading, makeCaption } from '../src/core/model'
import { wrapBalloon } from '../src/core/balloon'

const chapters: [SampleId, number, number][] = [
  ['gochiusa-14', 8, 61],
  ['oomuroke-08', 8, 37],
  ['yuruyuri-24', 14, 56],
]
describe.each(chapters)('%s', (id, count, shots) => {
  it('uses supplied artwork and pairs corresponding panels with identical timing', () => {
    const p = demo(id)
    expect(parseManifest(p)).toEqual(p)
    expect(p.pages).toHaveLength(count * 3)
    expect(new Set(p.pages.map((pg) => pg.group)).size).toBe(count)
    expect(new Set(p.pages.map((page) => page.src)).size).toBe(count * 3 - (id === 'yuruyuri-24' ? 4 : 0))
    expect(p.captions.length).toBe(id === 'yuruyuri-24' ? 2 : 0)
    expect(p.shots).toHaveLength(shots * 3)
    for (let i = 0; i < shots; i++) {
      const ja = p.shots[i]
      expect(ja.reading).toBe('ja')
      expect(pageLayers(p, ja)).toHaveLength(0)
      const { panelId, move, hold, transition } = ja
      expect(linkedShots(p.shots, i)).toEqual({ ja: i, zh: i + shots, en: i + 2 * shots })
      expect(hold).toBeGreaterThan(0)
      const zh = p.shots[i + shots],
        en = p.shots[i + shots * 2]
      expect(zh).toMatchObject({ panelId, move, hold, transition, reading: 'zh' })
      expect(en).toMatchObject({ panelId, move, hold, transition, reading: 'en' })
      const lines = (s: typeof zh) => p.captions.filter((c) => c.shotId === s.id)
      expect(lines(zh).length).toBe(lines(en).length)
      for (const s of [zh, en]) {
        const index = p.shots.indexOf(s)
        const artwork = p.pages.find((pg) => pg.id === s.pageId)!
        expect(artwork.edition).toBe(s.reading)
        if (id !== 'yuruyuri-24' || i < shots - 2) {
          expect(artwork.src.endsWith('-' + s.reading + '.webp')).toBe(true)
          expect(lines(s)).toHaveLength(0)
        }
        for (const c of lines(s)) {
          expect(c.text.trim()).toBeTruthy()
          expect(c.delay + c.duration).toBeLessThan(moveDuration(p, index) + s.hold)
          const page = p.pages.find((pg) => pg.id === s.pageId)!
          expect(c.x - c.box!.width / 2).toBeGreaterThanOrEqual(-0.01)
          expect(c.y - c.box!.height / 2).toBeGreaterThanOrEqual(-0.01)
          expect(c.x + c.box!.width / 2).toBeLessThanOrEqual(page.width + 0.5)
          expect(c.y + c.box!.height / 2).toBeLessThanOrEqual(page.height + 0.5)
        }
      }
    }
  })
  it('supports each pair and language-only export without leftover captions', () => {
    for (const mode of Object.keys(readings) as Mode[]) {
      const p = demo(id, mode)
      expect(Array.from(new Set(p.shots.map((s) => s.reading)))).toEqual(readings[mode])
      expect(p.shots.length).toBe(shots * readings[mode].length)
      const owners = new Set(p.shots.filter((s) => s.reading !== 'ja').map((s) => s.id))
      expect(p.captions.every((c) => c.shotId && owners.has(c.shotId))).toBe(true)
    }
  })
})

it('keeps masks on the page across moves and resolves text timing on seek', () => {
  const p = demo()
  const first = p.shots.findIndex((s) => s.reading === 'zh')
  const page = p.pages.find((pg) => pg.id === p.shots[first].pageId)!
  p.captions = [first, first, first + 1].map((i) => ({
    ...makeCaption(page, p.shots[i].id, 'sample', 100, 100, 400),
    box: { width: 100, height: 100 },
  }))
  const a = pageLayers(p, p.shots[first])
  const b = pageLayers(p, p.shots[first + 1])
  expect(a.every(({ caption }) => caption.shotId?.startsWith('zh-'))).toBe(true)
  expect(a.filter((l) => l.offset === 0)).toHaveLength(2)
  expect(a.some((l) => l.offset > 0)).toBe(true)
  expect(b.filter((l) => l.offset < 0)).toHaveLength(2)
  expect(b.map((l) => l.caption)).toEqual(a.map((l) => l.caption))
})

it('copies the Japanese path when adding a translation, leaving the source intact', () => {
  const base = demo('oomuroke-08', 'ja-only')
  const p = { ...base, shots: base.shots.map((s) => ({ ...s, reading: undefined })) }
  const zh = addReading(p, 'zh')
  const en = addReading(zh, 'en')
  expect(parseManifest(en).shots.length).toBe(p.shots.length * 3)
  expect(p.shots[0].reading).toBeUndefined()
  expect(en.shots[0].reading).toBe('ja')
  expect(en.shots.at(-1)).toMatchObject({ reading: 'en', x: p.shots.at(-1)!.x })
  expect(addReading(en, 'zh')).toBe(en)
  expect(() => parseManifest({ ...en, shots: [{ ...en.shots[0], reading: 'other' }] })).toThrow()
  const q = demo('yuruyuri-24')
  q.captions[0].box!.width = -1
  expect(() => parseManifest(q)).toThrow()
})

it('pairs legacy shots on one page by ordinal, and preserves new links after a reorder', () => {
  const p = demo()
  const rev = p.shots.slice().reverse()
  const match = linkedShots(rev, rev.length - 2)
  expect(rev[match.zh!].name).toBe('ZH · 01.2')
  const old = p.shots.map((s) => ({ ...s, panelId: undefined, pageId: s.pageId.slice(3) }))
  expect(linkedShots(old, 7)).toEqual({ ja: 7, zh: 68, en: 129 })
  const missing = p.shots.filter((s) => s.id !== 'zh-p1-1')
  expect(linkedShots(missing, 0).zh).toBeUndefined()
})

it('keeps CJK punctuation attached and short English words intact', () => {
  const measure = (s: string) => s.length / 2
  const zh = wrapBalloon('快看，这里！', 3, 3, true, measure)
  expect(zh.join('')).toBe('快看，这里！')
  expect(zh.every((l) => !/^[，！]/.test(l))).toBe(true)
  expect(wrapBalloon('A date?!', 2, 5, false, measure)).toEqual(['A', 'date?!'])
})
