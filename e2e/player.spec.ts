import { expect, test } from '@playwright/test'

test('switching languages keeps the current panel in the editor and holds the same position in the player', async ({
  page,
}) => {
  await page.goto('./?lang=en')
  const stage = page.locator('.ky-stage')
  const editorSwitch = page.locator('.boardTitle .readingSwitch')
  const clips = page.getByTestId('clip')
  const readings = [
    { language: 'ZH', offset: 61, image: '1-zh.webp' },
    { language: 'EN', offset: 122, image: '1-en.webp' },
    { language: 'JA', offset: 0, image: '1.webp' },
  ]
  await expect(page.locator('.pageItem')).toHaveCount(8)
  await clips.nth(1).click()
  await expect(stage.locator('.ky-caption__hit')).toHaveCount(0)
  for (const { language, offset, image } of readings) {
    const button = editorSwitch.getByRole('button', { name: language, exact: true })
    await button.click()
    await expect(button).toHaveAttribute('aria-pressed', 'true')
    await expect(clips.nth(offset + 1)).toHaveAttribute('aria-pressed', 'true')
    await expect(clips.nth(offset + 1)).toHaveAttribute('title', language + ' · 01.2')
    await expect(stage.locator('.ky-frame')).toHaveCount(5)
    await expect(stage.locator('.ky-caption__hit')).toHaveCount(0)
    await expect(stage.getByRole('img')).toHaveAttribute('src', './demo/' + image)
    await expect(clips.nth(offset + 1)).toBeInViewport()
  }

  await page.getByTestId('present').click()
  const player = page.getByTestId('player')
  await expect(player.getByRole('slider')).toBeVisible()
  await expect(player).toHaveAttribute('data-shot', '1')
  await page.keyboard.press('ArrowRight')
  await expect(player).toHaveAttribute('data-shot', '2')
  await page.keyboard.press('k')
  await expect(player).toHaveAttribute('data-running', 'false')
  const progress = player.getByRole('slider')
  const time = Number(await progress.inputValue())
  const total = Number(await progress.getAttribute('max'))
  for (const { language, offset } of readings) {
    const button = player.getByRole('button', { name: language, exact: true })
    await button.click()
    await expect(button).toHaveAttribute('aria-pressed', 'true')
    await expect(player).toHaveAttribute('data-shot', String(offset + 2))
    await expect(player.locator('canvas')).toHaveAttribute('aria-label', language + ' · 01.2')
    await expect(player).toHaveAttribute('data-running', 'false')
    expect(Number(await progress.inputValue())).toBeCloseTo(time + ((offset / 61) * total) / 3, 3)
  }
  await player.getByRole('button', { name: 'ZH', exact: true }).click()
  await page.keyboard.press('Escape')
  await expect(clips.nth(62)).toHaveAttribute('aria-pressed', 'true')
  await expect(clips.nth(62)).toBeInViewport()
})

test('automatic preview can pause, scrub, seek to the end and return to editing', async ({ page }) => {
  await page.goto('./')
  await page.getByTestId('play').click()
  const player = page.getByTestId('player')
  await expect(player).toHaveAttribute('data-auto', 'true')
  await expect(player).toHaveAttribute('data-running', 'true')
  await page.keyboard.press('k')
  await expect(player).toHaveAttribute('data-running', 'false')
  const seek = player.getByRole('slider')
  const rect = (await seek.boundingBox())!
  const y = rect.y + rect.height / 2
  await page.mouse.move(rect.x + rect.width * 0.1, y)
  await page.mouse.down()
  await page.mouse.move(rect.x + rect.width * 0.75, y, { steps: 5 })
  await page.mouse.up()
  const total = Number(await seek.getAttribute('max'))
  expect(Number(await seek.inputValue()) / total).toBeCloseTo(0.75, 1)
  await page.keyboard.press('End')
  expect(Number(await seek.inputValue())).toBe(total)
  await page.keyboard.press('Escape')
  await expect(player).toHaveCount(0)
  await expect(page.getByTestId('play')).toBeVisible()
})

test.describe('touch presentation', () => {
  test.use({ hasTouch: true })
  test('manual shots keep their own final frame until the next tap', async ({ page }) => {
    await page.goto('./')
    await page.getByTestId('present').click()
    const player = page.getByTestId('player')
    await expect(player).toHaveAttribute('data-auto', 'false')
    await player.getByRole('combobox').selectOption('2')
    await page.keyboard.press('Home')
    await expect(player).toHaveAttribute('data-shot', '1')
    await expect(player).toHaveAttribute('data-running', 'false', { timeout: 15000 })
    const timeline = player.getByRole('slider')
    const first = Number(await timeline.inputValue())
    expect(first).toBeGreaterThan(0)
    await page.setViewportSize({ width: 360, height: 720 })
    await page.touchscreen.tap(180, 360)
    await expect(player).toHaveAttribute('data-shot', '2')
    await expect(player).toHaveAttribute('data-running', 'true')
    await expect(player).toHaveAttribute('data-running', 'false', { timeout: 15000 })
    await expect(player).toHaveAttribute('data-shot', '2')
    expect(Number(await timeline.inputValue())).toBeGreaterThan(first)
    await page.keyboard.press('ArrowLeft')
    await expect(player).toHaveAttribute('data-shot', '1')
    await page.keyboard.press('m')
    await expect(player).toHaveAttribute('data-auto', 'true')
    await page.keyboard.press('Escape')
    await expect(player).toHaveCount(0)
  })
})
