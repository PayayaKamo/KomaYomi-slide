import { useRef, useState } from 'react'
import { ArrowRight, ImagePlus } from 'lucide-react'
import { useT, useLang } from '../i18n'
import { linkEdition, originals } from '../core/editions'
import { formatFileError, pageBytes, readPages, revokePages } from '../core/files'
import { parseManifest } from '../core/manifest'
import type { Page, Project } from '../core/types'
import { Modal, Select } from './Common'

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
  const [busy, wait] = useState(false)
  const [error, report] = useState('')
  const source = originals(project)
  const count = pairs.filter(Boolean).length
  const original = t('Use original|沿用原图|原画を使用')
  const target = language.toUpperCase()
  function cancel() {
    revokePages(pages)
    close()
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
      update(source.map((_, i) => images[i]))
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
      <p>
        {t(
          'Match translated pages to Japanese originals. The new edition uses the same shots and timing, without extra text layers.|将译版图片与日文原图配对。新版本沿用分镜和时长，不复制文字图层。|翻訳版の画像を日本語の原画と対応付けます。カットと再生時間を引き継ぎ、テキストは複製しません。',
        )}
      </p>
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
          {t('Choose images|选择图片|画像を選択')}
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
          <small>
            {t(
              'Check the page order. Choosing an image already in use swaps the two rows. Adjust framing after import if the scans have different margins.|请核对页序。选择已配对的图片会互换两行。如译版裁边有差异，导入后可单独调整取景。|ページ順を確認してください。選択済みの画像を指定すると入れ替わります。余白が違う場合は追加後に構図を調整できます。',
            )}
          </small>
          <div className="editionPairs">
            {source.map((pg, i) => (
              <div key={pg.id}>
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
                        {j + 1} · {image.name}
                      </option>
                    ))}
                  </Select>
                </label>
              </div>
            ))}
          </div>
          <footer>
            <div>
              {target} · {count}/{source.length}
              {count < source.length && (
                <small>
                  {original} · {source.length - count}
                </small>
              )}
              {count < pages.length && (
                <small role="status">
                  {t('Unassigned images|待配对图片|未割り当ての画像')} · {pages.length - count}
                </small>
              )}
            </div>
            <button className="primary" disabled={busy || count !== pages.length} onClick={submit}>
              {t('Add edition|添加译版|翻訳版を追加')}
            </button>
          </footer>
        </>
      )}
    </Modal>
  )
}
