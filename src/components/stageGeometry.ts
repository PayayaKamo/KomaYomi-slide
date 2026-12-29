export type Point = { x: number; y: number }
export type Size = { width: number; height: number }
export type Rect = Point & Size
export type View = Point & { scale: number }
export type Corner = 'nw' | 'ne' | 'se' | 'sw'
export const origin = { x: 0, y: 0 }
export const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n))
export const delta = (to: Point, from: Point) => ({ x: to.x - from.x, y: to.y - from.y })
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
export const mid = (a: Point, b: Point) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })
export const center = (r: Rect) => ({ x: r.x + r.width / 2, y: r.y + r.height / 2 })

export function fitScale(viewport: Size, page: Size) {
  const padding = clamp(Math.min(viewport.width, viewport.height) * 0.08, 12, 36)
  return Math.min(
    Math.max(1, viewport.width - 2 * padding) / page.width,
    Math.max(1, viewport.height - 2 * padding) / page.height,
  )
}

// Offset is measured from the centered page in CSS pixels, independent of image resolution.
export function viewAt(viewport: Size, page: Size, scale: number, offset: Point): View {
  const edge = (size: number, image: number, pan: number) => {
    const margin = Math.min(32, size / 2, image / 2)
    return clamp((size - image) / 2 + pan, margin - image, size - margin)
  }
  return {
    x: edge(viewport.width, page.width * scale, offset.x),
    y: edge(viewport.height, page.height * scale, offset.y),
    scale,
  }
}

export function onPage(p: Point, view: View): Point {
  return { x: (p.x - view.x) / view.scale, y: (p.y - view.y) / view.scale }
}

export function onStage(r: Rect, view: View): Rect {
  return {
    x: view.x + r.x * view.scale,
    y: view.y + r.y * view.scale,
    width: r.width * view.scale,
    height: r.height * view.scale,
  }
}

// The same anchor works for mouse wheels, pan drags and two-finger zoom.
export function panForAnchor(screen: Point, source: Point, viewport: Size, page: Size, scale: number): Point {
  return {
    x: screen.x - source.x * scale - (viewport.width - page.width * scale) / 2,
    y: screen.y - source.y * scale - (viewport.height - page.height * scale) / 2,
  }
}

export function newFrame(from: Point, to: Point, ratio: number, minWidth: number) {
  const { x, y } = delta(to, from)
  const width = Math.max(Math.abs(x), Math.abs(y) * ratio, minWidth)
  return { x: from.x - (x < 0 ? width : 0), y: from.y - (y < 0 ? width / ratio : 0), width }
}

export function resizeFrame(
  frame: Point & { width: number },
  corner: Corner,
  drag: Point,
  ratio: number,
  minWidth: number,
) {
  const west = corner.endsWith('w')
  const north = corner.startsWith('n')
  // Project onto the aspect-locked diagonal, leaving the opposite corner fixed.
  const dx = west ? -drag.x : drag.x
  const dy = north ? -drag.y : drag.y
  const width = Math.max(minWidth, frame.width + (dx + dy / ratio) / (1 + 1 / (ratio * ratio)))
  return {
    x: frame.x + (west ? frame.width - width : 0),
    y: frame.y + (north ? (frame.width - width) / ratio : 0),
    width,
  }
}

// Split the quadratic at its midpoint to draw a single arrow along its tangent.
export function cameraPath(a: Rect, b: Rect, curve = 0) {
  const start = center(a),
    end = center(b)
  const length = distance(start, end)
  if (length < 26) return null
  const bend = curve / 100
  const m = mid(start, end)
  const control = { x: m.x - (end.y - start.y) * bend, y: m.y + (end.x - start.x) * bend }
  const left = mid(start, control),
    right = mid(control, end)
  const at = mid(left, right)
  const p = (q: Point) => q.x + ',' + q.y
  return {
    d: 'M' + p(start) + ' Q' + p(left) + ' ' + p(at) + ' Q' + p(right) + ' ' + p(end),
    at,
    angle: (Math.atan2(end.y - start.y, end.x - start.x) * 180) / Math.PI,
  }
}
