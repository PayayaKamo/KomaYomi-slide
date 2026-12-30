import { test, expect } from '@playwright/test'

test('group reading links and two-pass downloads return to the opening panel', async ({ page }) => {
  await page.goto('./?view=player&lang=zh&demo=yuruyuri-24&read=en')
  const player = page.getByTestId('player')
  await expect(player).toHaveAttribute('data-running', 'true')
  await expect(player.locator('.readingSwitch button')).toHaveText(['JA', 'EN'])
  await player.getByRole('button', { name: 'EN', exact: true }).click()
  await expect(player.locator('canvas')).toHaveAttribute('aria-label', 'EN · 01.1')
  await page.keyboard.press('Escape')
  await expect(page.locator('.sampleCard')).toHaveCount(3)
  await page.locator('.sampleOrder select').selectOption('zh')
  const download = page.waitForEvent('download')
  await page.locator('.sampleDownload').nth(1).click()
  const file = await download
  expect(file.suggestedFilename()).toBe('oomuroke-08-106-JA-ZH.kys')
  // WebKit can signal the download while the packaging dialog still blocks imports.
  await expect(page.getByRole('dialog')).toBeHidden()
  await page.getByTestId('project-file').setInputFiles((await file.path())!)
  await expect(player).toHaveAttribute('data-running', 'true')
  await expect(player.locator('.readingSwitch button')).toHaveText(['JA', 'ZH'])
  await player.getByRole('button', { name: 'ZH', exact: true }).click()
  await expect(player).toHaveAttribute('data-shot', '38')
  await expect(player.locator('canvas')).toHaveAttribute('aria-label', 'ZH · 01.1')
})

test('a reader can add an editable translation pass and adjust a balloon', async ({ page }) => {
  await page.goto('./?lang=en')
  await page.locator('.openSamples').click()
  const dialog = page.getByRole('dialog')
  await dialog.locator('.sampleOrder select').selectOption('ja-only')
  await dialog.locator('[data-sample="oomuroke-08"]').click()
  await expect(page.getByTestId('clip')).toHaveCount(37)
  await page.getByRole('button', { name: 'Project menu' }).click()
  await page.getByRole('button', { name: 'Add reading pass' }).click()
  await dialog.getByRole('button', { name: 'Chinese' }).click()
  await expect(page.getByTestId('clip')).toHaveCount(74)
  await expect(page.locator('.boardTitle button[aria-pressed=true]')).toHaveText('ZH')
  await page.keyboard.press('t')
  await page.locator('.ky-stage').click({ position: { x: 160, y: 120 } })
  const text = page.locator('#caption-input')
  await text.fill('一起读漫画吧！')
  await expect(page.getByRole('checkbox', { name: 'Mask original text' })).toBeChecked()
  await page.locator('.readingSwitch button').first().click()
  await expect(page.locator('[data-caption]')).toHaveCount(0)
  await page.locator('.readingSwitch button').last().click()
  await expect(page.locator('[data-caption]')).toHaveCount(1)
})

test('masks cover the page before letters appear, including when seeking backward', async ({ page }) => {
  await page.goto('./package.json')
  const result = await page.evaluate(
    async ({ model, render }) => {
      const { blank, makeShot, makeCaption } = (await import(model)) as typeof import('../src/core/model')
      const { renderHeldShot } = (await import(render)) as typeof import('../src/core/render')
      const p = blank('Masks')
      const canvas = document.createElement('canvas')
      canvas.width = 320
      canvas.height = 180
      const ctx = canvas.getContext('2d', { willReadFrequently: true })!
      ctx.fillStyle = '#ff0000'
      ctx.fillRect(0, 0, 320, 180)
      const img = new Image()
      img.src = canvas.toDataURL()
      await img.decode()
      const pg = { id: 'page', name: 'red', width: 320, height: 180, src: img.src }
      p.pages = [pg]
      const images = new Map([[pg.id, img]])
      p.shots = (['ja', 'zh', 'zh', 'en'] as const).map((reading) => ({ ...makeShot(pg, p.ratio), reading }))
      p.captions = [1, 2, 3].map((i) => ({
        ...makeCaption(pg, p.shots[i].id, 'X', i === 2 ? 220 : 100, 90, 320),
        size: 40,
        vertical: false,
        box: { width: 60, height: 60 },
        background: i === 3 ? '#00ff00' : '#ffffff',
        delay: 0.5,
        effect: 'type',
        duration: 1,
      }))
      const states = []
      for (const [i, time] of [
        [0, 3],
        [1, 0],
        [1, 2],
        [2, 0],
        [2, 2],
        [3, 0],
        [1, 0],
      ]) {
        renderHeldShot(ctx, p, images, i, time)
        states.push(
          [100, 220].map((x) => {
            const bytes = ctx.getImageData(x - 25, 65, 50, 50).data
            if (bytes[1] === 0) return 'original'
            if (bytes[0] === 0) return 'en'
            return bytes.some((byte, i) => i % 4 === 0 && byte < 128) ? 'text' : 'mask'
          }),
        )
      }
      return states
    },
    { model: './src/core/model.ts', render: './src/core/render.ts' },
  )
  expect(result).toEqual([
    ['original', 'original'],
    ['mask', 'mask'],
    ['text', 'mask'],
    ['text', 'mask'],
    ['text', 'text'],
    ['en', 'original'],
    ['mask', 'mask'],
  ])
})
