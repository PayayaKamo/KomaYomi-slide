import { expect, test } from '@playwright/test'
import { zipSync } from 'fflate'
import { readFileSync } from 'node:fs'

test('pair two translated editions with Japanese images, correct a missing page, save and reopen', async ({
  page,
}) => {
  await page.goto('./?lang=en')
  await page
    .getByTestId('pages-file')
    .setInputFiles(['public/demo/1.webp', 'public/demo/2.webp', 'public/demo/3.webp'])
  const clips = page.getByTestId('clip')
  await expect(clips).toHaveCount(3)
  await clips.nth(2).click()
  const open = async () => {
    await page.getByRole('button', { name: 'Project menu' }).click()
    await page.getByRole('button', { name: 'Import translated pages' }).click()
  }
  await open()
  const files = page.getByTestId('edition-files')
  await files.setInputFiles(['public/demo/1-zh.webp', 'public/demo/3-zh.webp'])
  const target = page.getByRole('combobox', { name: 'ZH · 3' })
  await expect(target.locator('option:checked')).toHaveText('2 · 3-zh.webp')
  await expect(page.getByRole('combobox', { name: 'ZH · 2' })).toHaveValue('')
  const rule = page.getByRole('combobox', { name: 'Match pages by' })
  await rule.selectOption('order')
  await expect(target).toHaveValue('')
  await target.selectOption({ index: 2 })
  await expect(page.getByRole('combobox', { name: 'ZH · 2' })).toHaveValue('')
  await page.getByRole('dialog').getByRole('button', { name: 'Reset', exact: true }).click()
  await expect(target).toHaveValue('')
  await rule.selectOption('name')
  await expect(target.locator('option:checked')).toHaveText('2 · 3-zh.webp')
  await page.getByRole('button', { name: 'Add edition' }).click()
  await expect(clips).toHaveCount(6)
  await expect(clips.last()).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.pageRow.chosen .filename span')).toHaveText('3-zh.webp')
  await open()
  const cbz = zipSync(
    Object.fromEntries([2, 3, 1].map((n) => [n + '-en.webp', readFileSync('public/demo/' + n + '-en.webp')])),
    { level: 0 },
  )
  await files.setInputFiles({ name: 'English.cbz', mimeType: 'application/zip', buffer: Buffer.from(cbz) })
  await page.getByRole('button', { name: 'Add edition' }).click()
  await expect(page.locator('.pageItem')).toHaveCount(3)
  await expect(clips).toHaveCount(9)
  await expect(clips.last()).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.pageRow.chosen .filename span')).toHaveText('3-en.webp')
  await page.getByRole('button', { name: 'Project menu' }).click()
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: /Save .kys/ }).click()
  const filename = await (await download).path()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.goto('./?view=player&lang=en')
  await page.getByTestId('project-file').setInputFiles(filename!)
  const player = page.getByTestId('player')
  await expect(player).toHaveAttribute('data-running', 'true')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('k')
  for (const [language, n] of [
    ['ZH', '5'],
    ['EN', '8'],
    ['JA', '2'],
  ] as const) {
    await player.getByRole('button', { name: language, exact: true }).click()
    await expect(player).toHaveAttribute('data-shot', n)
    await expect(player).toHaveAttribute('data-running', 'false')
  }
})

test('a rejected or canceled translation import leaves the original unchanged', async ({ page }) => {
  await page.goto('./?lang=zh')
  await page.getByTestId('pages-file').setInputFiles('public/demo/1.webp')
  await expect(page.getByTestId('clip')).toHaveCount(1)
  await page.getByRole('button', { name: '工程菜单' }).click()
  await page.getByRole('button', { name: '导入译版图片' }).click()
  const files = page.getByTestId('edition-files')
  await files.setInputFiles(['public/demo/1-zh.webp', 'public/demo/2-zh.webp'])
  await expect(page.getByRole('alert')).toContainText('页数过多')
  await files.setInputFiles('public/demo/1-zh.webp')
  await expect(page.getByRole('button', { name: '添加译版' })).toBeEnabled()
  await page.keyboard.press('Escape')
  await expect(page.getByTestId('clip')).toHaveCount(1)
  await expect(page.locator('.readingSwitch')).toHaveCount(0)
  await expect(page.locator('.ky-stage__page')).toHaveAttribute('alt', '1.webp')
})

test.describe('translated pages on a small screen', () => {
  test.use({ hasTouch: true, viewport: { width: 320, height: 568 } })
  test('match a sparse translation, resolve unknown files and undo the whole edition', async ({ page }) => {
    await page.goto('./?lang=en')
    const archive = (name: string, files: string[]) => {
      const img = readFileSync('public/demo/3.webp')
      const zip = zipSync(Object.fromEntries(files.map((filename) => [filename + '.webp', img])), {
        level: 0,
      })
      return { name, mimeType: 'application/zip', buffer: Buffer.from(zip) }
    }
    const originalNames = Array.from({ length: 13 }, (_, i) => 'p' + (i + 1))
    await page.getByTestId('pages-file').setInputFiles(archive('ja.cbz', originalNames))
    const clips = page.getByTestId('clip')
    await expect(clips).toHaveCount(13)
    await page.getByRole('button', { name: 'Project menu' }).tap()
    await page.getByRole('button', { name: 'Import translated pages' }).tap()
    await page.getByTestId('edition-files').setInputFiles(archive('zh.cbz', ['page01', 'unknown', 'page13']))
    const modal = page.getByRole('dialog')
    const submit = modal.getByRole('button', { name: 'Add edition' })
    await expect(modal.getByRole('status')).toContainText('★ 1')
    await expect(submit).toBeDisabled()
    await expect(modal.locator('.editionPairs select')).toHaveCount(12)
    expect(await modal.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
    await modal
      .getByRole('combobox', { name: 'ZH · 3', exact: true })
      .selectOption({ label: '★ 3 · unknown.webp' })
    await expect(submit).toBeEnabled()
    await modal.getByRole('combobox', { name: 'Image language' }).selectOption('en')
    await expect(
      modal.getByRole('combobox', { name: 'EN · 3', exact: true }).locator('option:checked'),
    ).toContainText('unknown.webp')
    await modal.getByRole('combobox', { name: 'Image language' }).selectOption('zh')
    await modal.getByRole('button', { name: 'Next pages' }).tap()
    await expect(modal.locator('.editionPairs select')).toHaveCount(1)
    await expect(modal.getByRole('combobox', { name: 'ZH · 13' }).locator('option:checked')).toHaveText(
      '2 · page13.webp',
    )
    await submit.tap()
    await expect(clips).toHaveCount(26)
    await page.getByRole('button', { name: 'Undo', exact: true }).tap()
    await expect(clips).toHaveCount(13)
    await page.getByRole('button', { name: 'Redo', exact: true }).tap()
    await expect(clips).toHaveCount(26)
    await clips.last().tap()
    await expect(page.locator('.ky-stage__page')).toHaveAttribute('alt', 'page13.webp')
    await page.locator('.ky-stage__page').evaluate((img: HTMLImageElement) => img.decode())
  })
})
