import { useEffect, useState } from 'react'
import {
  BookOpen,
  ChevronDown,
  CloudCheck,
  CloudOff,
  Download,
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
  Presentation,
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
import Storyboard from './Storyboard'
import Inspector from './Inspector'
import { Brand, IconButton, Language, Menu, Modal } from './Common'
type Props = {
  ws: ReturnType<typeof useWorkspace>
  setLang: (l: Lang) => void
  open: () => void
  add: () => void
  play: (auto: boolean, i?: number) => void
  exportFile: () => void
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
  const lang = useLang(),
    t = useT()
  const [addingPass, adding] = useState(false)
  const available = (['zh', 'en'] as const).filter((l) => !p.shots.some((s) => s.reading === l))
  const addLabel = t('Add reading pass|添加语言轮次|言語を追加')
  function append(language: 'zh' | 'en') {
    adding(false)
    const next = addReading(p, language)
    commit(next)
    pick(next.shots[p.shots.length])
  }
  const [caption, setCaption] = useState<string>()
  const [zoom, setZoom] = useState(1)
  const [path, setPath] = useState(true)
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
  function fit() {
    setZoom(1)
    refit((k) => k + 1)
  }
  useEffect(() => {
    fit()
    setTool('select')
  }, [page?.id])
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
    setCaption(id)
    show('props')
    requestAnimationFrame(() => {
      const el = document.querySelector<HTMLTextAreaElement>('#caption-input')
      el?.focus()
      el?.select()
    })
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
      const copy = { ...shot, id: uid() }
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
    confirm(
      t(
        'Delete this page and its shots and text?|删除本页及其中的镜头和文字？|このページとカット、テキストを削除しますか？',
      ),
      () => {
        commit({
          ...p,
          pages: p.pages.filter((v) => v !== pg),
          shots: p.shots.filter((s) => s.pageId !== pg.id),
          captions: p.captions.filter((a) => a.pageId !== pg.id),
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
  useEffect(() => {
    if (locked || addingPass) return
    function hot(e: KeyboardEvent) {
      if (
        e.isComposing ||
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      )
        return
      const k = e.key.toLowerCase()
      if (e.ctrlKey || e.metaKey) {
        if (k === 's') save()
        else if (k === 'o') open()
        else if (k === 'z') travel(!e.shiftKey)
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
      else if (k === 'p' && shot) play(true, index)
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
  ] as const
  const exp = t('Export|导出|書き出し')
  const undo = t('Undo|撤销|元に戻す'),
    redo = t('Redo|重做|やり直す')
  return (
    <div className={'studio' + (collapsed ? ' collapsed' : '')} data-drawer={drawer || ''}>
      {addingPass && (
        <Modal title={addLabel} close={() => adding(false)}>
          <p>
            {t(
              'Repeat the Japanese camera path at the end. Place text on the new shots to cover dialogue and reveal your translation.|把日文镜头路径复制到末尾。在新镜头里添加文字，就能遮住原对白并逐字显示译文。|日本語のカメラの動きを末尾に複製します。新しいカットにテキストを置くと、原文を隠して訳文を一文字ずつ表示できます。',
            )}
          </p>
          <div className="exports">
            {available.map((l) => (
              <button key={l} onClick={() => append(l)}>
                <Languages />
                {l === 'zh' ? t('Chinese|中文|中国語') : t('English|英文|英語')}
              </button>
            ))}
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
            !ws.error && !ws.sample && (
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
          {!!available.length && p.shots.some((s) => !s.reading || s.reading === 'ja') && (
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
        <button
          className="outline present"
          data-testid="present"
          disabled={!p.shots.length}
          onClick={() => play(false)}
          title={t('Present manually|手动演示|手動でプレゼン')}
        >
          <Presentation />
          <span>{t('Present|演示|プレゼン')}</span>
        </button>
        <IconButton className="primary" label={exp} onClick={exportFile}>
          <Download />
          <span>{exp}</span>
        </IconButton>
      </header>
      {drawer && <div className="shade" onClick={() => show(null)} />}
      <aside className="pages">
        <Pages
          p={p}
          current={page}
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
              aria-pressed={id === tool}
              className={tool === id ? 'active' : ''}
              onClick={() => setTool(tool === id ? 'select' : id)}
            >
              {icon}
              {id === 'shot' && <span>{t('Frame|镜头|カット')}</span>}
              {id === 'text' && <span>{t('Text|文字|文字')}</span>}
            </IconButton>
          ))}
          <span className="grow" />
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
            patchShot={patchShot}
            patchCaption={patchCaption}
            addCaption={() => addCaption()}
            addShot={() => addShot()}
            duplicate={duplicate}
            remove={remove}
            pick={(item) => setCaption(item?.id)}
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
        play={() => play(true)}
        add={() => addShot()}
        ratio={(r) => commit(changeRatio(p, r))}
        move={move}
      />
    </div>
  )
}
