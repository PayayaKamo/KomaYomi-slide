import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { createPortal } from 'react-dom'
import {
  ChevronDown,
  CircleAlert,
  CirclePlay,
  LoaderCircle,
  Maximize,
  Minimize,
  MousePointerClick,
  Pause,
  PencilLine,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  X,
} from 'lucide-react'
import { formatFileError, SlideFileError } from '../core/fileErrors'
import { loadImages, renderFrame, renderHeldShot } from '../core/render'
import { aspect, type Project } from '../core/types'
import { changeMode, endOf, goTo, planFor, seek, tick, togglePlay } from './playback'
import { ReadingSwitch } from './Samples'
import './Player.css'

type PlayerProps = {
  project: Project
  lang: 'en' | 'zh' | 'ja'
  startIndex: number
  autoplay: boolean
  onClose: (index: number) => void
  onEdit?: () => void
}

const copy = {
  en: {
    loading: 'Loading pages…',
    edit: 'Edit',
    close: 'Close',
    retry: 'Retry',
    play: 'Play',
    pause: 'Pause',
    replay: 'Replay',
    previous: 'Previous shot',
    next: 'Next shot',
    shot: 'Shot',
    seek: 'Seek',
    speed: 'Playback speed',
    auto: 'Auto',
    manual: 'Manual',
    switchAuto: 'Play continuously',
    switchManual: 'Pause after each shot',
    full: 'Full screen',
    exit: 'Exit full screen',
    denied: 'Full screen is unavailable in this browser.',
    advance: 'Click or press Space for the next shot',
  },
  zh: {
    loading: '正在加载漫画…',
    edit: '编辑',
    close: '关闭',
    retry: '重试',
    play: '播放',
    pause: '暂停',
    replay: '重新播放',
    previous: '上一镜头',
    next: '下一镜头',
    shot: '镜头',
    seek: '播放进度',
    speed: '播放速度',
    auto: '自动',
    manual: '手动',
    switchAuto: '切换为连续播放',
    switchManual: '切换为按镜头停留',
    full: '全屏',
    exit: '退出全屏',
    denied: '此浏览器无法进入全屏模式。',
    advance: '点击画面或按空格进入下一镜头',
  },
  ja: {
    loading: 'ページを読み込み中…',
    edit: '編集',
    close: '閉じる',
    retry: '再試行',
    play: '再生',
    pause: '一時停止',
    replay: 'もう一度再生',
    previous: '前のショット',
    next: '次のショット',
    shot: 'ショット',
    seek: '再生位置',
    speed: '再生速度',
    auto: '自動',
    manual: '手動',
    switchAuto: '連続再生に切り替える',
    switchManual: 'ショットごとに停止する',
    full: '全画面表示',
    exit: '全画面表示を終了',
    denied: 'このブラウザーでは全画面表示にできません。',
    advance: '画面をタップするかスペースキーで次のショットへ',
  },
}

const two = (n: number) => String(n).padStart(2, '0')
function clock(seconds: number) {
  const s = Math.floor(seconds)
  return (s >= 3600 ? Math.floor(s / 3600) + ':' : '') + two(Math.floor(s / 60) % 60) + ':' + two(s % 60)
}

type PlayerDocument = Document & {
  webkitFullscreenEnabled?: boolean
  webkitFullscreenElement?: Element
  webkitExitFullscreen?: () => void
}
const screenElement = (doc: PlayerDocument) => doc.fullscreenElement || doc.webkitFullscreenElement

export default function Player({ project, lang = 'en', startIndex, autoplay, onClose, onEdit }: PlayerProps) {
  const t = copy[lang]
  const root = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [auto, setAuto] = useState(autoplay)
  const plans = useMemo(() => ({ auto: planFor(project, true), manual: planFor(project, false) }), [project])
  const plan = auto ? plans.auto : plans.manual
  const [head, setHead] = useState(() => goTo(plan, startIndex))
  const [speed, setSpeed] = useState(1)
  const [images, setImages] = useState<Map<string, HTMLImageElement> | null>(null)
  const [error, setError] = useState<Error | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [size, setSize] = useState({ width: 1, height: 1 })
  const [idle, setIdle] = useState(false)
  const [fullscreen, setFullscreen] = useState(false)
  const [denied, setDenied] = useState(false)
  const hideTimer = useRef(0)
  const drag = useRef<{ x: number; y: number; reveal: boolean } | null>(null)
  const scrubbing = useRef<boolean | null>(null)
  const shot = project.shots[head.index]
  const doc = document as PlayerDocument
  const canFullscreen = doc.fullscreenEnabled || doc.webkitFullscreenEnabled
  const ready = !!images && !error && !!shot
  const held = !auto && head.time >= endOf(plan, head.index)
  const ended = head.time >= plan.total
  const controlsHidden = idle && ready && scrubbing.current === null
  const drawTime = Math.min(head.time, plan.stillAt[head.index] ?? head.time)
  const playLabel = head.running ? t.pause : ended ? t.replay : held ? t.next : t.play

  const wake = useCallback(() => {
    setIdle(false)
    setDenied(false)
    window.clearTimeout(hideTimer.current)
    hideTimer.current = window.setTimeout(() => {
      setIdle(true)
      setDenied(false)
    }, 2700)
  }, [])

  useLayoutEffect(() => {
    const last = document.activeElement
    const element = root.current!
    element.focus({ preventScroll: true })
    const fit = () => {
      const ratio = aspect(project.ratio)
      const w = Math.min(element.clientWidth, element.clientHeight * ratio)
      const scale = Math.min(window.devicePixelRatio || 1, 2, 3072 / Math.max(1, w, w / ratio))
      setSize({
        width: Math.max(1, Math.round(w * scale)),
        height: Math.max(1, Math.round((w * scale) / ratio)),
      })
    }
    const observer = new ResizeObserver(fit)
    const sync = () => setFullscreen(screenElement(document) === element)
    observer.observe(element)
    fit()
    document.addEventListener('fullscreenchange', sync)
    document.addEventListener('webkitfullscreenchange', sync)
    return () => {
      if (last instanceof HTMLElement && last.isConnected) last.focus({ preventScroll: true })
      observer.disconnect()
      document.removeEventListener('fullscreenchange', sync)
      document.removeEventListener('webkitfullscreenchange', sync)
      window.clearTimeout(hideTimer.current)
    }
  }, [project.ratio])

  async function toggleScreen() {
    const element = root.current as (HTMLDivElement & { webkitRequestFullscreen?: () => void }) | null
    if (!element) return
    try {
      if (screenElement(doc)) {
        if (doc.exitFullscreen) await doc.exitFullscreen()
        else doc.webkitExitFullscreen?.()
      } else if (element.requestFullscreen) await element.requestFullscreen()
      else element.webkitRequestFullscreen?.()
    } catch {
      setDenied(true)
    }
  }

  useEffect(() => {
    const controller = new AbortController()
    setError(null)
    setImages(null)
    loadImages(project, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) {
          setImages(result)
          wake()
        }
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(e)
      })
    return () => controller.abort()
  }, [project, attempt, wake])

  useLayoutEffect(() => {
    if (!images || error) return
    const ctx = canvas.current?.getContext('2d', { alpha: false })
    try {
      if (!ctx) throw new SlideFileError('canvas')
      if (!shot || plan.total <= 0) throw new SlideFileError('timeline')
      if (held) {
        const elapsed = Math.round((drawTime - plan.starts[head.index]) * 1e6) / 1e6
        renderHeldShot(ctx, plan.project, images, head.index, elapsed)
      } else renderFrame(ctx, plan.project, images, drawTime)
    } catch (e) {
      setError(e instanceof Error ? e : new SlideFileError('canvas'))
    }
  }, [plan, head.index, drawTime, shot, images, size, held, error])

  useEffect(() => {
    if (auto && !head.running) wake()
  }, [auto, head.running, wake])

  useEffect(() => {
    if (!ready || !head.running) return
    let frame = 0,
      last = performance.now()
    const reset = () => {
      last = performance.now()
    }
    const advance = (now: number) => {
      const delta = Math.max(0, now - last) / 1000
      last = now
      if (!document.hidden && delta > 0) setHead((h) => tick(plan, h, delta * speed))
      frame = requestAnimationFrame(advance)
    }
    frame = requestAnimationFrame(advance)
    document.addEventListener('visibilitychange', reset)
    return () => {
      cancelAnimationFrame(frame)
      document.removeEventListener('visibilitychange', reset)
    }
  }, [ready, head.running, plan, speed])

  function jump(step: number) {
    setHead((h) => {
      const target = h.index + step
      if (target < 0 || target >= plan.starts.length) return h
      return goTo(plan, target)
    })
  }

  function toggle() {
    setHead((h) => togglePlay(plan, h))
  }

  function clickScreen() {
    if (auto || ended || head.index === plan.starts.length - 1) toggle()
    else jump(1)
  }

  function switchMode() {
    const other = auto ? plans.manual : plans.auto
    if (other.total <= 0) return
    setHead((h) => changeMode(plan, other, h))
    setAuto(!auto)
  }

  function key(event: KeyboardEvent) {
    event.stopImmediatePropagation()
    if (event.metaKey || event.altKey || event.ctrlKey) return
    wake()
    if (event.key === 'Tab') {
      const nodes = root.current!.querySelectorAll<HTMLElement>(
        'button:enabled, input:enabled, select:enabled',
      )
      const first = nodes[0],
        last = nodes[nodes.length - 1]
      if (event.shiftKey && (document.activeElement === first || document.activeElement === root.current)) {
        event.preventDefault()
        last?.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first?.focus()
      }
      return
    }
    if (event.key === 'Escape') {
      if (!screenElement(document)) onClose(head.index)
      return
    }
    if (!ready || event.target instanceof HTMLSelectElement) return
    if (event.target instanceof HTMLButtonElement && (event.key === ' ' || event.key === 'Enter')) return
    if (
      event.target instanceof HTMLInputElement &&
      ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)
    )
      return
    switch (event.key.toLowerCase()) {
      case 'arrowleft':
      case 'pageup':
        jump(-1)
        break
      case 'arrowright':
      case 'pagedown':
        jump(1)
        break
      case 'home':
        setHead(goTo(plan, 0))
        break
      case 'end':
        setHead(seek(plan, plan.total, false))
        break
      case ' ':
      case 'enter':
        if (!event.repeat) clickScreen()
        break
      case 'k':
        if (!event.repeat) toggle()
        break
      case 'm':
        if (!event.repeat) switchMode()
        break
      case 'f':
        if (!event.repeat && canFullscreen) void toggleScreen()
        break
      default:
        return
    }
    event.preventDefault()
  }

  const handler = useRef(key)
  useLayoutEffect(() => {
    handler.current = key
  })
  useEffect(() => {
    const listener = (event: KeyboardEvent) => handler.current(event)
    window.addEventListener('keydown', listener, true)
    return () => window.removeEventListener('keydown', listener, true)
  }, [])

  function press(event: PointerEvent<HTMLCanvasElement>) {
    if (!ready || !event.isPrimary || event.button !== 0) return
    event.currentTarget.setPointerCapture(event.pointerId)
    root.current!.focus({ preventScroll: true })
    const y = event.clientY
    const reveal = controlsHidden && (y < 80 || y > root.current!.clientHeight - 100)
    drag.current = { x: event.clientX, y, reveal }
  }

  function release(event: PointerEvent<HTMLCanvasElement>) {
    const p = drag.current
    if (!p || !event.isPrimary) return
    drag.current = null
    const dx = event.clientX - p.x,
      dy = event.clientY - p.y
    if (Math.abs(dx) > Math.max(40, Math.abs(dy) * 1.4)) jump(dx < 0 ? 1 : -1)
    else if (!p.reveal && Math.hypot(dx, dy) < 14) clickScreen()
  }

  // Native range thumbs vary in width across engines. Use the painted bar's
  // coordinates for pointer input, while leaving keyboard input to the range.
  function scrub(e: PointerEvent<HTMLInputElement>) {
    if (scrubbing.current === null || !e.isPrimary) return
    const { left, width } = e.currentTarget.getBoundingClientRect()
    if (width) setHead(seek(plan, ((e.clientX - left) / width) * plan.total, false))
  }
  function finishScrub() {
    if (scrubbing.current === null) return
    const resume = scrubbing.current
    scrubbing.current = null
    root.current?.focus({ preventScroll: true })
    setHead((h) => ({ ...h, running: resume && h.time < plan.total }))
    wake()
  }

  const marks = useMemo(() => {
    const stride = Math.ceil(plan.starts.length / 300)
    return plan.starts.map((time, i) =>
      plan.total > 0 && i > 0 && i % stride === 0 ? (
        <i key={i} style={{ left: (time / plan.total) * 100 + '%' }} />
      ) : null,
    )
  }, [plan])

  return createPortal(
    <div
      className="ky-player"
      ref={root}
      role="dialog"
      aria-modal="true"
      aria-label={project.name}
      data-testid="player"
      data-shot={head.index + 1}
      data-auto={auto}
      data-running={ready && head.running}
      data-idle={controlsHidden}
      tabIndex={-1}
      onPointerMove={wake}
      onPointerDown={wake}
      onFocus={wake}
      onClick={(e) => {
        if (e.detail && e.target instanceof Element && e.target.closest('button'))
          root.current?.focus({ preventScroll: true })
      }}
    >
      <canvas
        ref={canvas}
        width={size.width}
        height={size.height}
        className="ky-player__canvas"
        aria-label={shot?.name}
        onPointerDown={press}
        onPointerUp={release}
        onPointerCancel={() => {
          drag.current = null
        }}
      />
      <div className="ky-player__top ky-player__hud">
        <div className="ky-player__title">
          <strong>{project.name}</strong>
          {shot && (
            <span>
              {t.shot} {two(head.index + 1)} / {two(project.shots.length)}
              {shot.name && '　' + shot.name}
            </span>
          )}
        </div>
        <ReadingSwitch
          shots={project.shots}
          index={head.index}
          restart
          pick={(i) => {
            wake()
            setHead(goTo(plan, i))
          }}
        />
        {onEdit && (
          <button type="button" onClick={onEdit} className="ky-player__edit">
            <PencilLine size={15} />
            {t.edit}
          </button>
        )}
        <button
          type="button"
          onClick={() => onClose(head.index)}
          aria-label={t.close}
          title={t.close + ' (Esc)'}
          className="ky-player__close"
        >
          <X size={21} />
        </button>
      </div>
      {!ready && (
        <div className="ky-player__message" role={error ? 'alert' : 'status'}>
          {error ? (
            <>
              <CircleAlert size={24} />
              <span>{formatFileError(error, lang)}</span>
              <button type="button" onClick={() => setAttempt((n) => n + 1)}>
                {t.retry}
              </button>
            </>
          ) : (
            <>
              <LoaderCircle className="ky-player__loader" size={22} />
              {t.loading}
            </>
          )}
        </div>
      )}
      {ready && (
        <>
          {denied && (
            <div className="ky-player__notice" role="status">
              {t.denied}
            </div>
          )}
          <div className="ky-player__bottom ky-player__hud">
            {!auto && head.index < plan.starts.length - 1 && (
              <div className="ky-player__hint">{t.advance}</div>
            )}
            <div className="ky-player__row">
              <div className="ky-player__transport">
                <button
                  type="button"
                  disabled={head.index === 0}
                  onClick={() => jump(-1)}
                  aria-label={t.previous}
                  title={t.previous + ' (←)'}
                >
                  <SkipBack size={17} fill="currentColor" />
                </button>
                <button
                  type="button"
                  className="ky-player__main"
                  onClick={toggle}
                  aria-label={playLabel}
                  data-testid="player-toggle"
                  title={playLabel + ' (K)'}
                >
                  {head.running ? (
                    <Pause size={18} fill="currentColor" />
                  ) : ended ? (
                    <RotateCcw size={19} />
                  ) : (
                    <Play size={18} fill="currentColor" />
                  )}
                </button>
                <button
                  type="button"
                  disabled={head.index >= project.shots.length - 1}
                  onClick={() => jump(1)}
                  data-testid="player-next"
                  aria-label={t.next}
                  title={t.next + ' (→)'}
                >
                  <SkipForward size={17} fill="currentColor" />
                </button>
              </div>
              <div className="ky-player__progress">
                <span>{clock(head.time)}</span>
                <div className="ky-player__bar">
                  <div className="ky-player__track">
                    <div style={{ width: (head.time / plan.total) * 100 + '%' }} />
                    {marks}
                  </div>
                  <input
                    type="range"
                    step="any"
                    min="0"
                    max={plan.total}
                    value={head.time}
                    aria-label={t.seek}
                    aria-valuetext={clock(head.time) + ' / ' + clock(plan.total)}
                    onPointerDown={(e) => {
                      if (!e.isPrimary || e.button !== 0) return
                      e.preventDefault()
                      e.currentTarget.setPointerCapture(e.pointerId)
                      scrubbing.current = head.running
                      scrub(e)
                    }}
                    onPointerMove={scrub}
                    onChange={(e) => setHead(seek(plan, Number(e.target.value), false))}
                    onLostPointerCapture={finishScrub}
                    onPointerUp={(e) => {
                      if (!e.isPrimary) return
                      scrub(e)
                      finishScrub()
                    }}
                    onPointerCancel={finishScrub}
                  />
                </div>
                <span>{clock(plan.total)}</span>
              </div>
              <div className="ky-player__options">
                <button
                  type="button"
                  onClick={switchMode}
                  className="ky-player__mode"
                  disabled={!plans.auto.total}
                  title={(auto ? t.switchManual : t.switchAuto) + ' (M)'}
                  aria-pressed={auto}
                  data-testid="player-mode"
                >
                  {auto ? <CirclePlay size={16} /> : <MousePointerClick size={16} />}
                  {auto ? t.auto : t.manual}
                </button>
                <label className="ky-player__speed" title={t.speed}>
                  {speed}× <ChevronDown size={13} />
                  <select
                    aria-label={t.speed}
                    value={speed}
                    onChange={(e) => {
                      setSpeed(Number(e.target.value))
                      root.current?.focus({ preventScroll: true })
                    }}
                  >
                    {[0.5, 0.75, 1, 1.25, 1.5, 2].map((n) => (
                      <option key={n} value={n}>
                        {n}×
                      </option>
                    ))}
                  </select>
                </label>
                {canFullscreen && (
                  <button
                    type="button"
                    onClick={toggleScreen}
                    aria-label={fullscreen ? t.exit : t.full}
                    title={(fullscreen ? t.exit : t.full) + ' (F)'}
                  >
                    {fullscreen ? <Minimize size={19} /> : <Maximize size={19} />}
                  </button>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>,
    document.body,
  )
}
