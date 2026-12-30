import { expect, test, type Locator, type Page } from '@playwright/test'

const portrait = { width: 360, height: 780 }
const landscape = { width: 780, height: 360 }
const sampleClips = 61 * 3 // The default chapter has three readings of the same 61 panels.
const button = (scope: Page | Locator, name: string) => scope.getByRole('button', { name, exact: true })

test.use({
  viewport: portrait,
  hasTouch: true,
  deviceScaleFactor: 2,
  // Firefox has touch support but no mobile viewport emulation.
  isMobile: process.env.PLAYWRIGHT_CHANNEL !== 'firefox',
})

async function rotate(page: Page, size: typeof portrait) {
  await page.setViewportSize(size)
  await expect.poll(() => page.evaluate(() => ({ width: innerWidth, height: innerHeight }))).toEqual(size)
}

async function checkLayout(page: Page) {
  // The thumbnail strip can scroll horizontally. None of the surrounding
  // panels or toolbars should clip their controls, even after rotation.
  await expect
    .poll(() =>
      page.evaluate(() => {
        const containers = [
          'html',
          'body',
          '.studio',
          '.topbar',
          '.tools',
          '.workspace',
          '.board',
          '.boardBar',
          '.pages',
          '.props',
          '.inspector',
        ]
        return containers.filter((selector) => {
          const el = document.querySelector(selector)
          if (!el?.clientWidth) return false
          const box = el.getBoundingClientRect()
          return el.scrollWidth > el.clientWidth + 1 || box.left < -1 || box.right > innerWidth + 1
        })
      }),
    )
    .toEqual([])
  const ratio = page.locator('.ratio select')
  await expect(ratio).toBeInViewport({ ratio: 0.98 })
  // A flex item can shrink to just the select's padding without overflowing.
  const room = await ratio.evaluate((el) => {
    const css = getComputedStyle(el)
    return el.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight)
  })
  expect(room, 'room for the ratio label inside the select').toBeGreaterThan(20)
  await expect(page.getByTestId('play')).toBeInViewport({ ratio: 0.98 })
  await expect(page.getByTestId('present')).toBeInViewport({ ratio: 0.98 })
}

async function tapCenter(page: Page, element: Locator) {
  const box = (await element.boundingBox())!
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2)
}

test('localized toolbars and the new project screen fit short and narrow displays', async ({ page }) => {
  await page.goto('./?lang=en')
  await expect(page.getByTestId('clip')).toHaveCount(sampleClips)
  const screens = [
    { ...portrait, lang: 'en' },
    { ...landscape, lang: 'en' },
    { width: 320, height: 568, lang: 'zh' },
    { width: 568, height: 320, lang: 'zh' },
    { width: 390, height: 844, lang: 'ja' },
    { width: 915, height: 412, lang: 'ja' },
    { width: 320, height: 568, lang: 'ja' },
    { width: 568, height: 320, lang: 'ja' },
  ]
  for (const { width, height, lang } of screens) {
    await rotate(page, { width, height })
    await page.getByLabel('Language').selectOption(lang)
    await expect(page.locator('html')).toHaveAttribute('lang', lang === 'zh' ? 'zh-CN' : lang)
    await checkLayout(page)
    await expect(page.locator('.ky-stage__page')).toBeInViewport({ ratio: 0.98 })
  }
  await button(page, 'プロジェクトメニュー').tap()
  await expect(page.getByRole('link', { name: '使い方' })).toBeInViewport({ ratio: 0.98 })
  await button(page, '新規プロジェクト').tap()
  const main = page.getByRole('main')
  for (const size of [
    { width: 568, height: 320 },
    { width: 320, height: 568 },
  ]) {
    await rotate(page, size)
    await expect(button(main, '画像を追加')).toBeInViewport({ ratio: 0.98 })
    await expect(button(main, 'プロジェクトを開く')).toBeInViewport({ ratio: 0.98 })
  }
  const file = page.waitForEvent('filechooser')
  await button(main, '画像を追加').tap()
  await (await file).setFiles('public/demo/3.webp')
  await expect(page.getByTestId('clip')).toHaveCount(1)
  await expect(main.getByRole('img', { name: '3.webp' })).toBeInViewport({ ratio: 0.98 })
  await checkLayout(page)
})

test('phone editors can redo with a tap and see when a short project name has been saved', async ({
  page,
}) => {
  await page.goto('./?lang=en')
  await rotate(page, { width: 320, height: 568 })
  const menu = button(page, 'Project menu')
  const samples = button(page, 'Samples')
  await expect(samples).toBeInViewport({ ratio: 0.98 })
  await samples.tap()
  await expect(page.locator('.sampleCard')).toHaveCount(3)
  await button(page.getByRole('dialog'), 'Close').tap()
  await menu.tap()
  await button(page, 'Rename').tap()
  const dialog = page.getByRole('dialog', { name: 'Rename' })
  await dialog.getByRole('textbox').fill('X')
  await button(dialog, 'Save').tap()
  await expect(menu).toHaveText('X')
  await expect(samples).toBeHidden()
  await button(page, 'Undo').tap()
  await expect(menu).not.toHaveText('X')
  const redo = button(page, 'Redo')
  await expect(redo).toBeInViewport({ ratio: 0.98 })
  await redo.tap()
  await expect(menu).toHaveText('X')
  const status = page.locator('.topbar').getByRole('status')
  await expect(status).toHaveText('Saved locally')
  await expect(status).toBeInViewport({ ratio: 0.98 })
  expect(await status.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true)
  await checkLayout(page)
  await page.reload()
  await expect(menu).toHaveText('X')
  await rotate(page, { width: 375, height: 740 })
  await button(page, 'Zoom in').tap()
  await expect(button(page, 'Reset zoom')).toHaveText('120%')
  await button(page, 'Zoom out').tap()
  await expect(button(page, 'Reset zoom')).toHaveText('100%')
  await checkLayout(page)
})

test('touch editing preserves the selected shot, vertical text and screen pin through rotation', async ({
  page,
}) => {
  await page.goto('./?lang=en')
  const stage = page.locator('.ky-stage')
  const frame = stage.locator('.ky-frame.is-selected')
  const props = page.locator('.props')
  const clips = page.getByTestId('clip')
  await expect(clips).toHaveCount(sampleClips)
  await expect(page.getByRole('combobox', { name: 'Aspect ratio' })).toHaveValue('4:3')
  await clips.first().tap()
  await button(page, 'Draw a shot (F)').tap()
  await tapCenter(page, stage)
  await expect(clips).toHaveCount(sampleClips + 1)
  await expect(clips.nth(1)).toHaveAttribute('aria-pressed', 'true')
  await button(page, 'Properties').tap()
  await expect(props).toBeVisible()
  await checkLayout(page)
  const width = props.getByRole('spinbutton', { name: 'W', exact: true })
  await width.fill('640')
  await width.press('Enter')
  await expect(props.getByRole('spinbutton', { name: 'H', exact: true })).toHaveValue('480')
  const curve = props.getByRole('slider')
  const box = (await curve.boundingBox())!
  await curve.tap({ position: { x: box.width * 0.8, y: box.height / 2 } })
  await expect.poll(async () => Number(await curve.inputValue())).toBeGreaterThan(10)
  await props.getByTitle('Straighten').tap()
  await expect(curve).toHaveValue('0')
  await button(props, 'Close').tap()
  await expect(props).toBeHidden()
  await button(page, 'Place text (T)').tap()
  await tapCenter(page, frame)
  const text = props.getByRole('textbox', { name: 'Text', exact: true })
  const words = '潮の香り。\n駅まで。'
  await text.fill(words)
  await expect(button(props, 'Vertical')).toHaveClass(/chosen/)
  await props.getByRole('combobox', { name: 'Entrance' }).selectOption('type')
  await expect(props.getByRole('checkbox', { name: 'Mask original text' })).not.toBeChecked()
  const fixed = props.getByRole('checkbox', { name: 'Pin to screen' })
  await fixed.tap()
  await expect(fixed).toBeChecked()
  await rotate(page, landscape)
  await checkLayout(page)
  await expect(text).toHaveValue(words)
  await expect(fixed).toBeChecked()
  await button(props, 'Close').tap()
  await expect(props).toBeHidden()
  await button(page, 'Zoom in').tap()
  await expect(button(page, 'Reset zoom')).toHaveText('120%')
  await button(page, 'Show pages').tap()
  await page.locator('.pageItem').nth(1).tap()
  await expect(page.locator('.pages')).toBeHidden()
  await expect(stage.getByRole('img')).toHaveAttribute('alt', '02.webp')
  await expect(button(page, 'Reset zoom')).toHaveText('100%')
  await rotate(page, portrait)
  await clips.nth(1).tap()
  await expect(stage.getByRole('img')).toHaveAttribute('alt', '01.webp')
  await stage.getByRole('button', { name: /潮の香り/ }).tap()
  await button(page, 'Properties').tap()
  await expect(text).toHaveValue(words)
  await expect(fixed).toBeChecked()
  await expect(props.getByRole('combobox', { name: 'Entrance' })).toHaveValue('type')
  await page.touchscreen.tap(12, 300)
  await expect(props).toBeHidden()
})

test('zooming, hiding camera paths and switching to portrait framing leave the editor usable', async ({
  page,
  browserName,
}) => {
  await page.goto('./?lang=zh')
  const stage = page.locator('.ky-stage')
  const pageImage = stage.getByRole('img')
  const reset = button(page, '重置缩放')
  await expect(pageImage).toBeVisible()
  const start = (await pageImage.boundingBox())!
  if (browserName === 'chromium') {
    // Playwright exposes a single tap on all platforms. Use Chromium's touch
    // protocol to additionally exercise the two real pointer streams.
    const cdp = await page.context().newCDPSession(page)
    const points = (d: number) =>
      [-d, d].map((offset, id) => ({
        id,
        x: start.x + start.width / 2 + offset,
        y: start.y + start.height / 2,
      }))
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: points(40) })
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: points(80) })
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await cdp.detach()
    await expect(reset).toHaveText('200%')
    await expect.poll(async () => (await pageImage.boundingBox())!.width).toBeGreaterThan(start.width * 1.95)
    await reset.tap()
    await expect(reset).toHaveText('100%')
  }
  await button(page, '显示路径').tap()
  await expect(stage.locator('.ky-frame')).toHaveCount(1)
  await page.getByRole('combobox', { name: '画面比例' }).selectOption('9:16')
  const frame = stage.locator('.ky-frame.is-selected')
  await expect
    .poll(async () => {
      const box = (await frame.boundingBox())!
      return box.width / box.height
    })
    .toBeCloseTo(9 / 16, 1)
  await rotate(page, landscape)
  await button(page, '放大').tap()
  await expect(reset).toHaveText('120%')
  await reset.tap()
  await expect(reset).toHaveText('100%')
  await button(page, '显示路径').tap()
  await expect(stage.locator('.ky-frame')).toHaveCount(5)
  await checkLayout(page)
})
