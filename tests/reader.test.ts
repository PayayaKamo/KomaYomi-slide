import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { formatFileError, packProject, revokePages } from '../src/core/files'
import { exportReader, importReader, inspectProject } from '../src/core/reader'
import { appendReaderShots } from '../src/core/readerLayout'
import type { Project } from '../src/core/types'

const png = Uint8Array.from(
  atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='),
  (c) => c.charCodeAt(0),
)
const json = (data: unknown) => strToU8(JSON.stringify(data))
const edition = (pageIndex: number, lang = 'ja', chapter = '1', volume = 'V') => ({
  pageIndex,
  volume,
  chapter,
  lang,
  name: lang + '-' + volume + '-' + chapter + '-' + pageIndex + '.png',
  asset: 'assets/a.png',
  size: png.length,
})
const manifest = (images: unknown[] = [edition(0)]) => ({
  schemaVersion: 2,
  name: '読書',
  storageMode: 'packaged',
  inventory: { volumes: [], images },
})
const archive = (index: unknown, extra: Record<string, unknown> = {}) =>
  new Blob([
    zipSync({
      'manifest.json': json(index),
      'assets/a.png': png,
      ...Object.fromEntries(Object.entries(extra).map(([path, data]) => [path, json(data)])),
    }),
  ])
const empty = (): Project => ({ version: 1, ratio: '16:9', name: 'A', pages: [], shots: [], captions: [] })
const right = { id: 'right', rect: { x: 0.5, y: 0.1, w: 0.5, h: 0.5 } }
const left = { id: 'left', rect: { x: 0, y: 0.1, w: 0.5, h: 0.5 } }
const bottom = { id: 'bottom', rect: { x: 0, y: 0.6, w: 0.5, h: 0.4 } }

beforeEach(() => {
  vi.stubGlobal(
    'Image',
    class {
      onload!: () => void
      naturalWidth = 1
      naturalHeight = 1
      set src(_: string) {
        queueMicrotask(() => this.onload())
      }
    },
  )
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('KomaYomi reader import', () => {
  it('detects file structure and rejects references, unrelated files, future versions and duplicates', async () => {
    await expect(inspectProject(await packProject(empty()))).resolves.toEqual({ kind: 'slide' })
    const reference = archive({ ...manifest(), storageMode: 'reference' })
    const error = await inspectProject(reference).catch((e) => e)
    expect(formatFileError(error, 'ja')).toContain('参照形式')
    expect(formatFileError(error, 'zh')).toContain('引用型')
    await expect(inspectProject(archive({}))).rejects.toMatchObject({ code: 'readerFormat' })
    await expect(inspectProject(archive({ ...manifest(), schemaVersion: 3 }))).rejects.toMatchObject({
      code: 'readerVersion',
    })
    await expect(inspectProject(archive(manifest([edition(0), edition(0)])))).rejects.toMatchObject({
      code: 'readerFormat',
    })
    await expect(
      inspectProject(archive(manifest(), { 'config/library.json': { schemaVersion: 2 } })),
    ).rejects.toMatchObject({ code: 'readerVersion' })
  })

  it('selects visible editions, observes order and exclusions, and never borrows images from another language', async () => {
    const file = archive(
      manifest([
        edition(0, 'ja', '1', 'W/10'),
        edition(0, 'ja', '1', 'W/2'),
        edition(0, 'ja', '2'),
        edition(1, 'ja'),
        edition(2, 'ja'),
        edition(3, 'ja'),
        edition(0, 'ja'),
        edition(0, 'fr'),
        edition(1, 'zh'),
        edition(10, 'en', '2'),
      ]),
      {
        'config/library.json': {
          data: {
            langOrder: ['en', 'fr', 'zh'],
            volumes: {
              V: {
                chapters: {
                  1: { order: [2, 0, 2], excluded: [1] },
                  2: { hidden: true },
                },
              },
            },
          },
        },
      },
    )
    expect(await inspectProject(file)).toEqual({ kind: 'reader', languages: ['fr', 'ja'] })
    await expect(importReader(file, 'zh', false)).rejects.toMatchObject({ code: 'readerLanguage' })
    const project = await importReader(file, 'ja', false)
    expect(project.pages.map((p) => p.name)).toEqual([
      'ja-V-1-2.png',
      'ja-V-1-0.png',
      'ja-V-1-3.png',
      'ja-W/2-1-0.png',
      'ja-W/10-1-0.png',
    ])
    expect(project.shots).toHaveLength(5)
    expect(project.shots[0].width).toBeCloseTo(16 / 9)
    expect(project.shots[0].x).toBeCloseTo((1 - 16 / 9) / 2)
    revokePages(project.pages)
  })

  it('supports the original top-level inventory, asset basenames and zero-padded page paths', async () => {
    const file = archive(
      {
        storageMode: 'packaged',
        images: [{ volume: 'V', chapter: '1', asset: 'a.png', file: 'raw/V/1/旧.png' }],
      },
      { 'pages/V/1/0000.json': { panels: [left, right] } },
    )
    const project = await importReader(file, 'ja', false)
    expect(project.pages[0].name).toBe('旧.png')
    expect(project.shots).toHaveLength(2)
    expect(project.shots[0].x).toBeGreaterThan(project.shots[1].x)
    revokePages(project.pages)
  })

  it('rejects unsupported pages, invalid keys and missing assets without leaking URLs', async () => {
    const revoke = vi.spyOn(URL, 'revokeObjectURL')
    const file = archive(manifest([edition(0), { ...edition(1), asset: '../bad' }]))
    await expect(importReader(file, 'ja', false)).rejects.toMatchObject({ code: 'readerAsset' })
    expect(revoke).toHaveBeenCalledOnce()
    for (const [doc, code] of [
      [{ schemaVersion: 5 }, 'readerVersion'],
      [{ pageIndex: 2 }, 'readerFormat'],
    ] as const) {
      const invalid = archive(manifest(), { 'pages/V/1/0.json': doc })
      await expect(importReader(invalid, 'ja', false)).rejects.toMatchObject({ code })
    }
  })

  it('imports translation notes only on request and retains anchors, panel bindings and custom translation categories', async () => {
    const file = archive(manifest(), {
      'config/library.json': { noteTypes: [{ id: 'custom', name: '翻译' }] },
      'pages/V/1/0.json': {
        schemaVersion: 4,
        panels: [left, right],
        notes: [
          {
            scope: 'panel',
            panelId: 'left',
            type: 'lang:zh',
            text: '你好',
            anchor: { x: 0.25, y: 0.5, lang: 'ja' },
          },
          { scope: 'page', type: 'custom', text: 'Hello!' },
          { scope: 'page', tags: ['#翻訳'], text: 'こんにちは' },
          { scope: 'page', type: 'rant', text: 'Private note' },
          { scope: 'panel', panelId: 'missing', type: 'translation', text: 'Orphan' },
        ],
      },
    })
    const plain = await importReader(file, 'ja', false)
    const project = await importReader(file, 'ja', true)
    expect(plain.captions).toHaveLength(0)
    expect(project.captions.map((c) => c.text)).toEqual(['你好', 'Hello!', 'こんにちは'])
    expect(project.captions[0]).toMatchObject({
      x: 0.25,
      y: 0.5,
      shotId: project.shots[1].id,
      vertical: true,
    })
    expect(project.captions[1]).toMatchObject({ shotId: null, vertical: false })
    revokePages([...plain.pages, ...project.pages])
  })
})

describe('reader panel geometry', () => {
  const apply = (doc: Record<string, unknown>) => {
    const p = empty()
    const page = { id: 'page', name: 'A', width: 1600, height: 900, src: '' }
    p.pages.push(page)
    appendReaderShots(p, page, doc, 'ja', 'rtl', new Set(), false)
    return p.shots
  }

  it('respects vertical order, then explicit numbers and group membership', () => {
    const panels = [right, left, bottom]
    expect(apply({ panels, readingDirection: 'vertical-lr' }).map((s) => s.x)).toEqual([0, 0, 800])
    const numbered = [{ ...right, number: 2 }, left, { ...bottom, number: 1 }]
    expect(apply({ panels: numbered }).map((s) => s.x)).toEqual([0, 800, 0])
    const grouped = apply({ panels, groups: [{ panelIds: ['bottom', 'right'] }] })
    expect(grouped[0].y).toBeGreaterThan(grouped[1].y)
    expect(grouped.map((s) => s.x)).toEqual([0, 800, 0])
  })

  it('stacks edition and panel offsets, preserving unmodified full-page fallback', () => {
    const offsets = { ja: { x: 0.1, y: 0, scale: 2 } }
    const panelOffsets = { left: { ja: { x: 0.15, y: 0, scale: 2 } } }
    const [shot] = apply({ panels: [left], offsets, panelOffsets })
    expect(shot.width).toBeCloseTo(200)
    expect(shot.x).toBeCloseTo(500)
    expect(apply({ panels: [], offsets })[0]).toMatchObject({ x: 0, y: 0, width: 1600 })
  })
})

describe('packaged reader export', () => {
  it('retains originals, crops panels, and keeps notes attached after a reader round trip', async () => {
    const project = await importReader(archive(manifest()), 'ja', false)
    const page = project.pages[0]
    const base = project.shots[0]
    project.ratio = '1:1'
    project.shots = [
      { ...base, x: -0.2, y: 0.7, width: 0.6 },
      { ...base, id: 'outside', x: 3, y: 0, width: 0.4 },
      { ...base, id: 'second', x: 0.2, y: 0.3, width: 0.5 },
    ]
    project.captions = [base.id, 'outside', 'second', null].map((shotId, i) => ({
      id: String(i),
      text: '翻訳' + i,
      pageId: page.id,
      shotId,
      vertical: true,
      bold: false,
      font: 'serif',
      size: 14,
      x: 0.4,
      y: 0.7,
      color: '#000000',
      background: '#ffffff',
      effect: 'fade',
      duration: 0.5,
      delay: 0,
    }))
    const blob = await exportReader(project, 'ja')
    const data = unzipSync(new Uint8Array(await blob.arrayBuffer()))
    const index = JSON.parse(strFromU8(data['manifest.json']))
    expect(index).toMatchObject({ schemaVersion: 2, storageMode: 'packaged', notes: { noteCount: 4 } })
    const [image] = index.inventory.images
    expect(data[image.asset]).toEqual(png)
    const doc = JSON.parse(strFromU8(data['pages/' + image.volume + '/' + image.chapter + '/0.json']))
    expect(doc.schemaVersion).toBe(4)
    expect(doc.panels).toHaveLength(2)
    expect(doc.panels[0].rect.w).toBeCloseTo(0.4)
    expect(doc.panels[0].rect.h).toBeCloseTo(0.3)
    expect(doc.notes[0]).toMatchObject({
      scope: 'panel',
      panelId: doc.panels[0].id,
      anchor: { x: 0.4, y: 0.7 },
    })
    expect(doc.notes[1].scope).toBe('page')
    expect(await inspectProject(blob)).toEqual({ kind: 'reader', languages: ['ja'] })
    const roundTrip = await importReader(blob, 'ja', true)
    expect(roundTrip.captions.map((c) => c.text)).toEqual(project.captions.map((c) => c.text))
    expect(roundTrip.captions[2].shotId).toBe(roundTrip.shots[1].id)
    await expect(exportReader(project, '../ja')).rejects.toMatchObject({ code: 'readerLanguage' })
    await expect(exportReader(empty(), 'ja')).rejects.toMatchObject({ code: 'readerEmpty' })
    revokePages([...project.pages, ...roundTrip.pages])
  })
})
