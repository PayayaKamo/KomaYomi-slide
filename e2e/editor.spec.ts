import { expect, test, type FileChooser, type Locator, type Page } from '@playwright/test'

// Exercise the same menus, file choosers and downloads a reader uses. Fixtures
// come from the bundled sample, with no generated project JSON or app imports.
const title = 'Summer Train 07'
const caption = '風が、\n吹いている。'
const button = (page: Page | Locator, name: string) => page.getByRole('button', { name, exact: true })
const saved = (page: Page) => page.getByText('Saved locally', { exact: true })
const shotName = (page: Page) => page.getByRole('textbox', { name: 'Shot name' })
const spin = (page: Page, name: string) => page.getByRole('spinbutton', { name, exact: true })
const layer = (page: Page) => page.getByRole('button', { name: /^風が、/ })

type SelectedFiles = Parameters<FileChooser['setFiles']>[0]

async function choose(page: Page, trigger: Locator, files: SelectedFiles) {
  const pending = page.waitForEvent('filechooser')
  await trigger.click()
  await (await pending).setFiles(files)
}

async function rename(page: Page, name: string) {
  await button(page, 'Project menu').click()
  await button(page, 'Rename').click()
  const dialog = page.getByRole('dialog', { name: 'Rename' })
  await dialog.getByRole('textbox').fill(name)
  await button(dialog, 'Save').click()
  await expect(button(page, 'Project menu')).toHaveText(name)
}

async function startProject(page: Page) {
  await page.goto('./')
  await button(page, 'Project menu').click()
  await button(page, 'New project').click()
  await expect(page.getByTestId('clip')).toHaveCount(0)
  await expect(page.getByTestId('present')).toBeDisabled()
  const main = page.getByRole('main')
  await choose(page, button(main, 'Import pages'), ['public/demo/2.webp', 'public/demo/1.webp'])
  await expect(page.getByTestId('clip')).toHaveCount(2)
  await expect(main.getByRole('img', { name: '1.webp' })).toBeVisible()
  await rename(page, title)
}

async function numberInput(page: Page, name: string, value: string) {
  const input = spin(page, name)
  await input.fill(value)
  await input.press('Enter')
  await expect(input).toHaveValue(value)
}

async function addText(page: Page, pin = false) {
  await button(page, 'Add text').first().click()
  const text = page.getByRole('textbox', { name: 'Text', exact: true })
  await expect(text).toBeFocused()
  await text.fill(caption)
  await button(page, 'Horizontal').click()
  await button(page, 'Vertical').click()
  if (pin) await page.getByRole('checkbox', { name: 'Pin to screen' }).check()
  await page.getByRole('combobox', { name: 'Entrance' }).selectOption('type')
  await numberInput(page, 'Size', '42')
  await numberInput(page, 'Delay', '0.3')
  await numberInput(page, 'Duration', '0.9')
  await button(page, 'Back').click()
  await expect(layer(page)).toBeVisible()
}

async function download(page: Page, format: 'kys' | 'mnproj', filename = title) {
  await button(page, 'Export').click()
  const dialog = page.getByRole('dialog')
  if (format === 'mnproj') {
    await dialog.getByRole('button', { name: /KomaYomi Reader/ }).click()
    await dialog.getByRole('combobox', { name: 'Image language' }).selectOption('zh')
  }
  const pending = page.waitForEvent('download')
  if (format === 'mnproj') await button(dialog, 'Export .mnproj').click()
  else await dialog.getByRole('button', { name: /Slide project/ }).click()
  const result = await pending
  expect(result.suggestedFilename()).toBe(filename + '.' + format)
  const path = test.info().outputPath(result.suggestedFilename())
  await result.saveAs(path)
  await expect(dialog).toHaveCount(0)
  return path
}

async function openReplacingDraft(page: Page, file: SelectedFiles) {
  await button(page, 'Project menu').click()
  await choose(page, page.getByRole('button', { name: /^Open project/ }), file)
  await button(page.getByRole('dialog', { name: 'Confirm' }), 'Continue').click()
}

test('draw and sequence shots, animate vertical text, change language and reopen the saved .kys', async ({
  page,
}) => {
  await startProject(page)
  const clips = page.getByTestId('clip')
  await page.getByRole('combobox', { name: 'Aspect ratio' }).selectOption('4:3')
  await button(page, 'Draw a shot (F)').click()
  const img = page.getByRole('main').getByRole('img', { name: '1.webp' })
  const bounds = (await img.boundingBox())!
  await page.mouse.move(bounds.x + bounds.width * 0.12, bounds.y + bounds.height * 0.2)
  await page.mouse.down()
  await page.mouse.move(bounds.x + bounds.width * 0.5, bounds.y + bounds.height * 0.55, { steps: 8 })
  await page.mouse.up()
  await expect(clips).toHaveCount(3)
  await expect(clips.nth(1)).toHaveAttribute('aria-pressed', 'true')
  await shotName(page).fill('Station')
  await numberInput(page, 'X', '200')
  await numberInput(page, 'Y', '180')
  await numberInput(page, 'W', '640')
  await expect(spin(page, 'H')).toHaveValue('480')
  await numberInput(page, 'Transition', '1.6')
  await numberInput(page, 'Hold', '3.4')
  await page.getByRole('combobox', { name: 'Easing' }).selectOption('out')
  const curve = page.getByRole('slider', { name: /Path curve/ })
  await curve.fill('36')
  await expect(curve).toHaveValue('36')
  await expect(clips.nth(1)).toContainText('5.0s')
  await button(page, 'Earlier').click()
  await expect(clips.first()).toHaveAttribute('title', 'Station')
  await button(page, 'Undo').click()
  await expect(clips.nth(1)).toHaveAttribute('title', 'Station')
  await button(page, 'Redo').click()
  await expect(clips.first()).toHaveAttribute('title', 'Station')
  await button(page, 'Later').click()
  await addText(page, true)

  const language = page.getByRole('combobox', { name: 'Language', exact: true })
  await language.selectOption('zh')
  await expect(button(page, '工程菜单')).toHaveText(title)
  await expect(page.getByRole('group', { name: '漫画编辑画布' })).toBeVisible()
  await language.selectOption('ja')
  await expect(button(page, 'プロジェクトメニュー')).toHaveText(title)
  await expect(page.getByText('保存済み', { exact: true })).toBeVisible()
  await page.reload()
  await expect(language).toHaveValue('ja')
  await expect(clips).toHaveCount(3)
  await language.selectOption('en')
  const file = await download(page, 'kys')
  await rename(page, 'Temporary replacement')
  await expect(saved(page)).toBeVisible()
  await openReplacingDraft(page, file)
  await expect(button(page, 'Project menu')).toHaveText(title)
  await expect(saved(page)).toBeVisible()
  await page.reload()
  await expect(clips).toHaveCount(3)
  await clips.nth(1).click()
  await expect(shotName(page)).toHaveValue('Station')
  await expect(spin(page, 'W')).toHaveValue('640')
  await expect(spin(page, 'H')).toHaveValue('480')
  await expect(spin(page, 'Transition')).toHaveValue('1.6')
  await expect(spin(page, 'Hold')).toHaveValue('3.4')
  await expect(page.getByRole('combobox', { name: 'Easing' })).toHaveValue('out')
  await expect(curve).toHaveValue('36')
  await layer(page).click()
  await expect(page.getByRole('textbox', { name: 'Text', exact: true })).toHaveValue(caption)
  await expect(button(page, 'Vertical')).toHaveClass(/\bchosen\b/)
  await expect(page.getByRole('checkbox', { name: 'Pin to screen' })).toBeChecked()
  await expect(page.getByRole('combobox', { name: 'Entrance' })).toHaveValue('type')
  await expect(spin(page, 'Size')).toHaveValue('42')
  await expect(spin(page, 'Delay')).toHaveValue('0.3')
  await expect(spin(page, 'Duration')).toHaveValue('0.9')
})

test('export a reader edition and choose whether its translation notes become text layers', async ({
  page,
}) => {
  await startProject(page)
  await addText(page)
  const file = await download(page, 'mnproj')
  for (const withNotes of [false, true]) {
    await openReplacingDraft(page, file)
    const dialog = page.getByRole('dialog', { name: 'KomaYomi Reader' })
    await expect(dialog.getByRole('combobox', { name: 'Image language' })).toHaveValue('zh')
    const notes = dialog.getByRole('checkbox', { name: 'Include translation notes as text layers' })
    await expect(notes).not.toBeChecked()
    if (withNotes) await notes.check()
    await button(dialog, 'Open project').click()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(page.getByTestId('clip')).toHaveCount(2)
    await expect(page.getByRole('main').getByRole('img', { name: '0001.webp' })).toBeVisible()
    await expect(layer(page)).toHaveCount(withNotes ? 1 : 0)
  }
  await layer(page).click()
  await expect(page.getByRole('textbox', { name: 'Text', exact: true })).toHaveValue(caption)
})

test('canceled replacement and a broken archive both leave the local draft usable', async ({ page }) => {
  await startProject(page)
  await addText(page)
  await expect(saved(page)).toBeVisible()
  await button(page, 'Project menu').click()
  await button(page, 'New project').click()
  await button(page.getByRole('dialog', { name: 'Confirm' }), 'Cancel').click()
  await expect(button(page, 'Project menu')).toHaveText(title)
  await openReplacingDraft(page, {
    name: 'truncated.kys',
    mimeType: 'application/octet-stream',
    buffer: Buffer.from('PK'),
  })
  await expect(page.getByRole('alert')).toContainText('ZIP')
  await page.keyboard.press('Escape')
  await expect(layer(page)).toBeVisible()
  await page.reload()
  await expect(button(page, 'Project menu')).toHaveText(title)
  await expect(layer(page)).toBeVisible()
  await button(page, 'Duplicate').click()
  await expect(page.getByTestId('clip')).toHaveCount(3)
  await expect(layer(page)).toBeVisible()
  await button(page, 'Delete').click()
  await expect(page.getByTestId('clip')).toHaveCount(2)
  await page.getByTestId('clip').first().click()
  await expect(layer(page)).toBeVisible()
})

test('the shared player reads a separate local file and replaces a draft only on approved edit', async ({
  page,
}) => {
  await startProject(page)
  await addText(page)
  const file = await download(page, 'kys')
  await rename(page, 'Keep this draft')
  await expect(saved(page)).toBeVisible()
  const editorURL = page.url()
  await button(page, 'Export').click()
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /Share player link/ })
    .click()
  const link = await page.getByRole('dialog').getByRole('textbox').inputValue()
  expect(new URL(link).origin).toBe(new URL(editorURL).origin)
  expect(new URL(link).searchParams.get('view')).toBe('player')
  expect(link).not.toContain('kys')

  for (const edit of [false, true]) {
    await page.goto(link)
    await expect(page.getByRole('heading', { name: 'Web player' })).toBeVisible()
    await choose(page, button(page, 'Open project'), file)
    const player = page.getByRole('dialog', { name: title })
    await expect(player).toHaveAttribute('data-running', 'true')
    await page.keyboard.press('k')
    await expect(player).toHaveAttribute('data-running', 'false')
    page.once('dialog', async (prompt) => {
      expect(prompt.type()).toBe('confirm')
      if (edit) await prompt.accept()
      else await prompt.dismiss()
    })
    await button(player, 'Edit').click()
    if (!edit) {
      await expect(player).toBeVisible()
      await page.goto(editorURL)
      await expect(button(page, 'Project menu')).toHaveText('Keep this draft')
    }
  }
  await expect(page.getByTestId('player')).toHaveCount(0)
  await expect(page).not.toHaveURL(/view=player/)
  await expect(button(page, 'Project menu')).toHaveText(title)
  await expect(saved(page)).toBeVisible()
  await page.reload()
  await expect(button(page, 'Project menu')).toHaveText(title)
  await expect(layer(page)).toBeVisible()
})

test('an older tab cannot overwrite the newer draft but can still export its own edits', async ({
  page,
  context,
}) => {
  await startProject(page)
  await expect(saved(page)).toBeVisible()
  const stale = await context.newPage()
  await stale.goto('./')
  await expect(button(stale, 'Project menu')).toHaveText(title)
  await expect(saved(stale)).toBeVisible()
  await page.bringToFront()
  await rename(page, 'Newer draft')
  await expect(saved(page)).toBeVisible()
  await stale.bringToFront()
  await rename(stale, 'My copy')
  await expect(stale.getByRole('banner')).toContainText('Save failed')
  await button(stale, 'Save failed').click()
  await expect(stale.getByRole('alert')).toContainText('Another tab updated')
  await expect(stale.getByRole('alert')).toContainText('.kys')
  await stale.keyboard.press('Escape')
  const copy = await download(stale, 'kys', 'My copy')
  await stale.reload()
  await expect(button(stale, 'Project menu')).toHaveText('Newer draft')
  await expect(stale.getByTestId('clip')).toHaveCount(2)
  await stale.goto('./?view=player')
  await choose(stale, button(stale, 'Open project'), copy)
  await expect(stale.getByRole('dialog', { name: 'My copy' })).toHaveAttribute('data-running', 'true')
})
