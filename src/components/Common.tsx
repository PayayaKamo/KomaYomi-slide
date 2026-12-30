import { useEffect, useRef, useState, type ReactNode, type ComponentProps } from 'react'
import { ChevronDown, Globe2, X } from 'lucide-react'
import { useT, langs, useLang, languageNames, type Lang } from '../i18n'
export function Brand() {
  return (
    <div className="brand">
      <img src="./icon.svg" alt="" width="32" height="32" />
      <span>
        KomaYomi <b>Slide</b>
      </span>
    </div>
  )
}
export function Language({ set }: { set: (l: Lang) => void }) {
  const lang = useLang()
  return (
    <label className="language" title={languageNames[lang]}>
      <Globe2 size={17} />
      <span>{lang === 'zh' ? '中' : lang.toUpperCase()}</span>
      <select aria-label="Language" value={lang} onChange={(e) => set(e.target.value as Lang)}>
        {langs.map((l) => (
          <option key={l} value={l}>
            {languageNames[l]}
          </option>
        ))}
      </select>
    </label>
  )
}
export function IconButton({ children, label, ...props }: ComponentProps<'button'> & { label: string }) {
  return (
    <button type="button" title={label} aria-label={label} {...props}>
      {children}
    </button>
  )
}
export function Menu({
  label,
  trigger,
  status,
  children,
  side = 'left',
  className = '',
}: {
  label: string
  trigger: ReactNode
  status?: ReactNode
  children: ReactNode
  side?: 'left' | 'right'
  className?: string
}) {
  const [show, toggle] = useState(false)
  const el = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!show) return
    const close = (e: Event) => {
      if (!el.current?.contains(e.target as Node)) toggle(false)
    }
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') toggle(false)
    }
    document.addEventListener('pointerdown', close)
    document.addEventListener('focusin', close)
    window.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('pointerdown', close)
      document.removeEventListener('focusin', close)
      window.removeEventListener('keydown', esc)
    }
  }, [show])
  return (
    <div className={'menu ' + className} ref={el}>
      <IconButton label={label} aria-expanded={show} onClick={() => toggle(!show)}>
        {trigger}
      </IconButton>
      {status}
      {show && (
        <div className={'options ' + side} onClick={() => toggle(false)}>
          {children}
        </div>
      )}
    </div>
  )
}
export function Modal({
  title,
  children,
  close,
}: {
  title: string
  children: ReactNode
  close?: () => void
}) {
  const t = useT()
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        close?.()
      }}
      onClick={(e) => {
        if (e.target === ref.current) close?.()
      }}
    >
      <div className="modal">
        <header>
          <h2>{title}</h2>
          {close && (
            <IconButton label={t('Close|关闭|閉じる')} onClick={close}>
              <X />
            </IconButton>
          )}
        </header>
        {children}
      </div>
    </dialog>
  )
}
export function Select({ children, ...props }: ComponentProps<'select'>) {
  return (
    <span className="select">
      <select {...props}>{children}</select>
      <ChevronDown size={14} />
    </span>
  )
}
export function NumberBox({
  label,
  value,
  update,
  min = -100000,
  max = 100000,
  step = 1,
  unit,
  disabled = false,
  icon,
}: {
  label: string
  value: number
  update: (n: number) => void
  min?: number
  max?: number
  step?: number
  unit?: string
  disabled?: boolean
  icon?: ReactNode
}) {
  const str = String(Math.round(value * 100) / 100)
  const [draft, set] = useState(str)
  useEffect(() => set(str), [str])
  function commit() {
    const n = Number(draft)
    if (!Number.isFinite(n) || !draft.trim()) {
      set(str)
      return
    }
    const next = Math.min(max, Math.max(min, Math.round(n * 100) / 100))
    if (String(next) !== str) update(next)
    set(String(next))
  }
  return (
    <label className={'number' + (disabled ? ' disabled' : '')}>
      {icon || <span>{label}</span>}
      <input
        type="number"
        aria-label={label}
        disabled={disabled}
        min={min}
        max={max}
        step={step}
        value={draft}
        onChange={(e) => set(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.nativeEvent.isComposing && e.keyCode !== 229) e.currentTarget.blur()
        }}
      />
      {unit && <span>{unit}</span>}
    </label>
  )
}
