import { expect, test } from '@playwright/test'
import type { Project } from '../src/core/types'

test('real pages survive reload, .kys transfer and a KomaYomi reader round trip', async ({ page }) => {
  const entries = {
    files: './src/core/files.ts',
    reader: './src/core/reader.ts',
    render: './src/core/render.ts',
  }
  const translation = '「うれしい！」\nきょうは12月…'
  await page.goto('./package.json')
  const source = await page.evaluate(
    async ({ entries, translation }) => {
      const { readPages, saveDraft, revokePages } = (await import(
        entries.files
      )) as typeof import('../src/core/files')
      const files = await Promise.all(
        [3, 1, 2].map(async (id) => {
          const blob = await (await fetch('./demo/' + id + '.webp')).blob()
          return new File([blob], (id === 3 ? 10 : id) + '.webp', { type: blob.type })
        }),
      )
      const pages = await readPages(files)
      const p: Project = {
        version: 1,
        name: '試作',
        ratio: '16:9',
        pages,
        shots: pages.map((image, index) => ({
          id: 'shot' + index,
          pageId: image.id,
          name: 'Shot ' + index,
          x: 0,
          y: 0,
          width: image.width / 2,
          hold: 1,
          move: 0.5,
          easing: 'smooth',
          transition: 'move',
        })),
        captions: [
          {
            id: 't',
            x: 150,
            y: 120,
            text: translation,
            vertical: true,
            fixed: true,
            size: 24,
            color: '#262626',
            background: '#ffffff',
            bold: false,
            font: 'serif',
            effect: 'type',
            delay: 0,
            duration: 0.3,
            pageId: pages[0].id,
            shotId: 'shot0',
          },
        ],
      }
      await saveDraft(p)
      revokePages(pages)
      return { names: pages.map((image) => image.name), bytes: files.map((file) => file.size).sort() }
    },
    { entries, translation },
  )
  expect(source.names).toEqual(['1.webp', '2.webp', '10.webp'])
  await page.reload()
  const result = await page.evaluate(async (entries) => {
    const files = (await import(entries.files)) as typeof import('../src/core/files')
    const reader = (await import(entries.reader)) as typeof import('../src/core/reader')
    const { loadImages, renderFrame } = (await import(entries.render)) as typeof import('../src/core/render')
    const saved = await files.loadDraft()
    if (!saved) throw new Error('Draft missing after reload')
    const slide = await files.packProject(saved)
    files.revokePages(saved.pages)
    const imported = await files.unpackProject(slide)
    const readerFile = await reader.exportReader(imported, 'ja')
    files.revokePages(imported.pages)
    const restored = await reader.importReader(readerFile, 'ja', true)
    const images = await loadImages(restored)
    const canvas = document.createElement('canvas')
    canvas.width = 640
    canvas.height = 360
    const ctx = canvas.getContext('2d')!
    renderFrame(ctx, restored, images, 0.9)
    const drawn = ctx.getImageData(320, 180, 1, 1).data[3]
    const bytes = await Promise.all(
      restored.pages.map(async (image) => (await files.originalImage(image)).blob.size),
    )
    files.revokePages(restored.pages)
    return {
      slide: await reader.inspectProject(slide),
      reader: await reader.inspectProject(readerFile),
      vertical: imported.captions[0].vertical,
      fixed: imported.captions[0].fixed,
      text: restored.captions.map((c) => c.text),
      shots: restored.shots.length,
      pages: images.size,
      bytes: bytes.sort(),
      drawn,
    }
  }, entries)
  expect(result).toEqual({
    slide: { kind: 'slide' },
    reader: { kind: 'reader', languages: ['ja'] },
    vertical: true,
    fixed: true,
    text: [translation],
    pages: 3,
    shots: 3,
    bytes: source.bytes,
    drawn: 255,
  })
})
