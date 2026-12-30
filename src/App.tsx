import { useEffect, useRef, useState } from 'react'
import {
  BookOpen,
  BookOpenText,
  ChevronRight,
  Copy,
  Download,
  FileBox,
  Film,
  FolderOpen,
  Play,
  SquarePen,
} from 'lucide-react'
import { context, initialLang, languageNames, langs, route, useLang, useT, type Lang } from './i18n'
import { Brand, Language, Modal, Select } from './components/Common'
import {
  downloadBlob,
  packProject,
  unpackProject,
  readPages,
  formatFileError,
  revokePages,
} from './core/files'
import { importReader, inspectProject, exportReader, readerLanguages } from './core/reader'
import { openArchive } from './core/archive'
import { samples, readings, type Mode, type SampleId } from './samples'
import { SamplePicker } from './components/Samples'
import { blank, makeShot, demo } from './core/model'
import { exportVideo } from './core/video'
import { useWorkspace } from './core/workspace'
import type { Project } from './core/types'
import Editor from './components/Editor'
import Player from './components/Player'
import type { Playhead } from './components/playback'
import { lazy, Suspense } from 'react'
const Guide = lazy(() => import('./components/Guide'))
const query = new URLSearchParams(location.search)
const view = query.get('view')
const selectedSample = view === 'player' ? samples.find((s) => s.id === query.get('demo')) : undefined
const example =
  view === 'player' ? (['zh', 'en'] as const).find((l) => query.get('demo') === 'reveal-' + l) : undefined
const requestedMode = query.get('read') || 'all'
const initialMode = Object.hasOwn(readings, requestedMode) ? (requestedMode as Mode) : 'all'
type Dialog =
  | { kind: 'busy'; message: string }
  | { kind: 'samples' | 'export' | 'video' | 'reader' | 'progress' | 'share' }
  | { kind: 'error'; message: string }
  | { kind: 'confirm'; message: string; action: () => void }
  | { kind: 'rename'; name: string; submit: (v: string) => void }
  | { kind: 'convert'; file: File; languages: string[] }

type Selection = { page?: string; shot?: string }
type Resume = { auto: boolean; head: Playhead }

function lastSelection(): Selection {
  try {
    const selection = JSON.parse(localStorage.getItem('kys-selection') || '{}')
    if (typeof selection.page === 'string' && typeof selection.shot === 'string') return selection
  } catch {}
  return {}
}

export default function App() {
  const [lang, set] = useState<Lang>(initialLang)
  function setLang(next: Lang) {
    set(next)
    try {
      localStorage.setItem('kys-language', next)
    } catch {}
    const url = new URL(location.href)
    url.searchParams.set('lang', next)
    history.replaceState(null, '', url)
  }
  useEffect(() => {
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : lang
  }, [lang])
  return (
    <context.Provider value={lang}>
      {view === 'guide' ? (
        <Suspense>
          <Guide setLang={setLang} />
        </Suspense>
      ) : (
        <Studio setLang={setLang} />
      )}
    </context.Provider>
  )
}
function Studio({ setLang }: { setLang: (l: Lang) => void }) {
  const t = useT(),
    lang = useLang()
  const [viewer, setViewer] = useState(view === 'player')
  const ws = useWorkspace(viewer, selectedSample?.id, initialMode, example)
  const { p } = ws
  const pages = useRef<HTMLInputElement>(null),
    projects = useRef<HTMLInputElement>(null)
  const [selection, setSelection] = useState<Selection>(() => (viewer ? {} : lastSelection()))
  useEffect(() => {
    if (!ws.ready || ws.sample || viewer || !ws.saved) return
    const shot = p.shots.find((s) => s.id === selection.shot && s.pageId === selection.page)
    try {
      if (shot) localStorage.setItem('kys-selection', JSON.stringify({ page: shot.pageId, shot: shot.id }))
      else localStorage.removeItem('kys-selection')
    } catch {}
  }, [selection, ws.saved, ws.ready, ws.sample, viewer, p])
  const [dialog, show] = useState<Dialog>()
  const [resume, setResume] = useState<Resume>()
  const [player, start] = useState<{ auto: boolean; index: number; head?: Playhead } | undefined>(
    selectedSample || example ? { auto: !example, index: 0 } : undefined,
  )
  const [progress, update] = useState(0)
  const cancel = useRef<AbortController | null>(null)
  const [edition, choose] = useState('ja')
  const [translations, include] = useState(false)
  const [edge, resize] = useState(1920)
  const [drag, highlight] = useState(false)
  const [copied, copy] = useState(false)
  const title = t('Export|导出|書き出し')
  const readLabel = t('KomaYomi Reader|KomaYomi 阅读器|KomaYomi リーダー')
  const openLabel = t('Open project|打开工程|プロジェクトを開く')
  const cancelLabel = t('Cancel|取消|キャンセル')
  const shareURL = route('player', lang)
  const fileName = (p.name.trim() || 'KomaYomi').slice(0, 100)
  const close = () => show(undefined)
  function report(err: unknown) {
    show({ kind: 'error', message: formatFileError(err, lang) })
  }
  function confirm(message: string, action: () => void) {
    show({ kind: 'confirm', message, action })
  }
  const replace = (fn: () => void) => {
    if (!viewer && !ws.sample && (p.pages.length || ws.undo))
      confirm(
        t(
          'Replace the current local draft? Save a .kys copy first if you want to keep it.|替换本机当前草稿？如需保留，请先保存 .kys 工程。|現在の下書きを置き換えますか？残したい場合は先に .kys を保存してください。',
        ),
        fn,
      )
    else fn()
  }
  const select = (page?: string, shot?: string) => setSelection({ page, shot })
  function reset(sample: boolean) {
    if (sample) show({ kind: 'samples' })
    else replace(() => load(blank(t('Untitled|未命名|無題'))))
  }
  function openSample(id: SampleId, mode: Mode) {
    replace(() => {
      if (viewer) {
        const url = new URL(location.href)
        url.searchParams.set('demo', id)
        url.searchParams.set('read', mode)
        history.replaceState(null, '', url)
      }
      load(demo(id, mode), true)
    })
  }
  async function downloadSample(id: SampleId, mode: Mode) {
    show({ kind: 'busy', message: t('Preparing download…|正在打包…|書き出し中…') })
    try {
      const project = demo(id, mode)
      const blob = await packProject(project)
      downloadBlob(blob, project.name.replaceAll(' · ', '-') + '.kys')
      close()
    } catch (err) {
      report(err)
    }
  }
  function play(auto: boolean, index: number) {
    start({ auto, index })
  }
  function load(project: Project, sample = false) {
    if (viewer && !project.shots.length) {
      revokePages(project.pages)
      report(t('This project has no shots.|该工程没有镜头。|カットがありません。'))
      return
    }
    ws.replace(project, sample)
    select(project.shots[0]?.pageId, project.shots[0]?.id)
    close()
    setResume(undefined)
    if (viewer) play(!project.captions.some((c) => c.reveal), 0)
  }
  const busy = () =>
    show({ kind: 'busy', message: t('Opening files…|正在打开文件…|ファイルを開いています…') })
  async function convert(file: File) {
    busy()
    try {
      load(await importReader(file, edition, edition !== '*' && translations))
    } catch (err) {
      report(err)
    }
  }
  async function loadProject(file: File) {
    busy()
    try {
      const info = await inspectProject(file)
      if (info.kind === 'reader') {
        const choices = readerLanguages(info.languages)
        choose(choices.length > 1 ? '*' : (choices[0] ?? info.languages[0]))
        include(false)
        show({ kind: 'convert', languages: info.languages, file })
      } else load(await unpackProject(file))
    } catch (err) {
      report(err)
    }
  }
  async function receive(files: File[], project = false) {
    highlight(false)
    if (!files.length || player || !ws.ready || dialog) return
    try {
      if (files.length === 1 && /\.(zip|cbz)$/i.test(files[0].name)) {
        busy()
        const zip = await openArchive(files[0])
        project = zip.has('project.json') || zip.has('manifest.json')
        close()
      }
      if (project || viewer || files.some((f) => /\.(kys|mnproj)$/i.test(f.name))) {
        if (files.length > 1)
          throw new Error(
            t('Open one project at a time.|请一次只打开一个工程。|プロジェクトは一度に一つだけ開けます。'),
          )
        return replace(() => void loadProject(files[0]))
      }
      busy()
      const base = ws.sample ? blank(files[0].name.replace(/\.[^.]+$/, '')) : p
      const images = await readPages(files, base.pages)
      const shots = images.map((pg) => makeShot(pg, base.ratio))
      const next = { ...base, pages: [...base.pages, ...images], shots: [...base.shots, ...shots] }
      try {
        ws.change(next)
      } catch (err) {
        revokePages(images)
        throw err
      }
      select(images[0]?.id, shots[0]?.id)
      close()
    } catch (err) {
      report(err)
    }
  }
  async function save(format: 'slide' | 'reader' | 'video' = 'slide') {
    try {
      let file: Blob, ext: string
      if (format === 'video') {
        cancel.current = new AbortController()
        update(0)
        show({ kind: 'progress' })
        file = await exportVideo(p, edge, update, cancel.current.signal)
        ext = file.type.startsWith('video/mp4') ? 'mp4' : 'webm'
      } else {
        show({ kind: 'busy', message: t('Preparing download…|正在打包…|書き出し中…') })
        file = format === 'slide' ? await packProject(p) : await exportReader(p, edition)
        ext = format === 'slide' ? 'kys' : 'mnproj'
      }
      downloadBlob(file, fileName + '.' + ext)
      close()
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') close()
      else report(err)
    } finally {
      cancel.current = null
    }
  }
  useEffect(() => {
    const handler = (e: ClipboardEvent) => {
      if (
        viewer ||
        player ||
        dialog ||
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      )
        return
      if (e.clipboardData?.files.length) {
        e.preventDefault()
        void receive(Array.from(e.clipboardData.files))
      }
    }
    document.addEventListener('paste', handler)
    return () => document.removeEventListener('paste', handler)
  })
  useEffect(() => {
    document.title = (viewer ? t('Web player|网页播放器|プレーヤー') : p.name) + ' · KomaYomi Slide'
  }, [viewer, p.name, lang])
  const open = () => projects.current?.click()
  const add = () => pages.current?.click()
  const enter = (index: number) => {
    const url = new URL(location.href)
    url.searchParams.delete('view')
    url.searchParams.delete('demo')
    url.searchParams.delete('read')
    history.replaceState(null, '', url)
    select(p.shots[index]?.pageId, p.shots[index]?.id)
    start(undefined)
    setViewer(false)
  }
  const replacing = t(
    'Edit this project here? This will replace the editor’s local draft.|在这里编辑此工程？这将替换编辑器内的本地草稿。|このプロジェクトを編集しますか？エディターの下書きが置き換わります。',
  )
  const provided = Array.from(new Set(p.pages.map((pg) => pg.edition))).filter((l) => l !== undefined)
  const exportLanguages = provided.length ? provided : langs
  const editionLabel = t('Image language|图片语言|画像の言語')
  if (!ws.ready)
    return (
      <div className="loading">
        <Brand />
      </div>
    )
  return (
    <div
      className="app"
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes('Files')) {
          e.preventDefault()
          if (!dialog && !player) highlight(true)
        }
      }}
      onDragLeave={(e) => {
        if (!e.relatedTarget) highlight(false)
      }}
      onDrop={(e) => {
        if (e.dataTransfer.files.length) {
          e.preventDefault()
          void receive(Array.from(e.dataTransfer.files))
        }
        highlight(false)
      }}
    >
      <input
        ref={pages}
        hidden
        data-testid="pages-file"
        type="file"
        accept="image/*,.cbz,.zip,.kys,.mnproj"
        multiple
        onChange={(e) => {
          void receive(Array.from(e.target.files ?? []))
          e.target.value = ''
        }}
      />
      <input
        ref={projects}
        hidden
        data-testid="project-file"
        type="file"
        onChange={(e) => {
          void receive(Array.from(e.target.files ?? []), true)
          e.target.value = ''
        }}
      />
      {viewer ? (
        <div className="viewer">
          <header className="topbar">
            <Brand />
            <span className="grow" />
            <Language set={setLang} />
            <a href={route('guide', lang) + '#watch'} aria-label={t('User guide|使用指南|使い方')}>
              <BookOpen />
            </a>
          </header>
          <div className="lobby">
            <section>
              <h1>{t('Web player|网页播放器|ウェブプレーヤー')}</h1>
              <p>
                {t(
                  'Open a .kys or packaged .mnproj file to play it on this device. Your files stay in this browser.|打开 .kys 或含图 .mnproj 文件即可播放。文件仅在本机处理。|.kys または画像入りの .mnproj を開いて再生します。ファイルはこのブラウザー内で処理されます。',
                )}
              </p>
              {resume && (
                <button className="resume" onClick={() => start({ ...resume, index: resume.head.index })}>
                  <Play />
                  <span>
                    <b>{t('Resume|继续观看|続きから再生')}</b>
                    <small>
                      {p.name} · #{resume.head.index + 1}
                    </small>
                  </span>
                </button>
              )}
              <button className="primary" onClick={open}>
                <FolderOpen />
                {openLabel}
              </button>
              <div className="viewerLinks">
                <a href={route('guide', lang) + '#watch'}>
                  <BookOpen />
                  {t('How to watch|观看指南|視聴ガイド')}
                </a>
                <a href={route('', lang)}>
                  <SquarePen />
                  {t('Open editor|进入编辑器|エディターを開く')}
                </a>
              </div>
            </section>
            <div className="shelf">
              <h2>{t('Sample projects|演示工程|サンプルプロジェクト')}</h2>
              <SamplePicker download={downloadSample} open={openSample} initial={initialMode} />
            </div>
          </div>
        </div>
      ) : (
        <Editor
          ws={ws}
          setLang={setLang}
          open={open}
          add={add}
          play={play}
          exportFile={() => show({ kind: 'export' })}
          save={() => void save()}
          reset={reset}
          report={report}
          locked={!!player || !!dialog}
          confirm={confirm}
          rename={(name, submit) => show({ kind: 'rename', name, submit })}
          selection={selection}
          select={select}
        />
      )}
      {player && (
        <Player
          project={p}
          lang={lang}
          startIndex={player.index}
          autoplay={player.auto}
          initialHead={player.head}
          onClose={(i, position) => {
            start(undefined)
            if (viewer) {
              setResume(position)
              const url = new URL(location.href)
              url.searchParams.delete('demo')
              history.replaceState(null, '', url)
            }
            select(p.shots[i]?.pageId, p.shots[i]?.id)
          }}
          onEdit={
            viewer
              ? (index) => {
                  if (window.confirm(replacing)) enter(index)
                }
              : undefined
          }
        />
      )}
      {drag && (
        <div className="drop">
          <Download size={42} />
          {t('Drop files here|松开导入|ここにドロップ')}
        </div>
      )}
      {dialog?.kind === 'samples' && (
        <Modal title={t('Sample projects|演示工程|サンプルプロジェクト')} close={close}>
          <SamplePicker open={openSample} />
        </Modal>
      )}
      {dialog?.kind === 'export' && (
        <Modal title={title} close={close}>
          <div className="exports">
            <button onClick={() => save()}>
              <FileBox />
              <span>
                <b>{t('Slide project|演示工程|スライドプロジェクト')} · .kys</b>
                <small>
                  {t(
                    'Images, editable text and camera animation|原图、可编辑译文和完整镜头动画|画像と編集可能な文字、カメラの動き',
                  )}
                </small>
              </span>
              <Download />
            </button>
            <button disabled={!p.shots.length} onClick={() => show({ kind: 'video' })}>
              <Film />
              <span>
                <b>{t('Video|视频|動画')}</b>
                <small>MP4 / WebM · 30 fps</small>
              </span>
              <ChevronRight />
            </button>
            <button
              disabled={!p.pages.length}
              onClick={() => {
                choose(provided[0] ?? 'ja')
                show({ kind: 'reader' })
              }}
            >
              <BookOpenText />
              <span>
                <b>{readLabel} · .mnproj</b>
                <small>
                  {t('Images, panels and translation notes|原图、分格与翻译笔记|画像、コマ、翻訳ノート')}
                </small>
              </span>
              <ChevronRight />
            </button>
            <button
              onClick={() => {
                copy(false)
                show({ kind: 'share' })
              }}
            >
              <Copy />
              <span>
                <b>{t('Share player link|分享播放器链接|プレーヤーのリンクを共有')}</b>
                <small>
                  {t(
                    'Send the .kys file separately|请另发 .kys 工程文件|.kys ファイルは別途送信してください',
                  )}
                </small>
              </span>
              <ChevronRight />
            </button>
          </div>
        </Modal>
      )}
      {dialog?.kind === 'share' && (
        <Modal title={t('Share player link|分享播放器链接|リンクを共有')} close={close}>
          <p>
            {t(
              'This link opens the player. Send your .kys file with it. No project is uploaded.|此链接仅打开播放器，请同时发送 .kys 文件。工程不会上传。|リンクからプレーヤーが開きます。.kys も一緒に送ってください。自動アップロードはありません。',
            )}
          </p>
          <input className="field" readOnly value={shareURL} onFocus={(e) => e.target.select()} />
          <button
            className="primary"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(shareURL)
                copy(true)
              } catch {
                document.querySelector<HTMLInputElement>('dialog input')?.select()
              }
            }}
          >
            {copied ? t('Copied|已复制|コピー済み') : t('Copy link|复制链接|リンクをコピー')}
          </button>
        </Modal>
      )}
      {dialog?.kind === 'video' && (
        <Modal title={t('Video|视频|動画')} close={close}>
          <p>
            {t(
              'Silent video. Your browser chooses MP4 or WebM. Keep this tab visible until the download starts.|无声视频，由浏览器选择 MP4 或 WebM。请保持当前标签页可见，直至开始下载。|音声なしの MP4 または WebM です。形式はブラウザーが選びます。ダウンロードが始まるまでタブを表示したままにしてください。',
            )}
          </p>
          <label className="line">
            {t('Long edge|长边|長辺')}
            <Select value={edge} onChange={(e) => resize(Number(e.target.value))}>
              <option value="1920">1920 px</option>
              <option value="1280">1280 px</option>
            </Select>
          </label>
          <button className="primary" onClick={() => save('video')}>
            <Download />
            {title}
          </button>
        </Modal>
      )}
      {dialog?.kind === 'progress' && (
        <Modal title={t('Exporting video|正在导出视频|動画を書き出しています')}>
          <progress value={progress} max={1} />
          {Math.round(progress * 100)}%
          <button className="outline" onClick={() => cancel.current?.abort()}>
            {cancelLabel}
          </button>
        </Modal>
      )}
      {dialog?.kind === 'reader' && (
        <Modal title={readLabel} close={close}>
          <p>
            {t(
              'Shots become panels, and text becomes translation notes. Keep a .kys file for timing and animation.|镜头转为分格，文字转为翻译笔记。请另存 .kys 以保留时长和动画。|カットはコマに、テキストは翻訳ノートになります。再生時間とアニメーションは .kys で保存してください。',
            )}
          </p>
          <label className="line">
            {editionLabel}
            <Select value={edition} onChange={(e) => choose(e.target.value)}>
              {exportLanguages.map((l) => (
                <option value={l} key={l}>
                  {languageNames[l]}
                </option>
              ))}
            </Select>
          </label>
          <button className="primary" onClick={() => save('reader')}>
            <Download />
            {title} .mnproj
          </button>
        </Modal>
      )}
      {dialog?.kind === 'convert' && (
        <Modal title={readLabel} close={close}>
          <p>
            {t(
              'Choose which artwork to import. Matching panels in different editions can be compared during playback.|选择要导入的原图版本。多语导入后，演示时可以切换到其他语言的同一格。|読み込む画像を選択します。複数の言語を読み込むと、再生中に同じコマを比較できます。',
            )}
          </p>
          <label className="line">
            {editionLabel}
            <Select value={edition} onChange={(e) => choose(e.target.value)}>
              {readerLanguages(dialog.languages).length > 1 && (
                <option value="*">
                  {t('Linked editions|多语原图联动|複数言語を連動')} ·{' '}
                  {readerLanguages(dialog.languages).join(' / ').toUpperCase()}
                </option>
              )}
              {dialog.languages.map((l) => (
                <option value={l} key={l}>
                  {l}
                </option>
              ))}
            </Select>
          </label>
          {edition === '*' ? (
            <p>
              {t(
                'Uses the supplied pages without extra text layers. Missing pages use the available artwork.|直接使用各语言原图，不叠加译文。缺页时沿用已有版本的图片。|各言語の原画を使い、訳文は重ねません。画像がないページは他の言語の画像で補います。',
              )}
            </p>
          ) : (
            <label className="check">
              <input type="checkbox" checked={translations} onChange={(e) => include(e.target.checked)} />
              {t(
                'Include translation notes as text layers|将翻译笔记转为文字图层|翻訳ノートをテキストとして追加',
              )}
            </label>
          )}
          <button className="primary" onClick={() => convert(dialog.file)}>
            {openLabel}
          </button>
        </Modal>
      )}
      {dialog?.kind === 'busy' && (
        <Modal title={dialog.message}>
          <progress />
        </Modal>
      )}
      {dialog?.kind === 'rename' && (
        <Modal title={t('Rename|重命名|名前を変更')} close={close}>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const value = String(new FormData(e.currentTarget).get('name')).trim()
              if (value) {
                dialog.submit(value)
                close()
              }
            }}
          >
            <input
              className="field"
              required
              autoFocus
              name="name"
              maxLength={120}
              defaultValue={dialog.name}
              onFocus={(e) => e.target.select()}
            />
            <button className="primary">{t('Save|保存|保存')}</button>
          </form>
        </Modal>
      )}
      {dialog?.kind === 'confirm' && (
        <Modal title={t('Confirm|请确认|確認')} close={close}>
          <p>{dialog.message}</p>
          <footer>
            <button onClick={close}>{cancelLabel}</button>
            <button
              className="primary"
              onClick={() => {
                close()
                dialog.action()
              }}
            >
              {t('Continue|继续|続ける')}
            </button>
          </footer>
        </Modal>
      )}
      {dialog?.kind === 'error' && (
        <Modal title={t('Unable to complete|无法完成操作|処理できませんでした')} close={close}>
          <p role="alert">{dialog.message}</p>
          <button className="outline" onClick={close}>
            {t('Close|关闭|閉じる')}
          </button>
        </Modal>
      )}
    </div>
  )
}
