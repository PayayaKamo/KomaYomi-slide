import { pageLayers } from '../core/render'
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { aspect, type Caption, type Page, type Project, type Shot } from '../core/types'
import { reframe } from '../core/model'
import {
  clamp,
  delta,
  distance,
  fitScale,
  mid,
  newFrame,
  onPage,
  onStage,
  origin,
  panForAnchor,
  resizeFrame,
  viewAt,
  type Corner,
  type Point,
  type Rect,
  type Size,
} from './stageGeometry'
import { Frames, TextLayer } from './StageLayers'
import './Stage.css'

export type StageTool = 'select' | 'hand' | 'shot' | 'text' | 'translate'
export interface StageProps {
  project: Project
  page: Page
  shotId: string | null
  captionId: string | null
  tool: StageTool
  onTool: (t: StageTool) => void
  onSelect: (shotId: string | null, captionId: string | null) => void
  onPatchShot: (id: string, patch: Partial<Shot>) => void
  onPatchCaption: (id: string, patch: Partial<Caption>) => void
  onAddShot: (x: number, y: number, width: number) => void
  onAddCaption: (x: number, y: number) => void
  onAddTranslation: (x: number, y: number, width: number, height: number) => void
  hideTranslations: boolean
  onEditCaption: (id: string) => void
  showPath: boolean
  zoom: number
  onZoom: (z: number) => void
  fitKey?: number
  lang?: 'en' | 'zh' | 'ja'
}

const labels = {
  en: {
    stage: 'Manga canvas',
    shot: 'Camera frame',
    caption: 'Text layer',
    translate: 'Drag around the dialogue, then type your translation.',
  },
  zh: {
    stage: '漫画编辑画布',
    shot: '画布镜头',
    caption: '画布文字',
    translate: '拖框圈住原文，松开后输入译文。',
  },
  ja: {
    stage: 'マンガ編集キャンバス',
    shot: 'カメラ枠',
    caption: 'テキストレイヤー',
    translate: '原文をドラッグで囲み、訳文を入力します。',
  },
}

type Frame = Point & { width: number }
type Action =
  | { kind: 'pan'; deselect: boolean }
  | { kind: 'pinch'; zoom: number; span: number }
  | { kind: 'shot'; shot: Shot; corner?: Corner }
  | { kind: 'caption'; caption: Caption; corner?: Corner }
  | { kind: 'draw' | 'text' | 'translate' }
type Gesture = Action & { start: Point; source: Point; moved: boolean }
type Preview =
  | { kind: 'shot'; id: string; frame: Frame }
  | { kind: 'caption'; id: string; point: Point & { box?: Size } }
  | { kind: 'draw'; frame: Frame }
  | { kind: 'translate'; rect: Rect }

const quantize = (n: number) => Math.round(clamp(n, -1_000_000, 1_000_000) * 100) / 100
const clean = (p: Point) => ({ x: quantize(p.x), y: quantize(p.y) })
const cleanFrame = (f: Frame) => ({ ...clean(f), width: quantize(f.width) })

function balloonRect(a: Point, b: Point): Rect {
  return {
    x: quantize(Math.min(a.x, b.x)),
    y: quantize(Math.min(a.y, b.y)),
    width: clamp(quantize(Math.abs(a.x - b.x)), 1, 65536),
    height: clamp(quantize(Math.abs(a.y - b.y)), 1, 65536),
  }
}

// A speech balloon has independent width and height. Keep its opposite corner
// fixed while the selected corner follows the pointer at any canvas zoom.
function resizeBalloon(c: Caption, corner: Corner, drag: Point) {
  const previous = c.box!
  const dx = corner.endsWith('w') ? -1 : 1,
    dy = corner.startsWith('n') ? -1 : 1
  const width = clamp(quantize(previous.width + dx * drag.x), 1, 65536)
  const height = clamp(quantize(previous.height + dy * drag.y), 1, 65536)
  return {
    x: quantize(c.x + (dx * (width - previous.width)) / 2),
    y: quantize(c.y + (dy * (height - previous.height)) / 2),
    box: { width, height },
  }
}

export default function Stage(props: StageProps) {
  const label = labels[props.lang ?? 'en']
  const { page, project, tool, shotId, captionId, zoom, fitKey, onSelect, onTool, onZoom } = props
  const host = useRef<HTMLDivElement>(null)
  const pointers = useRef(new Map<number, Point>())
  const gesture = useRef<Gesture | null>(null)
  const lastTap = useRef<{ id: string; time: number } | null>(null)
  const [space, setSpace] = useState(false)
  const [panning, setPanning] = useState(false)
  const [preview, setPreview] = useState<Preview | null>(null)
  const [size, setSize] = useState<Size>({ width: 0, height: 0 })
  const [pan, setPan] = useState(origin)
  const ratio = aspect(project.ratio)
  const fit = fitScale(size, page)
  const view = useMemo(() => viewAt(size, page, zoom * fit, pan), [size, page, zoom, fit, pan])
  const minWidth = Math.max(1, Math.min(page.width / 5, 24 / view.scale))

  useLayoutEffect(() => {
    const el = host.current!
    const measure = () => setSize({ width: el.clientWidth, height: el.clientHeight })
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    // Pointer handlers finish placement and open the inspector before a
    // touch-generated click. Suppress that click so it can't toggle a field
    // that just appeared under the finger.
    const finishTouch = (event: TouchEvent) => {
      if (event.cancelable) event.preventDefault()
    }
    el.addEventListener('touchend', finishTouch, { passive: false })
    return () => {
      observer.disconnect()
      el.removeEventListener('touchend', finishTouch)
    }
  }, [])

  function cancel() {
    pointers.current.clear()
    gesture.current = null
    setPreview(null)
    setPanning(false)
  }

  useLayoutEffect(() => {
    cancel()
    setPan(origin)
  }, [page.group ?? page.id, fitKey])

  useEffect(() => {
    const keyDown = (event: KeyboardEvent) => {
      if (event.code === 'Escape' && gesture.current) {
        event.preventDefault()
        cancel()
      }
      if (event.code !== 'Space' || event.defaultPrevented || !host.current?.matches(':hover')) return
      if (
        event.target instanceof HTMLElement &&
        event.target.closest('input, textarea, select, button, [contenteditable]')
      )
        return
      event.preventDefault()
      setSpace(true)
    }
    const keyUp = (event: KeyboardEvent) => {
      if (event.code === 'Space') setSpace(false)
    }
    const blur = () => {
      setSpace(false)
      cancel()
    }
    window.addEventListener('keydown', keyDown)
    window.addEventListener('keyup', keyUp)
    window.addEventListener('blur', blur)
    return () => {
      window.removeEventListener('keydown', keyDown)
      window.removeEventListener('keyup', keyUp)
      window.removeEventListener('blur', blur)
    }
  }, [])

  function local(event: { clientX: number; clientY: number }) {
    const box = host.current!.getBoundingClientRect()
    return { x: event.clientX - box.left, y: event.clientY - box.top }
  }

  function zoomAt(value: number, anchor: Point, source: Point) {
    const z = clamp(Math.round(value * 10000) / 10000, 0.1, 8)
    setPan(panForAnchor(anchor, source, size, page, fit * z))
    onZoom(z)
  }

  useLayoutEffect(() => {
    const el = host.current!
    const wheel = (e: WheelEvent) => {
      e.preventDefault()
      if (gesture.current) return
      const p = local(e)
      const step = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? size.height : 1
      const deltaY = clamp(e.deltaY * step * (e.ctrlKey ? 4 : 1), -200, 200)
      zoomAt(zoom * Math.exp(-deltaY * 0.0018), p, onPage(p, view))
    }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => el.removeEventListener('wheel', wheel)
  })

  function action(event: PointerEvent<HTMLDivElement>): Action {
    if (space || tool === 'hand' || event.button === 1) return { kind: 'pan', deselect: false }
    if (tool === 'shot') return { kind: 'draw' }
    if (tool === 'text') return { kind: 'text' }
    if (tool === 'translate') return { kind: 'translate' }
    const target = event.target as HTMLElement
    const captionId = target.dataset.caption ?? target.dataset.captionOwner
    const caption = project.captions.find((c) => c.id === captionId && c.pageId === page.id)
    if (caption) {
      onSelect(caption.shotId ?? shotId, caption.id)
      return { kind: 'caption', caption, corner: target.dataset.boxCorner as Corner | undefined }
    }
    const shot = project.shots.find((s) => s.id === target.dataset.shot && s.pageId === page.id)
    if (shot) {
      onSelect(shot.id, null)
      return { kind: 'shot', shot, corner: target.dataset.corner as Corner | undefined }
    }
    return { kind: 'pan', deselect: true }
  }

  function begin(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 && event.button !== 1) return
    event.preventDefault()
    const active = pointers.current
    if (active.size >= 2) return
    // Commit a focused inspector field before the canvas starts consuming shortcuts.
    if (!active.size) host.current!.focus({ preventScroll: true })
    host.current!.setPointerCapture(event.pointerId)
    const start = local(event)
    active.set(event.pointerId, start)
    if (active.size === 2) {
      const [a, b] = active.values()
      const middle = mid(a, b)
      gesture.current = {
        kind: 'pinch',
        start: middle,
        source: onPage(middle, view),
        moved: false,
        span: Math.max(1, distance(a, b)),
        zoom,
      }
      setPreview(null)
      setPanning(true)
      return
    }
    const op = action(event)
    gesture.current = { ...op, start, source: onPage(start, view), moved: false }
    setPanning(op.kind === 'pan')
  }

  function draft(g: Gesture, current: Point): Preview | null {
    const end = onPage(current, view)
    const drag = delta(end, g.source)
    if (g.kind === 'shot') {
      const { shot, corner } = g
      const frame = corner
        ? resizeFrame(shot, corner, drag, ratio, Math.min(minWidth, shot.width))
        : { x: shot.x + drag.x, y: shot.y + drag.y, width: shot.width }
      return { kind: 'shot', id: shot.id, frame: cleanFrame(frame) }
    }
    if (g.kind === 'caption') {
      const { caption } = g
      const point =
        g.corner && caption.box
          ? resizeBalloon(caption, g.corner, drag)
          : clean({ x: caption.x + drag.x, y: caption.y + drag.y })
      return { kind: 'caption', id: caption.id, point }
    }
    if (g.kind === 'draw') {
      const frame = newFrame(g.source, end, ratio, minWidth)
      return { kind: 'draw', frame: cleanFrame(frame) }
    }
    if (g.kind === 'translate') return { kind: 'translate', rect: balloonRect(g.source, end) }
    return null
  }

  function move(event: PointerEvent<HTMLDivElement>) {
    const active = pointers.current,
      g = gesture.current
    if (!g || !active.has(event.pointerId)) return
    const point = local(event)
    active.set(event.pointerId, point)
    if (g.kind === 'pinch') {
      const [a, b] = active.values()
      zoomAt((g.zoom * distance(a, b)) / g.span, mid(a, b), g.source)
    } else if (g.moved || distance(g.start, point) > 3) {
      g.moved = true
      if (g.kind === 'pan') setPan(panForAnchor(point, g.source, size, page, view.scale))
      else setPreview(draft(g, point))
    }
  }

  function finish(event: PointerEvent<HTMLDivElement>) {
    const g = gesture.current
    const active = pointers.current
    if (!g || !active.delete(event.pointerId)) return
    if (g.kind === 'pinch') {
      const [start] = active.values()
      gesture.current = { kind: 'pan', start, source: onPage(start, view), moved: true, deselect: false }
      return
    }
    cancel()
    const point = local(event)
    const moved = g.moved || distance(g.start, point) > 3
    if (g.kind === 'pan') {
      if (!moved && g.deselect && captionId) onSelect(shotId, null)
      return
    }
    if (g.kind === 'text') {
      const { x, y } = clean(onPage(point, view))
      props.onAddCaption(x, y)
      onTool('select')
    } else if (g.kind === 'translate') {
      const rect = balloonRect(g.source, onPage(point, view))
      if (moved) {
        if (Math.min(rect.width, rect.height) * view.scale < 3) return
        props.onAddTranslation(
          quantize(rect.x + rect.width / 2),
          quantize(rect.y + rect.height / 2),
          rect.width,
          rect.height,
        )
      } else {
        // A tap creates a starter balloon that can be resized by its handles.
        const width = Math.max(1, Math.round(page.width * 0.1))
        props.onAddTranslation(quantize(g.source.x), quantize(g.source.y), width, width * 2)
      }
      onTool('select')
    } else if (g.kind === 'draw') {
      const width = Math.max(1, Math.min(page.width, page.height * ratio) * 0.6)
      const frame = moved
        ? newFrame(g.source, onPage(point, view), ratio, minWidth)
        : { x: g.source.x - width / 2, y: g.source.y - width / ratio / 2, width }
      const f = cleanFrame(frame)
      props.onAddShot(f.x, f.y, f.width)
      onTool('select')
    } else if (moved) {
      // The parent records just one undo step, no matter how many pointer moves occurred.
      const change = draft(g, point)
      if (change?.kind === 'shot') props.onPatchShot(change.id, change.frame)
      if (change?.kind === 'caption') props.onPatchCaption(change.id, change.point)
      lastTap.current = null
    } else if (g.kind === 'caption' && !g.corner) {
      const time = performance.now(),
        id = g.caption.id
      if (lastTap.current?.id === id && time - lastTap.current.time < 400) {
        props.onEditCaption(id)
        lastTap.current = null
      } else lastTap.current = { id, time }
    }
  }

  const scene = preview?.kind === 'shot' ? reframe(project, preview.id, preview.frame) : project
  const { shots, captions: layers } = scene
  const active = shots.find((s) => s.id === shotId)
  const textDrag = preview?.kind === 'caption' ? preview : null
  const translation = preview?.kind === 'translate' ? onStage(preview.rect, view) : null
  const captions = useMemo(
    () =>
      (active
        ? pageLayers(scene, active).map((l) => l.caption)
        : layers.filter((c) => c.pageId === page.id && !c.shotId)
      )
        .filter((c) => !props.hideTranslations || !(c.box || c.reveal))
        .map((c) => (textDrag && c.id === textDrag.id ? { ...c, ...textDrag.point } : c)),
    [scene, active, layers, page.id, textDrag, props.hideTranslations],
  )
  return (
    <div
      ref={host}
      className="ky-stage"
      role="group"
      tabIndex={-1}
      aria-label={label.stage}
      data-tool={panning ? 'grabbing' : space ? 'hand' : tool}
      onPointerDown={begin}
      onPointerMove={move}
      onPointerUp={finish}
      onPointerCancel={cancel}
      onLostPointerCapture={(event) => {
        if (pointers.current.has(event.pointerId)) cancel()
      }}
    >
      {size.width > 0 && (
        <>
          <img
            className="ky-stage__page"
            alt={page.name}
            src={page.src}
            draggable={false}
            style={{
              width: page.width * view.scale,
              height: page.height * view.scale,
              left: view.x,
              top: view.y,
            }}
          />
          {captions.length > 0 && (
            <TextLayer
              label={label.caption}
              captions={captions}
              selected={captionId}
              size={size}
              view={view}
              onSelect={(id) => onSelect(captions.find((c) => c.id === id)?.shotId ?? shotId, id)}
              onEdit={props.onEditCaption}
            />
          )}
          <Frames
            label={label.shot}
            shots={shots}
            pageId={page.id}
            selected={shotId}
            ratio={ratio}
            view={view}
            showPath={props.showPath && tool !== 'translate'}
            preview={preview?.kind === 'draw' ? preview.frame : null}
            onSelect={(id) => onSelect(id, null)}
          />
          {translation && (
            <div
              className="ky-translation-preview"
              style={{
                left: translation.x,
                top: translation.y,
                width: translation.width,
                height: translation.height,
              }}
            />
          )}
          {tool === 'translate' && !translation && !panning && (
            <span className="ky-translation-hint" role="status">
              {label.translate}
            </span>
          )}
        </>
      )}
    </div>
  )
}
