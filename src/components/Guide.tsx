import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { marked } from 'marked'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookOpenText,
  LibraryBig,
  ChevronRight,
  Clapperboard,
  MonitorSmartphone,
  FolderOpen,
  FileBox,
  Menu,
  Play,
  Rocket,
  Search,
  SquarePen,
  X,
} from 'lucide-react'
import { Brand, Language } from './Common'
import DeviceCheck from './DeviceCheck'
import { route, useLang, useT, type Lang } from '../i18n'
import './Guide.css'

const chapters = [
  { key: 'guide', title: 'Getting started|快速上手|はじめに', icon: Rocket },
  {
    key: 'watch',
    title: 'Open a shared project|打开收到的工程|受け取ったプロジェクトを開く',
    icon: FolderOpen,
  },
  { key: 'artwork', title: 'Sample projects|演示工程|サンプルプロジェクト', icon: LibraryBig },
  { key: 'playback', title: 'Playback & video|播放与视频|再生と動画', icon: Clapperboard },
  { key: 'reader', title: 'KomaYomi Reader|阅读器互通|リーダーとの連携', icon: BookOpenText },
  { key: 'format', title: 'Project files|工程文件|プロジェクト形式', icon: FileBox },
  { key: 'platforms', title: 'Device compatibility|设备兼容性|端末の互換性', icon: MonitorSmartphone },
] as const
type Chapter = (typeof chapters)[number]['key']
const docs = import.meta.glob<string>(
  '../../docs/{guide,watch,artwork,playback,reader,format,platforms}*.md',
  {
    query: '?raw',
    import: 'default',
    eager: true,
  },
)
const suffix = { en: '', zh: '.zh-CN', ja: '.ja' }
const source = (key: Chapter, lang: Lang) => docs[`../../docs/${key}${suffix[lang]}.md`]
const slug = (s: string) =>
  s
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .replace(/\s+/g, '-')
const anchors = (key: Chapter, lang: Lang) =>
  [...source(key, lang).matchAll(/^#{2,3}\s+(.+)$/gm)].map((m) => slug(m[1]))

// Canonical anchors stay stable when switching languages. Markdown links in
// the repository can still refer to translated headings using GitHub anchors.
function hrefFor(path: string, lang: Lang) {
  if (path.startsWith('../')) {
    const kind = path === '../public/demo' || path === '../src/samples' ? 'tree' : 'blob'
    return 'https://github.com/PayayaKamo/KomaYomi-slide/' + kind + '/main/' + path.slice(3)
  }
  if (path.startsWith('https://payayakamo.github.io/KomaYomi-slide/')) {
    const url = new URL(path)
    return './' + url.search + url.hash
  }
  const m = path.match(/^(\w+)(?:\.(ja|zh-CN))?\.md(?:#(.+))?$/)
  if (!m || !chapters.some((c) => c.key === m[1])) return path
  const key = m[1] as Chapter
  const other = m[2] === 'ja' ? 'ja' : m[2] === 'zh-CN' ? 'zh' : 'en'
  const index = m[3] ? anchors(key, other).indexOf(slug(decodeURIComponent(m[3]))) : -1
  const id = anchors(key, 'en')[index]
  return (other === lang ? '' : route('guide', other)) + '#' + key + (id ? '/' + id : '')
}

function compile(key: Chapter, lang: Lang) {
  // Only the bundled, authored docs above go through the Markdown renderer.
  const body = document.createElement('div')
  body.innerHTML = marked.parse(source(key, lang), { async: false })
  const title = body.querySelector('h1')!.textContent!
  body.querySelector('h1')!.remove()
  body.querySelector('p')!.remove() // language switcher already present in the header
  for (const a of body.querySelectorAll('a')) {
    a.href = hrefFor(a.getAttribute('href') || '', lang)
    if (a.origin !== location.origin) {
      a.target = '_blank'
      a.rel = 'noreferrer'
    }
  }
  const intro = body.querySelector('p')!
  const lead = intro.innerHTML
  intro.remove()
  const slugs = anchors(key, 'en')
  const headings = [...body.querySelectorAll('h2, h3')].map((node, i) => {
    const id = key + '/' + slugs[i]
    node.id = id
    const text = node.textContent!
    let keywords = text
    for (let n = node.nextElementSibling; n && !n.matches('h2,h3'); n = n.nextElementSibling) {
      keywords += ' ' + n.textContent
    }
    return { id, text, nested: node.matches('h3'), keywords: keywords.toLowerCase() }
  })
  for (const table of body.querySelectorAll('table')) {
    const wrap = document.createElement('div')
    wrap.className = 'ky-guide-table'
    table.replaceWith(wrap)
    wrap.append(table)
  }
  return {
    key,
    title,
    lead,
    headings,
    content: body.innerHTML,
    keywords: (title + ' ' + intro.textContent).toLowerCase(),
  }
}

export default function Guide({ setLang }: { setLang: (lang: Lang) => void }) {
  const t = useT(),
    lang = useLang()
  const [hash, setHash] = useState(location.hash.slice(1))
  const [active, setActive] = useState('')
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const viewport = useRef<HTMLDivElement>(null)
  const pages = useMemo(() => chapters.map((c) => compile(c.key, lang)), [lang])
  const index = Math.max(
    0,
    chapters.findIndex((c) => c.key === hash.split('/')[0]),
  )
  const page = pages[index]
  const label = t('User guide|使用指南|使い方')
  const search = t('Search guide|搜索指南|ガイドを検索')
  const term = query.trim().toLowerCase()
  const results = term
    ? pages.flatMap((p) =>
        [{ id: p.key, text: p.title, keywords: p.keywords }, ...p.headings].filter((h) =>
          h.keywords.includes(term),
        ),
      )
    : []
  const close = () => {
    setOpen(false)
    setQuery('')
  }

  useEffect(() => {
    const update = () => {
      setHash(location.hash.slice(1))
      close()
    }
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        close()
        input.current?.blur()
      }
      if (e.key === '/' && e.target !== input.current && !e.ctrlKey && !e.metaKey) {
        e.preventDefault()
        if (matchMedia('(max-width: 760px)').matches) setOpen(true)
        requestAnimationFrame(() => input.current?.focus())
      }
    }
    window.addEventListener('hashchange', update)
    window.addEventListener('keydown', key)
    return () => {
      window.removeEventListener('hashchange', update)
      window.removeEventListener('keydown', key)
    }
  }, [])

  function updateActive() {
    const el = viewport.current!
    const top = el.getBoundingClientRect().top
    const bottom = el.scrollTop > 0 && el.scrollHeight - el.scrollTop - el.clientHeight < 2
    const current = [...page.headings]
      .reverse()
      .find(
        (h) => bottom || (document.getElementById(h.id)?.getBoundingClientRect().top ?? Infinity) <= top + 52,
      )
    setActive(current?.id ?? '')
  }
  useLayoutEffect(() => {
    document.title = page.title + ' · KomaYomi Slide'
    const target = page.headings.find((h) => h.id === hash)
    if (target) document.getElementById(target.id)?.scrollIntoView({ block: 'start' })
    else viewport.current!.scrollTop = 0
    setActive(target?.id ?? '')
  }, [page, hash])

  const contents = (
    <nav className="ky-guide-toc" aria-label={t('On this page|本页目录|このページの内容')}>
      <strong>{t('On this page|本页目录|このページの内容')}</strong>
      {page.headings.map((h) => (
        <a
          key={h.id}
          className={h.nested ? 'ky-guide-indent' : ''}
          href={'#' + h.id}
          onClick={close}
          aria-current={active === h.id ? 'location' : undefined}
        >
          {h.text}
        </a>
      ))}
    </nav>
  )

  return (
    <div className="ky-guide" data-open={open}>
      <header className="topbar">
        <button
          className="ky-guide-menu"
          aria-expanded={open}
          aria-controls="guide-nav"
          aria-label={t('Contents|目录|目次')}
          onClick={() => (open ? close() : setOpen(true))}
        >
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
        <Brand />
        <i />
        <span className="ky-guide-label">{label}</span>
        <span className="grow" />
        <Language set={setLang} />
        <a
          className="ky-guide-link"
          href={route('player', lang)}
          aria-label={t('Web player|网页播放器|ウェブプレーヤー')}
        >
          <Play size={15} />
          <span>{t('Web player|网页播放器|ウェブプレーヤー')}</span>
        </a>
        <a
          className="ky-guide-link ky-guide-editor"
          href={route('', lang)}
          aria-label={t('Open editor|进入编辑器|エディターを開く')}
        >
          <SquarePen size={15} />
          <span>{t('Open editor|进入编辑器|エディターを開く')}</span>
        </a>
      </header>
      <div ref={viewport} className="ky-guide-scroll" onScroll={updateActive}>
        <div className="ky-guide-layout">
          {open && <div className="ky-guide-dim" onClick={close} />}
          <aside id="guide-nav">
            <label className="ky-guide-search">
              <Search size={16} />
              <input
                type="search"
                ref={input}
                value={query}
                placeholder={search}
                aria-label={search}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.nativeEvent.isComposing && results.length) {
                    location.hash = results[0].id
                    close()
                    e.currentTarget.blur()
                  }
                }}
              />
              {!query && <kbd>/</kbd>}
            </label>
            {term ? (
              <nav className="ky-guide-search-results" aria-label={search}>
                <strong>
                  {t('Results|搜索结果|検索結果')} · {results.length}
                </strong>
                {results.map((h) => (
                  <a key={h.id} href={'#' + h.id} onClick={close}>
                    {h.text}
                    <ChevronRight size={14} />
                  </a>
                ))}
              </nav>
            ) : (
              <>
                <nav className="ky-guide-chapters" aria-label={label}>
                  <strong>{t('Chapters|章节|目次')}</strong>
                  {chapters.map(({ key, title, icon: Icon }) => (
                    <a
                      href={'#' + key}
                      key={key}
                      onClick={close}
                      aria-current={key === page.key ? 'page' : undefined}
                    >
                      <Icon size={17} />
                      {t(title)}
                    </a>
                  ))}
                </nav>
                {contents}
              </>
            )}
          </aside>
          <main id={page.key}>
            <div className="ky-guide-crumb">
              {label}
              <ChevronRight size={13} />
              <b>{t(chapters[index].title)}</b>
            </div>
            <h1>{page.title}</h1>
            <p className="ky-guide-lead" dangerouslySetInnerHTML={{ __html: page.lead }} />
            {page.key === 'platforms' && <DeviceCheck />}
            {page.key === 'guide' && (
              <img
                className="ky-guide-hero"
                src="./demo/1.webp"
                style={{ objectPosition: '50% 74%' }}
                alt=""
              />
            )}
            <article dangerouslySetInnerHTML={{ __html: page.content }} />
            <footer>
              {index > 0 && (
                <a href={'#' + chapters[index - 1].key}>
                  <ArrowLeft size={16} />
                  {t(chapters[index - 1].title)}
                </a>
              )}
              {index < chapters.length - 1 && (
                <a href={'#' + chapters[index + 1].key} className="ky-guide-next">
                  {t(chapters[index + 1].title)}
                  <ArrowRight size={16} />
                </a>
              )}
              {index === chapters.length - 1 && (
                <a href={'#' + page.key} className="ky-guide-next">
                  {t('Back to top|回到顶部|先頭に戻る')}
                  <ArrowUp size={16} />
                </a>
              )}
            </footer>
          </main>
          {contents}
        </div>
      </div>
    </div>
  )
}
