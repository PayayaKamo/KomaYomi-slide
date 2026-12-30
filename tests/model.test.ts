import { describe, expect, it } from 'vitest'
import { aspect, type Project } from '../src/core/types'
import { blank, changeRatio, frame, makeCaption, makeShot, ratios, reframe } from '../src/core/model'
import { parseManifest } from '../src/core/manifest'

// Deliberately keep these crops inside the art. Sample panels can include
// gutters outside the page, and speech balloons are never pinned to the screen.
function composition(): Project {
  const project = blank('Composition')
  const pages = [
    { id: 'landscape', name: 'Wide', width: 1536, height: 1024, src: 'wide.webp' },
    { id: 'portrait', name: 'Tall', width: 1080, height: 1550, src: 'tall.webp' },
  ]
  const shots = [
    makeShot(pages[0], project.ratio, { x: 0, y: 0, width: 960 }),
    makeShot(pages[0], project.ratio, { x: 448, y: 332, width: 640 }),
    makeShot(pages[0], project.ratio, { x: 736, y: 574, width: 800 }),
    makeShot(pages[1], project.ratio, { x: 600, y: 32, width: 480 }),
    makeShot(pages[1], project.ratio, { x: 48, y: 550, width: 864 }),
    makeShot(pages[1], project.ratio, { x: 0, y: 1190, width: 640 }),
  ]
  const captions = shots.map((s) => {
    const page = pages.find((p) => p.id === s.pageId)!
    return { ...makeCaption(page, s.id, '字幕', s.x + 80, s.y + 100, s.width), fixed: true }
  })
  return {
    ...project,
    pages,
    shots,
    captions: [...captions, makeCaption(pages[0], null, 'Title', 320, 140, 640)],
  }
}

describe('composition during editing', () => {
  it('can switch between portrait and landscape repeatedly without eating into a crop', () => {
    const p = composition()
    let draft = p
    for (const ratio of [...ratios, ...ratios, '16:9'] as const) {
      draft = changeRatio(draft, ratio)
      for (const [i, s] of draft.shots.entries()) {
        const original = p.shots[i]
        const page = p.pages.find((pg) => pg.id === original.pageId)!
        expect(s.x + s.width / 2).toBeCloseTo(original.x + original.width / 2)
        expect(s.y + s.width / (2 * aspect(ratio))).toBeCloseTo(
          original.y + original.width / (2 * aspect(p.ratio)),
        )
        expect(s.x).toBeGreaterThanOrEqual(-1e-5)
        expect(s.x + s.width).toBeLessThanOrEqual(page.width + 1e-5)
        expect(s.y).toBeGreaterThanOrEqual(-1e-5)
        expect(s.y + s.width / aspect(ratio)).toBeLessThanOrEqual(page.height + 1e-5)
      }
    }
    for (const [i, shot] of p.shots.entries()) expect(draft.shots[i].width).toBeCloseTo(shot.width)
    for (const [i, c] of p.captions.entries()) {
      const current = draft.captions[i]
      expect(current.size).toBeCloseTo(c.size)
      expect(current.x).toBeCloseTo(c.x)
      expect(current.y).toBeCloseTo(c.y)
    }
    expect(parseManifest(draft)).toEqual(draft)
  })
  it('keeps full-page shots uncropped in all aspect ratios', () => {
    const p = composition()
    for (const page of p.pages) {
      const shot = makeShot(page, p.ratio)
      for (const ratio of ratios) {
        const next = changeRatio({ ...p, shots: [shot], captions: [] }, ratio)
        expect(next.shots[0]).toMatchObject(frame(page, ratio))
      }
    }
  })
  it('retains the screen position and size of pinned text during a drag and zoom', () => {
    const p = composition(),
      caption = p.captions.find((c) => c.fixed)!
    const shot = p.shots.find((s) => s.id === caption.shotId)!
    const printed = { ...caption, id: 'on-art', fixed: false }
    const target = { x: 240, y: 170, width: shot.width / 2 }
    const next = reframe({ ...p, captions: [caption, printed] }, shot.id, target)
    const moved = next.captions[0]
    expect(moved.size).toBe(caption.size / 2)
    expect((moved.x - target.x) / target.width).toBeCloseTo((caption.x - shot.x) / shot.width)
    expect((moved.y - target.y) / target.width).toBeCloseTo((caption.y - shot.y) / shot.width)
    expect(next.captions[1]).toBe(printed)
    expect(reframe(p, shot.id, { move: 2 }).captions).toBe(p.captions)
  })
})
