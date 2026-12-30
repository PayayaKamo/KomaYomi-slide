import { addReading, frame } from './model'
import { linkedShots } from './readings'
import { aspect, uid, type Page, type Project, type Shot } from './types'

export const originals = (p: Project) => p.pages.filter((page) => !page.edition || page.edition === 'ja')

// Keep the framing relative to the page. For different aspect ratios, keep
// both old edges in view, and let the author refine any scan-specific trims.
function mapFrame(p: Project, from: Page, to: Page, shot: Shot) {
  const whole = frame(from, p.ratio)
  if (Math.abs(whole.x - shot.x) + Math.abs(whole.y - shot.y) + Math.abs(whole.width - shot.width) < 0.1)
    return frame(to, p.ratio)
  const sx = to.width / from.width
  const sy = to.height / from.height
  const ratio = aspect(p.ratio)
  const width = Math.max(sx, sy) * shot.width
  return {
    x: (shot.x + shot.width / 2) * sx - width / 2,
    y: (shot.y + shot.width / (2 * ratio)) * sy - width / (2 * ratio),
    width,
  }
}

// Each edition owns its page, even when the author requests a fallback to
// Japanese. This avoids accidentally sharing page-wide lettering.
export function linkEdition(p: Project, language: 'zh' | 'en', mapping: (Page | undefined)[]): Project {
  const extended = addReading(p, language)
  if (extended === p) return p
  const paired = new Map<string, { original: Page; target: Page }>()
  originals(p).forEach((page, i) => {
    const group = page.group ?? uid()
    const original: Page = { ...page, edition: 'ja', group }
    const target: Page = { ...(mapping[i] ?? page), id: uid(), edition: language, group }
    paired.set(page.id, { original, target })
  })
  // Migrate shared-page archives whose only correspondence was ordinal.
  const panelIds = new Map<object, string>()
  const links = p.shots.map((s, i) => {
    const link = linkedShots(p.shots, i)
    const id = s.panelId ?? extended.shots[i].panelId ?? panelIds.get(link) ?? uid()
    panelIds.set(link, id)
    return id
  })
  const ja = p.shots.flatMap((s, i) => (s.reading && s.reading !== 'ja' ? [] : [links[i]]))
  return {
    ...extended,
    pages: [
      ...p.pages.map((pg) => paired.get(pg.id)?.original ?? pg),
      ...Array.from(paired.values(), (a) => a.target),
    ],
    shots: extended.shots.map((s, i) => {
      if (i < p.shots.length) return { ...s, panelId: links[i] }
      const pair = paired.get(s.pageId)!
      return {
        ...s,
        pageId: pair.target.id,
        panelId: ja[i - p.shots.length],
        ...mapFrame(p, pair.original, pair.target, s),
      }
    }),
  }
}
