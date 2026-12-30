import { expect, test, type Locator } from '@playwright/test'

test.use({ hasTouch: true })

async function clearOfArtwork(player: Locator) {
  const toggle = player.getByTestId('player-compare')
  await expect(toggle).toBeInViewport({ ratio: 1 })
  await expect
    .poll(() =>
      player.evaluate((p) => {
        const top = p.querySelector('.ky-player__top')!
        const canvas = p.querySelector('canvas')!.getBoundingClientRect()
        const counter = p.querySelector('.ky-player__title')!
        return (
          top.scrollWidth <= top.clientWidth &&
          counter.clientWidth >= 46 &&
          top.getBoundingClientRect().bottom <= canvas.top + 0.01 &&
          p.querySelector('.ky-player__bottom')!.getBoundingClientRect().top + 0.01 >= canvas.bottom
        )
      }),
    )
    .toBe(true)
}

test('tap to compare a translation without advancing, resuming or changing the image size', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto('./?view=player&demo=reveal-zh&lang=zh')
  const player = page.getByTestId('player')
  const canvas = player.locator('canvas')
  const toggle = player.getByTestId('player-compare')
  await expect(player).toHaveAttribute('data-running', 'true')
  await player.getByTestId('player-toggle').tap()
  await expect(player).toHaveAttribute('data-running', 'false')
  const clock = await player.getByRole('slider').inputValue()
  const pixels = () => canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL().length)
  const original = await pixels()
  const box = await canvas.boundingBox()
  await clearOfArtwork(player)
  await expect(toggle).toHaveAccessibleName('查看译文')
  await toggle.tap()
  await expect(toggle).toHaveAccessibleName('查看原文')
  await expect.poll(pixels).not.toEqual(original)
  await toggle.tap()
  await expect.poll(pixels).toEqual(original)
  expect(await canvas.boundingBox()).toEqual(box)
  await page.setViewportSize({ width: 568, height: 320 })
  await clearOfArtwork(player)
  await toggle.tap()
  await expect(player).toHaveAttribute('data-shot', '1')
  await expect(player).toHaveAttribute('data-running', 'false')
  await expect(player.getByRole('slider')).toHaveValue(clock)
  await page.keyboard.press('r')
  await expect(toggle).toHaveAccessibleName('查看译文')
  await canvas.tap()
  await expect(toggle).toHaveAccessibleName('查看原文')
  await canvas.tap()
  await expect(player).toHaveAttribute('data-shot', '2')
  await expect(toggle).toHaveCount(0)
})

test('mixed editions keep the shot picker and the translation toggle usable on a narrow phone', async ({
  page,
}) => {
  await page.goto('./?lang=en')
  const frame = (await page.locator('.ky-frame.is-selected').boundingBox())!
  await page.getByRole('button', { name: 'Translate (B)' }).click()
  await page.mouse.click(frame.x + frame.width / 2, frame.y + frame.height / 2)
  await page.locator('#caption-input').fill('A second look.')
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export', exact: true }).click()
  await page.getByRole('button', { name: /Slide project/ }).click()
  const file = await (await download).path()
  await page.goto('./?view=player&lang=en')
  await page.setViewportSize({ width: 320, height: 568 })
  await page.getByTestId('project-file').setInputFiles(file!)
  const player = page.getByTestId('player')
  const toggle = player.getByTestId('player-compare')
  await expect(player).toHaveAttribute('data-running', 'true')
  await clearOfArtwork(player)
  await expect(toggle).toHaveAccessibleName('Show translation')
  await toggle.tap()
  await expect(toggle).toHaveAccessibleName('Show original')
  await player.getByRole('button', { name: 'ZH', exact: true }).tap()
  await expect(toggle).toHaveCount(0)
  await player.getByRole('button', { name: 'JA', exact: true }).tap()
  await expect(toggle).toHaveAccessibleName('Show translation')
  await player.getByTestId('player-mode').tap()
  await expect(toggle).toHaveCount(0)
})
