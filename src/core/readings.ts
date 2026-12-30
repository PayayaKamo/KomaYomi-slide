import type { Reading, Shot } from './types'

type Links = Partial<Record<Reading, number>>
const indexes = new WeakMap<Shot[], Links[]>()

// Older archives reused one image and had no stable panel IDs. In those
// projects only, pair by the position within the same page and reading.
export function linkedShots(shots: Shot[], index: number): Links {
  let entries = indexes.get(shots)
  if (!entries) {
    const panels = new Map<string, Links>()
    const ordinals = new Map<string, number>()
    entries = shots.map(({ reading, pageId, panelId }, i) => {
      if (!reading) return {}
      let key = panelId
      if (!key) {
        const page = JSON.stringify([pageId, reading])
        const n = ordinals.get(page) ?? 0
        ordinals.set(page, n + 1)
        key = JSON.stringify([pageId, n])
      }
      const id = (panelId ? 'id:' : 'ordinal:') + key
      let links = panels.get(id)
      if (!links) panels.set(id, (links = {}))
      links[reading] ??= i
      return links
    })
    indexes.set(shots, entries)
  }
  return entries[index] ?? {}
}
