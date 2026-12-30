import { useState } from 'react'
import { BookOpen, ChevronRight, Play, Download } from 'lucide-react'
import { useT } from '../i18n'
import { samples, galleryEntry, readings, type Mode, type SampleId } from '../samples'
import type { Shot } from '../core/types'
import { Select } from './Common'

export function SamplePicker({
  open,
  download,
  initial = 'all',
}: {
  open: (id: SampleId, mode: Mode) => void
  download?: (id: SampleId, mode: Mode) => void
  initial?: Mode
}) {
  const t = useT()
  const [mode, set] = useState<Mode>(initial)
  const names = { ja: t('Japanese|日文|日本語'), zh: t('Chinese|中文|中国語'), en: t('English|英文|英語') }
  return (
    <div className="samplePicker">
      <label className="sampleOrder">
        <span>
          <BookOpen />
          {t('Reading order|阅读顺序|再生順')}
        </span>
        <Select value={mode} onChange={(e) => set(e.target.value as Mode)}>
          {Object.entries(readings).map(([key, languages]) => (
            <option key={key} value={key}>
              {languages.map((l) => names[l]).join(' → ')}
            </option>
          ))}
        </Select>
      </label>
      <div className="sampleCards">
        {samples.map(({ id, chapter, position }) => {
          const { count, cover } = galleryEntry(id)
          return (
            <div key={id} className="sampleRow">
              <button className="sampleCard" data-sample={id} onClick={() => open(id, mode)}>
                <img alt="" src={cover} style={{ objectPosition: 'center ' + position }} />
                <span>
                  <b>{id}</b>
                  <small>
                    {t('Ch. #|第 # 话|第#話').replace('#', String(chapter))} · {count} {t('pages|页|ページ')}
                  </small>
                </span>
                {download ? <Play fill="currentColor" /> : <ChevronRight />}
              </button>
              {download && (
                <button
                  className="sampleDownload"
                  aria-label={t('Download|下载|ダウンロード') + ' ' + id + '.kys'}
                  title={t('Download project|下载工程|プロジェクトをダウンロード') + ' · .kys'}
                  onClick={() => download(id, mode)}
                >
                  <Download />
                  <small>.kys</small>
                </button>
              )}
            </div>
          )
        })}
      </div>
      <p>
        {t(
          'Each language starts on the first panel. Translations appear as the camera moves.|每种语言都从第一格开始。镜头移动时，译文会依次出现在气泡里。|言語が切り替わると最初のコマに戻り、カメラの動きに合わせて吹き出しに訳文が表示されます。',
        )}
      </p>
    </div>
  )
}

export function ReadingSwitch({
  shots,
  index,
  pick,
  restart = false,
}: {
  shots: Shot[]
  index: number
  pick: (i: number) => void
  restart?: boolean
}) {
  const t = useT()
  const shot = shots[index]
  const languages = Array.from(new Set(shots.map((s) => s.reading))).filter((l) => l !== undefined)
  if (!shot?.reading || languages.length < 2) return null
  const ordinal = shots
    .slice(0, index)
    .filter((s) => s.pageId === shot.pageId && s.reading === shot.reading).length
  return (
    <div className="readingSwitch">
      {languages.map((l) => {
        const targets = shots.filter((s) => s.reading === l && (restart || s.pageId === shot.pageId))
        const target = targets[restart ? 0 : ordinal] ?? targets.at(-1)
        const hint = restart
          ? t('Start reading in|从头播放|最初から再生')
          : t('Show this panel in|对照这格|このコマを表示')
        return (
          <button
            key={l}
            type="button"
            title={hint + ' · ' + l.toUpperCase()}
            disabled={!target}
            aria-pressed={l === shot.reading}
            onClick={() => target && pick(shots.indexOf(target))}
          >
            {l.toUpperCase()}
          </button>
        )
      })}
    </div>
  )
}
