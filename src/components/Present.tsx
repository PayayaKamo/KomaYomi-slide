import { ChevronDown, Play, Presentation } from 'lucide-react'
import { useT } from '../i18n'
import type { Shot } from '../core/types'
import { Menu } from './Common'

type Props = {
  shots: Shot[]
  index: number
  play: (auto: boolean, index: number) => void
}

export default function Present({ shots, index, play }: Props) {
  const t = useT()
  const shot = shots[index]
  const first = shot ? shots.findIndex((s) => s.pageId === shot.pageId && s.reading === shot.reading) : -1
  const starts = [
    ['shot', t('Current shot|当前镜头|現在のカット'), index],
    ['page', t('Start of page|本页开头|ページの先頭'), first],
    ['project', t('Start of project|工程开头|プロジェクトの先頭'), shots.length ? 0 : -1],
  ] as const
  const present = t('Present|演示|プレゼン')
  const manual = t('Manual|手动|手動')
  const auto = t('Auto|自动|自動')
  return (
    <div className="presentGroup">
      <button
        className="outline present"
        data-testid="present"
        aria-label={present}
        disabled={!shot}
        onClick={() => play(false, index)}
        title={
          t('Present from current shot|从当前镜头手动演示|現在のカットから手動でプレゼン') + ' (Shift+P)'
        }
      >
        <Presentation />
        <span>{present}</span>
      </button>
      <Menu side="right" label={t('Presentation options|演示选项|プレゼンの設定')} trigger={<ChevronDown />}>
        {starts.map(([id, label, at]) => (
          <div key={id} className="startRow">
            <div>
              <strong>{label}</strong>
              <small>{at < 0 ? '—' : '#' + (at + 1) + (shots[at].name ? ' · ' + shots[at].name : '')}</small>
            </div>
            <button
              disabled={at < 0}
              data-testid={'manual-' + id}
              aria-label={manual + ' · ' + label}
              onClick={() => play(false, at)}
            >
              <Presentation />
              {manual}
            </button>
            <button
              disabled={at < 0}
              data-testid={'auto-' + id}
              aria-label={auto + ' · ' + label}
              onClick={() => play(true, at)}
            >
              <Play />
              {auto}
            </button>
          </div>
        ))}
      </Menu>
    </div>
  )
}
