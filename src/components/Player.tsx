import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { createPortal } from 'react-dom'
import {
  ChevronDown,
  CircleAlert,
  CirclePlay,
  Eye,
  Languages,
  ListVideo,
  LoaderCircle,
  Maximize,
  Minimize,
  MousePointerClick,
  Pause,
  PencilLine,
  Play,
  RotateCcw,
  Search,
  SkipBack,
  SkipForward,
  X,
} from 'lucide-react'
import { formatFileError, SlideFileError } from '../core/fileErrors'
import { usePageWindow } from './usePageWindow'
import { renderFrame, renderHeldShot } from '../core/render'
import { aspect, type Project } from '../core/types'
import {
  advanceShot,
  awaitingClick,
  changeMode,
  endOf,
  goTo,
  planFor,
  seek,
  startAt,
  switchReading,
  tick,
  togglePlay,
  type Playhead,
} from './playback'
import { Modal } from './Common'
import { ReadingSwitch } from './Samples'
import './Player.css'

type PlayerProps = {
  project: Project
  lang: 'en' | 'zh' | 'ja'
  startIndex: number
  autoplay: boolean
  initialHead?: Playhead
  onClose: (index: number, resume: { auto: boolean; head: Playhead }) => void
  onEdit?: (index: number) => void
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
    jump: 'Go to shot',
    search: 'Shot number or name',
    page: 'Page',
    pageLabel: 'Page #',
    allPages: 'All pages',
    empty: 'No matching shots',
    seek: 'Seek',
    speed: 'Playback speed',
    auto: 'Auto',
    manual: 'Manual',
    switchAuto: 'Play continuously',
    switchManual: 'Pause after each shot',
    full: 'Full screen',
    exit: 'Exit full screen',
    denied: 'Full screen is unavailable in this browser.',
    reveal: 'Reveal translation',
    translation: 'Show translation',
    original: 'Show original',
    compare: 'Use the top button to compare with the original',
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
    jump: '跳转镜头',
    search: '镜头序号或名称',
    page: '页',
    pageLabel: '第 # 页',
    allPages: '全部页面',
    empty: '没有匹配的镜头',
    seek: '播放进度',
    speed: '播放速度',
    auto: '自动',
    manual: '手动',
    switchAuto: '切换为连续播放',
    switchManual: '切换为按镜头停留',
    full: '全屏',
    exit: '退出全屏',
    denied: '此浏览器无法进入全屏模式。',
    reveal: '单击显示译文',
    translation: '查看译文',
    original: '查看原文',
    compare: '点上方的「查看原文」反复对照',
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
    jump: 'ショットに移動',
    search: '番号または名前',
    page: 'ページ',
    pageLabel: '# ページ',
    allPages: '全ページ',
    empty: '一致するショットはありません',
    seek: '再生位置',
    speed: '再生速度',
    auto: '自動',
    manual: '手動',
    switchAuto: '連続再生に切り替える',
    switchManual: 'ショットごとに停止する',
    full: '全画面表示',
    exit: '全画面表示を終了',
    denied: 'このブラウザーでは全画面表示にできません。',
    reveal: 'クリックで訳文を表示',
    translation: '訳文を見る',
    original: '原文を見る',
    compare: '上の「原文を見る」で読み比べられます',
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

function ShotNavigator({
  project,
  index,
  t,
  finish,
}: {
  project: Project
  index: number
  t: (typeof copy)['en']
  finish: (target?: number) => void
}) {
  const [query, setQuery] = useState('')
  const [page, setPage] = useState('')
  const search = useRef<HTMLInputElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const reading = project.shots[index].reading
  const { pages, shots } = useMemo(() => {
    // Page numbers follow the editor, including when each edition has its own image.
    const shots = project.shots.map((shot, i) => ({ shot, i })).filter(({ shot }) => shot.reading === reading)
    const used = new Set(shots.map(({ shot }) => shot.pageId))
    const pages = new Map<string, { number: number; name: string }>()
    const numbers = new Map<string, number>()
    for (const p of project.pages) {
      const key = p.group ? 'group:' + p.group : 'page:' + p.id
      if (!numbers.has(key)) numbers.set(key, numbers.size + 1)
      if (used.has(p.id)) pages.set(p.id, { number: numbers.get(key)!, name: p.name })
    }
    return { pages, shots }
  }, [project, reading])
  const term = query.trim().normalize('NFKC').toLowerCase()
  const number = /^#?\d+$/.test(term) ? Number(term.replace('#', '')) : undefined
  const matches = shots.filter(({ shot, i }) => {
    if (page && shot.pageId !== page) return false
    if (number !== undefined) return i + 1 === number
    return !term || shot.name.normalize('NFKC').toLowerCase().includes(term)
  })
  const first = page || term ? matches[0]?.i : index
  useEffect(() => {
    // Leave room for the list on phones until the reader taps the input.
    if (!matchMedia('(pointer: coarse)').matches) search.current?.focus()
  }, [])
  useEffect(() => {
    const current = list.current?.querySelector<HTMLElement>('[tabindex="0"]')
    current?.scrollIntoView({ block: 'center' })
  }, [query, page])
  return (
    <Modal title={t.jump + (reading ? ' · ' + reading.toUpperCase() : '')} close={() => finish()}>
      <div
        className="ky-player__navigator"
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing || e.target instanceof HTMLSelectElement) return
          const target = e.target as HTMLElement
          if (e.key === 'Escape' && target === search.current) {
            // Search fields consume Escape to clear their text before the dialog sees it.
            e.preventDefault()
            finish()
            return
          }
          if (e.key === 'Enter' && target === search.current && first !== undefined) {
            e.preventDefault()
            finish(first)
          }
          if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
          e.preventDefault()
          const down = e.key === 'ArrowDown'
          const current = list.current?.querySelector<HTMLElement>('[tabindex="0"]')
          const next =
            target === search.current
              ? current
              : down
                ? target.nextElementSibling
                : (target.previousElementSibling ?? search.current)
          if (next instanceof HTMLElement) next.focus()
        }}
      >
        <div className="ky-player__filters">
          <label>
            <Search size={16} />
            <input
              ref={search}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.search}
              aria-label={t.search}
              enterKeyHint="go"
            />
          </label>
          <select
            aria-label={t.page}
            value={page}
            onChange={(e) => {
              setPage(e.target.value)
              setQuery('')
            }}
          >
            <option value="">{t.allPages}</option>
            {Array.from(pages, ([id, p]) => (
              <option key={id} value={id}>
                {two(p.number)} · {p.name}
              </option>
            ))}
          </select>
        </div>
        <div ref={list} className="ky-player__results">
          {matches.map(({ shot, i }) => (
            <button
              type="button"
              key={shot.id}
              tabIndex={i === first ? 0 : -1}
              aria-current={i === index ? 'step' : undefined}
              title={shot.name}
              onClick={() => finish(i)}
            >
              <b>#{two(i + 1)}</b>
              <span>{shot.name || t.shot + ' ' + (i + 1)}</span>
              <small>{t.pageLabel.replace('#', two(pages.get(shot.pageId)!.number))}</small>
            </button>
          ))}
          {!matches.length && <div role="status">{t.empty}</div>}
        </div>
      </div>
    </Modal>
  )
}

export default function Player({
  project,
  lang = 'en',
  startIndex,
  autoplay,
  initialHead,
  onClose,
  onEdit,
}: PlayerProps) {
  const t = copy[lang]
  const root = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [auto, setAuto] = useState(autoplay)
  const plans = useMemo(() => ({ auto: planFor(project, true), manual: planFor(project, false) }), [project])
  const plan = auto ? plans.auto : plans.manual
  const [head, setHead] = useState(() => initialHead ?? startAt(plan, startIndex, true))
  const [navigating, setNavigating] = useState(false)
  const [speed, setSpeed] = useState(1)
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
  const { images, loaded } = usePageWindow(project, head.index, attempt, setError)
  const ready = loaded && !error && !!shot
  const playing = ready && head.running && !navigating
  const started = useRef(false)
  const held = !auto && head.time >= endOf(plan, head.index)
  const ended = head.time >= plan.total
  const controlsHidden = idle && !error && scrubbing.current === null
  const drawTime = Math.min(head.time, plan.stillAt[head.index] ?? head.time)
  const pending = awaitingClick(plan, head)
  const revealed = auto ? undefined : !!head.revealed
  const canCompare = !auto && plan.reveals.has(shot.id)
  const compareLabel = revealed ? t.original : t.translation
  const playLabel = head.running
    ? t.pause
    : held && pending
      ? t.reveal
      : ended
        ? t.replay
        : held
          ? t.next
          : t.play

  const hide = useCallback(() => {
    window.clearTimeout(hideTimer.current)
    setIdle(true)
    setDenied(false)
  }, [])

  const wake = useCallback(() => {
    setIdle(false)
    window.clearTimeout(hideTimer.current)
    hideTimer.current = window.setTimeout(() => {
      // Never take the slider or speed picker away during an interaction.
      if (scrubbing.current === null && !root.current?.querySelector('.ky-player__hud :focus')) hide()
    }, 2700)
  }, [hide])

  function nearEdge(y: number) {
    const height = root.current!.clientHeight
    return Math.min(y, height - y) < Math.min(96, height * 0.18)
  }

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
    const sync = () => {
      const active = screenElement(document) === element
      setFullscreen(active)
      element.focus({ preventScroll: true })
      if (active) hide()
      else wake()
    }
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
  }, [project.ratio, hide, wake])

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
      wake()
    }
  }

  useEffect(() => {
    if (ready && !started.current) {
      started.current = true
      if (!screenElement(document)) wake()
    }
  }, [ready, wake])

  useLayoutEffect(() => {
    if (!ready) return
    const ctx = canvas.current?.getContext('2d', { alpha: false })
    try {
      if (!ctx) throw new SlideFileError('canvas')
      if (!shot || plan.total <= 0) throw new SlideFileError('timeline')
      if (held) {
        const elapsed = Math.round((drawTime - plan.starts[head.index]) * 1e6) / 1e6
        renderHeldShot(ctx, plan.project, images, head.index, elapsed, revealed)
      } else renderFrame(ctx, plan.project, images, drawTime, revealed)
    } catch (e) {
      setError(e instanceof Error ? e : new SlideFileError('canvas'))
    }
  }, [plan, head.index, drawTime, shot, images, size, held, ready, revealed])

  useEffect(() => {
    if (!playing) return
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
  }, [playing, plan, speed])

  function jump(step: number) {
    setHead((h) => {
      if (step === 1) return advanceShot(plan, h)
      const target = h.index + step
      if (target < 0 || target >= plan.starts.length) return h
      return goTo(plan, target)
    })
  }

  function toggle() {
    setHead((h) => togglePlay(plan, h))
  }

  function toggleTranslation() {
    if (canCompare) setHead((h) => ({ ...h, revealed: !h.revealed }))
  }

  function clickScreen() {
    if (!pending && (auto || ended || head.index === plan.starts.length - 1)) toggle()
    else jump(1)
  }

  function switchMode() {
    const other = auto ? plans.manual : plans.auto
    if (other.total <= 0) return
    setHead((h) => changeMode(plan, other, h))
    setAuto(!auto)
  }

  function closePlayer() {
    onClose(head.index, { auto, head })
  }

  function finishNavigation(index?: number) {
    if (index !== undefined) {
      const target = startAt(plan, index)
      setHead({ ...target, running: target.running && (head.running || held) })
    }
    setNavigating(false)
    if (fullscreen) hide()
    else wake()
  }

  useEffect(() => {
    // Removing a native dialog can leave focus on the document body. Keep
    // the next Tab or Space in the player even if it was opened with G.
    if (!navigating) root.current?.focus({ preventScroll: true })
  }, [navigating])

  function key(event: KeyboardEvent) {
    if (navigating) return
    event.stopImmediatePropagation()
    if (event.metaKey || event.altKey || event.ctrlKey) return
    if (!fullscreen || event.key === 'Tab') wake()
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
      if (!screenElement(document)) {
        // The browser must not send the same Escape to a restored export dialog.
        event.preventDefault()
        closePlayer()
      }
      return
    }
    // Full screen must remain escapable during decoding and when macOS has
    // moved focus to the native speed selector after Tab.
    if (event.key.toLowerCase() === 'f' && canFullscreen) {
      event.preventDefault()
      if (!event.repeat) void toggleScreen()
      return
    }
    if (event.target instanceof HTMLSelectElement) return
    // A large page can still be decoding when a presenter asks for another one.
    if (!ready && (event.key.toLowerCase() !== 'g' || error)) return
    if (event.target instanceof HTMLButtonElement && (event.key === ' ' || event.key === 'Enter')) return
    if (
      event.target instanceof HTMLInputElement &&
      ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)
    )
      return
    switch (event.key.toLowerCase()) {
      case 'g':
        if (!event.repeat && scrubbing.current === null) setNavigating(true)
        break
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
      case 'r':
        if (!event.repeat) toggleTranslation()
        break
      case 'm':
        if (!event.repeat) switchMode()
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
    const reveal = controlsHidden && nearEdge(y)
    drag.current = { x: event.clientX, y, reveal }
  }

  function release(event: PointerEvent<HTMLCanvasElement>) {
    const p = drag.current
    if (!p || !event.isPrimary) return
    drag.current = null
    const dx = event.clientX - p.x,
      dy = event.clientY - p.y
    if (fullscreen && !p.reveal) hide()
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
      plan.total > 0 &&
      i > 0 &&
      (i % stride === 0 || plan.project.shots[i].reading !== plan.project.shots[i - 1].reading) ? (
        <i
          className={
            plan.project.shots[i].reading !== plan.project.shots[i - 1].reading ? 'is-reading' : undefined
          }
          key={i}
          style={{ left: (time / plan.total) * 100 + '%' }}
        />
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
      data-running={playing}
      data-revealed={revealed}
      data-idle={controlsHidden}
      tabIndex={-1}
      onPointerMove={(e) => {
        // A pointer crossing the artwork should not resize it during a presentation.
        if (e.pointerType === 'touch' || drag.current || !(e.movementX || e.movementY)) return
        if (!fullscreen || !controlsHidden || nearEdge(e.clientY)) wake()
      }}
      onPointerDown={() => {
        if (!controlsHidden) wake()
      }}
      onFocus={(e) => {
        if (e.target !== e.currentTarget) wake()
      }}
      onBlur={(e) => {
        if (e.target !== e.currentTarget) wake()
      }}
      onClick={(e) => {
        if (!navigating && e.detail && e.target instanceof Element && e.target.closest('button'))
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
        onClick={(e) => {
          // A touch synthesizes a mouse click after pointerup. Revealing earlier
          // would send that same tap to the newly exposed seek bar or button.
          if (controlsHidden && nearEdge(e.clientY)) wake()
        }}
        onPointerCancel={() => {
          drag.current = null
        }}
      />
      <div className="ky-player__top ky-player__hud">
        <button
          type="button"
          className="ky-player__title"
          disabled={!!error}
          aria-haspopup="dialog"
          title={t.jump + ' (G)'}
          aria-label={t.jump + ' · ' + t.shot + ' ' + (head.index + 1) + ' / ' + project.shots.length}
          aria-keyshortcuts="G"
          onClick={() => setNavigating(true)}
        >
          <strong>{project.name}</strong>
          {shot && (
            <span>
              <ListVideo size={16} /> <i>{t.shot} </i>
              {two(head.index + 1)}
              <small> / {two(project.shots.length)}</small>
              {shot.name && <i>{'　' + shot.name}</i>}
            </span>
          )}
        </button>
        <ReadingSwitch
          shots={project.shots}
          index={head.index}
          pick={(i) => {
            wake()
            setHead((h) => switchReading(plan, h, i))
          }}
        />
        {canCompare && (
          <button
            type="button"
            className="ky-player__compare"
            data-testid="player-compare"
            aria-label={compareLabel}
            aria-keyshortcuts="R"
            title={compareLabel + ' (R)'}
            disabled={!ready}
            onClick={toggleTranslation}
          >
            {revealed ? <Eye size={16} /> : <Languages size={16} />}
            <span>{compareLabel}</span>
            {lang === 'en' && <span>{revealed ? 'Original' : 'Translation'}</span>}
          </button>
        )}
        {onEdit && (
          <button
            type="button"
            aria-label={t.edit}
            onClick={() => onEdit(head.index)}
            className="ky-player__edit"
          >
            <PencilLine size={15} />
            <span>{t.edit}</span>
          </button>
        )}
        <button
          type="button"
          onClick={closePlayer}
          aria-label={t.close}
          title={t.close + ' (Esc)'}
          className="ky-player__close"
        >
          <X size={21} />
        </button>
      </div>
      {navigating && <ShotNavigator project={project} index={head.index} t={t} finish={finishNavigation} />}
      {!ready && (
        <div className="ky-player__message" role={error ? 'alert' : 'status'}>
          {error ? (
            <>
              <CircleAlert size={24} />
              <span>{formatFileError(error, lang)}</span>
              <button
                type="button"
                onClick={() => {
                  setError(null)
                  setAttempt((n) => n + 1)
                }}
              >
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
      {!error && (ready || started.current) && (
        <>
          <div className="ky-player__bottom ky-player__hud">
            {denied && (
              <div className="ky-player__notice" role="status">
                {t.denied}
              </div>
            )}
            {!auto && (canCompare || head.index < plan.starts.length - 1) && (
              <div className="ky-player__hint">
                {pending ? t.reveal : head.index < plan.starts.length - 1 ? t.advance : t.compare}
              </div>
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
                  ) : held && pending ? (
                    <Languages size={18} />
                  ) : ended ? (
                    <RotateCcw size={19} />
                  ) : (
                    <Play size={18} fill="currentColor" />
                  )}
                </button>
                <button
                  type="button"
                  disabled={!pending && head.index >= project.shots.length - 1}
                  onClick={() => jump(1)}
                  data-testid="player-next"
                  aria-label={pending ? t.reveal : t.next}
                  title={(pending ? t.reveal : t.next) + ' (→)'}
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
