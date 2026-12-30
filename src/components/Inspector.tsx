import { useLayoutEffect, useRef } from 'react'
import {
  ArrowRight,
  Camera,
  CaseSensitive,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Copy,
  Crop,
  Film,
  Frame,
  Layers2,
  LockKeyhole,
  MoveRight,
  Plus,
  Scan,
  Timer,
  Trash2,
  Type,
  X,
} from 'lucide-react'
import { useT } from '../i18n'
import { aspect, type Project, type Shot, type Page, type Caption } from '../core/types'
import { frame, num } from '../core/model'
import { moveDuration } from '../core/render'
import { IconButton, NumberBox, Select } from './Common'
type Props = {
  p: Project
  page: Page
  shot?: Shot
  caption?: Caption
  index: number
  close: () => void
  finishText: () => void
  patchShot: (id: string, patch: Partial<Shot>) => void
  patchCaption: (id: string, patch: Partial<Caption>) => void
  addCaption: () => void
  addShot: () => void
  duplicate: () => void
  remove: () => void
  pick: (c?: Caption) => void
  reorder: (n: number) => void
}
export default function Inspector({
  p,
  page,
  shot,
  caption: c,
  index,
  close,
  finishText,
  patchShot,
  patchCaption,
  addCaption,
  addShot,
  duplicate,
  remove,
  pick,
  reorder,
}: Props) {
  const panel = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    panel.current?.parentElement?.scrollTo(0, 0)
  }, [shot?.id, c?.id, page.id])
  const t = useT(),
    ratio = aspect(p.ratio)
  const captions = p.captions.filter(
    (item) => item.pageId === page.id && (!item.shotId || item.shotId === shot?.id),
  )
  const s = (patch: Partial<Shot>) => shot && patchShot(shot.id, patch)
  const a = (patch: Partial<Caption>) => c && patchCaption(c.id, patch)
  const cut = shot?.transition === 'cut' || !index
  const cross = index > 0 && p.shots[index - 1].pageId !== page.id
  const entranceTime = shot && !c?.reveal ? moveDuration(p, index) : 0
  const span = shot ? entranceTime + shot.hold : 0
  const title = c
    ? t('Text layer|文字图层|テキストレイヤー')
    : shot
      ? t('Shot |镜头 |カット ') + num(index + 1)
      : t('Page|页面|ページ')
  return (
    <div className="inspector" ref={panel} key={c?.id ?? shot?.id ?? page.id}>
      <div className="panelHead">
        {c ? (
          <IconButton label={t('Back|返回|戻る')} onClick={() => pick()}>
            <ChevronLeft />
          </IconButton>
        ) : shot ? (
          <Camera />
        ) : (
          <Film />
        )}
        <h2>{title}</h2>
        {(c || shot) && (
          <>
            <IconButton label={t('Duplicate|复制|複製')} onClick={duplicate}>
              <Copy />
            </IconButton>
            <IconButton className="danger" label={t('Delete|删除|削除')} onClick={remove}>
              <Trash2 />
            </IconButton>
          </>
        )}
        <IconButton className="mobile" label={t('Close|关闭|閉じる')} onClick={close}>
          <X />
        </IconButton>
      </div>
      {c ? (
        <>
          <section>
            <textarea
              id="caption-input"
              aria-label={t('Text|文字|テキスト')}
              rows={3}
              maxLength={32768}
              value={c.text}
              onChange={(e) => a({ text: e.target.value })}
            />
            <div className="line">
              <div className="segments grow">
                {[true, false].map((v) => (
                  <button
                    key={String(v)}
                    className={c.vertical === v ? 'chosen' : ''}
                    onClick={() => a({ vertical: v })}
                  >
                    {v ? t('Vertical|竖排|縦書き') : t('Horizontal|横排|横書き')}
                  </button>
                ))}
              </div>
              <button
                className="link"
                aria-keyshortcuts="Control+Enter Meta+Enter"
                title={t('Return to canvas|返回画布|キャンバスに戻る') + ' (Ctrl / ⌘ + Enter)'}
                onClick={finishText}
              >
                <Check />
                {t('Done|完成|完了')}
              </button>
            </div>
            {c.shotId && (
              <label className="check">
                <input
                  type="checkbox"
                  checked={!!c.reveal}
                  onChange={(e) => a({ reveal: e.target.checked })}
                />
                {t('Reveal on click|单击显示译文|クリックで訳文を表示')}
              </label>
            )}
            {c.reveal && (
              <small>
                {t(
                  'In manual mode, click to reveal the translation, then click again to advance. In autoplay and video, the delay starts after the camera stops.|手动演示时，单击显示译文，再次单击进入下一镜。自动播放和视频的延迟从运镜结束后计算。|手動再生ではクリックで訳文を表示し、もう一度クリックすると次のカットに進みます。自動再生と動画ではカメラ停止後に遅延が始まります。',
                )}
              </small>
            )}
            <div className="pair">
              <Select
                aria-label={t('Font|字体|フォント')}
                value={c.font}
                onChange={(e) => a({ font: e.target.value as Caption['font'] })}
              >
                <option value="serif">{t('Serif|明朝体|明朝体')}</option>
                <option value="sans">{t('Sans|黑体|ゴシック')}</option>
              </Select>
              <NumberBox
                label={t('Size|字号|サイズ')}
                icon={<CaseSensitive />}
                unit="px"
                value={c.size}
                min={1}
                max={16384}
                update={(size) => a({ size })}
              />
            </div>
            <div className="colors">
              <label>
                <input type="color" value={c.color} onChange={(e) => a({ color: e.target.value })} />
                {t('Ink|字色|文字色')}
              </label>
              <label>
                <input
                  type="color"
                  value={c.background === 'transparent' ? '#ffffff' : c.background}
                  onChange={(e) => a({ background: e.target.value })}
                />
                {t('Fill|底色|背景色')}
              </label>
              <button
                aria-pressed={c.bold}
                className={c.bold ? 'active' : ''}
                title={t('Bold|粗体|太字')}
                onClick={() => a({ bold: !c.bold })}
              >
                <b>B</b>
              </button>
            </div>
            <label className="check">
              <input
                type="checkbox"
                checked={c.background === 'transparent'}
                onChange={(e) => a({ background: e.target.checked ? 'transparent' : '#ffffff' })}
              />
              {t('Transparent background|透明背景|背景を透明にする')}
            </label>
            <div className="pair">
              <NumberBox label="X" value={c.x} update={(x) => a({ x })} />
              <NumberBox label="Y" value={c.y} update={(y) => a({ y })} />
            </div>
            <label className="check">
              <input
                type="checkbox"
                checked={!!c.box}
                onChange={(e) =>
                  a({
                    box: e.target.checked ? { width: c.size * 3, height: c.size * 6 } : undefined,
                    fixed: false,
                  })
                }
              />
              {t('Mask original text|遮住原文|原文を隠す')}
            </label>
            {c.box && (
              <div className="pair">
                <NumberBox
                  label="W"
                  value={c.box.width}
                  min={1}
                  max={65536}
                  update={(width) => a({ box: { ...c.box!, width } })}
                />
                <NumberBox
                  label="H"
                  value={c.box.height}
                  min={1}
                  max={65536}
                  update={(height) => a({ box: { ...c.box!, height } })}
                />
              </div>
            )}
          </section>
          <section>
            <h3>{t('Animation|文字动画|アニメーション')}</h3>
            <label className="line">
              {t('Show on|显示范围|表示範囲')}
              <Select
                value={c.shotId ?? ''}
                onChange={(e) => a({ shotId: e.target.value || null, fixed: false, reveal: false })}
              >
                <option value="">{t('Entire page|整页|ページ全体')}</option>
                {shot && <option value={shot.id}>{t('Shot |镜头 |カット ') + num(index + 1)}</option>}
              </Select>
            </label>
            {c.shotId && !c.box && (
              <label className="check">
                <input type="checkbox" checked={!!c.fixed} onChange={(e) => a({ fixed: e.target.checked })} />
                {t('Pin to screen|固定在屏幕上|画面に固定')}
              </label>
            )}
            <label className="line">
              {t('Entrance|入场|開始効果')}
              <Select value={c.effect} onChange={(e) => a({ effect: e.target.value as Caption['effect'] })}>
                {['none', 'fade', 'rise', 'type'].map((v, i) => (
                  <option key={v} value={v}>
                    {t(
                      [
                        'None|无|なし',
                        'Fade in|淡入|フェードイン',
                        'Float up|上浮|浮き上がる',
                        'Typewriter|逐字|タイプライター',
                      ][i],
                    )}
                  </option>
                ))}
              </Select>
            </label>
            <div className="pair">
              <div>
                {t('Delay|延迟|遅延')}
                <NumberBox
                  label={t('Delay|延迟|遅延')}
                  icon={<Timer />}
                  unit="s"
                  value={c.delay}
                  min={0}
                  max={3600}
                  step={0.1}
                  update={(delay) => a({ delay })}
                />
              </div>
              <div>
                {t('Duration|持续|長さ')}
                <NumberBox
                  label={t('Duration|持续|長さ')}
                  icon={<Clock3 />}
                  unit="s"
                  disabled={c.effect === 'none'}
                  value={c.duration}
                  min={0}
                  max={3600}
                  step={0.1}
                  update={(duration) => a({ duration })}
                />
              </div>
            </div>
            {shot && c.shotId && c.delay + (c.effect === 'none' ? 0 : c.duration) > span && (
              <button
                className="link"
                onClick={() =>
                  s({
                    hold: Math.min(
                      3600,
                      c.delay + (c.effect === 'none' ? 0 : c.duration) - entranceTime + 0.5,
                    ),
                  })
                }
              >
                {t('Extend shot to fit text|延长镜头以显示全文|カットを延長して全文を表示')}
                <ArrowRight />
              </button>
            )}
          </section>
        </>
      ) : shot ? (
        <>
          <section>
            <h3>
              {t('Camera frame|镜头画框|カメラ枠')}
              <span className="grow" />
              <IconButton
                label={t('Fit entire page|容纳整页|ページ全体を表示')}
                onClick={() => s(frame(page, p.ratio))}
              >
                <Scan />
              </IconButton>
              <IconButton
                label={t('Fill frame|铺满画面|枠を埋める')}
                onClick={() => s(frame(page, p.ratio, false))}
              >
                <Crop />
              </IconButton>
            </h3>
            <div className="pair">
              <NumberBox label="X" value={shot.x} update={(x) => s({ x })} />
              <NumberBox label="Y" value={shot.y} update={(y) => s({ y })} />
            </div>
            <div className="pair">
              <NumberBox label="W" value={shot.width} min={1} update={(width) => s({ width })} />
              <NumberBox
                label="H"
                value={shot.width / ratio}
                min={1}
                update={(height) => s({ width: height * ratio })}
              />
            </div>
            <small>
              <LockKeyhole size={12} />
              {p.ratio} {t('aspect ratio|画面比例|表示比率')}
            </small>
          </section>
          <section>
            <h3>{t('Motion|镜头运动|動き')}</h3>
            <div className="segments">
              {(['move', 'fade', 'cut'] as const).map((v, i) => (
                <button
                  disabled={!index}
                  key={v}
                  className={shot.transition === v ? 'chosen' : ''}
                  onClick={() => s({ transition: v })}
                >
                  {t(['Move|运镜|移動', 'Fade|淡化|フェード', 'Cut|切换|カット'][i])}
                </button>
              ))}
            </div>
            {!index ? (
              <small>
                {t(
                  'Playback starts here. No transition in.|起始镜头直接显示。|最初のカットはすぐに表示されます。',
                )}
              </small>
            ) : (
              cross &&
              shot.transition === 'move' && (
                <small>
                  {t(
                    'Moves between pages use a crossfade.|跨页移动使用淡化过渡。|ページ間はフェードでつなぎます。',
                  )}
                </small>
              )
            )}
            <div className="pair">
              <div>
                {t('Transition|移动时间|移動時間')}
                <NumberBox
                  label={t('Transition|移动时间|移動時間')}
                  icon={<MoveRight />}
                  value={cut ? 0 : shot.move}
                  min={0}
                  max={3600}
                  step={0.1}
                  disabled={cut}
                  unit="s"
                  update={(move) => s({ move })}
                />
              </div>
              <div>
                {t('Hold|停留时间|停止時間')}
                <NumberBox
                  label={t('Hold|停留时间|停止時間')}
                  icon={<Clock3 />}
                  value={shot.hold}
                  min={0}
                  max={3600}
                  step={0.1}
                  unit="s"
                  update={(hold) => s({ hold })}
                />
              </div>
            </div>
            <label className="line">
              {t('Easing|缓动|イージング')}
              <Select
                value={shot.easing}
                disabled={cut}
                onChange={(e) => s({ easing: e.target.value as Shot['easing'] })}
              >
                {['smooth', 'linear', 'in', 'out'].map((v, i) => (
                  <option key={v} value={v}>
                    {t(
                      [
                        'Ease in-out|缓入缓出|緩急',
                        'Linear|匀速|一定',
                        'Ease in|缓入|加速',
                        'Ease out|缓出|減速',
                      ][i],
                    )}
                  </option>
                ))}
              </Select>
            </label>
            {index > 0 && !cross && shot.transition === 'move' && (
              <div className="line curve">
                {t('Path curve|路径弯曲|カーブ')}
                <input
                  aria-label={t('Path curve|路径弯曲|カーブ')}
                  type="range"
                  min="-100"
                  max="100"
                  value={shot.curve ?? 0}
                  onChange={(e) => s({ curve: Number(e.target.value) })}
                />
                <button title={t('Straighten|拉直|直線に戻す')} onClick={() => s({ curve: 0 })}>
                  {shot.curve ?? 0}%
                </button>
              </div>
            )}
          </section>
        </>
      ) : (
        <section>
          <b>{page.name}</b>
          <small>
            {page.width} × {page.height} px
          </small>
          <button className="outline" onClick={addShot}>
            <Frame />
            {t('Add shot|添加镜头|カットを追加')}
          </button>
        </section>
      )}
      <section>
        <h3>
          {t('Text layers|文字图层|テキストレイヤー')}
          <span className="count">{captions.length}</span>
          <span className="grow" />
          <IconButton label={t('Add text|添加文字|文字を追加')} onClick={addCaption}>
            <Plus />
          </IconButton>
        </h3>
        {captions.length ? (
          captions.map((item) => (
            <button
              key={item.id}
              className={'layer ' + (item.id === c?.id ? 'active' : '')}
              onClick={() => pick(item)}
            >
              <Type />
              <span>{item.text || '…'}</span>
              {!item.shotId && <Layers2 />}
              <ChevronRight />
            </button>
          ))
        ) : (
          <button className="outline" onClick={addCaption}>
            <Type />
            {t('Add text|添加文字|文字を追加')}
          </button>
        )}
      </section>
      {shot && !c && (
        <section className="reorder">
          <label>
            {t('Shot name|镜头名|カット名')}
            <input
              className="field"
              maxLength={128}
              value={shot.name}
              placeholder={title}
              onChange={(e) => s({ name: e.target.value })}
            />
          </label>
          <div className="pair">
            <button disabled={index === 0} onClick={() => reorder(index - 1)}>
              <ChevronLeft />
              {t('Earlier|向前|前へ')}
            </button>
            <button disabled={index === p.shots.length - 1} onClick={() => reorder(index + 1)}>
              {t('Later|向后|後へ')}
              <ChevronRight />
            </button>
          </div>
        </section>
      )}
    </div>
  )
}
