import { useMemo, useState } from 'react'
import {
  ArrowLeft,
  BookOpenText,
  ChevronRight,
  Copy,
  Download,
  FileBox,
  Film,
  Play,
  TriangleAlert,
} from 'lucide-react'
import { useLang, useT } from '../i18n'
import { duration } from '../core/render'
import { excerpt, cutOffText, type Scope } from '../core/excerpt'
import { clock } from '../core/model'
import type { Project } from '../core/types'
import { IconButton, Modal, Select } from './Common'
import Player from './Player'
import './ExportDialog.css'

interface Props {
  p: Project
  index: number
  close: () => void
  reader: () => void
  share: () => void
  save: (format: 'slide' | 'video', project: Project, suffix: string, edge: number) => void
}

export default function ExportDialog({ p, index, close, reader, share, save }: Props) {
  const t = useT()
  const lang = useLang()
  const [scope, choose] = useState<Scope>('all')
  const [first, from] = useState(String(Math.max(1, index + 1)))
  const [last, to] = useState(String(Math.max(1, index + 1)))
  const [preview, play] = useState(false)
  const [video, setVideo] = useState(false)
  const [edge, resize] = useState(1920)
  const size = p.shots.length
  const a = Number(first),
    b = Number(last)
  const valid =
    scope !== 'range' || (Number.isInteger(a) && Number.isInteger(b) && a >= 1 && b >= a && b <= size)
  const partial = scope !== 'all'
  const clip = useMemo(() => excerpt(p, scope, index, a - 1, b - 1), [p, scope, index, a, b])
  const languages = Array.from(new Set(p.shots.flatMap((s) => (s.reading ? [s.reading] : []))))
  const firstIndex = scope === 'range' ? a : index + 1
  const suffix = !partial
    ? ''
    : scope === 'range'
      ? '-' + a + '-' + b
      : scope === 'shot'
        ? '-shot-' + firstIndex
        : scope === 'page'
          ? '-page-at-' + firstIndex
          : '-' + scope.toUpperCase()
  const seconds = duration(clip)
  const issues = useMemo(() => cutOffText(clip), [clip])
  const title = t('Export|导出|書き出し')
  const movie = t('Video|视频|動画')
  const previewLabel = t('Preview|预览|プレビュー')
  const scopeLabel = t('Export range|导出范围|書き出し範囲')
  const entire = t('Entire project|完整工程|プロジェクト全体')
  const qty = clip.shots.length
  const canPlay = valid && seconds > 0
  const name = (i: number) => p.shots[i]?.name || '#' + (i + 1)
  if (preview)
    return <Player project={clip} lang={lang} startIndex={0} autoplay onClose={() => play(false)} />
  return (
    <Modal title={video ? movie : title} close={close}>
      {size > 0 && (
        <div className="exportRange">
          <label className="line">
            {scopeLabel}
            <Select value={scope} aria-label={scopeLabel} onChange={(e) => choose(e.target.value as Scope)}>
              <option value="all">{entire}</option>
              {index >= 0 && (
                <>
                  <option value="shot">
                    {t('Current shot|当前镜头|現在のカット')} · #{index + 1}
                  </option>
                  <option value="page">
                    {t('Current page|当前页|現在のページ')}
                    {p.shots[index]?.reading && ' · ' + p.shots[index].reading.toUpperCase()}
                  </option>
                </>
              )}
              {languages.length > 1 &&
                languages.map((l) => (
                  <option key={l} value={l}>
                    {t('Full reading|整轮|全カット')} · {l.toUpperCase()}
                  </option>
                ))}
              <option value="range">{t('Shot numbers|指定镜头范围|カット番号を指定')}</option>
            </Select>
          </label>
          {scope === 'range' && (
            <div className="exportNumbers">
              <label>
                {t('First shot|起始镜头|開始カット')}
                <input
                  className="field"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={size}
                  value={first}
                  onChange={(e) => from(e.target.value)}
                />
              </label>
              <label>
                {t('Last shot|结束镜头|終了カット')}
                <input
                  className="field"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={size}
                  value={last}
                  onChange={(e) => to(e.target.value)}
                />
              </label>
            </div>
          )}
          {valid ? (
            <>
              {scope === 'range' && (
                <small>
                  {name(a - 1)} → {name(b - 1)}
                </small>
              )}
              <div className="exportSummary">
                <span>
                  {t('Shots|镜头|カット')} {qty} · {t('Pages|图片|画像')} {clip.pages.length} ·{' '}
                  {clock(seconds)}.{Math.floor((seconds + 1e-7) * 10) % 10}
                </span>
                <button className="link" disabled={!canPlay} onClick={() => play(true)}>
                  <Play />
                  {previewLabel}
                </button>
              </div>
              {partial && !video && (
                <small>
                  {t(
                    'A .kys includes the complete images for these shots and their page text. Your draft stays intact.|.kys 包含所选镜头用到的完整原图和整页文字。原草稿保持不变。|.kys には選んだカットのページ全体とページ共通テキストが入ります。下書きは変更されません。',
                  )}
                </small>
              )}
              {issues.length > 0 && (
                <div className="exportWarning" role="status">
                  <TriangleAlert />
                  {t(
                    'Text may be cut off in Auto. Check shot|自动播放时文字可能显示不全，请检查镜头|自動再生で文字が途中で切れる可能性があります。確認するカット',
                  )}
                  {' #' + (p.shots.findIndex((s) => s.id === clip.shots[issues[0]].id) + 1)}
                  {issues.length > 1 && ' (+' + (issues.length - 1) + ')'}
                </div>
              )}
            </>
          ) : (
            <p role="alert" className="danger">
              {t(
                'Enter a range in order, from 1 to |请输入从小到大的镜头编号，范围为 1 至 |1 から順番に指定してください。最大番号は ',
              ) + size}
            </p>
          )}
        </div>
      )}
      {video ? (
        <>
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
          <footer>
            <IconButton className="outline" label={t('Back|返回|戻る')} onClick={() => setVideo(false)}>
              <ArrowLeft />
            </IconButton>
            <button className="primary" disabled={!canPlay} onClick={() => save('video', clip, suffix, edge)}>
              <Download />
              {title}
            </button>
          </footer>
        </>
      ) : (
        <div className="exports">
          <button disabled={!valid || (partial && !qty)} onClick={() => save('slide', clip, suffix, edge)}>
            <FileBox />
            <span>
              <b>{t('Slide project|演示工程|スライドプロジェクト')} · .kys</b>
              <small>
                {partial
                  ? t(
                      'Save selection as a new project|将所选内容另存为新工程|選択範囲を別のプロジェクトに保存',
                    )
                  : t(
                      'Images, editable text and camera animation|原图、可编辑译文和完整镜头动画|画像と編集可能な文字、カメラの動き',
                    )}
              </small>
            </span>
            <Download />
          </button>
          <button disabled={!canPlay} onClick={() => setVideo(true)}>
            <Film />
            <span>
              <b>{movie}</b>
              <small>MP4 / WebM · 30 fps</small>
            </span>
            <ChevronRight />
          </button>
          {!partial && (
            <button disabled={!p.pages.length} onClick={reader}>
              <BookOpenText />
              <span>
                <b>{t('KomaYomi Reader|KomaYomi 阅读器|KomaYomi リーダー')} · .mnproj</b>
                <small>
                  {t('Images, panels and translation notes|原图、分格与翻译笔记|画像、コマ、翻訳ノート')}
                </small>
              </span>
              <ChevronRight />
            </button>
          )}
          <button onClick={share}>
            <Copy />
            <span>
              <b>{t('Share player link|分享播放器链接|プレーヤーのリンクを共有')}</b>
              <small>
                {t('Send the .kys file separately|请另发 .kys 工程文件|.kys ファイルは別途送信してください')}
              </small>
            </span>
            <ChevronRight />
          </button>
        </div>
      )}
    </Modal>
  )
}
