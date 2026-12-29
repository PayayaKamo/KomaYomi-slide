import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  captionBounds,
  drawCaption,
  duration,
  loadImages,
  moveDuration,
  renderFrame,
  renderHeldShot,
  shotIndexAt,
  shotStart,
} from '../src/core/render'
import { exportVideo } from '../src/core/video'
import type { Caption, Project, Shot } from '../src/core/types'

const first: Shot = {
  id: 'a',
  name: 'Start',
  pageId: 'p',
  x: 0,
  y: 0,
  width: 400,
  move: 5,
  hold: 1,
  transition: 'move',
  easing: 'linear',
}
const second: Shot = { ...first, id: 'b', x: 200, y: 100, width: 100, move: 2 }
const caption: Caption = {
  id: 'text',
  text: 'あい\nう',
  x: 150,
  y: 100,
  pageId: 'p',
  shotId: null,
  vertical: true,
  size: 20,
  color: '#222222',
  background: '#ffffff',
  bold: false,
  font: 'serif',
  effect: 'type',
  delay: 1,
  duration: 3,
}
const project: Project = {
  version: 1,
  name: 'テスト',
  pages: [],
  shots: [first, second],
  captions: [],
  ratio: '1:1',
}

function surface() {
  const operations = {
    canvas: { width: 400, height: 400 },
    globalAlpha: 1,
    measureText: (s: string) => ({
      width: Array.from(s).length * 20,
      actualBoundingBoxLeft: 0,
      actualBoundingBoxRight: 0,
      actualBoundingBoxAscent: 0,
      actualBoundingBoxDescent: 0,
    }),
    save: vi.fn(),
    restore: vi.fn(),
    beginPath: vi.fn(),
    rect: vi.fn(),
    fill: vi.fn(),
    drawImage: vi.fn(),
    fillText: vi.fn(),
    strokeText: vi.fn(),
    clearRect: vi.fn(),
    rotate: vi.fn(),
    translate: vi.fn(),
    fillRect: vi.fn(),
    setTransform: vi.fn(),
  }
  return { ...operations, ctx: operations as unknown as CanvasRenderingContext2D }
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('timeline', () => {
  it('uses incoming transitions, ignores move for first shot and cuts', () => {
    const p = { ...project, shots: [...project.shots, { ...first, transition: 'cut' as const }] }
    expect([0, 1, 2].map((i) => moveDuration(p, i))).toEqual([0, 2, 0])
    expect([0, 1, 2, 3].map((i) => shotStart(p, i))).toEqual([0, 1, 4, 5])
    expect(duration(p)).toBe(5)
    expect([-1, 0.999, 1, 3, 4, 5, 6].map((s) => shotIndexAt(p, s))).toEqual([0, 0, 1, 1, 2, 2, 2])
  })

  it('advances at exact decimal boundaries, including zero-length cuts', () => {
    const p = {
      ...project,
      shots: [
        { ...first, hold: 0.1 },
        { ...second, move: 0.2, hold: 0 },
        { ...second, move: 0, hold: 0 },
        first,
      ],
    }
    expect(shotStart(p, 3)).toBe(0.3)
    expect(shotIndexAt(p, 0.3)).toBe(3)
  })

  it('handles an empty timeline and rejects unusable exports before allocating a canvas', async () => {
    const p = { ...project, shots: [] }
    expect(duration(p)).toBe(0)
    expect(shotIndexAt(p, 0)).toBe(-1)
    const target = surface()
    renderFrame(target.ctx, p, new Map(), 0)
    expect(target.clearRect).toHaveBeenCalled()
    const control = new AbortController()
    await expect(exportVideo(p, 640, vi.fn(), control.signal)).rejects.toThrow()
    control.abort()
    await expect(exportVideo(project, 640, vi.fn(), control.signal)).rejects.toMatchObject({
      name: 'AbortError',
    })
    await expect(loadImages(project)).rejects.toThrow()
  })
})

describe('camera and time-based composition', () => {
  it('moves the center linearly while zooming geometrically and lands on a stable crop', () => {
    const target = surface()
    renderFrame(target.ctx, project, new Map(), 2)
    // Centers (200,200) -> (250,150). Halfway, a 200px crop starts at (125,75).
    expect(target.setTransform).toHaveBeenLastCalledWith(2, 0, 0, 2, -250, -150)
    renderFrame(target.ctx, project, new Map(), 99)
    expect(target.setTransform).toHaveBeenLastCalledWith(4, 0, 0, 4, -800, -400)
  })

  it('bends the camera in sync with the stage and keeps both endpoints', () => {
    const { ctx, setTransform } = surface()
    const p = { ...project, shots: [first, { ...second, curve: 40 }] }
    renderFrame(ctx, p, new Map(), 2)
    // Perpendicular to (50,-50), with 20% of its length at t=0.5.
    expect(setTransform).toHaveBeenLastCalledWith(2, 0, 0, 2, -270, -170)
    renderFrame(ctx, p, new Map(), 3)
    expect(setTransform).toHaveBeenLastCalledWith(4, 0, 0, 4, -800, -400)
  })

  it.each([
    ['in', 0.0625],
    ['out', 0.4375],
    ['smooth', 0.15625],
  ] as const)('supports %s easing', (easing, fraction) => {
    const target = surface()
    const p = { ...project, shots: [first, { ...second, width: 400, easing }] }
    renderFrame(target.ctx, p, new Map(), 1.5)
    expect(target.setTransform).toHaveBeenLastCalledWith(1, 0, 0, 1, -200 * fraction, -100 * fraction)
  })

  it('crossfades full scenes on page changes and restarts page-level animations', () => {
    const target = surface()
    const buffer = surface()
    vi.stubGlobal('document', { createElement: () => ({ getContext: () => buffer.ctx }) })
    const p = {
      ...project,
      shots: [first, { ...second, pageId: 'q' }],
      captions: [{ ...caption, pageId: 'q', text: 'A', effect: 'none' as const }],
    }
    renderFrame(target.ctx, p, new Map(), 1.5)
    expect(target.ctx.globalAlpha).toBe(0.25)
    expect(target.drawImage).toHaveBeenCalledWith(buffer.canvas, 0, 0)
    expect(buffer.fillText).not.toHaveBeenCalled()
    renderFrame(target.ctx, p, new Map(), 2.1)
    expect(buffer.fillText).toHaveBeenCalledOnce()
  })

  it('animates page text only once across consecutive shots and triggers shot text during movement', () => {
    const target = surface()
    const p = {
      ...project,
      captions: [
        caption,
        { ...caption, shotId: 'a', text: 'X' },
        { ...caption, shotId: 'b', text: 'B', delay: 0 },
      ],
    }
    renderFrame(target.ctx, p, new Map(), 2.5)
    expect(target.fillText.mock.calls.map((args) => args[0])).toEqual(['あ', 'い', 'B'])
  })

  it('pins text to the final pan and zoom while preserving layer order and entrance timing', () => {
    const target = surface()
    const pinned = { ...caption, fixed: true, shotId: second.id, delay: 0, duration: 2, text: '字幕' }
    const p = {
      ...project,
      captions: [
        pinned,
        { ...pinned, id: 'page', shotId: null, text: '頁' },
        { ...pinned, id: 'title', text: '題' },
        { ...pinned, id: 'moving', text: '動', fixed: false },
      ],
    }
    renderFrame(target.ctx, p, new Map(), 2)
    const moving = [2, 0, 0, 2, -250, -150]
    const fixed = [4, 0, 0, 4, -800, -400]
    expect(target.setTransform.mock.calls.slice(1)).toEqual([moving, fixed, moving, fixed, moving])
    expect(target.fillText.mock.calls.map((args) => args[0])).toEqual(['字', '頁', '題', '動'])
    target.setTransform.mockClear()
    target.fillText.mockClear()
    renderHeldShot(target.ctx, p, new Map(), 1, 3)
    expect(target.setTransform.mock.calls.slice(1)).toEqual([fixed])
    expect(target.fillText.mock.calls.map((args) => args[0])).toEqual(['字', '幕', '頁', '題', '動'])
  })

  it('keeps the manual presentation on its own camera until a late caption finishes', () => {
    const target = surface()
    const p = { ...project, captions: [{ ...caption, shotId: first.id, delay: 4 }] }
    renderHeldShot(target.ctx, p, new Map(), 0, 7)
    expect(target.fillText.mock.calls.map((args) => args[0])).toEqual(['あ', 'い', 'う'])
    expect(target.setTransform.mock.calls.at(-1)?.[0]).toBe(1)
  })
})

describe('caption layout', () => {
  it('preserves center and column positions throughout a vertical right-to-left reveal', () => {
    const target = surface()
    const box = captionBounds(target.ctx, caption)
    expect(box.x + box.width / 2).toBe(caption.x)
    expect(box.y + box.height / 2).toBe(caption.y)
    drawCaption(target.ctx, caption, 0.5)
    expect(target.fillText).not.toHaveBeenCalled()
    drawCaption(target.ctx, caption, 1.9)
    expect(target.fillText).toHaveBeenCalledOnce()
    drawCaption(target.ctx, caption)
    const calls = target.fillText.mock.calls
    expect(calls[0]).toEqual(calls[1])
    expect(calls[1][1]).toBeGreaterThan(calls[3][1])
    expect(calls[1][2]).toBeLessThan(calls[2][2])
  })

  it('rotates Japanese brackets, lifts punctuation, and sets paired digits in one cell', () => {
    const target = surface()
    drawCaption(target.ctx, { ...caption, text: '「12日。」' })
    expect(target.rotate).toHaveBeenCalledTimes(2)
    expect(target.fillText.mock.calls.map((args) => args[0])).toEqual(['「', '12', '日', '。', '」'])
    expect(target.fillText.mock.calls[3][1]).toBeGreaterThan(0)
  })

  it('keeps horizontal emoji intact and paints a contrasting edge with no background', () => {
    const target = surface()
    const c = { ...caption, text: '👩‍🎨!', vertical: false, background: 'transparent' }
    drawCaption(target.ctx, c, 2)
    expect(target.fillText.mock.calls[0][0]).toBe('👩‍🎨')
    expect(target.strokeText).toHaveBeenCalledOnce()
  })
})
