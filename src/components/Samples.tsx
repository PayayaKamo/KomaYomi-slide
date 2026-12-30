import { useMemo, useState } from 'react'
import { BookOpen, ChevronRight, Play, Download } from 'lucide-react'
import { useT } from '../i18n'
import { samples, galleryEntry, readings, type Mode, type SampleId } from '../samples'
import type { Shot } from '../core/types'
import { linkedShots } from '../core/readings'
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
          'Tap JA, ZH or EN to compare the same panel. Each full reading starts at panel one.|点 JA、ZH 或 EN 对照同一格。整话播完后，下一种语言从第一格开始。|JA・ZH・EN で同じコマを比較できます。各言語の通し再生は最初のコマから始まります。',
        )}
      </p>
    </div>
  )
}

export function ReadingSwitch({
  shots,
  index,
  pick,
}: {
  shots: Shot[]
  index: number
  pick: (i: number) => void
}) {
  const t = useT()
  const shot = shots[index]
  const languages = useMemo(
    () => Array.from(new Set(shots.map((s) => s.reading))).filter((l) => l !== undefined),
    [shots],
  )
  if (!shot?.reading || languages.length < 2) return null
  const links = linkedShots(shots, index)
  return (
    <div className="readingSwitch">
      {languages.map((l) => {
        const target = l === shot.reading ? index : links[l]
        const hint =
          target === undefined
            ? t('No matching panel|没有对应分格|対応するコマがありません')
            : t('Show this panel in|对照这格|このコマを表示')
        return (
          <button
            key={l}
            type="button"
            title={hint + ' · ' + l.toUpperCase()}
            disabled={target === undefined}
            aria-pressed={l === shot.reading}
            onClick={() => target !== undefined && target !== index && pick(target)}
          >
            {l.toUpperCase()}
          </button>
        )
      })}
    </div>
  )
}
