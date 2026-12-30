// Exercise the production UI end to end and leave the resulting files in examples/.
import { preview } from 'vite'
import { chromium } from 'playwright'
import { mkdir } from 'node:fs/promises'
import sharp from 'sharp'
const server = await preview({ preview: { host: '127.0.0.1', port: 5298 } })
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  const root = server.resolvedUrls.local[0]
  await page.goto(root)
  await page.locator('.clip.selected').waitFor()
  await page.evaluate(async () => {
    await document.fonts.ready
    await Promise.all(
      [...document.images]
        .filter((img) => {
          const box = img.getBoundingClientRect()
          return box.width && box.x < innerWidth && box.y < innerHeight && box.right > 0 && box.bottom > 0
        })
        .map((img) => {
          img.loading = 'eager'
          return img.decode()
        }),
    )
  })
  await mkdir('examples', { recursive: true })
  await mkdir('docs/images', { recursive: true })
  const screenshot = await page.screenshot()
  await sharp(screenshot).webp({ quality: 93 }).toFile('docs/images/editor.webp')
  await page.goto(root + '?view=player')
  const rows = page.locator('.sampleRow')
  await rows.nth(2).waitFor()
  for (const row of await rows.all()) {
    const download = page.waitForEvent('download')
    await row.locator('.sampleDownload').click()
    const asset = await download
    await page.getByRole('dialog').waitFor({ state: 'hidden' })
    const file = 'examples/' + asset.suggestedFilename()
    await asset.saveAs(file)
    // Re-open each portable archive and play every language on the imported assets.
    await page.getByTestId('project-file').setInputFiles(file)
    const player = page.getByTestId('player')
    await player.locator('input[type=range]').waitFor()
    await page.keyboard.press('k')
    for (const language of ['ZH', 'EN', 'JA']) {
      const button = player.getByRole('button', { name: language, exact: true })
      await button.click()
      await player.locator('canvas[aria-label^="' + language + ' · 01.1"]').waitFor()
      await page.waitForTimeout(950)
    }
    await page.keyboard.press('Escape')
    await player.waitFor({ state: 'detached' })
    console.log('Verified ' + file)
  }
} finally {
  await browser.close()
  await server.close()
}
