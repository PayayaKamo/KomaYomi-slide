import { useRef, useState } from 'react'
import { ArrowRight, ChevronLeft, ChevronRight, ImagePlus, RotateCcw } from 'lucide-react'
import { useT, useLang } from '../i18n'
import { linkEdition, originals, pairPages, type Pairing } from '../core/editions'
import { formatFileError, pageBytes, readPages, revokePages } from '../core/files'
import { parseManifest } from '../core/manifest'
import type { Page, Project } from '../core/types'
import { IconButton, Modal, Select } from './Common'
import './EditionImport.css'

// Keep the number of live native select options bounded on a phone.
const batch = 12

type Target = 'zh' | 'en'
type Props = {
  project: Project
  languages: Target[]
  title: string
  close: () => void
  accept: (project: Project, language: Target) => void
}

export default function EditionImport({ project, languages, title, close, accept }: Props) {
  const t = useT()
  const lang = useLang()
  const input = useRef<HTMLInputElement>(null)
  const [language, choose] = useState(languages[0])
  const [pages, put] = useState<Page[]>([])
  const [pairs, update] = useState<(Page | undefined)[]>([])
  const [mode, setMode] = useState<Pairing>('name')
  const [start, setStart] = useState(0)
  const [adjusted, setAdjusted] = useState(false)
  const list = useRef<HTMLDivElement>(null)
  const [busy, wait] = useState(false)
  const [error, report] = useState('')
  const source = originals(project)
  const assigned = new Set(pairs.flatMap((pg) => (pg ? [pg.id] : [])))
  const count = assigned.size
  const remaining = pages.length - count
  const original = t('Use original|沿用原图|原画を使用')
  const target = language.toUpperCase()
  function cancel() {
    revokePages(pages)
    close()
  }
  function jump(next: number) {
    setStart(next)
    if (list.current) list.current.scrollTop = 0
  }
  function match(rule: Pairing, images = pages) {
    setMode(rule)
    setAdjusted(false)
    update(pairPages(source, images, rule))
    jump(0)
    report('')
  }
  async function load(files: File[]) {
    if (!files.length) return
    wait(true)
    report('')
    try {
      const images = await readPages(files, project.pages)
      if (images.length > source.length) {
        revokePages(images)
        report(
          t('Too many pages. Choose up to|译版页数过多，请重新选择。原版页数为|画像が多すぎます。上限は') +
            ' ' +
            source.length,
        )
        return
      }
      revokePages(pages)
      put(images)
      match('name', images)
    } catch (err) {
      report(formatFileError(err, lang))
    } finally {
      wait(false)
    }
  }
  function assign(index: number, id: string) {
    const next = [...pairs]
    const other = next.findIndex((pg) => pg?.id === id)
    if (other !== -1) next[other] = next[index]
    next[index] = pages.find((pg) => pg.id === id)
    update(next)
    setAdjusted(true)
    report('')
  }
  async function submit() {
    wait(true)
    try {
      const next = linkEdition(project, language, pairs)
      await pageBytes(next.pages)
      parseManifest(next)
      accept(next, language)
    } catch (err) {
      report(formatFileError(err, lang))
      wait(false)
    }
  }
  return (
    <Modal title={title} close={busy ? undefined : cancel}>
      {!pages.length && (
        <p>
          {t(
            'Match translated pages to Japanese originals. The new edition uses the same shots and timing, without extra text layers.|将译版图片与日文原图配对。新版本沿用分镜和时长，不复制文字图层。|翻訳版の画像を日本語の原画と対応付けます。カットと再生時間を引き継ぎ、テキストは複製しません。',
          )}
        </p>
      )}
      <div className="editionFiles">
        <Select
          aria-label={t('Image language|图片语言|画像の言語')}
          disabled={busy}
          value={language}
          onChange={(e) => choose(e.target.value as Target)}
        >
          {languages.map((l) => (
            <option key={l} value={l}>
              {l === 'zh' ? t('Chinese|中文|中国語') : t('English|英文|英語')}
            </option>
          ))}
        </Select>
        <input
          type="file"
          data-testid="edition-files"
          accept="image/*,.cbz,.zip"
          hidden
          multiple
          ref={input}
          onChange={(e) => {
            void load(Array.from(e.target.files ?? []))
            e.target.value = ''
          }}
        />
        <button
          className={pages.length ? 'outline' : 'primary'}
          disabled={busy}
          onClick={() => input.current?.click()}
        >
          <ImagePlus />
          {pages.length
            ? t('Replace images|重选图片|画像を選び直す')
            : t('Choose images|选择图片|画像を選択')}
        </button>
      </div>
      {busy && <progress />}
      {error && (
        <p role="alert" className="danger">
          {error}
        </p>
      )}
      {pages.length === 0 ? (
        <small>
          JA · {source.length} {t('pages|页|ページ')}　/　JPG, PNG, WebP, ZIP, CBZ
        </small>
      ) : (
        <>
          <div className="editionRule">
            <Select
              aria-label={t('Match pages by|配对方式|対応付けの方法')}
              disabled={busy}
              value={mode}
              onChange={(e) => match(e.target.value as Pairing)}
            >
              <option value="name">{t('Filename & page number|文件名和页码|ファイル名とページ番号')}</option>
              <option value="order">{t('Natural order|自然顺序|自然順')}</option>
            </Select>
            <button disabled={busy || !adjusted} onClick={() => match(mode)}>
              <RotateCcw />
              {t('Reset|重置|リセット')}
            </button>
          </div>
          <small className="editionHelp" role="status" data-unmatched={remaining > 0}>
            {remaining
              ? '★ ' +
                remaining +
                ' · ' +
                t(
                  'Assign starred images in the rows below or choose Natural order.|请在下方分配带星号的图片，或选「自然顺序」。|下の行で星付きの画像を割り当てるか、自然順を選んでください。',
                )
              : mode === 'order'
                ? t(
                    'Check for missing pages. Images follow file order. Selecting an assigned image swaps the two rows.|已按文件顺序配对，请核对缺页。选择已配对的图片会互换两行。|ファイル順に並べました。欠けたページを確認してください。使用中の画像を選ぶと入れ替わります。',
                  )
                : t(
                    'Check the pairs. Selecting an assigned image swaps the two rows.|请核对页序。选择已配对的图片会互换两行。|対応を確認してください。使用中の画像を選ぶと入れ替わります。',
                  )}
          </small>
          {source.length > batch && (
            <div className="editionRange">
              <IconButton
                label={t('Previous pages|上一组|前のページへ')}
                disabled={busy || start === 0}
                onClick={() => jump(start - batch)}
              >
                <ChevronLeft />
              </IconButton>
              <Select
                aria-label={t('Page range|页码范围|ページ範囲')}
                disabled={busy}
                value={start}
                onChange={(e) => jump(Number(e.target.value))}
              >
                {Array.from({ length: Math.ceil(source.length / batch) }, (_, n) => {
                  const from = n * batch
                  const end = Math.min(from + batch, source.length)
                  const gaps = pairs.slice(from, end).filter((p) => !p).length
                  return (
                    <option key={from} value={from}>
                      {from + 1}–{end}
                      {gaps ? ' · ' + original + ' ' + gaps : ''}
                    </option>
                  )
                })}
              </Select>
              <IconButton
                label={t('Next pages|下一组|次のページへ')}
                disabled={busy || start + batch >= source.length}
                onClick={() => jump(start + batch)}
              >
                <ChevronRight />
              </IconButton>
            </div>
          )}
          <div className="editionPairs" ref={list}>
            {source.slice(start, start + batch).map((pg, offset) => {
              const i = start + offset
              return (
                <div key={pg.id} data-fallback={!pairs[i]}>
                  <img src={pg.src} alt={pg.name} loading="lazy" />
                  <ArrowRight />
                  <img src={(pairs[i] ?? pg).src} alt={pairs[i]?.name ?? original} loading="lazy" />
                  <label>
                    <span title={pg.name}>
                      {i + 1} · {pg.name}
                    </span>
                    <Select
                      aria-label={target + ' · ' + (i + 1)}
                      disabled={busy}
                      value={pairs[i]?.id ?? ''}
                      onChange={(e) => assign(i, e.target.value)}
                    >
                      <option value="">{original}</option>
                      {pages.map((image, j) => (
                        <option key={image.id} value={image.id}>
                          {assigned.has(image.id) ? '' : '★ '}
                          {j + 1} · {image.name}
                        </option>
                      ))}
                    </Select>
                  </label>
                </div>
              )
            })}
          </div>
          <footer>
            <div>
              {target} · {count}/{source.length}
              {count < source.length && (
                <small>
                  {original} · {source.length - count}
                </small>
              )}
            </div>
            <button className="primary" disabled={busy || remaining > 0} onClick={submit}>
              {t('Add edition|添加译版|翻訳版を追加')}
            </button>
          </footer>
        </>
      )}
    </Modal>
  )
}
