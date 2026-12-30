import { drawCaption } from './captions'
import { SlideFileError } from './fileErrors'
import { aspect, type Project, type Shot, type Easing } from './types'

export { captionBounds, drawCaption } from './captions'

type Images = Map<string, HTMLImageElement>
type Context = CanvasRenderingContext2D
type Camera = Pick<Shot, 'x' | 'y' | 'width'>

export function moveDuration(p: Project, index: number) {
  const shot = p.shots[index]
  return index > 0 && shot && shot.transition !== 'cut' ? Math.max(0, shot.move) : 0
}

// Round the clock to microseconds so that 0.1s followed by 0.2s ends at exactly 0.3s.
const time = (seconds: number) => Math.round(seconds * 1e6) / 1e6

function span(p: Project, index: number) {
  return time(moveDuration(p, index) + Math.max(0, p.shots[index].hold))
}

/** Times refer to the start of the incoming transition, followed by the hold. */
export function shotStart(p: Project, index: number) {
  let start = 0
  for (let i = 0; i < index && i < p.shots.length; i++) start += span(p, i)
  return time(start)
}

export function duration(p: Project) {
  return shotStart(p, p.shots.length)
}

export function shotIndexAt(p: Project, seconds: number) {
  const at = Math.max(0, seconds)
  let end = 0
  for (let i = 0; i < p.shots.length; i++) {
    end += span(p, i)
    if (at < time(end)) return i
  }
  return p.shots.length - 1
}

function pageElapsed(p: Project, index: number, elapsed: number) {
  for (let i = index - 1; i >= 0 && p.shots[i].pageId === p.shots[index].pageId; i--) {
    elapsed += span(p, i)
  }
  return time(elapsed)
}

function ease(type: Easing, t: number) {
  switch (type) {
    case 'linear':
      return t
    case 'in':
      return t * t
    case 'out':
      return t * (2 - t)
    case 'smooth':
      return t * t * (3 - 2 * t)
  }
}

function interpolate(a: Camera, b: Shot, t: number, ratio: number): Camera {
  // Quadratic path through the same control point as the editor. The width
  // changes geometrically to keep the perceived zoom speed even.
  const arc = (2 * t * (1 - t) * (b.curve ?? 0)) / 100
  const dx = b.x - a.x + (b.width - a.width) / 2
  const dy = b.y - a.y + (b.width - a.width) / (2 * ratio)
  const width = a.width * (b.width / a.width) ** t
  const offset = (a.width + (b.width - a.width) * t - width) / 2
  return {
    x: a.x + (b.x - a.x) * t + offset - dy * arc,
    y: a.y + (b.y - a.y) * t + offset / ratio + dx * arc,
    width,
  }
}

function setCamera(ctx: Context, camera: Camera, ratio: number) {
  const sx = ctx.canvas.width / camera.width
  const sy = (ctx.canvas.height * ratio) / camera.width
  ctx.setTransform(sx, 0, 0, sy, -camera.x * sx, -camera.y * sy)
}

// Match each mask to its reveal time. Seeking, rewinding and exporting do not
// depend on which shots the viewer has already watched.
export function pageLayers(p: Project, shot: Shot) {
  const order = new Map(p.shots.map((s, i) => [s.id, i]))
  const index = order.get(shot.id)!
  return p.captions.flatMap((c) => {
    if (c.pageId !== shot.pageId) return []
    if (!c.shotId || c.shotId === shot.id) return [{ caption: c, offset: 0 }]
    if (!c.box || c.fixed || c.reveal || !shot.reading) return []
    const owner = order.get(c.shotId)
    return owner !== undefined && p.shots[owner].reading === shot.reading
      ? [{ caption: c, offset: owner - index }]
      : []
  })
}
const cache = new WeakMap<Project, Map<Shot, ReturnType<typeof pageLayers>>>()
function layersAt(p: Project, shot: Shot) {
  let entries = cache.get(p)
  if (!entries) cache.set(p, (entries = new Map()))
  let layers = entries.get(shot)
  if (!layers) entries.set(shot, (layers = pageLayers(p, shot)))
  return layers
}

function paint(
  ctx: Context,
  p: Project,
  images: Images,
  index: number,
  camera: Camera,
  elapsed: number,
  revealed?: boolean,
) {
  const { width, height } = ctx.canvas
  const shot = p.shots[index]
  const image = images.get(shot.pageId)
  ctx.save()
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, width, height)
  const ratio = aspect(p.ratio)
  let current = camera
  setCamera(ctx, current, ratio)
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  if (image) ctx.drawImage(image, 0, 0)
  const pageTime = pageElapsed(p, index, elapsed)
  for (const { caption: c, offset } of layersAt(p, shot)) {
    // A click layer hides neither the text nor its paper before the reveal.
    // Automatic playback uses the saved delay after reaching the panel.
    let layerTime = offset < 0 ? Infinity : offset > 0 ? -1 : c.shotId === null ? pageTime : elapsed
    if (c.reveal) {
      layerTime = revealed === undefined ? time(elapsed - moveDuration(p, index)) : revealed ? Infinity : -1
      if (layerTime < c.delay) continue
    }
    // Switch in place to preserve layer order. A pinned caption always uses the
    // target crop, even when the artwork is still moving toward it.
    const frame = c.fixed && c.shotId !== null ? shot : camera
    if (frame !== current) {
      current = frame
      setCamera(ctx, current, ratio)
    }
    drawCaption(ctx, c, layerTime)
  }
  ctx.restore()
}

// Crossfades must composite whole opaque scenes, otherwise captions and transparent
// PNGs would be blended twice. Keep just one reusable surface per active player.
const fades = new WeakMap<Context, Context>()

function fadeSurface(ctx: Context) {
  let buffer = fades.get(ctx)
  const { width, height } = ctx.canvas
  if (!buffer) {
    const canvas = document.createElement('canvas')
    buffer = canvas.getContext('2d', { alpha: false }) ?? undefined
    if (!buffer) throw new SlideFileError('canvas')
    fades.set(ctx, buffer)
  }
  if (buffer.canvas.width !== width) buffer.canvas.width = width
  if (buffer.canvas.height !== height) buffer.canvas.height = height
  return buffer
}

/** Manual mode keeps the selected camera fixed while text animations finish. */
export function renderHeldShot(
  ctx: Context,
  p: Project,
  images: Images,
  index: number,
  elapsed: number,
  revealed?: boolean,
) {
  const shot = p.shots[index]
  if (shot) paint(ctx, p, images, index, shot, Math.max(0, elapsed), revealed)
}

/** Deterministic render shared by the player, scrubbing and video encoding. */
export function renderFrame(ctx: Context, p: Project, images: Images, seconds: number, revealed?: boolean) {
  const index = shotIndexAt(p, seconds)
  if (index < 0) {
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height)
    return
  }
  const shot = p.shots[index]
  const previous = p.shots[index - 1]
  const elapsed = Math.min(span(p, index), Math.max(0, time(seconds - shotStart(p, index))))
  const move = moveDuration(p, index)
  if (elapsed >= move) {
    paint(ctx, p, images, index, shot, elapsed, revealed)
    return
  }
  const t = ease(shot.easing, elapsed / move)
  if (shot.transition === 'move' && previous.pageId === shot.pageId) {
    paint(ctx, p, images, index, interpolate(previous, shot, t, aspect(p.ratio)), elapsed, revealed)
  } else {
    paint(ctx, p, images, index - 1, previous, span(p, index - 1), revealed === undefined ? undefined : true)
    if (t === 0) return
    const buffer = fadeSurface(ctx)
    paint(buffer, p, images, index, shot, elapsed, revealed)
    ctx.save()
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.globalAlpha *= t
    ctx.drawImage(buffer.canvas, 0, 0)
    ctx.restore()
  }
}

export function loadImage(src: string, name: string, signal?: AbortSignal) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image()
    function cleanup() {
      image.onload = image.onerror = null
      signal?.removeEventListener('abort', cancel)
    }
    function cancel() {
      cleanup()
      image.removeAttribute('src')
      reject(new DOMException('Loading canceled.', 'AbortError'))
    }
    if (signal?.aborted) return cancel()
    signal?.addEventListener('abort', cancel, { once: true })
    image.onload = () => {
      cleanup()
      resolve(image)
    }
    image.onerror = () => {
      cleanup()
      reject(new SlideFileError('decode', name))
    }
    image.src = src
  })
}

export async function loadImages(p: Project, signal?: AbortSignal): Promise<Images> {
  const pages = new Map(p.pages.map((page) => [page.id, page]))
  const ids = [...new Set(p.shots.map((s) => s.pageId))]
  const result: Images = new Map()
  let next = 0
  async function worker() {
    while (next < ids.length) {
      const page = pages.get(ids[next++])
      if (!page) throw new SlideFileError('pageRef')
      result.set(page.id, await loadImage(page.src, page.name, signal))
    }
  }
  try {
    await Promise.all(Array.from({ length: Math.min(3, ids.length) }, worker))
  } catch (error) {
    // Let the other outstanding loads finish, without starting more work on a failed project.
    next = ids.length
    throw error
  }
  return result
}
