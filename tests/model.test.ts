import { describe, expect, it } from 'vitest'
import { aspect } from '../src/core/types'
import { changeRatio, demo, frame, makeShot, ratios, reframe } from '../src/core/model'
import { parseManifest } from '../src/core/manifest'

describe('composition during editing', () => {
  it('can switch between portrait and landscape repeatedly without eating into a crop', () => {
    const p = demo()
    let draft = p
    for (const ratio of [...ratios, ...ratios, '16:9'] as const) {
      draft = changeRatio(draft, ratio)
      for (const [i, s] of draft.shots.entries()) {
        const original = p.shots[i]
        expect(s.x + s.width / 2).toBeCloseTo(original.x + original.width / 2)
        expect(s.y + s.width / (2 * aspect(ratio))).toBeCloseTo(
          original.y + original.width / (2 * aspect(p.ratio)),
        )
        expect(s.x).toBeGreaterThanOrEqual(-1e-5)
        expect(s.x + s.width).toBeLessThanOrEqual(1536.0001)
        expect(s.y).toBeGreaterThanOrEqual(-1e-5)
        expect(s.y + s.width / aspect(ratio)).toBeLessThanOrEqual(1024.0001)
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
    const p = demo()
    const page = p.pages[0]
    const shot = makeShot(page, p.ratio)
    for (const ratio of ratios) {
      const next = changeRatio({ ...p, shots: [shot], captions: [] }, ratio)
      expect(next.shots[0]).toMatchObject(frame(page, ratio))
    }
  })
  it('retains the screen position and size of pinned text during a drag and zoom', () => {
    const p = demo(),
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
