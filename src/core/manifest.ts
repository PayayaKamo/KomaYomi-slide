import { SlideFileError } from './fileErrors'
import type { Caption, Page, Project, Shot } from './types'

export const pageLimit = 500

export function checkSize(width: number, height: number) {
  if (
    !Number.isInteger(width) ||
    !Number.isInteger(height) ||
    width < 1 ||
    height < 1 ||
    width > 32768 ||
    height > 32768 ||
    width * height > 64_000_000
  ) {
    throw new SlideFileError('size')
  }
}

function valid(condition: unknown): asserts condition {
  if (!condition) throw new SlideFileError('schema')
}

function record(value: unknown): Record<string, unknown> {
  valid(value && typeof value === 'object' && !Array.isArray(value))
  return value as Record<string, unknown>
}

function str(value: unknown, length = 512) {
  valid(typeof value === 'string' && value.length <= length)
  return value
}

function reference(value: unknown) {
  const id = str(value, 128)
  valid(id.trim())
  return id
}
function number(value: unknown, min = -1_000_000, max = 1_000_000) {
  valid(typeof value === 'number' && value >= min && value <= max)
  return value
}

function choice<T extends string>(value: unknown, ...allowed: T[]): T {
  const item = allowed.find((option) => option === value)
  valid(item !== undefined)
  return item
}

function color(value: unknown) {
  valid(typeof value === 'string' && /^#[\da-f]{6}$/i.test(value))
  return value
}

function list<T>(value: unknown, limit: number, parse: (item: Record<string, unknown>, id: string) => T) {
  valid(Array.isArray(value))
  if (value.length > limit) throw new SlideFileError('count')
  const used = new Set<string>()
  return value.map((entry) => {
    const item = record(entry)
    const id = str(item.id, 128)
    valid(id.trim() && !used.has(id))
    used.add(id)
    return parse(item, id)
  })
}

/** Produce a fresh whitelisted object. Interpret src only after checking its origin in the caller. */
export function parseManifest(input: unknown): Project {
  const project = record(input)
  if (project.version !== 1) throw new SlideFileError('version')
  const pages = list(project.pages, pageLimit, (p, id): Page => {
    const width = number(p.width)
    const height = number(p.height)
    checkSize(width, height)
    return {
      id,
      name: str(p.name),
      width,
      height,
      src: str(p.src, 80_000_000),
      ...(p.group === undefined ? {} : { group: reference(p.group) }),
      ...(p.edition === undefined ? {} : { edition: choice(p.edition, 'ja', 'zh', 'en') }),
    }
  })
  const pageIds = new Set(pages.map((page) => page.id))
  const position = (item: Record<string, unknown>) => {
    const pageId = str(item.pageId)
    if (!pageIds.has(pageId)) throw new SlideFileError('pageRef')
    return { pageId, x: number(item.x), y: number(item.y) }
  }
  const shots = list(project.shots, 5000, (s, id): Shot => ({
    id,
    name: str(s.name),
    ...(s.panelId === undefined ? {} : { panelId: reference(s.panelId) }),
    ...(s.reading === undefined ? {} : { reading: choice(s.reading, 'ja', 'zh', 'en') }),
    ...position(s),
    width: number(s.width, 0.01),
    move: number(s.move, 0, 3600),
    hold: number(s.hold, 0, 3600),
    transition: choice(s.transition, 'move', 'fade', 'cut'),
    easing: choice(s.easing, 'smooth', 'linear', 'in', 'out'),
    ...(s.curve === undefined ? {} : { curve: number(s.curve, -100, 100) }),
  }))
  const shotPages = new Map(shots.map((s) => [s.id, s.pageId]))
  const captions = list(project.captions, 10000, (c, id): Caption => {
    const shotId = c.shotId === null ? null : str(c.shotId)
    const pos = position(c)
    if (shotId !== null && shotPages.get(shotId) !== pos.pageId) {
      throw new SlideFileError('shotRef')
    }
    const box = c.box === undefined ? undefined : record(c.box)
    valid(typeof c.vertical === 'boolean' && typeof c.bold === 'boolean')
    valid(c.reveal === undefined || (typeof c.reveal === 'boolean' && (!c.reveal || !!shotId)))
    valid(c.fixed === undefined || typeof c.fixed === 'boolean')
    return {
      id,
      ...pos,
      shotId,
      text: str(c.text, 32768),
      ...(c.reveal === undefined ? {} : { reveal: c.reveal }),
      ...(c.fixed === undefined ? {} : { fixed: c.fixed }),
      vertical: c.vertical,
      ...(box
        ? { box: { width: number(box.width, 0.01, 65536), height: number(box.height, 0.01, 65536) } }
        : {}),
      bold: c.bold,
      size: number(c.size, 0.01, 16384),
      font: choice(c.font, 'serif', 'sans'),
      color: color(c.color),
      background: c.background === 'transparent' ? 'transparent' : color(c.background),
      effect: choice(c.effect, 'none', 'fade', 'rise', 'type'),
      delay: number(c.delay, 0, 3600),
      duration: number(c.duration, 0, 3600),
    }
  })
  return {
    version: 1,
    name: str(project.name),
    ratio: choice(project.ratio, '16:9', '9:16', '4:3', '1:1', '3:4'),
    pages,
    shots,
    captions,
  }
}
