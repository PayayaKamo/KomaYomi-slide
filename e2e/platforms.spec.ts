import { expect, test } from '@playwright/test'

test.use({
  viewport: { width: 820, height: 1180 },
  deviceScaleFactor: 2,
  hasTouch: true,
  isMobile: process.env.PLAYWRIGHT_CHANNEL !== 'firefox',
})

test('a high-density tablet keeps the selected panel and a sharp image through rotation', async ({
  page,
}) => {
  await page.goto('./?lang=en')
  await page.getByTestId('clip').nth(1).tap()
  const start = page.getByRole('button', { name: 'Presentation options' })
  await start.tap()
  await expect(page.getByTestId('manual-shot')).toBeInViewport({ ratio: 1 })
  await page.getByTestId('manual-shot').tap()
  const player = page.getByTestId('player')
  const art = player.locator('canvas')
  await expect(player).toHaveAttribute('data-running', 'true')
  await page.keyboard.press('k')
  await expect(player).toHaveAttribute('data-running', 'false')
  await player.getByRole('button', { name: 'ZH', exact: true }).tap()
  await expect(art).toHaveAttribute('aria-label', 'ZH · 01.2')
  for (const size of [
    { width: 1180, height: 820 },
    { width: 820, height: 1180 },
  ]) {
    await page.setViewportSize(size)
    await expect
      .poll(() => player.evaluate((p) => [p.clientWidth, p.clientHeight]))
      .toEqual([size.width, size.height])
    await expect(art).toBeInViewport({ ratio: 0.99 })
    await expect
      .poll(() =>
        art.evaluate((c: HTMLCanvasElement) => c.width / Math.min(c.clientWidth, (c.clientHeight * 4) / 3)),
      )
      .toBeGreaterThan(1.9)
    await expect(art).toHaveAttribute('aria-label', 'ZH · 01.2')
    await expect(player).toHaveAttribute('data-running', 'false')
    await expect(player).toHaveAttribute('data-auto', 'false')
  }
  await art.tap()
  await expect(art).toHaveAttribute('aria-label', 'ZH · 01.3')
})
