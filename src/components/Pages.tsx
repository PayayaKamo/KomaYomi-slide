import { useEffect, useRef } from 'react'
import { Camera, Ellipsis, PanelLeftClose, Trash2, Upload, FilePenLine } from 'lucide-react'
import { num } from '../core/model'
import type { Page, Project, Reading } from '../core/types'
import { IconButton, Menu } from './Common'
import { useT } from '../i18n'
export default function Pages({
  p,
  current,
  reading,
  pick,
  add,
  close,
  remove,
  rename,
}: {
  p: Project
  current?: Page
  reading?: Reading
  pick: (pg: Page) => void
  add: () => void
  close: () => void
  remove: (pg: Page) => void
  rename: (pg: Page) => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  const t = useT()
  useEffect(() => {
    ref.current?.querySelector('.chosen')?.scrollIntoView({ block: 'nearest' })
  }, [current?.id])
  const groups = new Map<string, Page>()
  for (const page of p.pages) {
    const key = page.group ? 'group:' + page.group : 'page:' + page.id
    if (!groups.has(key) || page.edition === reading || page.id === current?.id) groups.set(key, page)
  }
  const pages = Array.from(groups.values())
  const counts = new Map<string, number>()
  for (const shot of p.shots)
    if (!reading || !shot.reading || shot.reading === reading)
      counts.set(shot.pageId, (counts.get(shot.pageId) ?? 0) + 1)
  return (
    <>
      <div className="panelHead">
        <h2>
          {t('Pages|漫画页|ページ')} <span className="count">{pages.length}</span>
        </h2>
        <IconButton label={t('Hide pages|隐藏页面|ページを閉じる')} onClick={close}>
          <PanelLeftClose />
        </IconButton>
      </div>
      <button className="addPage" onClick={add}>
        <Upload />
        {t('Import pages|导入漫画|画像を追加')}
      </button>
      <div className="pageList" ref={ref}>
        {pages.map((pg, i) => (
          <div key={pg.id} className={'pageRow ' + (pg.id === current?.id ? 'chosen' : '')}>
            <button
              className="pageItem"
              onClick={() => pick(pg)}
              title={pg.name}
              aria-pressed={pg.id === current?.id}
            >
              <span className="preview">
                <img loading="lazy" draggable={false} src={pg.src} alt={pg.name} />
                <span>
                  <Camera />
                  {counts.get(pg.id) ?? 0}
                </span>
              </span>
              <span className="filename">
                <b>{num(i + 1)}</b>
                <span>{pg.name}</span>
              </span>
            </button>
            <Menu trigger={<Ellipsis />} label={t('Page options|页面选项|ページ設定')} side="right">
              <button onClick={() => rename(pg)}>
                <FilePenLine />
                {t('Rename|重命名|名前を変更')}
              </button>
              <button className="danger" onClick={() => remove(pg)}>
                <Trash2 />
                {t('Delete page|删除页面|ページを削除')}
              </button>
            </Menu>
          </div>
        ))}
      </div>
    </>
  )
}
