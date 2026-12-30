import { SlideFileError } from './fileErrors'
import { aspect, uid, type Page, type Project, type Shot } from './types'

export type Fields = Record<string, unknown>
export const obj = (v: unknown): Fields =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Fields) : {}
export const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : [])
export const str = (v: unknown): string => (typeof v === 'string' ? v : '')
export const clamp = (n: number, hi = 1) => Math.max(0, Math.min(hi, n))
const num = (n: unknown, fallback = 0) => (typeof n === 'number' && Number.isFinite(n) ? n : fallback)

interface Rect {
  x: number
  y: number
  w: number
  h: number
}
interface Panel {
  id: string
  rect: Rect
  number?: number
}

const fullPage: Rect = { x: 0, y: 0, w: 1, h: 1 }

// Reproduce KomaYomi's numbered, row/column, and finally grouped reading order.
function orderedPanels(doc: Fields, direction: string) {
  const byId = new Map<string, Panel>()
  for (const raw of arr(doc.panels)) {
    const panel = obj(raw)
    const id = str(panel.id)
    const r = obj(panel.rect)
    if (!id || ![r.x, r.y, r.w, r.h].every(Number.isFinite)) continue
    if (byId.has(id)) throw new SlideFileError('readerFormat', 'panel.id')
    const x = clamp(num(r.x))
    const y = clamp(num(r.y))
    const w = clamp(num(r.w), 1 - x)
    const h = clamp(num(r.h), 1 - y)
    if (w && h) byId.set(id, { id, rect: { x, y, w, h }, number: num(panel.number) || undefined })
    if (byId.size > 5000) throw new SlideFileError('count')
  }
  const panels = [...byId.values()]
  if (!panels.length) return [{ id: '', rect: fullPage }]
  if (panels.some((panel) => panel.number !== undefined)) {
    panels.sort((a, b) => (a.number ?? Infinity) - (b.number ?? Infinity))
  } else {
    const vertical = ['ttb', 'vertical-rl', 'vertical-lr'].includes(direction)
    const sign = ['ltr', 'horizontal-lr', 'vertical-lr'].includes(direction) ? 1 : -1
    const spans = panels.map((p) => (vertical ? p.rect.w : p.rect.h)).sort((a, b) => a - b)
    const threshold = spans[Math.floor(spans.length / 2)] * 0.6
    const center = ({ rect: r }: Panel) => (vertical ? sign * (r.x + r.w / 2) : r.y + r.h / 2)
    const within = ({ rect: r }: Panel) => (vertical ? r.y : sign * r.x)
    const bands: Panel[][] = []
    for (const panel of panels.sort((a, b) => center(a) - center(b))) {
      const last = bands[bands.length - 1]
      if (!last || center(panel) - center(last[0]) >= threshold) bands.push([panel])
      else last.push(panel)
    }
    panels.length = 0
    for (const band of bands) panels.push(...band.sort((a, b) => within(a) - within(b)))
  }
  const groups = new Map<string, string[]>()
  for (const raw of arr(doc.groups)) {
    const members = arr(obj(raw).panelIds)
      .map(str)
      .filter((id) => byId.has(id))
    for (const id of members) if (!groups.has(id)) groups.set(id, members)
  }
  const ordered = new Set<Panel>()
  for (const panel of panels) {
    if (!ordered.has(panel)) {
      for (const id of groups.get(panel.id) ?? [panel.id]) ordered.add(byId.get(id)!)
    }
  }
  return [...ordered]
}

function aligned(panel: Panel, doc: Fields, language: string): Rect {
  if (!panel.id) return fullPage
  const page = obj(obj(doc.offsets)[language])
  const extra = obj(obj(obj(doc.panelOffsets)[panel.id])[language])
  const scale = (num(page.scale) || 1) * (num(extra.scale) || 1)
  const r = panel.rect
  const w = Math.max(0.001, clamp(r.w / scale))
  const h = Math.max(0.001, clamp(r.h / scale))
  return {
    x: clamp(r.x + (num(page.x) + num(extra.x)) * r.w + (r.w - w) / 2, 1 - w),
    y: clamp(r.y + (num(page.y) + num(extra.y)) * r.h + (r.h - h) / 2, 1 - h),
    w,
    h,
  }
}

const translation = /^(lang:.+|translations?|translated|subtitle|翻[译譯訳]|[译譯訳]文|字幕)$/i

export function appendReaderShots(
  project: Project,
  page: Page,
  doc: Fields,
  language: string,
  direction: string,
  noteTypes: Set<string>,
  includeNotes: boolean,
) {
  const ratio = aspect(project.ratio)
  const shots = new Map<string, Shot>()
  for (const panel of orderedPanels(doc, str(doc.readingDirection) || direction)) {
    if (project.shots.length >= 5000) throw new SlideFileError('count')
    const box = aligned(panel, doc, language)
    // Centre an aspect-locked frame on the complete panel, including tall panels.
    const width = Math.max(0.01, box.w * page.width, box.h * page.height * ratio)
    const number = shots.size + 1
    const shot: Shot = {
      id: uid(),
      pageId: page.id,
      name: page.edition
        ? page.edition.toUpperCase() + ' · ' + page.group + '.' + number
        : 'P' + project.pages.length + ' · ' + number,
      ...(page.edition ? { reading: page.edition, panelId: page.group + ':' + number } : {}),
      x: (box.x + box.w / 2) * page.width - width / 2,
      y: (box.y + box.h / 2) * page.height - width / (2 * ratio),
      width,
      move: shots.size ? 0.8 : 0.5,
      hold: 2.5,
      transition: shots.size
        ? 'move'
        : page.edition && project.shots.at(-1)?.reading !== page.edition
          ? 'cut'
          : 'fade',
      easing: 'smooth',
    }
    shots.set(panel.id, shot)
    project.shots.push(shot)
  }
  if (!includeNotes) return
  const positions = new Map<string, number>()
  for (const raw of arr(doc.notes)) {
    const note = obj(raw)
    const type = str(note.type)
    const text = str(note.text)
    if (
      !text.trim() ||
      !(
        translation.test(type) ||
        noteTypes.has(type) ||
        arr(note.tags).some((tag) => translation.test(str(tag).replace(/^#/, '')))
      )
    )
      continue
    if (project.captions.length >= 10000) throw new SlideFileError('count')
    const panelId = note.scope === 'panel' ? str(note.panelId) : ''
    const shot = panelId ? shots.get(panelId) : undefined
    if (panelId && !shot) continue
    const vertical = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(text)
    const anchor = obj(note.anchor)
    // Keep unpinned text on the artwork, even when a wide frame extends far
    // beyond a narrow portrait page.
    const x = Math.max(0, shot?.x ?? 0)
    const y = Math.max(0, shot?.y ?? 0)
    const width = shot ? Math.min(page.width, shot.x + shot.width) - x : page.width
    const height = shot ? Math.min(page.height, shot.y + shot.width / ratio) - y : page.height
    const lines = text.split(/\r?\n/)
    const cells = lines.reduce((n, line) => Math.max(n, Array.from(line).length), 1)
    const size = Math.max(
      0.01,
      Math.min(
        height / 13,
        ((vertical ? height : width) * 0.8) / (1 + cells),
        ((vertical ? width : height) * 0.35) / (1 + lines.length),
      ),
    )
    const n = positions.get(panelId) ?? 0
    positions.set(panelId, n + 1)
    const slot = Math.max(0.15, 0.82 - n * 0.12)
    project.captions.push({
      id: uid(),
      pageId: page.id,
      shotId: shot?.id ?? null,
      text,
      vertical,
      size,
      x: Number.isFinite(anchor.x) ? clamp(num(anchor.x)) * page.width : x + width * (vertical ? slot : 0.5),
      y: Number.isFinite(anchor.y)
        ? clamp(num(anchor.y)) * page.height
        : y + height * (vertical ? 0.5 : slot),
      font: 'serif',
      bold: false,
      color: '#171717',
      background: '#ffffff',
      effect: 'fade',
      delay: 0.15,
      duration: 0.35,
    })
  }
}

export function translationTypes(config: Fields): Set<string> {
  return new Set(
    arr(config.noteTypes)
      .map(obj)
      .filter((t) => translation.test(str(t.name)))
      .map((t) => str(t.id))
      .filter(Boolean),
  )
}
