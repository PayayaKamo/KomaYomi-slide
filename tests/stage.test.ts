import { describe, expect, it } from 'vitest'
import {
  cameraPath,
  fitScale,
  newFrame,
  onPage,
  onStage,
  origin,
  panForAnchor,
  resizeFrame,
  viewAt,
} from '../src/components/stageGeometry'

describe('stage coordinates', () => {
  const size = { width: 960, height: 612 }
  const page = { width: 900, height: 1080 }
  const scale = fitScale(size, page)
  const view = viewAt(size, page, scale, origin)

  it('fits a page with even margins, including in a narrow viewport', () => {
    expect(scale).toBe(0.5)
    expect(view).toEqual({ x: 255, y: 36, scale: 0.5 })
    const portrait = { width: 300, height: 550 }
    const phone = viewAt(portrait, page, fitScale(portrait, page), origin)
    expect(phone.x).toBeCloseTo(24)
    expect(phone.y).toBeGreaterThan(phone.x)
  })

  it('leaves the page point under the cursor when zooming or pinching', () => {
    const source = onPage({ x: 305, y: 136 }, view)
    expect(source).toEqual({ x: 100, y: 200 })
    const anchor = { x: 359, y: 202 }
    const newScale = scale * 3.2
    const offset = panForAnchor(anchor, source, size, page, newScale)
    const zoom = viewAt(size, page, newScale, offset)
    expect(onPage(anchor, zoom)).toEqual(source)
    expect(onStage({ ...source, width: 50, height: 20 }, zoom)).toEqual({ ...anchor, width: 80, height: 32 })
  })

  it('keeps some of the image in view while panning beyond a corner', () => {
    const extreme = viewAt(size, page, scale, { x: -5000, y: 8000 })
    expect(extreme.x + page.width * scale).toBeGreaterThan(0)
    expect(extreme.y).toBeLessThan(size.height)
  })
})

describe('camera editing', () => {
  const frame = { x: 30, y: 60, width: 160 }
  const ratio = 16 / 9
  it('allows drawing from any corner in portrait and landscape', () => {
    expect(newFrame({ x: 190, y: 150 }, frame, ratio, 1)).toEqual(frame)
    expect(newFrame({ x: 30, y: 60 }, { x: 120, y: -100 }, 1 / ratio, 1)).toEqual({
      x: 30,
      y: -100,
      width: 90,
    })
    expect(newFrame(origin, { x: 1, y: 0 }, 1, 20).width).toBe(20)
  })

  it.each(['nw', 'ne', 'sw', 'se'] as const)('anchors the opposite corner when dragging %s', (corner) => {
    const west = corner.endsWith('w'),
      north = corner.startsWith('n')
    const drag = { x: west ? -16 : 16, y: north ? -9 : 9 }
    const result = resizeFrame(frame, corner, drag, ratio, 20)
    expect(result.width).toBeCloseTo(176)
    expect(result.x).toBeCloseTo(west ? 14 : 30)
    expect(result.y).toBeCloseTo(north ? 51 : 60)
  })

  it('enforces a minimum width without flipping the frame', () => {
    const result = resizeFrame(frame, 'nw', { x: 999, y: 999 }, ratio, 16)
    expect(result).toEqual({ x: 174, y: 141, width: 16 })
  })

  it('skips identical centers and orients arrows in reading order', () => {
    const a = { ...frame, height: 90 }
    expect(cameraPath(a, a)).toBeNull()
    expect(cameraPath(a, { ...a, x: -220 })?.angle).toBe(180)
    expect(cameraPath(a, { ...a, y: 280 })?.angle).toBe(90)
  })
})
