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
    await Promise.all([...document.images].map((img) => img.decode()))
  })
  await mkdir('examples', { recursive: true })
  await mkdir('docs/images', { recursive: true })
  const screenshot = await page.screenshot()
  await sharp(screenshot).webp({ quality: 93 }).toFile('docs/images/editor.webp')
  for (const choice of ['Slide project', 'KomaYomi Reader', 'Video']) {
    await page.getByRole('button', { name: 'Export', exact: true }).click()
    const dialog = page.getByRole('dialog')
    const download = page.waitForEvent('download', { timeout: 180000 })
    await dialog.getByRole('button', { name: new RegExp(choice) }).click()
    if (choice !== 'Slide project') await dialog.getByRole('button', { name: /^Export/ }).click()
    const asset = await download
    const file = 'examples/' + asset.suggestedFilename()
    await asset.saveAs(file)
    console.log('Created ' + file)
    await dialog.waitFor({ state: 'detached' })
  }
  await page.goto(root + '?view=player')
  await page.getByTestId('project-file').setInputFiles('examples/The Summer Train.kys')
  await page.getByTestId('player').waitFor()
  await page.getByTestId('player').locator('canvas').waitFor()
} finally {
  await browser.close()
  await server.close()
}
