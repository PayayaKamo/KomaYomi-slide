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
  await target.selectOption({ index: 2 })
  await expect(page.getByRole('combobox', { name: 'ZH · 2' })).toHaveValue('')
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
