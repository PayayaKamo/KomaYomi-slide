import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { packProject, revokePages, unpackProject } from '../src/core/files'
import { exportReader, importReader, readerLanguages } from '../src/core/reader'
import { makeCaption } from '../src/core/model'

const png = Uint8Array.from(
  atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='),
  (c) => c.charCodeAt(0),
)
const json = (value: unknown) => strToU8(JSON.stringify(value))

function archive(languages: string[][]) {
  const entries: Record<string, Uint8Array> = {}
  const images = languages.flatMap((langs, pageIndex) =>
    langs.map((lang) => {
      const name = lang + '-' + pageIndex + '.png'
      const asset = 'assets/' + name
      entries[asset] = png
      return { volume: 'A', chapter: '1', pageIndex, lang, name, asset }
    }),
  )
  entries['manifest.json'] = json({ schemaVersion: 2, storageMode: 'packaged', inventory: { images } })
  entries['config/library.json'] = json({ langOrder: ['zh-HK', 'zh-CN', 'jp', 'en_US'] })
  entries['pages/A/1/0.json'] = json({
    panels: [
      { id: 'a', rect: { x: 0, y: 0, w: 0.5, h: 0.2 } },
      { id: 'b', rect: { x: 0, y: 0.5, w: 0.5, h: 0.2 } },
    ],
    offsets: { 'zh-HK': { x: 0.1 } },
    panelOffsets: { a: { 'zh-HK': { x: 0.2 } } },
    notes: [{ type: 'lang:zh', text: 'Optional translation' }],
  })
  return new Blob([zipSync(entries)])
}

const fixture = () => archive([['zh-CN', 'jp', 'zh-HK', 'en_US'], ['jp'], ['zh-CN', 'en_US']])
const decoded = vi.fn()

beforeEach(() => {
  decoded.mockClear()
  vi.stubGlobal(
    'Image',
    class {
      onload!: () => void
      naturalWidth = 1600
      naturalHeight = 900
      set src(url: string) {
        decoded(url)
        queueMicrotask(() => this.onload())
      }
    },
  )
})
afterEach(() => vi.unstubAllGlobals())

describe('reader image editions', () => {
  it('orders the preferred raw language codes and leaves other languages available in single-edition mode', async () => {
    expect(readerLanguages(['fr', 'EN-us', 'zh-HK', 'JP', 'zh-CN', 'ja'])).toEqual(['JP', 'zh-HK', 'EN-us'])
    const file = archive([['fr']])
    await expect(importReader(file, '*', false)).rejects.toMatchObject({ code: 'readerLanguage' })
    const single = await importReader(file, 'fr', true)
    expect(single.pages[0].edition).toBeUndefined()
    expect(single.shots[0].panelId).toBeUndefined()
    expect(single.captions).toHaveLength(1)
    revokePages(single.pages)
  })

  it('uses the selected scan and offsets for each panel and only decodes a fallback once', async () => {
    const p = await importReader(fixture(), '*', true)
    expect(decoded).toHaveBeenCalledTimes(6)
    expect(p.captions).toHaveLength(0)
    expect(new Set(p.pages.map((page) => page.id)).size).toBe(9)
    expect(p.pages.map((page) => page.name)).toEqual([
      'jp-0.png',
      'jp-1.png',
      'zh-CN-2.png',
      'zh-HK-0.png',
      'jp-1.png',
      'zh-CN-2.png',
      'en_US-0.png',
      'jp-1.png',
      'en_US-2.png',
    ])
    expect(p.pages[4].src).toBe(p.pages[1].src)
    expect(p.pages[4]).toMatchObject({ edition: 'zh', group: p.pages[1].group })
    expect(p.shots[0].x).toBeCloseTo(0)
    expect(p.shots[4].x).toBeCloseTo(240)
    expect(p.shots[5].x).toBeCloseTo(80)
    for (const reading of ['ja', 'zh', 'en']) {
      const shots = p.shots.filter((s) => s.reading === reading)
      expect(shots.map((s) => s.transition)).toEqual(['cut', 'move', 'fade', 'fade'])
      expect(shots.map((s) => s.panelId)).toEqual(p.shots.slice(0, 4).map((s) => s.panelId))
      expect(new Set(shots.map((s) => s.panelId)).size).toBe(4)
    }
    const restored = await unpackProject(await packProject(p))
    expect(restored.shots).toEqual(p.shots)
    expect(restored.pages.map(({ edition, group }) => [edition, group])).toEqual(
      p.pages.map(({ edition, group }) => [edition, group]),
    )
    revokePages([...p.pages, ...restored.pages])
  })

  it('exports only the requested image edition with its own panels and notes', async () => {
    const p = await importReader(fixture(), '*', false)
    p.captions = [0, 3, 6].map((i) => makeCaption(p.pages[i], null, 'Note ' + i, 10, 10, 20))
    await expect(exportReader(p, 'fr')).rejects.toMatchObject({ code: 'readerLanguage' })
    const file = await exportReader(p, 'zh')
    const data = unzipSync(new Uint8Array(await file.arrayBuffer()))
    const manifest = JSON.parse(strFromU8(data['manifest.json']))
    expect(manifest.notes.noteCount).toBe(1)
    expect(manifest.inventory.images).toHaveLength(3)
    const single = await importReader(file, 'zh', true)
    expect(single.captions.map((c) => c.text)).toEqual(['Note 3'])
    expect(single.shots).toHaveLength(4)
    expect(single.shots[0].x).toBeCloseTo(p.shots[4].x)
    expect(p.pages).toHaveLength(9)
    revokePages([...p.pages, ...single.pages])
  })
})
