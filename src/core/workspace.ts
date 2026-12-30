import { useEffect, useRef, useState } from 'react'
import type { Page, Project } from './types'
import { loadDraft, saveDraft, revokePages } from './files'
import { demo, revealExample, type SampleId, type Mode } from '../samples'
import { SlideFileError } from './fileErrors'

interface State {
  p: Project
  past: Project[]
  next: Project[]
}
function initial(p: Project): State {
  return { p, past: [], next: [] }
}
export function useWorkspace(viewer: boolean, id?: SampleId, mode?: Mode, example?: 'zh' | 'en') {
  const [state, setState] = useState(() => initial(example ? revealExample(example) : demo(id, mode)))
  const [ready, setReady] = useState(viewer)
  const lastChange = useRef({ key: '', time: 0 })
  const [saved, setSaved] = useState<Project | null>(null)
  const [error, setError] = useState<unknown>()
  const active = useRef(new Set<Project>())
  const known = useRef(new Map<string, Page>())
  const alive = useRef(new Set<Project>())
  const [sample, setSample] = useState(!viewer || !!id || !!example)
  const { p, past, next } = state
  const mark = (project: Project) => {
    setSaved(project)
    setError(undefined)
  }
  useEffect(() => {
    if (viewer || ready) return
    let ignore = false
    loadDraft()
      .then((draft) => {
        if (ignore) return
        if (draft) {
          setSample(false)
          setState(initial(draft))
        }
        mark(draft ?? p)
      })
      .catch((err) => {
        if (!ignore) {
          setSaved(p)
          setError(err)
        }
      })
      .finally(() => {
        if (!ignore) setReady(true)
      })
    return () => {
      ignore = true
    }
  }, [])
  function gc() {
    const sources = new Set<string>()
    for (const project of [...alive.current, ...active.current]) {
      for (const page of project.pages) {
        sources.add(page.src)
        known.current.set(page.src, page)
      }
    }
    for (const [src, page] of known.current)
      if (!sources.has(src)) {
        revokePages([page])
        known.current.delete(src)
      }
  }
  useEffect(() => {
    alive.current = new Set([p, ...past, ...next])
    gc()
  }, [state])
  useEffect(() => {
    if (viewer || sample || !ready || saved === p) return
    let stale = false,
      started = false
    function write() {
      if (started) return
      started = true
      active.current.add(p)
      setSaved(null)
      saveDraft(p)
        .then(() => {
          if (!stale) mark(p)
        })
        .catch((err) => {
          if (!stale) setError(err)
        })
        .finally(() => {
          active.current.delete(p)
          gc()
        })
    }
    const timer = setTimeout(write, 300)
    const hide = () => {
      if (document.hidden) write()
    }
    document.addEventListener('visibilitychange', hide)
    window.addEventListener('pagehide', write)
    return () => {
      stale = true
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', hide)
      window.removeEventListener('pagehide', write)
    }
  }, [p, ready, viewer])
  function replace(project: Project, isSample = false) {
    setState(initial(project))
    setSample(isSample)
    lastChange.current.key = ''
  }
  function change(project: Project, key = '') {
    if (project === p) return
    if (project.pages.length > 500) throw new SlideFileError('pages')
    if (project.shots.length > 5000 || project.captions.length > 10000) throw new SlideFileError('count')
    const old = lastChange.current
    const merge = key && key === old.key && Date.now() - old.time < 900
    lastChange.current = { key, time: Date.now() }
    setState({ p: project, past: merge ? past : [...past.slice(-59), p], next: [] })
    setSample(false)
  }
  function travel(back: boolean) {
    lastChange.current.key = ''
    if (back && past.length) setState({ p: past.at(-1)!, past: past.slice(0, -1), next: [p, ...next] })
    if (!back && next.length) setState({ p: next[0], past: [...past, p], next: next.slice(1) })
  }
  return {
    p,
    ready,
    saved: saved === p,
    error,
    replace,
    change,
    travel,
    sample,
    undo: !!past.length,
    redo: !!next.length,
  }
}
