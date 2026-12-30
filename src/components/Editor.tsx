import { useEffectEvent, useLayoutEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import {
  BookOpen,
  ChevronDown,
  CloudCheck,
  CloudOff,
  Download,
  Eye,
  EyeOff,
  FilePenLine,
  FilePlus2,
  FolderOpen,
  Frame,
  Hand,
  Languages,
  Images,
  Minus,
  MousePointer2,
  PanelLeftOpen,
  Play,
  Plus,
  Redo2,
  Route,
  Scan,
  SlidersHorizontal,
  Sparkles,
  Type,
  Undo2,
  Upload,
} from 'lucide-react'
import { useLang, useT, route } from '../i18n'
import type { Lang } from '../i18n'
import { addReading, changeRatio, makeCaption, makeShot, reframe, reorder } from '../core/model'
import { aspect, uid, type Page, type Caption, type Shot, type Project } from '../core/types'
import type { useWorkspace } from '../core/workspace'
import Stage, { type StageTool } from './Stage'
import Pages from './Pages'
import Present from './Present'
import EditionImport from './EditionImport'
import { linkedShots } from '../core/readings'
import Storyboard from './Storyboard'
import Inspector from './Inspector'
import { Brand, IconButton, Language, Menu, Modal } from './Common'
type Props = {
  ws: ReturnType<typeof useWorkspace>
  setLang: (l: Lang) => void
  open: () => void
  add: () => void
  play: (auto: boolean, i: number) => void
  exportFile: (index: number) => void
  save: () => void
  reset: (sample: boolean) => void
  locked: boolean
  report: (e: unknown) => void
  rename: (name: string, cb: (v: string) => void) => void
  confirm: (msg: string, cb: () => void) => void
  selection: { page?: string; shot?: string }
  select: (page?: string, shot?: string) => void
}
export default function Editor({
  ws,
  setLang,
  open,
  add,
  play,
  exportFile,
  save,
  reset,
  locked,
  report,
  rename,
  confirm,
  selection,
  select,
}: Props) {
  const { p, travel } = ws
  const studio = useRef<HTMLDivElement>(null)
  const lang = useLang(),
    t = useT()
  const [addingPass, adding] = useState(false)
  const [importingEdition, setImportingEdition] = useState(false)
  const available = (['zh', 'en'] as const).filter((l) => !p.shots.some((s) => s.reading === l))
  const canAdd = !!available.length && p.shots.some((s) => !s.reading || s.reading === 'ja')
  const importLabel = t('Import translated pages|导入译版图片|翻訳版の画像を追加')
  const addLabel = t('Add reading pass|添加语言轮次|言語を追加')
  function append(language: 'zh' | 'en', next = addReading(p, language)) {
    ws.change(next)
    adding(false)
    setImportingEdition(false)
    pick(next.shots[linkedShots(next.shots, index)[language] ?? p.shots.length])
  }
  const [caption, setCaption] = useState<string>()
  const [zoom, setZoom] = useState(1)
  const [path, setPath] = useState(true)
  const [showTranslations, setShowTranslations] = useState(true)
  const [fitKey, refit] = useState(0)
  const [tool, setTool] = useState<StageTool>('select')
  const [drawer, show] = useState<'pages' | 'props' | null>(null)
  const [collapsed, collapse] = useState(false)
  const page = p.pages.find((pg) => pg.id === selection.page) ?? p.pages[0]
  const shot =
    p.shots.find((s) => s.id === selection.shot && s.pageId === page?.id) ??
    p.shots.find((s) => s.pageId === page?.id)
  const c = p.captions.find(
    (a) => a.id === caption && a.pageId === page?.id && (!a.shotId || a.shotId === shot?.id),
  )
  const index = shot ? p.shots.indexOf(shot) : -1
  const hasTranslations = p.captions.some((a) => a.pageId === page?.id && (a.box || a.reveal))
  function fit() {
    setZoom(1)
    refit((k) => k + 1)
  }
  // Reset the old tool before the new page becomes interactive. A delayed
  // reset can otherwise undo the first keyboard shortcut after an import.
  useLayoutEffect(() => {
    fit()
    setTool('select')
  }, [page?.group ?? page?.id])
  function commit(next: Project, key = '') {
    try {
      ws.change(next, key)
    } catch (err) {
      report(err)
    }
  }
  function pick(s?: Shot, pg = page) {
    select(s?.pageId ?? pg?.id, s?.id)
    setCaption(undefined)
    setTool('select')
    show(null)
  }
  function patchShot(id: string, patch: Partial<Shot>) {
    commit(
      reframe(p, id, patch),
      patch.name !== undefined ? id + 'name' : patch.curve !== undefined ? id + 'curve' : '',
    )
  }
  function patchCaption(id: string, patch: Partial<Caption>) {
    setShowTranslations(true)
    commit(
      { ...p, captions: p.captions.map((a) => (a.id === id ? { ...a, ...patch } : a)) },
      patch.text !== undefined || patch.color || patch.background ? id + Object.keys(patch)[0] : '',
    )
  }
  function insert(s: Shot, cloned: Caption[] = []) {
    const shots = [...p.shots]
    shots.splice(index < 0 ? shots.length : index + 1, 0, s)
    commit({ ...p, shots, captions: p.captions.concat(cloned) })
    pick(s)
  }
  function addShot(x?: number, y?: number, width?: number) {
    if (!page) return
    if (x === undefined || y === undefined || !width) {
      width = Math.min(page.width, page.height * aspect(p.ratio)) * 0.65
      x = (page.width - width) / 2
      y = (page.height - width / aspect(p.ratio)) / 2
    }
    insert({ ...makeShot(page, p.ratio, { x, y, width }), reading: shot?.reading })
  }
  function editCaption(id: string) {
    setShowTranslations(true)
    setCaption(id)
    show('props')
    requestAnimationFrame(() => {
      const el = studio.current?.querySelector<HTMLTextAreaElement>('#caption-input')
      el?.focus()
      el?.select()
    })
  }
  function finishText() {
    show(null)
    setTool('select')
    setShowTranslations(true)
    studio.current?.querySelector<HTMLElement>('.ky-stage')?.focus({ preventScroll: true })
  }
  function addTranslation(x: number, y: number, width: number, height: number) {
    if (!page || !shot) return
    const translation: Caption = {
      ...makeCaption(
        page,
        shot.id,
        t('Translation|输入译文|訳文を入力'),
        x,
        y,
        Math.min(shot.width, page.width),
      ),
      box: { width, height },
      // Keep the original legible before the translation appears in automatic playback.
      reveal: true,
      delay: 1.4,
      duration: 0.35,
      effect: 'fade',
      vertical: shot.reading !== 'en',
      font: 'sans',
      color: '#000000',
      background: '#ffffff',
    }
    commit({
      ...p,
      shots: p.shots.map((s) => (s === shot && s.hold < 3.5 ? { ...s, hold: 3.5 } : s)),
      captions: [...p.captions, translation],
    })
    editCaption(translation.id)
  }
  function addCaption(x?: number, y?: number) {
    if (!page) return
    const w = shot?.width ?? page.width
    const text = makeCaption(
      page,
      shot?.id ?? null,
      t('Text|输入文字|テキスト'),
      x ?? (shot ? shot.x + w / 2 : page.width / 2),
      y ?? (shot ? shot.y + w / 2 / aspect(p.ratio) : page.height / 2),
      Math.min(w, page.width),
    )
    if (shot?.reading && shot.reading !== 'ja') {
      text.vertical = shot.reading === 'zh'
      text.font = 'sans'
      text.effect = 'type'
      text.box = { width: text.size * (text.vertical ? 3 : 5), height: text.size * (text.vertical ? 6 : 4) }
    }
    commit({ ...p, captions: p.captions.concat(text) })
    editCaption(text.id)
  }
  function duplicate() {
    if (c) {
      const copy = { ...c, id: uid(), x: c.x + c.size, y: c.y + c.size }
      commit({ ...p, captions: p.captions.concat(copy) })
      setCaption(copy.id)
    } else if (shot) {
      const copy = { ...shot, id: uid(), ...(shot.panelId ? { panelId: uid() } : {}) }
      insert(
        copy,
        p.captions.filter((a) => a.shotId === shot.id).map((a) => ({ ...a, id: uid(), shotId: copy.id })),
      )
    }
  }
  function remove() {
    if (c) {
      commit({ ...p, captions: p.captions.filter((item) => item.id !== c.id) })
      setCaption(undefined)
    } else if (shot) {
      const shots = p.shots.filter((s) => s !== shot)
      commit({ ...p, shots, captions: p.captions.filter((a) => a.shotId !== shot.id) })
      pick(shots[index] ?? shots[index - 1])
    }
  }
  function removePage(pg: Page) {
    const ids = new Set(
      p.pages.filter((item) => item === pg || (pg.group && item.group === pg.group)).map((item) => item.id),
    )
    confirm(
      ids.size > 1
        ? t(
            'Delete this page, including all editions, shots and text?|删除本页的所有语言版本、镜头和文字？|このページの全言語の画像、カット、テキストを削除しますか？',
          )
        : t(
            'Delete this page and its shots and text?|删除本页及其中的镜头和文字？|このページとカット、テキストを削除しますか？',
          ),
      () => {
        commit({
          ...p,
          pages: p.pages.filter((v) => !ids.has(v.id)),
          shots: p.shots.filter((s) => !ids.has(s.pageId)),
          captions: p.captions.filter((a) => !ids.has(a.pageId)),
        })
        if (pg === page) select()
      },
    )
  }
  function move(from: number, to: number) {
    if (from === to || from < 0 || to < 0 || to >= p.shots.length) return
    commit({ ...p, shots: reorder(p.shots, from, to) })
    pick(p.shots[from])
  }
  // Number boxes commit on blur. Read the post-commit project even if the
  // keyboard event began in a render with the previous value.
  const fileShortcut = useEffectEvent((key: string) => {
    if (locked) return
    if (key === 's') save()
    else open()
  })
  useLayoutEffect(() => {
    if (locked || addingPass || importingEdition) return
    function hot(e: KeyboardEvent) {
      if (e.isComposing || e.keyCode === 229 || e.defaultPrevented || e.altKey) return
      const k = e.key.toLowerCase()
      const command = e.ctrlKey || e.metaKey
      const field = e.target
      if (command && (k === 's' || k === 'o')) {
        e.preventDefault()
        if (e.repeat) return
        if (field instanceof HTMLInputElement && field.type === 'number') flushSync(() => field.blur())
        fileShortcut(k)
        return
      }
      if (command && k === 'enter' && field instanceof HTMLTextAreaElement && field.id === 'caption-input') {
        e.preventDefault()
        if (!e.repeat) finishText()
        return
      }
      if (
        field instanceof HTMLInputElement ||
        field instanceof HTMLTextAreaElement ||
        field instanceof HTMLSelectElement
      )
        return
      if (command) {
        if (k === 'z') travel(!e.shiftKey)
        else if (k === 'y') travel(false)
        else if (k === 'd') duplicate()
        else return
      } else if (k === 'escape') {
        setTool('select')
        show(null)
        setCaption(undefined)
      } else if (k === 'delete' || k === 'backspace') remove()
      else if (k === 'arrowright' && index < p.shots.length - 1) pick(p.shots[index + 1])
      else if (k === 'arrowleft' && index > 0) pick(p.shots[index - 1])
      else if (k === 'p' && shot && !e.repeat) play(!e.shiftKey, index)
      else if (k === 'b' && shot) setTool('translate')
      else if (k === '0') fit()
      else if (['v', 'h', 'f', 't'].includes(k))
        setTool(({ v: 'select', h: 'hand', f: 'shot', t: 'text' } as Record<string, StageTool>)[k])
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', hot)
    return () => window.removeEventListener('keydown', hot)
  })
  const tools = [
    ['select', <MousePointer2 />, t('Select (V)|选择 (V)|選択 (V)')],
    ['hand', <Hand />, t('Pan (H)|平移 (H)|手のひら (H)')],
    ['shot', <Frame />, t('Draw a shot (F)|框选镜头 (F)|カットを描く (F)')],
    ['text', <Type />, t('Place text (T)|添加文字 (T)|文字を配置 (T)')],
    ['translate', <Languages />, t('Translate (B)|框选翻译 (B)|翻訳枠 (B)')],
  ] as const
  const exp = t('Export|导出|書き出し')
  const undo = t('Undo|撤销|元に戻す'),
    redo = t('Redo|重做|やり直す')
  return (
    <div ref={studio} className={'studio' + (collapsed ? ' collapsed' : '')} data-drawer={drawer || ''}>
      {importingEdition && (
        <EditionImport
          project={p}
          languages={available}
          title={importLabel}
          close={() => setImportingEdition(false)}
          accept={(next, language) => append(language, next)}
        />
      )}
      {addingPass && (
        <Modal title={addLabel} close={() => adding(false)}>
          <p>
            {t(
              'Repeat the Japanese camera path at the end. Place text on the new shots to cover dialogue and reveal your translation.|把日文镜头路径复制到末尾。在新镜头里添加文字，就能遮住原对白并逐字显示译文。|日本語のカメラの動きを末尾に複製します。新しいカットにテキストを置くと、原文を隠して訳文を一文字ずつ表示できます。',
            )}
          </p>
          <div className="exports">
            {available.map((l) => (
              <button
                key={l}
                onClick={() => {
                  try {
                    append(l)
                  } catch (err) {
                    adding(false)
                    report(err)
                  }
                }}
              >
                <Languages />
                {l === 'zh' ? t('Chinese|中文|中国語') : t('English|英文|英語')}
              </button>
            ))}
            <button
              onClick={() => {
                adding(false)
                setImportingEdition(true)
              }}
            >
              <Images />
              {importLabel}
            </button>
          </div>
        </Modal>
      )}
      <header className="topbar">
        <Brand />
        <i />
        <Menu
          className="projectMenu"
          label={t('Project menu|工程菜单|プロジェクトメニュー')}
          status={
            !ws.error &&
            !ws.sample && (
              <span className="saved" role="status">
                <CloudCheck />
                {ws.saved ? t('Saved locally|已保存到本机|保存済み') : t('Saving…|保存中…|保存中…')}
              </span>
            )
          }
          trigger={
            <>
              <span>{p.name || 'Untitled'}</span>
              <ChevronDown />
            </>
          }
        >
          <button onClick={() => reset(false)}>
            <FilePlus2 />
            {t('New project|新建工程|新規プロジェクト')}
          </button>
          <button onClick={open}>
            <FolderOpen />
            {t('Open project|打开工程|プロジェクトを開く')}
            <kbd>Ctrl O</kbd>
          </button>
          <button onClick={() => rename(p.name, (name) => commit({ ...p, name }))}>
            <FilePenLine />
            {t('Rename|重命名|名前を変更')}
          </button>
          <button onClick={save}>
            <Download />
            {t('Save .kys|保存 .kys|.kys を保存')}
            <kbd>Ctrl S</kbd>
          </button>
          <hr />
          {canAdd && (
            <button onClick={() => setImportingEdition(true)}>
              <Images />
              {importLabel}
            </button>
          )}
          {canAdd && (
            <button onClick={() => adding(true)}>
              <Languages />
              {addLabel}
            </button>
          )}
          <button onClick={() => reset(true)}>
            <Sparkles />
            {t('Load sample|打开示例|サンプルを開く')}
          </button>
          <a href={route('player', lang)} target="_blank" rel="noreferrer">
            <Play />
            {t('Web player|网页播放器|ウェブプレーヤー')}
          </a>
          <a href={route('guide', lang)} target="_blank" rel="noreferrer">
            <BookOpen />
            {t('User guide|使用指南|使い方')}
          </a>
        </Menu>
        {ws.error ? (
          <button className="danger" onClick={() => report(ws.error)}>
            <CloudOff />
            {t('Save failed|保存失败|保存エラー')}
          </button>
        ) : (
          ws.sample && (
            <button className="saved openSamples" onClick={() => reset(true)}>
              <BookOpen />
              {t('Samples|演示工程|サンプル')}
              <ChevronDown />
            </button>
          )
        )}
        <span className="grow" />
        <Language set={setLang} />
        <a
          className="guideLink"
          href={route('guide', lang)}
          target="_blank"
          rel="noreferrer"
          title={t('User guide|使用指南|使い方')}
        >
          <BookOpen />
        </a>
        <i />
        <Present shots={p.shots} index={index} play={play} />
        <IconButton className="primary" label={exp} onClick={() => exportFile(index)}>
          <Download />
          <span>{exp}</span>
        </IconButton>
      </header>
      {drawer && <div className="shade" onClick={() => show(null)} />}
      <aside className="pages">
        <Pages
          p={p}
          current={page}
          reading={shot?.reading}
          pick={(pg) =>
            pick(
              p.shots.find((s) => s.pageId === pg.id && s.reading === shot?.reading) ??
                p.shots.find((s) => s.pageId === pg.id),
              pg,
            )
          }
          add={() => {
            show(null)
            add()
          }}
          close={() => {
            show(null)
            if (matchMedia('(min-width: 1051px)').matches) collapse(true)
          }}
          remove={removePage}
          rename={(pg) =>
            rename(pg.name, (name) =>
              commit({ ...p, pages: p.pages.map((v) => (v === pg ? { ...pg, name } : v)) }),
            )
          }
        />
      </aside>
      <main className="workspace">
        <div className="tools">
          <IconButton
            className="openPages"
            label={t('Show pages|显示页面|ページを表示')}
            onClick={() => {
              collapse(false)
              if (matchMedia('(max-width: 1050px)').matches) show('pages')
            }}
          >
            <PanelLeftOpen />
          </IconButton>
          <IconButton label={undo} disabled={!ws.undo} onClick={() => travel(true)}>
            <Undo2 />
          </IconButton>
          <IconButton className="redo" label={redo} disabled={!ws.redo} onClick={() => travel(false)}>
            <Redo2 />
          </IconButton>
          <i />
          {tools.map(([id, icon, label]) => (
            <IconButton
              key={id}
              label={label}
              disabled={id === 'translate' && !shot}
              aria-pressed={id === tool}
              className={tool === id ? 'active' : ''}
              onClick={() => setTool(tool === id ? 'select' : id)}
            >
              {icon}
              {id === 'shot' && <span>{t('Frame|镜头|カット')}</span>}
              {id === 'text' && <span>{t('Text|文字|文字')}</span>}
              {id === 'translate' && <span>{t('Translate|框选翻译|翻訳枠')}</span>}
            </IconButton>
          ))}
          <span className="grow" />
          {hasTranslations && (
            <IconButton
              className="compareText"
              label={
                showTranslations
                  ? t('Hide translations|隐藏译文|訳文を隠す')
                  : t('Show translations|显示译文|訳文を表示')
              }
              onClick={() => setShowTranslations(!showTranslations)}
            >
              {showTranslations ? <Eye /> : <EyeOff />}
            </IconButton>
          )}
          <IconButton
            className="path"
            label={t('Show path|显示路径|経路を表示')}
            aria-pressed={path}
            onClick={() => setPath(!path)}
          >
            <Route />
            <span>{t('Path|路径|経路')}</span>
            <em />
          </IconButton>
          <i />
          <IconButton
            className="zstep"
            label={t('Zoom out|缩小|縮小')}
            onClick={() => setZoom(Math.max(0.1, zoom / 1.2))}
          >
            <Minus />
          </IconButton>
          <IconButton className="zoom" label={t('Reset zoom|重置缩放|ズームをリセット')} onClick={fit}>
            {Math.round(zoom * 100)}%
          </IconButton>
          <IconButton
            className="zstep"
            label={t('Zoom in|放大|拡大')}
            onClick={() => setZoom(Math.min(8, zoom * 1.2))}
          >
            <Plus />
          </IconButton>
          <IconButton
            className="fit"
            label={t('Fit to window (0)|适应窗口 (0)|ウィンドウに合わせる (0)')}
            onClick={fit}
          >
            <Scan />
          </IconButton>
          <IconButton
            className="mobile"
            label={t('Properties|属性|プロパティ')}
            onClick={() => show('props')}
          >
            <SlidersHorizontal />
          </IconButton>
        </div>
        <div className="canvas">
          {page ? (
            <Stage
              project={p}
              page={page}
              shotId={shot?.id ?? null}
              captionId={c?.id ?? null}
              tool={tool}
              onTool={setTool}
              onSelect={(id, cid) => {
                select(page.id, id ?? undefined)
                setCaption(cid ?? undefined)
              }}
              onPatchShot={patchShot}
              onPatchCaption={patchCaption}
              onAddShot={addShot}
              onAddCaption={addCaption}
              onAddTranslation={addTranslation}
              hideTranslations={!showTranslations}
              onEditCaption={editCaption}
              showPath={path}
              zoom={zoom}
              onZoom={setZoom}
              fitKey={fitKey}
              lang={lang}
            />
          ) : (
            <div className="empty">
              <Images size={44} />
              <h2>{t('Start with a manga page|从一页漫画开始|マンガのページから始める')}</h2>
              <p>
                {t(
                  'Drop images, a CBZ archive or a project here.|拖入漫画图片、CBZ 压缩包或工程。|画像、CBZ、プロジェクトをドロップできます。',
                )}
              </p>
              <button className="primary" onClick={add}>
                <Upload />
                {t('Import pages|导入漫画|画像を追加')}
              </button>
              <button onClick={open}>
                <FolderOpen />
                {t('Open project|打开工程|プロジェクトを開く')}
              </button>
            </div>
          )}
        </div>
      </main>
      <aside className="props">
        {page ? (
          <Inspector
            p={p}
            page={page}
            shot={shot}
            caption={c}
            index={index}
            close={() => show(null)}
            finishText={finishText}
            patchShot={patchShot}
            patchCaption={patchCaption}
            addCaption={() => addCaption()}
            addShot={() => addShot()}
            duplicate={duplicate}
            remove={remove}
            pick={(item) => {
              setShowTranslations(true)
              setCaption(item?.id)
            }}
            reorder={(to) => move(index, to)}
          />
        ) : (
          <div className="panelHead">
            <Frame />
            <h2>{t('No shot selected|未选择镜头|カット未選択')}</h2>
          </div>
        )}
      </aside>
      <Storyboard
        p={p}
        index={index}
        pick={(i) => pick(p.shots[i])}
        play={() => play(true, index)}
        add={() => addShot()}
        ratio={(r) => commit(changeRatio(p, r))}
        move={move}
      />
    </div>
  )
}
