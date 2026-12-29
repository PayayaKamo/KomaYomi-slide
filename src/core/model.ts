import { aspect, uid, type Caption, type Page, type Project, type Ratio, type Shot } from './types'
export const ratios: Ratio[] = ['16:9', '9:16', '4:3', '3:4', '1:1']
export const num = (n: number) => String(n).padStart(2, '0')
export const clock = (n: number) => num(Math.floor(n / 60)) + ':' + num(Math.floor(n % 60))
export const blank = (name: string): Project => ({
  version: 1,
  name,
  pages: [],
  ratio: '16:9',
  shots: [],
  captions: [],
})
export function frame(page: Page, ratio: Ratio, fit = true) {
  const width = (fit ? Math.max : Math.min)(page.width, page.height * aspect(ratio))
  return { x: (page.width - width) / 2, y: (page.height - width / aspect(ratio)) / 2, width }
}
export function makeShot(page: Page, ratio: Ratio, rect = frame(page, ratio)): Shot {
  return {
    id: uid(),
    name: '',
    pageId: page.id,
    ...rect,
    move: 1.2,
    hold: 2,
    transition: 'move',
    easing: 'smooth',
  }
}
export function makeCaption(
  page: Page,
  shotId: string | null,
  text: string,
  x: number,
  y: number,
  width: number,
): Caption {
  return {
    id: uid(),
    pageId: page.id,
    shotId,
    text,
    x,
    y,
    vertical: true,
    size: Math.max(1, Math.round(width / 20)),
    color: '#18181b',
    background: '#ffffff',
    font: 'serif',
    bold: false,
    effect: 'fade',
    delay: 0.2,
    duration: 0.6,
  }
}
export function changeRatio(p: Project, ratio: Ratio): Project {
  if (ratio === p.ratio) return p
  const a = aspect(p.ratio),
    b = aspect(ratio)
  const shots = p.shots.map((s) => {
    const page = p.pages.find((pg) => pg.id === s.pageId)!
    const old = frame(page, p.ratio)
    if (Math.abs(s.width - old.width) < 0.05 && Math.abs(s.x - old.x) < 0.05 && Math.abs(s.y - old.y) < 0.05)
      return { ...s, ...frame(page, ratio) }
    const width = s.width * Math.min(1, b / a)
    return { ...s, x: s.x + (s.width - width) / 2, y: s.y + (s.width / a - width / b) / 2, width }
  })
  return { ...p, ratio, shots }
}
export function reorder<T>(items: T[], from: number, to: number) {
  const result = items.slice()
  result.splice(to, 0, ...result.splice(from, 1))
  return result
}
export function demo(): Project {
  const pages = ['Platform', 'Window seat', 'The hill'].map((name, i) => ({
    id: 'page' + i,
    name: name + '.webp',
    src: './demo/' + (i + 1) + '.webp',
    width: 1536,
    height: 1024,
  }))
  const p: Project = { ...blank('The Summer Train'), pages }
  p.shots = [
    [0, 864, 132, 650, 1.2, 2],
    [0, 39, 106, 762, 1.6, 2.4],
    [0, 864, 633, 649, 1.4, 1.6],
    [1, 30, 58, 1470, 0.8, 2.2],
    [1, 862, 132, 664, 1.6, 1.4],
    [2, 0, 146, 1536, 1, 2],
  ].map(([page, x, y, width, move, hold], i) => ({
    ...makeShot(pages[page], '16:9', { x, y, width }),
    id: 'shot' + i,
    move,
    hold,
    curve: i === 1 ? 16 : i === 2 ? 12 : 0,
    transition: i === 3 || i === 5 ? 'fade' : 'move',
  }))
  p.captions = [
    {
      ...makeCaption(pages[0], 'shot1', 'あの夏、\n海へ。', 703, 308, 850),
      effect: 'type',
      delay: 0.85,
      duration: 1.4,
    },
    { ...makeCaption(pages[0], 'shot2', '片道きっぷ。', 937, 807, 606), effect: 'fade', delay: 0.9 },
    { ...makeCaption(pages[1], 'shot3', '車窓に映る青。', 210, 467, 1290), effect: 'rise', delay: 0.5 },
    {
      ...makeCaption(pages[1], 'shot4', 'もうすぐだ。', 955, 323, 628),
      effect: 'fade',
      delay: 0.4,
      fixed: true,
    },
    {
      ...makeCaption(pages[2], 'shot5', 'ただいま。', 1323, 548, 1450),
      effect: 'type',
      duration: 1.4,
      delay: 0.6,
    },
  ]
  return p
}
