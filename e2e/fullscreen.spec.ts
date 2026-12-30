import { expect, test, type Locator } from '@playwright/test'

async function expectClearPicture(player: Locator, hidden: boolean) {
  await expect(player).toHaveAttribute('data-idle', String(hidden))
  const layout = await player.evaluate((root) => {
    const canvas = root.querySelector('canvas')!.getBoundingClientRect()
    const top = root.querySelector('.ky-player__top')!
    const bottom = root.querySelector('.ky-player__bottom')!
    return {
      fullHeight: Math.abs(root.clientHeight - canvas.height) < 1,
      // Browser DOMRects can disagree on adjacent fractional edges by 0.00002px.
      clear:
        top.getBoundingClientRect().bottom <= canvas.top + 0.01 &&
        bottom.getBoundingClientRect().top >= canvas.bottom - 0.01,
      hidden: [top, bottom].every((bar) => getComputedStyle(bar).opacity === '0'),
      hit: document.elementFromPoint(root.clientWidth / 2, root.clientHeight - 8)?.tagName,
      fits: root.scrollWidth <= root.clientWidth && root.scrollHeight <= root.clientHeight,
    }
  })
  expect(layout.fits).toBe(true)
  expect(layout.fullHeight).toBe(hidden)
  expect(layout.hidden).toBe(hidden)
  if (hidden) expect(layout.hit).toBe('CANVAS')
  else expect(layout.clear).toBe(true)
}

test('full screen hides both bars immediately and reserves space when they return', async ({ page }) => {
  await page.setViewportSize({ width: 1120, height: 840 })
  await page.goto('./?view=player&demo=gochiusa-14&lang=en')
  test.skip(!(await page.evaluate(() => document.fullscreenEnabled)), 'Browser has no fullscreen API')
  const player = page.getByTestId('player')
  await expect(player).toHaveAttribute('data-running', 'true')
  await player.getByRole('button', { name: 'Full screen', exact: true }).click()
  await expect.poll(() => player.evaluate((el) => document.fullscreenElement === el)).toBe(true)
  await expectClearPicture(player, true)
  await page.keyboard.press('k')
  await expect(player).toHaveAttribute('data-running', 'false')
  const { x, y } = await player.evaluate((el) => ({ x: el.clientWidth / 2, y: el.clientHeight / 2 }))
  await page.mouse.move(x, y)
  await expectClearPicture(player, true)
  await page.mouse.move(x, 4)
  await expectClearPicture(player, false)
  await page.mouse.click(x, y)
  await expectClearPicture(player, true)
  await page.mouse.move(x, y * 2 - 4)
  await expectClearPicture(player, false)
  await page.mouse.click(x, y)
  await expectClearPicture(player, true)
  await page.keyboard.press('Tab')
  await expectClearPicture(player, false)
  await expect(player.locator('.ky-player__hud :focus')).toHaveCount(1)
  await page.keyboard.press('f')
  await expect
    .poll(() => page.evaluate(() => document.fullscreenElement?.className ?? 'exited'))
    .toBe('exited')
  await expectClearPicture(player, false)
})

test.describe('touch presentation without native fullscreen', () => {
  test.use({ hasTouch: true, viewport: { width: 360, height: 720 } })
  test('both edges reveal controls without advancing a held shot in either orientation', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(document, 'fullscreenEnabled', { value: false })
      Object.defineProperty(document, 'webkitFullscreenEnabled', { value: false })
    })
    await page.goto('./?lang=en')
    await page.getByTestId('present').click()
    const player = page.getByTestId('player')
    await expect(player.getByRole('slider')).toBeVisible()
    await player.getByRole('combobox').selectOption('2')
    await expectClearPicture(player, false)
    await expect(player).toHaveAttribute('data-running', 'false', { timeout: 15000 })
    await expectClearPicture(player, true)
    await page.touchscreen.tap(180, 12)
    await expectClearPicture(player, false)
    await expect(player).toHaveAttribute('data-shot', '1')
    await page.setViewportSize({ width: 667, height: 375 })
    await expectClearPicture(player, false)
    await expectClearPicture(player, true)
    await page.touchscreen.tap(330, 367)
    await expectClearPicture(player, false)
    await expect(player).toHaveAttribute('data-shot', '1')
    await page.touchscreen.tap(330, 180)
    await expect(player).toHaveAttribute('data-shot', '2')
  })
})
