import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { IDBFactory, IDBObjectStore } from 'fake-indexeddb'
import { strToU8, unzipSync, zipSync } from 'fflate'
import { maxFile, openArchive, readArchive } from '../src/core/archive'
import { readDraft } from '../src/core/draft'
import {
  downloadBlob,
  formatFileError,
  loadDraft,
  originalImage,
  packProject,
  readPages,
  revokePages,
  saveDraft,
  unpackProject,
} from '../src/core/files'
import { parseManifest } from '../src/core/manifest'
import type { Page, Project } from '../src/core/types'

const png = Uint8Array.from(
  atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='),
  (c) => c.charCodeAt(0),
)
const pageFile = (name = '1.png') => new File([png], name, { type: 'image/png' })
const pageTemplate = { id: 'p', name: '風と夏.png', src: 'images/0001.png', width: 1, height: 1 }

function template(page: Page = pageTemplate): Project {
  return {
    version: 1,
    ratio: '16:9',
    name: '風と夏　第一話',
    pages: [page],
    shots: [
      {
        id: 's',
        name: '遠景',
        pageId: page.id,
        x: -0.35,
        y: 0,
        width: 1.7778,
        move: 1.2,
        hold: 2,
        transition: 'move',
        easing: 'smooth',
      },
    ],
    captions: [
      {
        id: 'c',
        pageId: page.id,
        shotId: 's',
        text: '夏だ！\n你好☀️',
        vertical: true,
        size: 28,
        x: 8,
        y: 9,
        font: 'serif',
        bold: true,
        color: '#112233',
        background: 'transparent',
        effect: 'type',
        delay: 0.25,
        duration: 1.5,
      },
    ],
  }
}

function zip(data: Record<string, Uint8Array>, level: 0 | 6 = 6) {
  return new Blob([zipSync(data, { level })])
}

function projectFile(project: Project = template()) {
  return zip({ 'project.json': strToU8(JSON.stringify(project)), 'images/0001.png': png })
}

beforeEach(() => {
  // The Node runner has Blob and object URLs but no browser image decoder.
  vi.stubGlobal(
    'Image',
    class {
      onload!: () => void
      naturalWidth = 1
      naturalHeight = 1
      set src(url: string) {
        expect(url.startsWith('blob:')).toBe(true)
        queueMicrotask(() => this.onload())
      }
    },
  )
  vi.stubGlobal('indexedDB', new IDBFactory())
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('comic import and ZIP integrity', () => {
  it('checks cumulative image bytes before decoding any part of an appended batch', async () => {
    const [page] = await readPages([pageFile()])
    const { blob } = await originalImage(page)
    // Model ten nearly 50 MiB pages without allocating 500 MiB in the test.
    const used = Array.from({ length: 10 }, (_, i) => ({ ...page, id: String(i) }))
    const size = vi.spyOn(blob, 'size', 'get').mockReturnValue(maxFile - 7)
    const file = pageFile()
    const read = vi.spyOn(file, 'arrayBuffer')
    const book = new File([zip({ 'a.png': png })], '2.cbz')
    await expect(readPages([file, book], used)).rejects.toMatchObject({ code: 'images' })
    expect(read).not.toHaveBeenCalled()
    const added = await readPages([file], used)
    expect(added).toHaveLength(1)
    size.mockRestore()
    revokePages([page, ...added])
  })

  it('counts individual CBZ pages against the existing project and rolls back only new URLs', async () => {
    const [page] = await readPages([pageFile()])
    const used = Array.from({ length: 499 }, (_, i) => ({ ...page, id: String(i) }))
    const book = new File([zip({ '1.png': png, '2.png': png })], 'pages.cbz')
    const revoke = vi.spyOn(URL, 'revokeObjectURL')
    await expect(readPages([book], used)).rejects.toMatchObject({ code: 'pages' })
    expect(revoke).not.toHaveBeenCalled()
    await expect(readPages([pageFile(), new File(['invalid'], '2.png')], [page])).rejects.toMatchObject({
      code: 'format',
    })
    expect(revoke).toHaveBeenCalledOnce()
    expect(revoke).not.toHaveBeenCalledWith(page.src)
    expect((await readArchive(await packProject(template(page))))['images/0001.png']).toEqual(png)
    revokePages([page])
  })

  it('sorts mixed files and archive paths numerically, ignoring hidden thumbnails', async () => {
    const book = zip({
      '第1章/10.PNG': png,
      '第1章/2.png': png,
      '__MACOSX/thumb.png': png,
      '第1章/._thumb.png': png,
      'ComicInfo.xml': strToU8('<meta/>'),
    })
    const pages = await readPages([pageFile('12.png'), new File([book], '2.cbz'), pageFile('1.png')])
    expect(pages.map((p) => p.name)).toEqual(['1.png', '2.png', '10.PNG', '12.png'])
    expect(new Set(pages.map((p) => p.id)).size).toBe(4)
    revokePages(pages)
  })

  it('reads a deflated stream spanning multiple chunks', async () => {
    const noise = crypto.getRandomValues(new Uint8Array(32768))
    const result = await readArchive(zip({ 'a/b': noise }))
    expect(Object.getPrototypeOf(result)).toBeNull()
    expect(result['a/b']).toEqual(noise)
  })

  it('catches truncated, oversized, unsafe, and corrupt files before using their data', async () => {
    await expect(openArchive(new Blob())).rejects.toMatchObject({ code: 'archive' })
    await expect(openArchive(zip({ '../p.png': png }))).rejects.toMatchObject({ code: 'path' })
    const file = await zip({ 'p.png': png }, 0).arrayBuffer()
    const view = new DataView(file)
    const index = view.getUint32(file.byteLength - 6, true)
    view.setUint8(35, 0xff)
    await expect(readArchive(new Blob([file]))).rejects.toMatchObject({ code: 'crc' })
    view.setUint16(index + 10, 8, true)
    view.setUint32(index + 24, 52_428_801, true)
    await expect(openArchive(new Blob([file]))).rejects.toMatchObject({ code: 'entry' })
  })

  it('rejects a forged small declared size during decompression', async () => {
    const buffer = await zip({ 'p.png': new Uint8Array(100000) }).arrayBuffer()
    const view = new DataView(buffer)
    const index = view.getUint32(buffer.byteLength - 6, true)
    view.setUint32(index + 24, 1, true)
    await expect(readArchive(new Blob([buffer]))).rejects.toMatchObject({ code: 'archive' })
  })

  it('rejects disguised SVG and cleans up already loaded images with localized errors', async () => {
    const revoke = vi.spyOn(URL, 'revokeObjectURL')
    const spoofed = new File(['<svg/>'], '2.png', { type: 'image/png' })
    const error = await readPages([pageFile(), spoofed]).catch((reason) => reason)
    expect(revoke).toHaveBeenCalledOnce()
    expect(formatFileError(error)).toMatch(/Unsupported image.*2\.png/)
    expect(formatFileError(error, 'zh')).toContain('无法识别图片')
    expect(formatFileError(error, 'ja')).toContain('画像を使用')
    expect(formatFileError(new Error('custom'))).toBe('custom')
  })

  it('rejects excessive PNG dimensions before creating a browser URL', async () => {
    const malicious = png.slice()
    new DataView(malicious.buffer).setUint32(16, 32769)
    const make = vi.spyOn(URL, 'createObjectURL')
    await expect(readPages([new File([malicious], 'huge.png')])).rejects.toMatchObject({ code: 'size' })
    expect(make).not.toHaveBeenCalled()
  })
})

describe('portable project', () => {
  it('keeps v1 captions unchanged unless a boolean screen pin is specified', () => {
    const project = template()
    expect(parseManifest(project).captions[0]).not.toHaveProperty('fixed')
    for (const fixed of [false, true]) {
      project.captions[0].fixed = fixed
      expect(parseManifest(project).captions[0].fixed).toBe(fixed)
    }
    for (const fixed of [null, 1, 'true', {}]) {
      expect(() => parseManifest({ ...project, captions: [{ ...project.captions[0], fixed }] })).toThrow()
    }
  })

  it('round-trips original bytes, page names, shots, captions and source-pixel positions', async () => {
    const project = template((await readPages([pageFile('風と夏.png')]))[0])
    const original = structuredClone(project)
    const blob = await packProject(project)
    expect(project).toEqual(original)
    const independent = unzipSync(new Uint8Array(await blob.arrayBuffer()))
    expect(independent['images/0001.png']).toEqual(png)
    const metadata = new TextDecoder().decode(independent['project.json'])
    expect(metadata).not.toContain('blob:')
    const opened = await unpackProject(blob)
    expect(opened.pages[0].src).not.toBe(project.pages[0].src)
    expect(opened).toEqual({ ...original, pages: [{ ...original.pages[0], src: opened.pages[0].src }] })
    revokePages([...project.pages, ...opened.pages])
  })

  it('embeds bundled demo assets and prevents remote origin fallback', async () => {
    vi.stubGlobal('document', { baseURI: 'https://example.com/KomaYomi-slide/' })
    const fetch = vi.fn(async () => new Response(png))
    vi.stubGlobal('fetch', fetch)
    const project = template({ ...pageTemplate, src: './demo/page.png' })
    await saveDraft(project)
    const files = await readArchive(await packProject(project))
    expect(files['images/0001.png']).toEqual(png)
    expect(fetch).toHaveBeenCalledOnce()
    project.pages[0].src = 'https://elsewhere.invalid/external.jpg'
    await expect(packProject(project)).rejects.toMatchObject({ code: 'external' })
    await expect(unpackProject(projectFile(project))).rejects.toMatchObject({ code: 'asset' })
    expect(fetch).toHaveBeenCalledOnce()
  })

  it('rejects invalid formats, missing assets, image size conflicts and bad manifests', async () => {
    await expect(unpackProject(zip({}))).rejects.toMatchObject({ code: 'manifest' })
    await expect(unpackProject(zip({ 'project.json': strToU8('{') }))).rejects.toMatchObject({
      code: 'malformed',
    })
    const wrong = template({ ...pageTemplate, width: 2 })
    const revoke = vi.spyOn(URL, 'revokeObjectURL')
    await expect(unpackProject(projectFile(wrong))).rejects.toMatchObject({ code: 'dimensions' })
    expect(revoke).toHaveBeenCalledOnce()
    const missing = template({ ...pageTemplate, src: 'images/missing.png' })
    await expect(unpackProject(projectFile(missing))).rejects.toMatchObject({ code: 'asset' })
  })

  it('sanitizes the schema before use and rejects broken references', () => {
    const project = template()
    expect(parseManifest({ ...project, extra: { unsafe: true } })).toEqual(project)
    expect(() => parseManifest({ ...project, version: 2 })).toThrow(/version/)
    expect(() => parseManifest({ ...project, ratio: '1:0' })).toThrow()
    expect(() => parseManifest({ ...project, pages: [pageTemplate, pageTemplate] })).toThrow()
    expect(() => parseManifest({ ...project, pages: [] })).toThrow(/page/)
    expect(() => parseManifest({ ...project, shots: [] })).toThrow(/shot/)
    project.shots[0].hold = Infinity
    expect(() => parseManifest(project)).toThrow()
    project.shots[0].hold = 2
    project.captions[0].background = 'url(https://example.org)'
    expect(() => parseManifest(project)).toThrow()
  })

  it('sanitizes filenames and defers URL release until the download can start', () => {
    vi.useFakeTimers()
    const anchor = { href: '', download: '', click: vi.fn(), remove: vi.fn() }
    vi.stubGlobal('document', { createElement: () => anchor, body: { appendChild: vi.fn() } })
    const revoke = vi.spyOn(URL, 'revokeObjectURL')
    downloadBlob(new Blob([png]), '漫画:/a?.kys')
    expect(anchor.download).toBe('漫画__a_.kys')
    expect(anchor.click).toHaveBeenCalledOnce()
    expect(anchor.remove).toHaveBeenCalledOnce()
    expect(revoke).not.toHaveBeenCalled()
    vi.runAllTimers()
    expect(revoke).toHaveBeenCalledWith(anchor.href)
  })
})

describe('IndexedDB draft', () => {
  it('saves in order, restores after URL release, and only writes changed blobs', async () => {
    expect(await loadDraft()).toBeNull()
    const put = vi.spyOn(IDBObjectStore.prototype, 'put')
    const project = template((await readPages([pageFile()]))[0])
    await Promise.all([saveDraft(project), saveDraft({ ...project, name: 'last' })])
    expect(put.mock.calls.filter(([record]) => record.blob)).toHaveLength(1)
    revokePages(project.pages)
    const restored = (await loadDraft())!
    expect(restored.name).toBe('last')
    expect(restored.pages[0].src).not.toBe(project.pages[0].src)
    expect((await readArchive(await packProject(restored)))['images/0001.png']).toEqual(png)
    await saveDraft(restored)
    expect(put.mock.calls.filter(([record]) => record.blob)).toHaveLength(1)
    await saveDraft({ ...restored, pages: [], shots: [], captions: [] })
    expect((await readDraft())?.assets.size).toBe(0)
    revokePages(restored.pages)
  })

  it('retains the prior draft on transaction failure and permits subsequent saves', async () => {
    const project = template((await readPages([pageFile()]))[0])
    await saveDraft(project)
    vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementationOnce(() => {
      throw new Error('fail')
    })
    await expect(
      saveDraft({ ...project, name: 'broken', pages: [], shots: [], captions: [] }),
    ).rejects.toMatchObject({ code: 'io' })
    const previous = (await loadDraft())!
    expect(previous.name).toBe(project.name)
    expect(previous.pages.length).toBe(1)
    await saveDraft({ ...project, name: 'recovered' })
    const restored = (await loadDraft())!
    expect(restored.name).toBe('recovered')
    revokePages([...project.pages, ...previous.pages, ...restored.pages])
  })

  it('retries with bytes if IndexedDB rejects image blobs and keeps subsequent edits incremental', async () => {
    const project = template((await readPages([pageFile()]))[0])
    const put = vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementationOnce(() => {
      throw new DOMException('Unsupported Blob', 'DataCloneError')
    })
    await saveDraft(project)
    expect(put.mock.calls.filter(([record]) => record.bytes)).toHaveLength(1)
    const restored = (await loadDraft())!
    expect((await readArchive(await packProject(restored)))['images/0001.png']).toEqual(png)
    await saveDraft({ ...restored, name: 'next' })
    expect(put.mock.calls.filter(([record]) => record.bytes)).toHaveLength(1)
    revokePages([...project.pages, ...restored.pages])
  })

  it('rejects stale changes without deleting newer image records or advancing the stale revision', async () => {
    const project = template((await readPages([pageFile()]))[0])
    await saveDraft(project)
    const old = (await loadDraft())!
    // Simulate a committed update by a second tab without changing this
    // module's observed revision. Use a real IDB transaction in the fake DB.
    await new Promise<void>((resolve, reject) => {
      const open = indexedDB.open('komayomi-slide', 1)
      open.onerror = () => reject(open.error)
      open.onsuccess = () => {
        const tx = open.result.transaction('manifest', 'readwrite')
        const store = tx.objectStore('manifest')
        store.put({ revision: 'other-tab', storeBytes: false }, 'info')
        const current = store.get('current')
        current.onsuccess = () => store.put({ ...current.result, name: 'new edition' }, 'current')
        tx.oncomplete = () => {
          open.result.close()
          resolve()
        }
        tx.onabort = () => reject(tx.error)
      }
    })
    await expect(saveDraft({ ...old, pages: [], shots: [], captions: [] })).rejects.toMatchObject({
      code: 'draftConflict',
    })
    await expect(saveDraft(old)).rejects.toMatchObject({ code: 'draftConflict' })
    const latest = (await loadDraft())!
    expect(latest.name).toBe('new edition')
    expect(latest.pages.length).toBe(1)
    await saveDraft({ ...latest, name: 'after reload' })
    revokePages([...project.pages, ...old.pages, ...latest.pages])
  })
})
