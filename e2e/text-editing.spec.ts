import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { unzipSync, strFromU8 } from 'fflate'
import type { Project } from '../src/core/types'

async function singlePage(page: Page) {
  await page.goto('./?lang=en')
  await page.getByTestId('pages-file').setInputFiles('public/demo/2.webp')
  await expect(page.getByTestId('clip')).toHaveCount(1)
}

async function save(page: Page, key: string): Promise<Project> {
  const pending = page.waitForEvent('download')
  await page.keyboard.press(key)
  const result = await pending
  expect(result.suggestedFilename()).toMatch(/\.kys$/)
  const bytes = await readFile((await result.path())!)
  await expect(page.getByRole('dialog')).toHaveCount(0)
  return JSON.parse(strFromU8(unzipSync(bytes)['project.json']))
}

test('saving within an input captures the pending number and typed text, and Open uses the project picker', async ({
  page,
}) => {
  await singlePage(page)
  const hold = page.getByRole('spinbutton', { name: 'Hold' })
  await hold.fill('6.7')
  await expect(hold).toBeFocused()
  expect((await save(page, 'Control+s')).shots[0].hold).toBe(6.7)

  await page.getByRole('button', { name: 'Translate (B)' }).click()
  await page.locator('.ky-stage').click()
  const field = page.locator('#caption-input')
  await expect(field).toBeFocused()
  await field.fill('待って')
  await field.press('Enter')
  await page.keyboard.insertText('等等！')
  const p = await save(page, 'Meta+s')
  expect(p.captions[0].text).toBe('待って\n等等！')
  await field.focus()
  const chooser = page.waitForEvent('filechooser')
  await page.keyboard.press('Control+o')
  const picker = await chooser
  expect(await picker.element().getAttribute('data-testid')).toBe('project-file')
  await picker.setFiles([])
  await expect(field).toHaveValue('待って\n等等！')
})

test('composition is untouched and finishing an English balloon returns focus to the selected frame', async ({
  page,
}) => {
  await page.goto('./?lang=en')
  await page.locator('.boardTitle .readingSwitch').getByRole('button', { name: 'EN' }).click()
  await page.getByRole('button', { name: 'Translate (B)' }).click()
  const stage = page.locator('.ky-stage')
  await stage.click()
  await expect(page.getByRole('button', { name: 'Horizontal' })).toHaveClass(/chosen/)
  const field = page.locator('#caption-input')
  await expect(field).toBeFocused()
  await field.fill('Hello')
  const untouched = await field.evaluate((el) =>
    ['Enter', 's', 'o'].every((key) =>
      el.dispatchEvent(
        new KeyboardEvent('keydown', {
          key,
          isComposing: true,
          ctrlKey: true,
          bubbles: true,
          cancelable: true,
        }),
      ),
    ),
  )
  expect(untouched).toBe(true)
  await expect(field).toBeFocused()
  await field.press('Meta+Enter')
  await expect(stage).toBeFocused()
  await expect(field).toHaveValue('Hello')
  await page.keyboard.press('b')
  await expect(stage).toHaveAttribute('data-tool', 'translate')
})

test.describe('phone text entry', () => {
  test.use({ hasTouch: true, viewport: { width: 320, height: 568 } })
  test('Done closes the drawer and a keyboard can finish a second translation', async ({ page }) => {
    await singlePage(page)
    const stage = page.locator('.ky-stage')
    const field = page.locator('#caption-input')
    await page.getByRole('button', { name: 'Translate (B)' }).tap()
    await stage.tap()
    await expect(field).toBeFocused()
    await field.fill('你好')
    const done = page.getByRole('button', { name: 'Done', exact: true })
    await expect(done).toBeInViewport({ ratio: 1 })
    await done.tap()
    await expect(page.locator('.props')).toBeHidden()
    await expect(stage).toBeFocused()
    await page.getByRole('button', { name: 'Hide translations' }).tap()
    await expect(stage.locator('.ky-caption__hit')).toHaveCount(0)
    await page.keyboard.press('b')
    await stage.tap()
    await expect(field).toBeFocused()
    await field.fill('再见')
    await field.press('Control+Enter')
    await expect(stage).toBeFocused()
    await expect(page.locator('.props')).toBeHidden()
    await expect(stage.locator('.ky-caption__hit')).toHaveCount(2)
  })
})
