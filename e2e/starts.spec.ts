import { expect, test } from '@playwright/test'

test('start a presentation on a shot, its page in this language, or the whole project', async ({ page }) => {
  await page.goto('./?lang=en')
  const clips = page.getByTestId('clip')
  await clips.nth(6).click()
  await page.locator('.boardTitle .readingSwitch button').nth(1).click()
  await expect(clips.nth(67)).toHaveAttribute('title', 'ZH · 02.2')
  const player = page.getByTestId('player')
  for (const [button, n, auto] of [
    ['present', 68, false],
    ['auto-page', 67, true],
    ['manual-page', 67, false],
    ['manual-project', 1, false],
    ['auto-project', 1, true],
    ['auto-shot', 68, true],
    ['play', 68, true],
    ['Shift+p', 68, false],
    ['p', 68, true],
  ] as const) {
    await clips.nth(67).click()
    if (button.includes('-')) await page.getByRole('button', { name: 'Presentation options' }).click()
    if (button.endsWith('p')) await page.keyboard.press(button)
    else await page.getByTestId(button).click()
    await expect(player).toHaveAttribute('data-auto', String(auto))
    await expect(player).toHaveAttribute('data-shot', String(n))
    await page.keyboard.press('Escape')
    await expect(clips.nth(n - 1)).toHaveAttribute('aria-pressed', 'true')
  }
})

test('continue watching without disturbing the draft and edit at the viewed panel', async ({ page }) => {
  await page.goto('./?view=player&lang=zh&demo=gochiusa-14')
  const player = page.getByTestId('player')
  await expect(player).toHaveAttribute('data-running', 'true')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('k')
  const time = await player.getByRole('slider').inputValue()
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: /继续观看/ }).click()
  await expect(player).toHaveAttribute('data-shot', '2')
  await expect(player).toHaveAttribute('data-running', 'false')
  await expect(player.getByRole('slider')).toHaveValue(time)
  page.once('dialog', (d) => d.accept())
  await player.getByRole('button', { name: '编辑' }).click()
  await expect(page.getByTestId('clip').nth(1)).toHaveAttribute('aria-pressed', 'true')
})

test.describe('small screens', () => {
  test.use({ hasTouch: true, viewport: { width: 320, height: 568 } })
  test('both choices remain visible on a phone. An empty page cannot silently start a different shot', async ({
    page,
  }) => {
    await page.goto('./?lang=ja')
    const menu = page.getByRole('button', { name: 'プレゼンの設定' })
    await page.getByTestId('pages-file').setInputFiles(['public/demo/1.webp', 'public/demo/2.webp'])
    await expect(page.getByTestId('clip')).toHaveCount(2)
    await page.getByTestId('clip').last().tap()
    await menu.tap()
    for (const start of [
      'manual-shot',
      'auto-shot',
      'manual-page',
      'auto-page',
      'manual-project',
      'auto-project',
    ])
      await expect(page.getByTestId(start)).toBeInViewport({ ratio: 1 })
    await page.getByTestId('manual-page').tap()
    await expect(page.getByTestId('player')).toHaveAttribute('data-shot', '2')
    await page.keyboard.press('Escape')
    await expect(page.locator('.saved')).toHaveText('保存済み')
    await page.reload()
    await expect(page.getByTestId('clip').nth(1)).toHaveAttribute('aria-pressed', 'true')
    await page.keyboard.press('Delete')
    await page.locator('.openPages').tap()
    await page.locator('.pageItem').last().tap()
    await expect(page.getByTestId('present')).toBeDisabled()
    await expect(page.locator('.saved')).toHaveText('保存済み')
    await page.reload()
    await expect(page.getByTestId('clip')).toHaveCount(1)
    await expect(page.getByTestId('present')).toBeDisabled()
    await menu.tap()
    await expect(page.getByTestId('manual-page')).toBeDisabled()
    await page.getByTestId('auto-project').tap()
    await expect(page.getByTestId('player')).toHaveAttribute('data-shot', '1')
  })
})
