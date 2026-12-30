import { aspect, uid, type Caption, type Page, type Project, type Ratio, type Shot } from './types'
export const ratios: Ratio[] = ['16:9', '9:16', '4:3', '3:4', '1:1']
export const num = (n: number) => String(n).padStart(2, '0')
export const clock = (n: number) => num(Math.floor(n / 60)) + ':' + num(Math.floor(n % 60))
export const blank = (name: string): Project => ({
  version: 1,
  name,
  pages: [],
  ratio: '16:9',
  shots: [],
  captions: [],
})
export function frame(page: Page, ratio: Ratio, fit = true) {
  const width = (fit ? Math.max : Math.min)(page.width, page.height * aspect(ratio))
  return { x: (page.width - width) / 2, y: (page.height - width / aspect(ratio)) / 2, width }
}
export function makeShot(page: Page, ratio: Ratio, rect = frame(page, ratio)): Shot {
  return {
    id: uid(),
    name: '',
    pageId: page.id,
    ...rect,
    move: 1.2,
    hold: 2,
    transition: 'move',
    easing: 'smooth',
  }
}
export function makeCaption(
  page: Page,
  shotId: string | null,
  text: string,
  x: number,
  y: number,
  width: number,
): Caption {
  return {
    id: uid(),
    pageId: page.id,
    shotId,
    text,
    x,
    y,
    vertical: true,
    size: Math.max(1, Math.round(width / 20)),
    color: '#18181b',
    background: '#ffffff',
    font: 'serif',
    bold: false,
    effect: 'fade',
    delay: 0.2,
    duration: 0.6,
  }
}
const coordinate = (n: number) => Math.max(-1_000_000, Math.min(1_000_000, n))
function keepScreenPosition(c: Caption, from: Shot, to: Shot, oldAspect: number, newAspect: number) {
  const sx = to.width / from.width
  const sy = (sx * oldAspect) / newAspect
  return {
    ...c,
    x: coordinate(to.x + (c.x - from.x) * sx),
    y: coordinate(to.y + (c.y - from.y) * sy),
    size: Math.min(16384, Math.max(0.01, (c.size * sx * Math.max(1, oldAspect)) / Math.max(1, newAspect))),
  }
}

/** The editor and the live drag preview must apply the same transform to pinned text. */
export function reframe(p: Project, id: string, patch: Partial<Shot>): Project {
  const source = p.shots.find((s) => s.id === id)
  if (!source) return p
  const target = { ...source, ...patch }
  const moved = source.x !== target.x || source.y !== target.y || source.width !== target.width
  const a = aspect(p.ratio)
  return {
    ...p,
    shots: p.shots.map((s) => (s === source ? target : s)),
    captions: moved
      ? p.captions.map((c) => (c.fixed && c.shotId === id ? keepScreenPosition(c, source, target, a, a) : c))
      : p.captions,
  }
}

export function changeRatio(p: Project, ratio: Ratio): Project {
  if (ratio === p.ratio) return p
  const a = aspect(p.ratio),
    b = aspect(ratio)
  const pages = new Map(p.pages.map((pg) => [pg.id, pg]))
  const indices = new Map(p.shots.map((s, i) => [s.id, i]))
  const shots = p.shots.map((s) => {
    const page = pages.get(s.pageId)!
    const old = frame(page, p.ratio)
    if (Math.abs(s.width - old.width) < 0.05 && Math.abs(s.x - old.x) < 0.05 && Math.abs(s.y - old.y) < 0.05)
      return { ...s, ...frame(page, ratio) }
    // Preserve center and zoom relative to the largest crop around that center.
    // Unlike repeatedly cropping the previous crop, this is reversible.
    const cx = s.x + s.width / 2,
      cy = s.y + s.width / (2 * a)
    const roomX = Math.min(cx, page.width - cx),
      roomY = Math.min(cy, page.height - cy)
    const available = (r: number) =>
      roomX > 0 && roomY > 0 ? Math.min(roomX, roomY * r) : Math.min(page.width, page.height * r)
    const width = Math.max(0.01, Math.min(1_000_000, (s.width * available(b)) / available(a)))
    return {
      ...s,
      x: coordinate(s.x + (s.width - width) / 2),
      y: coordinate(s.y + (s.width / a - width / b) / 2),
      width,
    }
  })
  const captions = p.captions.map((c) => {
    const i = c.fixed && c.shotId ? indices.get(c.shotId) : undefined
    return i === undefined ? c : keepScreenPosition(c, p.shots[i], shots[i], a, b)
  })
  return { ...p, ratio, shots, captions }
}
export function reorder<T>(items: T[], from: number, to: number) {
  const result = items.slice()
  result.splice(to, 0, ...result.splice(from, 1))
  return result
}
export function addReading(p: Project, language: 'zh' | 'en'): Project {
  if (!p.shots.length || p.shots.some((s) => s.reading === language)) return p
  const legacy = p.shots.some((s) => s.reading && s.reading !== 'ja' && !s.panelId)
  const shots: Shot[] = p.shots.map((s) => ({
    ...s,
    reading: s.reading ?? 'ja',
    panelId: s.panelId ?? (legacy ? undefined : uid()),
  }))
  const source = shots.filter((s) => s.reading === 'ja')
  if (!source.length) return p
  const copies = source.map((s, i): Shot => ({
    ...s,
    id: uid(),
    name: s.name.replace(/^JA · /, language.toUpperCase() + ' · '),
    reading: language,
    ...(i ? {} : { transition: 'cut', move: 0.8 }),
  }))
  return { ...p, shots: shots.concat(copies) }
}
export { demo } from '../samples'
