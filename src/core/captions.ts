import { wrapBalloon } from './balloon'
import type { Caption } from './types'

type Context = CanvasRenderingContext2D
type Cell = { text: string; advance: number; rotate: boolean }
type Line = { cells: Cell[]; length: number }
type Layout = {
  key: string
  width: number
  height: number
  lines: Line[]
  step: number
  count: number
}

// Keep the same layout during type-on, including across manual line breaks.
const layouts = new WeakMap<Caption, Layout>()
const segmenter =
  typeof Intl.Segmenter === 'function' ? new Intl.Segmenter('ja', { granularity: 'grapheme' }) : null

function graphemes(text: string) {
  return segmenter ? Array.from(segmenter.segment(text), (s) => s.segment) : Array.from(text)
}

function font(c: Caption) {
  const face =
    c.box && c.font === 'sans'
      ? 'Arial, "PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif'
      : c.font === 'serif'
        ? '"Yu Mincho", "Hiragino Mincho ProN", "Noto Serif CJK JP", "Noto Serif JP", "Songti SC", SimSun, serif'
        : '"Yu Gothic", "Hiragino Kaku Gothic ProN", "Noto Sans CJK JP", "Noto Sans JP", "PingFang SC", "Microsoft YaHei", sans-serif'
  return `${c.bold ? 700 : 400} ${c.size}px ${face}`
}

const turned = /[「」『』【】〈〉《》〔〕（）［］｛｝(){}\[\]＜＞…‥〜～ー—–―‐：＝]/u
const corner = /[、。､｡，．]/u
const smallKana = /[ぁぃぅぇぉゃゅょっゎゕゖァィゥェォャュョッヮヵヶ]/u

function measureLine(ctx: Context, line: string, c: Caption): Line {
  const chars = graphemes(line)
  const cells: Cell[] = []
  for (let i = 0; i < chars.length; i++) {
    let text = chars[i]
    let rotate = false
    let advance = c.size
    if (c.vertical) {
      // A two-digit date or a pair of exclamation marks fits in a single upright cell.
      if (
        (/^\d$/.test(text) &&
          /^\d$/.test(chars[i + 1]) &&
          !/^\d$/.test(chars[i - 1]) &&
          !/^\d$/.test(chars[i + 2])) ||
        (/^[!?]$/.test(text) && /^[!?]$/.test(chars[i + 1]))
      ) {
        text += chars[++i]
      } else if (/^[a-zA-Z0-9]$/.test(text)) {
        rotate = true
        advance = ctx.measureText(text).width
      } else {
        rotate = turned.test(text)
      }
    }
    cells.push({ text, advance, rotate })
  }
  const length = c.vertical ? cells.reduce((sum, cell) => sum + cell.advance, 0) : ctx.measureText(line).width
  return { cells, length }
}

function layout(ctx: Context, c: Caption) {
  const key = `${c.box?.width}:${c.box?.height}:${c.vertical}:${font(c)}:${c.text}`
  const cached = layouts.get(c)
  if (cached?.key === key) return cached
  ctx.save()
  ctx.font = font(c)
  const text = c.text.replace(/\r\n?/g, '\n')
  const widths = new Map<string, number>()
  function measure(word: string) {
    let length = widths.get(word)
    if (length === undefined) {
      length = ctx.measureText(word).width / c.size
      widths.set(word, length)
    }
    return length
  }
  const lines = (
    c.box
      ? wrapBalloon(
          text,
          c.box.width / c.size / (c.vertical ? 1 : 0.85),
          c.box.height / c.size,
          c.vertical,
          measure,
        )
      : text.split('\n')
  ).map((line) => measureLine(ctx, line, c))
  ctx.restore()
  const step = c.size * (c.box ? 1.17 : 1.35)
  const length = lines.reduce((max, line) => Math.max(max, line.length), c.size)
  const breadth = c.size + step * (lines.length - 1)
  const padding = c.size * (c.box ? 0.22 : 0.65)
  const value = {
    key,
    lines,
    step,
    count: lines.reduce((count, line) => count + line.cells.length, 0),
    width: (c.vertical ? breadth : length) + padding,
    height: (c.vertical ? length : breadth) + padding,
  }
  layouts.set(c, value)
  return value
}

export function captionBounds(ctx: Context, c: Caption) {
  const { width, height } = c.box ?? layout(ctx, c)
  return { x: c.x - width / 2, y: c.y - height / 2, width, height }
}

function paintText(ctx: Context, c: Caption, text: string, x: number, y: number, max: number) {
  if (c.background === 'transparent') ctx.strokeText(text, x, y, max)
  ctx.fillText(text, x, y, max)
}

function paintCell(ctx: Context, c: Caption, cell: Cell, x: number, y: number) {
  const { text, rotate } = cell
  if (corner.test(text)) {
    // Position the ink, not the advance box. Japanese and Chinese fonts put 。 in different places.
    const m = ctx.measureText(text)
    x += c.size * 0.28 + (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2
    y -= c.size * 0.28 + (m.actualBoundingBoxDescent - m.actualBoundingBoxAscent) / 2
  } else if (smallKana.test(text)) {
    x += c.size * 0.08
    y -= c.size * 0.08
  }
  if (rotate) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(Math.PI / 2)
    paintText(ctx, c, text, 0, 0, c.size)
    ctx.restore()
  } else {
    paintText(ctx, c, text, x, y, c.size)
  }
}

/** Draw at source image coordinates. Omit elapsed for the editor's fully visible state. */
export function drawCaption(ctx: Context, c: Caption, elapsed?: number) {
  // A mask is attached to the paper, even during a delay or a moving entrance.
  if (c.box && c.background !== 'transparent') {
    const { x, y, width, height } = captionBounds(ctx, c)
    ctx.save()
    ctx.fillStyle = c.background
    ctx.fillRect(x, y, width, height)
    ctx.restore()
  }
  if (!c.text || (elapsed !== undefined && elapsed < c.delay)) return
  const t =
    elapsed === undefined || c.duration <= 0 || c.effect === 'none'
      ? 1
      : Math.min(1, (elapsed - c.delay) / c.duration)
  if (t <= 0) return
  const box = layout(ctx, c)
  let remaining = c.effect === 'type' ? Math.ceil(t * box.count) : box.count
  ctx.save()
  ctx.translate(c.x, c.y)
  if (c.box) {
    const { width, height } = c.box
    ctx.beginPath()
    ctx.rect(-width / 2, -height / 2, width, height)
    ctx.clip()
    const maxX = width / box.width
    const scale = Math.min(1, maxX / (c.vertical ? 1 : 0.77), height / box.height)
    ctx.scale(Math.min(maxX, scale), scale)
  }
  if (c.effect === 'rise') ctx.translate(0, (1 - t) ** 2 * c.size)
  if (c.effect === 'rise' || c.effect === 'fade') ctx.globalAlpha *= t
  if (!c.box && c.background !== 'transparent') {
    ctx.fillStyle = c.background
    ctx.beginPath()
    const x = -box.width / 2
    const y = -box.height / 2
    if (ctx.roundRect) ctx.roundRect(x, y, box.width, box.height, c.size * 0.25)
    else ctx.rect(x, y, box.width, box.height)
    ctx.fill()
  } else if (c.background === 'transparent') {
    const rgb = Number.parseInt(c.color.slice(1), 16)
    const brightness = (rgb >> 16) * 0.299 + ((rgb >> 8) & 255) * 0.587 + (rgb & 255) * 0.114
    ctx.strokeStyle = brightness < 140 ? '#ffffff' : '#111111'
    ctx.lineWidth = c.size * 0.105
    ctx.lineJoin = 'round'
  }
  ctx.font = font(c)
  ctx.fillStyle = c.color
  ctx.textAlign = c.vertical ? 'center' : 'left'
  ctx.textBaseline = 'middle'
  for (let i = 0; i < box.lines.length && remaining > 0; i++) {
    const line = box.lines[i]
    const pos = (i - (box.lines.length - 1) / 2) * box.step
    if (c.vertical) {
      let top = -box.height / 2 + c.size * (c.box ? 0.11 : 0.325)
      for (const cell of line.cells) {
        if (remaining <= 0) break
        paintCell(ctx, c, cell, -pos, top + cell.advance / 2)
        top += cell.advance
        remaining--
      }
    } else {
      const text = line.cells
        .slice(0, remaining)
        .map((cell) => cell.text)
        .join('')
      paintText(ctx, c, text, -line.length / 2, pos, Math.max(1, line.length))
      remaining -= line.cells.length
    }
  }
  ctx.restore()
}
