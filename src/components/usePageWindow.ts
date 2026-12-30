import { useEffect, useMemo, useState } from 'react'
import { loadImage } from '../core/render'
import { linkedShots } from '../core/readings'
import { SlideFileError } from '../core/fileErrors'
import type { Project } from '../core/types'

type Slot = { controller: AbortController; image: Promise<HTMLImageElement> }
type Images = Map<string, HTMLImageElement>

// Wait only for the images needed to paint this shot. In the background,
// warm the adjacent pages and this panel in the other languages. Avoid
// retaining a full chapter of decoded high-resolution images on a phone.
export function usePageWindow(project: Project, index: number, attempt: number, onError: (e: Error) => void) {
  const state = useMemo(
    () => ({
      pages: new Map(project.pages.map((p) => [p.id, p])),
      cache: new Map<string, Slot>(),
    }),
    [project, attempt],
  )
  const [images, setImages] = useState<Images>(() => new Map())
  const shot = project.shots[index]
  const current = shot?.pageId
  const previous = shot?.transition === 'cut' ? undefined : project.shots[index - 1]?.pageId
  useEffect(
    () => () => {
      for (const slot of state.cache.values()) slot.controller.abort()
      state.cache.clear()
    },
    [state],
  )

  useEffect(() => {
    const { cache, pages } = state
    let active = true
    const keep = new Set([current])
    if (previous) keep.add(previous)
    const required = Array.from(keep)
    for (const i of Object.values(linkedShots(project.shots, index))) {
      keep.add(project.shots[i].pageId)
    }
    for (const step of [-1, 1]) {
      let i = index + step
      while (project.shots[i]?.pageId === current && project.shots[i]) i += step
      if (project.shots[i]) keep.add(project.shots[i].pageId)
    }
    for (const [id, slot] of cache) {
      if (keep.has(id)) continue
      slot.controller.abort()
      cache.delete(id)
    }
    const request = (id: string) => {
      const slot = cache.get(id)
      if (slot) return slot.image
      const page = pages.get(id)
      if (!page) return Promise.reject(new SlideFileError('pageRef'))
      const controller = new AbortController()
      const image = loadImage(page.src, page.name, controller.signal)
      cache.set(id, { controller, image })
      return image
    }
    Promise.all(required.map(request))
      .then((loaded) => {
        if (!active) return
        setImages((old) => {
          if (
            required.every((id, i) => old.get(id) === loaded[i]) &&
            Array.from(old.keys()).every((id) => keep.has(id))
          )
            return old
          const result = new Map([...old].filter(([id]) => keep.has(id)))
          required.forEach((id, i) => result.set(id, loaded[i]))
          return result
        })
        for (const id of keep)
          if (!required.includes(id)) {
            const task = request(id)
            task
              .then((img) => {
                if (active) setImages((old) => (old.get(id) === img ? old : new Map(old).set(id, img)))
              })
              .catch(() => {
                if (cache.get(id)?.image === task) cache.delete(id)
              })
          }
      })
      .catch((e) => {
        if (active) onError(e)
      })
    return () => {
      active = false
    }
  }, [state, index, current, previous, project, onError])
  return { images, loaded: images.has(current) && (!previous || images.has(previous)) }
}
