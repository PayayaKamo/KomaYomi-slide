import { ReadingSwitch } from './Samples'
import { useEffect, useRef, useState } from 'react'
import { ArrowRight, ChevronLeft, ChevronRight, Film, Monitor, Play, Plus, Type } from 'lucide-react'
import { aspect, type Project, type Ratio, type Shot, type Page } from '../core/types'
import { num, clock, ratios } from '../core/model'
import { duration, moveDuration, shotStart } from '../core/render'
import { IconButton, Select } from './Common'
import { useT } from '../i18n'
function Thumb({ s, ratio, page }: { s: Shot; ratio: Ratio; page: Page }) {
  const r = aspect(ratio)
  const percent = (n: number) => String(n * 100) + '%'
  return (
    <span className="thumb" style={{ aspectRatio: r }}>
      <img
        loading="lazy"
        draggable={false}
        src={page.src}
        alt=""
        style={{
          width: percent(page.width / s.width),
          left: percent(-s.x / s.width),
          top: percent((-s.y * r) / s.width),
        }}
      />
    </span>
  )
}
type Props = {
  p: Project
  index: number
  pick: (i: number) => void
  play: () => void
  add: () => void
  ratio: (r: Ratio) => void
  move: (i: number, j: number) => void
}
export default function Storyboard({ p, index, pick, play, add, ratio, move }: Props) {
  const t = useT()
  const ref = useRef<HTMLDivElement>(null)
  const [drag, setDrag] = useState(-1)
  const [target, setTarget] = useState(-1)
  const pages = new Map(p.pages.map((page) => [page.id, page]))
  const text = new Set(p.captions.map((c) => c.shotId || c.pageId))
  useEffect(() => {
    const selected = ref.current?.querySelector('.selected')
    selected?.scrollIntoView({ block: 'nearest', inline: 'center' })
  }, [index, p.shots.length])
  return (
    <div className="board">
      <div className="boardBar">
        <div className="boardTitle">
          <h2>
            <Film />
            {t('Storyboard|分镜序列|絵コンテ')} <span className="count">{p.shots.length}</span>
          </h2>
          <ReadingSwitch shots={p.shots} index={index} pick={pick} />
        </div>
        <div className="transport">
          <IconButton
            label={t('Previous shot|上个镜头|前のカット')}
            disabled={index < 1}
            onClick={() => pick(index - 1)}
          >
            <ChevronLeft />
          </IconButton>
          <IconButton
            data-testid="play"
            label={t('Preview from current shot (P)|从当前镜头预览 (P)|現在のカットからプレビュー (P)')}
            className="round"
            disabled={index < 0}
            onClick={play}
          >
            <Play fill="currentColor" />
          </IconButton>
          <IconButton
            label={t('Next shot|下个镜头|次のカット')}
            disabled={index >= p.shots.length - 1}
            onClick={() => pick(index + 1)}
          >
            <ChevronRight />
          </IconButton>
          <span className="clock">
            {clock(shotStart(p, index))}
            <span> / </span>
            <span>{clock(duration(p))}</span>
          </span>
        </div>
        <label className="ratio">
          <Monitor />
          <Select
            aria-label={t('Aspect ratio|画面比例|画面比率')}
            value={p.ratio}
            onChange={(e) => ratio(e.target.value as Ratio)}
          >
            {ratios.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </Select>
        </label>
      </div>
      <div
        className="strip"
        ref={ref}
        onWheel={(e) => {
          if (e.deltaX === 0) e.currentTarget.scrollLeft += e.deltaY
        }}
      >
        {p.shots.map((s, i) => (
          <div className="clipGroup" key={s.id}>
            {i > 0 && <ArrowRight className="connector" />}
            <button
              className={'clip ' + (i === index ? 'selected ' : '') + (target === i ? 'over' : '')}
              draggable
              data-testid="clip"
              aria-pressed={i === index}
              title={s.name || t('Shot |镜头 |カット ') + num(i + 1)}
              onDragStart={(e) => {
                setDrag(i)
                e.dataTransfer.setData('text/plain', s.id)
                e.dataTransfer.effectAllowed = 'move'
              }}
              onDragOver={(e) => {
                if (drag >= 0) {
                  e.preventDefault()
                  setTarget(i)
                }
              }}
              onDragEnd={() => {
                setDrag(-1)
                setTarget(-1)
              }}
              onDrop={(e) => {
                if (drag >= 0) {
                  e.preventDefault()
                  move(drag, i)
                  setDrag(-1)
                  setTarget(-1)
                }
              }}
              onClick={() => pick(i)}
            >
              <Thumb page={pages.get(s.pageId)!} s={s} ratio={p.ratio} />
              <span className="badge">{num(i + 1)}</span>
              {(text.has(s.id) || text.has(s.pageId)) && (
                <span className="textTag">
                  <Type />
                </span>
              )}
              <span className="seconds">{(s.hold + moveDuration(p, i)).toFixed(1)}s</span>
              {s.name && <span className="shotName">{s.name}</span>}
            </button>
          </div>
        ))}
        <button className="addClip" disabled={!p.pages.length} onClick={add}>
          <Plus />
          {t('Add shot|添加镜头|カット追加')}
        </button>
      </div>
    </div>
  )
}
