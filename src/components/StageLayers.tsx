import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { Caption, Shot } from '../core/types'
import { captionBounds, drawCaption } from '../core/render'
import { cameraPath, onStage, type Rect, type Size, type View } from './stageGeometry'

const styleFor = ({ x, y, width, height }: Rect) => ({ left: x, top: y, width, height })

type FramesProps = {
  label: string
  shots: Shot[]
  pageId: string
  selected: string | null
  ratio: number
  view: View
  showPath: boolean
  preview: Pick<Shot, 'x' | 'y' | 'width'> | null
  onSelect: (id: string) => void
}

export function Frames({
  shots,
  pageId,
  selected,
  ratio,
  view,
  showPath,
  preview,
  onSelect,
  label,
}: FramesProps) {
  function screenFrame(frame: Pick<Shot, 'x' | 'y' | 'width'>) {
    return onStage({ ...frame, height: frame.width / ratio }, view)
  }
  const reading = shots.find((s) => s.id === selected)?.reading
  const frames = shots.flatMap((shot, index) => {
    if (shot.reading !== reading) return []
    if (shot.pageId !== pageId || (!showPath && shot.id !== selected)) return []
    return [{ shot, index, rect: screenFrame(shot) }]
  })
  const paths = frames.map(({ rect, index, shot }, i) => {
    const prev = frames[i - 1]
    if (!prev || prev.index + 1 !== index || shot.transition !== 'move') return null
    const path = cameraPath(prev.rect, rect, shot.curve)
    if (!path) return null
    return (
      <g key={shot.id}>
        <path d={path.d} stroke="white" strokeWidth="3.5" opacity=".82" />
        <path d={path.d} stroke="currentColor" strokeWidth="2" />
        <path
          transform={`translate(${path.at.x} ${path.at.y}) rotate(${path.angle})`}
          d="M -5 -5 L 6 0 L -5 5 L -2 0 Z"
          strokeDasharray="none"
          fill="currentColor"
          stroke="white"
          strokeWidth="2"
          paintOrder="stroke"
        />
      </g>
    )
  })
  return (
    <>
      {showPath && (
        <svg
          className="ky-stage__path"
          aria-hidden="true"
          fill="none"
          strokeDasharray="5 6"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {paths}
        </svg>
      )}
      {/* Smaller shots remain reachable even when another shot contains them. */}
      {frames
        .sort(
          (a, b) =>
            b.rect.width - a.rect.width || Number(a.shot.id === selected) - Number(b.shot.id === selected),
        )
        .map(({ shot, index, rect }) => {
          const active = shot.id === selected
          const number = String(index + 1).padStart(2, '0')
          return (
            <div className={'ky-frame' + (active ? ' is-selected' : '')} style={styleFor(rect)} key={shot.id}>
              <button
                type="button"
                className="ky-frame__hit"
                data-shot={shot.id}
                aria-label={`${label} ${number} ${shot.name}`}
                aria-pressed={active}
                onClick={(event) => {
                  if (event.detail === 0) onSelect(shot.id)
                }}
              />
              <span data-shot={shot.id} className={'ky-frame__label' + (rect.y < 24 ? ' is-inside' : '')}>
                {number}
              </span>
              {active &&
                ['nw', 'ne', 'sw', 'se'].map((corner) => (
                  <span
                    key={corner}
                    className={'ky-frame__corner ky-' + corner}
                    data-corner={corner}
                    data-shot={shot.id}
                    aria-hidden="true"
                  />
                ))}
            </div>
          )
        })}
      {preview && <div className="ky-frame is-selected is-new" style={styleFor(screenFrame(preview))} />}
    </>
  )
}

type TextLayerProps = {
  label: string
  captions: Caption[]
  selected: string | null
  size: Size
  view: View
  onSelect: (id: string) => void
  onEdit: (id: string) => void
}

export function TextLayer({ captions, selected, size, view, onSelect, onEdit, label }: TextLayerProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [metrics] = useState(() => document.createElement('canvas').getContext('2d')!)
  const bounds = useMemo(() => captions.map((c) => captionBounds(metrics, c)), [captions, metrics])
  const boxIndex = captions.findIndex((c) => c.id === selected && c.box)
  useLayoutEffect(() => {
    const el = canvas.current
    const ctx = el?.getContext('2d')
    if (!el || !ctx) return
    // Keep memory proportional to the viewport even for long pages and deep zoom.
    const dpr = Math.min(window.devicePixelRatio || 1, 2, 4096 / Math.max(size.width, size.height, 1))
    const width = Math.round(size.width * dpr),
      height = Math.round(size.height * dpr)
    if (el.width !== width) el.width = width
    if (el.height !== height) el.height = height
    ctx.clearRect(0, 0, width, height)
    ctx.save()
    ctx.scale(dpr, dpr)
    ctx.translate(view.x, view.y)
    ctx.scale(view.scale, view.scale)
    captions.forEach((c) => drawCaption(ctx, c))
    ctx.restore()
  }, [size, captions, view])
  return (
    <>
      <canvas className="ky-stage__text" ref={canvas} aria-hidden="true" />
      {captions.map((c, i) => (
        <button
          type="button"
          key={c.id}
          style={styleFor(onStage(bounds[i], view))}
          className={'ky-caption__hit' + (c.id === selected ? ' is-selected' : '')}
          data-caption={c.id}
          aria-label={label + ' ' + c.text}
          aria-pressed={c.id === selected}
          onClick={(event) => {
            if (event.detail === 0) c.id === selected ? onEdit(c.id) : onSelect(c.id)
          }}
        />
      ))}
      {boxIndex >= 0 && (
        <div
          className="ky-caption__resize"
          style={styleFor(onStage(bounds[boxIndex], view))}
          aria-hidden="true"
        >
          {['nw', 'ne', 'sw', 'se'].map((corner) => (
            <span
              key={corner}
              className={'ky-caption__corner ky-' + corner}
              data-box-corner={corner}
              data-caption-owner={selected}
            />
          ))}
        </div>
      )}
    </>
  )
}
