import { addReading, frame } from './model'
import { linkedShots } from './readings'
import { aspect, uid, type Page, type Project, type Shot } from './types'

export const originals = (p: Project) => p.pages.filter((page) => !page.edition || page.edition === 'ja')

export type Pairing = 'name' | 'order'

// Strip locale *tokens*, never letters inside a title (e.g. "en" in "seven").
function stem(page: Page) {
  return page.name
    .normalize('NFKC')
    .toLowerCase()
    .replace(/\.(?:jpe?g|jfif|png|webp|avif|bmp|gif)$/u, '')
    .replace(/[\s._\-()[\]【】]+/gu, ' ')
    .replace(
      /(?:^| )(?:ja|jp|jpn|zh(?: (?:cn|tw|hk|hans|hant))?|chs|cht|en|eng|japanese|chinese|english|日本語|中文|日文|英文|简体|繁体)(?= |$)/gu,
      ' ',
    )
    .replace(/\d+/gu, (digits) => digits.replace(/^0+(?=\d)/u, ''))
    .replace(/ +/gu, ' ')
    .trim()
}

// A chapter, volume, part or resolution number is not a page number.
// Multi-number file names still work if the complete stems match.
function pageNumber(name: string) {
  return name.match(/^(?:page|pg|p|image|img|scan|第)?\s*(\d+)\s*(?:页|頁|ページ)?$/u)?.[1] ?? ''
}

function unique(keys: string[]) {
  const result = new Map<string, number>()
  keys.forEach((key, i) => {
    if (key) result.set(key, result.has(key) ? -1 : i)
  })
  return result
}

/** Use each translated image at most once. Do not shift matches over a missing scan. */
export function pairPages(source: Page[], images: Page[], mode: Pairing): (Page | undefined)[] {
  if (mode === 'order') return source.map((_, i) => images[i])
  const names = source.map(stem)
  const translated = images.map(stem)
  const pairs = new Array<Page | undefined>(source.length).fill(undefined)
  const used = new Set<number>()
  function match(originalKeys: string[], translatedKeys: string[]) {
    const targets = unique(translatedKeys)
    for (const [key, i] of unique(originalKeys)) {
      const j = targets.get(key)
      if (i < 0 || j === undefined || j < 0 || pairs[i] || used.has(j)) continue
      pairs[i] = images[j]
      used.add(j)
    }
  }
  match(names, translated)
  match(names.map(pageNumber), translated.map(pageNumber))
  return pairs
}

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
