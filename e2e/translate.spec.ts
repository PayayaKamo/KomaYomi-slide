import { expect, test, type Page } from '@playwright/test'

async function openPage(page: Page) {
  await page.goto('./?lang=en')
  await page.locator('.ky-stage__page').waitFor()
  await page.getByTestId('pages-file').setInputFiles('public/demo/1.webp')
  await expect(page.getByTestId('clip')).toHaveCount(1)
  return (await page.locator('.ky-stage__page').boundingBox())!
}

test('a drawn translation follows the selected shot and can be resized, compared and edited', async ({
  page,
}) => {
  const image = await openPage(page)
  const stage = page.locator('.ky-stage')
  const edit = page.locator('#caption-input')
  const reveal = page.getByRole('checkbox', { name: 'Reveal on click' })
  const control = (name: string) => page.getByRole('button', { name, exact: true })
  await page.keyboard.press('b')
  await expect(stage).toHaveAttribute('data-tool', 'translate')
  const x = image.x + image.width * 0.8,
    y = image.y + image.height * 0.12
  await page.mouse.move(x + 42, y + 74)
  await page.mouse.down()
  await page.mouse.move(x, y, { steps: 6 })
  await expect(stage.locator('.ky-translation-preview')).toBeVisible()
  await page.mouse.up()
  await expect(edit).toBeFocused()
  await page.keyboard.insertText('下雪了！')
  await expect(edit).toHaveValue('下雪了！')
  await expect(control('Vertical')).toHaveClass(/chosen/)
  await expect(page.getByRole('checkbox', { name: 'Mask original text' })).toBeChecked()
  await expect(reveal).toBeChecked()
  const balloon = stage.locator('.ky-caption__hit.is-selected')
  const start = (await balloon.boundingBox())!
  expect(start.width).toBeCloseTo(42, 0)
  expect(start.height).toBeCloseTo(74, 0)
  const handle = stage.locator('[data-box-corner="se"]')
  await handle.hover()
  await page.mouse.down()
  await page.mouse.move(start.x + 60, start.y + 84, { steps: 4 })
  await page.mouse.up()
  const resized = (await balloon.boundingBox())!
  expect(resized.width).toBeCloseTo(60, 0)
  expect(resized.height).toBeCloseTo(84, 0)
  expect(resized.x).toBeCloseTo(start.x, 0)
  expect(resized.y).toBeCloseTo(start.y, 0)
  await control('Undo').click()
  await expect.poll(async () => (await balloon.boundingBox())?.width).toBeCloseTo(42, 0)
  await control('Horizontal').click()
  await control('Hide translations').click()
  await expect(balloon).toHaveCount(0)
  await control('Show translations').click()
  await expect(balloon).toHaveCount(1)
  await control('Translate (B)').click()
  await page.mouse.click(x - 50, y + 40)
  await expect(edit).toBeFocused()
  await edit.fill('又是一年。')
  await expect(stage.locator('.ky-caption__hit')).toHaveCount(2)
  await reveal.uncheck()
  await reveal.check()
  await page
    .locator('.inspector select')
    .filter({ has: page.locator('option[value=""]') })
    .selectOption('')
  await expect(reveal).toHaveCount(0)
  await expect(page.locator('.topbar .saved')).toHaveText('Saved locally')
  await page.reload()
  await expect(page.locator('.ky-caption__hit')).toHaveCount(2)
  await stage.getByRole('button', { name: 'Text layer 下雪了！' }).dblclick()
  await expect(edit).toHaveValue('下雪了！')
  await expect(reveal).toBeChecked()
  await expect(control('Horizontal')).toHaveClass(/chosen/)
})

test.describe('phone translation', () => {
  test.use({ viewport: { width: 320, height: 568 }, hasTouch: true })
  test('tapping a speech bubble opens the input and keeps the toolbar accessible', async ({ page }) => {
    const image = await openPage(page)
    await page.getByRole('button', { name: 'Translate (B)' }).tap()
    await page.touchscreen.tap(image.x + image.width * 0.8, image.y + image.height * 0.14)
    const edit = page.locator('#caption-input')
    await expect(edit).toBeFocused()
    await edit.fill('冬天到了。')
    await page.locator('.props').getByRole('button', { name: 'Close' }).tap()
    await expect(page.locator('.ky-caption__hit')).toHaveCount(1)
    await expect(page.getByRole('button', { name: 'Properties' })).toBeInViewport({ ratio: 0.98 })
    expect(await page.locator('.tools').evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
    await page.getByRole('button', { name: 'Hide translations' }).tap()
    await expect(page.locator('.ky-caption__hit')).toHaveCount(0)
    await page.setViewportSize({ width: 568, height: 320 })
    await expect(page.getByRole('button', { name: 'Translate (B)' })).toBeInViewport({ ratio: 0.98 })
    await page.getByRole('button', { name: 'Show translations' }).tap()
    await expect(page.locator('.ky-caption__hit')).toHaveCount(1)
    await page.getByTestId('present').tap()
    const player = page.getByTestId('player')
    await expect(player).toHaveAttribute('data-running', 'true')
    await player.locator('canvas').tap()
    await expect(player).toHaveAttribute('data-revealed', 'true')
    await expect(player).toHaveAttribute('data-shot', '1')
  })
})

test('a single held shot shows the original until Space, R restores it and replay starts clean', async ({
  page,
}) => {
  const img = await openPage(page)
  await page.keyboard.press('b')
  await expect(page.locator('.ky-stage')).toHaveAttribute('data-tool', 'translate')
  await page.mouse.click(img.x + img.width / 2, img.y + img.height / 2)
  await page.locator('#caption-input').fill('雪')
  await page.locator('.colors input[type=color]').last().fill('#31ff51')
  await page.getByTestId('present').click()
  const player = page.getByTestId('player')
  await expect(player).toHaveAttribute('data-running', 'true')
  await page.keyboard.press('End')
  await expect(player).toHaveAttribute('data-running', 'false')
  const translatedPixels = () =>
    player.locator('canvas').evaluate((c: HTMLCanvasElement) => {
      const ctx = c.getContext('2d')!
      const bytes = ctx.getImageData(c.width / 2 - 20, c.height / 2 - 20, 40, 40).data
      let count = 0
      for (let i = 0; i < bytes.length; i += 4)
        if (bytes[i] === 49 && bytes[i + 1] === 255 && bytes[i + 2] === 81) count++
      return count
    })
  expect(await translatedPixels()).toBe(0)
  await page.keyboard.press('Space')
  await expect(player).toHaveAttribute('data-revealed', 'true')
  await expect.poll(translatedPixels).toBeGreaterThan(50)
  await page.keyboard.press('r')
  await expect(player).toHaveAttribute('data-revealed', 'false')
  await expect.poll(translatedPixels).toBe(0)
  await page.keyboard.press('r')
  await expect(player).toHaveAttribute('data-revealed', 'true')
  await page.keyboard.press('Space')
  await expect(player).toHaveAttribute('data-running', 'true')
  await expect(player).toHaveAttribute('data-revealed', 'false')
})

test('a shared click-to-reveal project opens in manual mode while video uses the saved delay', async ({
  page,
}) => {
  const img = await openPage(page)
  await page.getByRole('button', { name: 'Translate (B)' }).click()
  await page.mouse.click(img.x + img.width / 2, img.y + img.height / 2)
  await page.locator('#caption-input').fill('一起看吧！')
  const save = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export', exact: true }).click()
  await page.getByRole('button', { name: /Slide project/ }).click()
  const file = await (await save).path()
  await page.goto('./?view=player&lang=en')
  await page.getByTestId('project-file').setInputFiles(file!)
  const player = page.getByTestId('player')
  await expect(player).toHaveAttribute('data-auto', 'false')
  await expect(player).toHaveAttribute('data-running', 'true')
  await expect(player).toHaveAttribute('data-revealed', 'false')
  await player.getByTestId('player-next').click()
  await expect(player).toHaveAttribute('data-revealed', 'true')
  await page.goto('./package.json')
  await page.evaluate(() => {
    document.body.innerHTML = '<input type="file">'
  })
  await page.locator('input').setInputFiles(file!)
  const checks = await page.evaluate(
    async (paths) => {
      const { unpackProject } = (await import(paths.files)) as typeof import('../src/core/files')
      const { renderFrame, loadImages } = (await import(paths.render)) as typeof import('../src/core/render')
      const p = await unpackProject(document.querySelector('input')!.files![0])
      const images = await loadImages(p)
      const canvas = document.createElement('canvas')
      canvas.width = 640
      canvas.height = 360
      const ctx = canvas.getContext('2d', { willReadFrequently: true })!
      const c = p.captions[0]
      const read = (t: number) => {
        renderFrame(ctx, p, images, t)
        return ctx.getImageData(305, 160, 30, 40).data
      }
      const start = read(0)
      const before = read(c.delay - 0.05)
      const after = read(c.delay + c.duration + 0.1)
      return [c.text, start.every((v, i) => v === before[i]), start.some((v, i) => v !== after[i])]
    },
    { files: './src/core/files.ts', render: './src/core/render.ts' },
  )
  expect(checks).toEqual(['一起看吧！', true, true])
})

test('manual mode reveals all balloons together before stepping forward', async ({ page }) => {
  const img = await openPage(page)
  await page.getByTestId('clip').first().click()
  await page.keyboard.press('Control+d')
  await expect(page.getByTestId('clip')).toHaveCount(2)
  await page.getByTestId('clip').first().click()
  for (const [i, text] of ['早上好！', '你好。'].entries()) {
    await page.getByRole('button', { name: 'Translate (B)' }).click()
    await page.mouse.click(img.x + img.width * (0.25 + i * 0.5), img.y + img.height * 0.5)
    await page.locator('#caption-input').fill(text)
  }
  await page.getByTestId('present').click()
  const player = page.getByTestId('player')
  await expect(player).toHaveAttribute('data-running', 'true')
  await player.locator('canvas').click()
  await expect(player).toHaveAttribute('data-shot', '1')
  await expect(player).toHaveAttribute('data-revealed', 'true')
  await page.keyboard.press('Space')
  await expect(player).toHaveAttribute('data-shot', '2')
  await expect(player).toHaveAttribute('data-revealed', 'false')
  await page.keyboard.press('ArrowLeft')
  await expect(player).toHaveAttribute('data-shot', '1')
  await expect(player).toHaveAttribute('data-revealed', 'false')
})
