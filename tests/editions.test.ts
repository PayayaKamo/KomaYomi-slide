import { expect, test } from 'vitest'
import { linkEdition, originals, pairPages } from '../src/core/editions'
import { linkedShots } from '../src/core/readings'
import { parseManifest } from '../src/core/manifest'
import { addReading, blank, frame, makeCaption, makeShot } from '../src/core/model'
import type { Page, Project } from '../src/core/types'

const pg = (id: string, width = 800, height = 1200): Page => ({
  id,
  src: id + '.webp',
  name: id,
  width,
  height,
})
function book() {
  const p: Project = blank('Book')
  const one = pg('a'),
    two = pg('b')
  p.pages = [one, two]
  p.shots = [
    makeShot(one, p.ratio),
    makeShot(one, p.ratio, { x: 150, y: 200, width: 400 }),
    makeShot(two, p.ratio),
  ]
  p.captions = [
    makeCaption(one, null, 'Always', 100, 90, 200),
    makeCaption(one, p.shots[1].id, '文字', 20, 25, 60),
  ]
  return p
}

function match(from: string[], to: string[], order = false) {
  return pairPages(
    from.map((s) => pg(s)),
    to.map((s) => pg(s)),
    order ? 'order' : 'name',
  ).map((image) => image?.name)
}

test('pair by file stem and clear page numbers, preserving holes and deliberately reversed page order', () => {
  const source = ['Ｃover.webp', '００１-ＪＡ.png', '02.jpg', 'pg-03.jpg', '第４頁.webp', 'ch44_p05.webp']
  const files = ['1-zh.webp', 'COVER.JPG', '3_zh_CN.png', '４（中文）.webp', 'ch44_p5_EN.jpg']
  expect(match(source, files)).toEqual([files[1], files[0], undefined, files[2], files[3], files[4]])
  expect(match(source, files, true)).toEqual([...files, undefined])
  expect(match(['p1002.webp', 'p002.webp'], ['page2.png'])).toEqual([undefined, 'page2.png'])
})
test('avoid ambiguous file matches or guessing over missing page numbers', () => {
  expect(match(['a1/01.webp', 'two.webp'], ['01-en.jpg', 'translated.webp'])).toEqual([undefined, undefined])
  expect(match(['01.webp', 'page001.jpg'], ['p1.webp'])).toEqual([undefined, undefined])
  expect(match(['p1.webp'], ['01-zh.webp', 'page1_zh.png'])).toEqual([undefined])
  expect(match(['p1.webp'], ['p1-zh.webp', 'p1-zh.png'])).toEqual([undefined])
  expect(match(['ch44_p1.webp', 'p2.webp'], ['ch40_p1.jpg', 'other2.png'])).toEqual([undefined, undefined])
  expect(match(['first.webp', 'second.webp'], ['cover.webp', 'content.webp'])).toEqual([undefined, undefined])
  expect(match(['001.webp'], ['chapter-1.webp'])).toEqual([undefined])
})
test('unique full names take precedence over numbers and each page is used only once', () => {
  expect(
    match(['cover.webp', '第1页.webp', 'page1.webp'], ['Cover-en.jpg', 'PAGE1_zh-CN.webp', '1.webp']),
  ).toEqual(['Cover-en.jpg', undefined, 'PAGE1_zh-CN.webp'])
})
test('translated scans scale crops and preserve timing, links and isolated page layers', () => {
  const p = book()
  const zh = linkEdition(p, 'zh', [pg('zh', 1600, 2400), undefined])
  expect(p.pages).toHaveLength(2)
  expect(zh.shots).toHaveLength(6)
  expect(zh.pages[3].src).toBe(p.pages[1].src)
  expect(zh.pages[3].id).not.toBe(p.pages[1].id)
  expect(zh.pages[3].group).toBe(zh.pages[1].group)
  expect(zh.shots[4]).toMatchObject({
    pageId: zh.pages[2].id,
    x: 300,
    y: 400,
    width: 800,
    hold: p.shots[1].hold,
    move: p.shots[1].move,
  })
  expect(zh.captions).toEqual(p.captions)
  expect(zh.pages.slice(2).every((page) => zh.captions.every((c) => c.pageId !== page.id))).toBe(true)
  const project = parseManifest(linkEdition(zh, 'en', [pg('en', 801, 1180), pg('en2')]))
  expect(originals(project)).toHaveLength(2)
  expect(project.shots[6]).toMatchObject(frame(project.pages[4], project.ratio))
  expect(linkedShots(project.shots, 7)).toEqual({ ja: 1, zh: 4, en: 7 })
  expect(linkedShots(project.shots, 2)).toEqual({ ja: 2, zh: 5, en: 8 })
  expect(linkEdition(project, 'en', [])).toBe(project)
})
test('a shared-page legacy translation can switch to a third edition after reordering', () => {
  const p = addReading(book(), 'zh')
  for (const s of p.shots) delete s.panelId
  const next = linkEdition(p, 'en', [pg('en1'), pg('en2')])
  expect(next.shots[0].pageId).toBe(next.shots[3].pageId)
  expect(next.shots[6].pageId).not.toBe(next.shots[3].pageId)
  const reversed = next.shots.slice().reverse()
  expect(linkedShots(reversed, 0)).toEqual({ ja: 6, zh: 3, en: 0 })
})
