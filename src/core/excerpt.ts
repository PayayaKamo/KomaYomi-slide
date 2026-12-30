import { moveDuration } from './render'
import type { Project, Reading } from './types'

export type Scope = 'all' | 'shot' | 'page' | 'range' | Reading

// Inputs are zero-based storyboard indices, inclusive. Never change the source,
// even when the exported selection includes the first or last shot of a page.
export function excerpt(p: Project, scope: Scope, selected: number, from = selected, to = selected) {
  if (scope === 'all') return p
  const current = p.shots[selected]
  const shots = p.shots.filter((s, index) => {
    if (scope === 'shot') return index === selected
    if (scope === 'page') return s.pageId === current?.pageId && s.reading === current.reading
    if (scope === 'range') return index >= from && index <= to
    return s.reading === scope
  })
  const pages = new Set(shots.map((s) => s.pageId))
  const ids = new Set(shots.map((s) => s.id))
  // No previous frame exists at the start of a clip. An incoming move
  // with a zero hold still needs a visible frame when exported on its own.
  if (shots.length && !shots[0].hold) {
    const move = moveDuration(p, p.shots.indexOf(shots[0]))
    shots[0] = { ...shots[0], hold: move || 1 }
  }
  return {
    ...p,
    shots,
    pages: p.pages.filter((pg) => pages.has(pg.id)),
    captions: p.captions.filter((c) => (c.shotId === null ? pages.has(c.pageId) : ids.has(c.shotId))),
  }
}

// A long delay can hide the translation completely in the automatic version.
// Page layers run across contiguous shots, while click layers start after arrival.
export function cutOffText(p: Project) {
  const byPage = new Map<string, number>()
  const byShot = new Map<string, number>()
  const reveals = new Map<string, number>()
  for (const c of p.captions) {
    const until = c.delay + (c.effect === 'none' ? 0 : c.duration)
    const map = !c.shotId ? byPage : c.reveal ? reveals : byShot
    const key = c.shotId ?? c.pageId
    map.set(key, Math.max(map.get(key) ?? 0, until))
  }
  const affected = new Set<number>()
  let pageTime = 0
  p.shots.forEach((s, i) => {
    const span = moveDuration(p, i) + s.hold
    pageTime += span
    if ((byShot.get(s.id) ?? 0) > span + 1e-6 || (reveals.get(s.id) ?? 0) > s.hold + 1e-6) affected.add(i)
    if (p.shots[i + 1]?.pageId !== s.pageId) {
      if ((byPage.get(s.pageId) ?? 0) > pageTime + 1e-6) affected.add(i)
      pageTime = 0
    }
  })
  return [...affected]
}
