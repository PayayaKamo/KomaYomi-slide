import { SlideFileError } from './fileErrors'
import { maxFile, maxImages, MiB, openArchive, ProjectWriter } from './archive'
import { readDraft, writeDraft } from './draft'
import { checkSize, pageLimit, parseManifest } from './manifest'
import { uid, type Page, type Project } from './types'
export { formatFileError } from './fileErrors'

const imageName = /\.(jpe?g|jfif|png|webp|gif|avif|bmp)$/i
const order = new Intl.Collator('zh-Hans', { numeric: true, sensitivity: 'base' })
const manifestLimit = 8 * MiB
const manifestName = 'project.json'

// A URL is only a handle for this tab. Store a stable key with the Blob for
// incremental drafts, never a browser URL in the portable archive.
interface Asset {
  blob: Blob
  key: string
}
const sources = new Map<string, Asset>()

function createSource(blob: Blob, key: string = uid()) {
  const src = URL.createObjectURL(blob)
  sources.set(src, { blob, key })
  return src
}

function release(src: string) {
  if (src.startsWith('blob:')) URL.revokeObjectURL(src)
  sources.delete(src)
}

/** Call only when these sources are no longer referenced by undo/redo history. */
export function revokePages(pages: readonly Page[]) {
  for (const { src } of pages) release(src)
}

function checkBytes(size: number) {
  if (!size) throw new SlideFileError('empty')
  if (size > maxFile) throw new SlideFileError('imageSize')
}

// Ignore the supplied extension and MIME. In particular, never treat an SVG
// renamed to .png as an embedded page.
async function identify(blob: Blob, name: string) {
  checkBytes(blob.size)
  const bytes = new Uint8Array(await blob.slice(0, 32).arrayBuffer())
  const head = String.fromCharCode(...bytes)
  if (head.startsWith('\xff\xd8\xff')) return 'jpeg'
  if (head.startsWith('\x89PNG\r\n\x1a\n')) {
    if (bytes.length >= 24) {
      const view = new DataView(bytes.buffer)
      checkSize(view.getUint32(16), view.getUint32(20))
    }
    return 'png'
  }
  if (head.startsWith('RIFF') && head.slice(8, 12) === 'WEBP') return 'webp'
  if (head.startsWith('GIF87a') || head.startsWith('GIF89a')) return 'gif'
  if (head.startsWith('BM')) return 'bmp'
  if (head.slice(4, 8) === 'ftyp' && /avi[fs]/.test(head.slice(8))) return 'avif'
  throw new SlideFileError('format', name)
}

export async function imagePage(blob: Blob, name: string): Promise<Page> {
  const type = await identify(blob, name)
  const src = createSource(blob.slice(0, blob.size, 'image/' + type))
  try {
    const image = new Image()
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve()
      image.onerror = () => reject(new SlideFileError('decode', name))
      image.src = src
    })
    const width = image.naturalWidth
    const height = image.naturalHeight
    checkSize(width, height)
    return { id: uid(), name, width, height, src }
  } catch (error) {
    release(src)
    throw error
  }
}

export async function pageBytes(pages: readonly Page[]) {
  if (pages.length > pageLimit) throw new SlideFileError('pages')
  let total = 0
  for (const page of pages) {
    total += (await assetFor(page)).blob.size
    if (total > maxImages) throw new SlideFileError('images')
  }
  return total
}

/** Natural ordering for the selected files as well as the pages of each CBZ. */
export async function readPages(files: File[], existing: readonly Page[] = []): Promise<Page[]> {
  if (!files.length) return []
  if (existing.length + files.length > pageLimit) throw new SlideFileError('pages')
  // Charge each page as it will appear in the exported project, even when
  // two pages share the same source. Check the entire selection before decoding.
  let total = await pageBytes(existing)
  const pending: { name: string; read: () => Promise<Blob> }[] = []
  function add(name: string, size: number, read: () => Promise<Blob>) {
    if (existing.length + pending.length >= pageLimit) throw new SlideFileError('pages')
    checkBytes(size)
    total += size
    if (total > maxImages) throw new SlideFileError('images')
    pending.push({ name, read })
  }
  const pages: Page[] = []
  try {
    for (const file of [...files].sort((a, b) => order.compare(a.name, b.name))) {
      if (/\.(cbz|zip)$/i.test(file.name)) {
        const entries = await openArchive(file)
        const names = [...entries.keys()].filter(
          (path) =>
            imageName.test(path) &&
            !path.split('/').some((part) => part.startsWith('.') || part === '__MACOSX'),
        )
        if (!names.length) throw new SlideFileError('noImages', file.name)
        for (const path of names.sort(order.compare)) {
          const entry = entries.get(path)!
          add(path.split('/').pop()!, entry.size, async () => new Blob([await entry.read()]))
        }
      } else {
        // Make an independent snapshot. The user can move the original file
        // after import without breaking a later export or browser restoration.
        add(file.name, file.size, async () => new Blob([await file.arrayBuffer()]))
      }
    }
    for (const { name, read } of pending) pages.push(await imagePage(await read(), name))
    return pages
  } catch (error) {
    revokePages(pages)
    throw error
  }
}

async function assetFor({ src, name }: Page): Promise<Asset> {
  const cached = sources.get(src)
  if (cached) return cached
  // Locally supplied object/data URLs and bundled examples are the only
  // fallbacks. A project imported from a ZIP never passes its paths to fetch.
  if (!src.startsWith('blob:') && !src.startsWith('data:image/')) {
    if (typeof document === 'undefined') throw new SlideFileError('external')
    const base = new URL('./demo/', document.baseURI)
    if (!new URL(src, document.baseURI).href.startsWith(base.href)) throw new SlideFileError('external')
  }
  try {
    const response = await fetch(src, { redirect: 'error' })
    if (!response.ok) throw new SlideFileError('readImage', name)
    const blob = await response.blob()
    const asset = { blob, key: uid() }
    await identify(blob, name)
    sources.set(src, asset)
    return asset
  } catch {
    throw new SlideFileError('readImage', name)
  }
}

export async function originalImage(page: Page) {
  const { blob } = await assetFor(page)
  const type = await identify(blob, page.name)
  return { blob, extension: type === 'jpeg' ? 'jpg' : type }
}

export async function packProject(project: Project): Promise<Blob> {
  const manifest = parseManifest(project)
  const writer = new ProjectWriter()
  let total = 0
  for (const [i, page] of manifest.pages.entries()) {
    const { blob, extension } = await originalImage(page)
    total += blob.size
    if (total > maxImages) throw new SlideFileError('images')
    page.src = 'images/' + String(i + 1).padStart(4, '0') + '.' + extension
    writer.add(page.src, new Uint8Array(await blob.arrayBuffer()))
  }
  const json = new TextEncoder().encode(JSON.stringify(manifest))
  if (json.length > manifestLimit) throw new SlideFileError('manifestSize')
  writer.add(manifestName, json)
  return writer.finish()
}

export async function unpackProject(file: Blob): Promise<Project> {
  const entries = await openArchive(file)
  const manifest = entries.get(manifestName)
  if (!manifest) throw new SlideFileError('manifest')
  if (manifest.size > manifestLimit) throw new SlideFileError('manifestSize')
  const bytes = await manifest.read()
  let raw: unknown
  try {
    raw = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes))
  } catch {
    throw new SlideFileError('malformed')
  }
  const project = parseManifest(raw)
  const used = new Set<string>()
  const imported: Page[] = []
  let total = 0
  try {
    for (const page of project.pages) {
      const entry = entries.get(page.src)
      if (!entry || !/^images\/[^/]+$/.test(page.src) || !imageName.test(page.src) || used.has(page.src)) {
        throw new SlideFileError('asset', page.name)
      }
      used.add(page.src)
      total += entry.size
      if (total > maxImages) throw new SlideFileError('images')
      const loaded = await imagePage(new Blob([await entry.read()]), page.name)
      imported.push(loaded)
      if (page.width !== loaded.width || page.height !== loaded.height) {
        throw new SlideFileError('dimensions', page.name)
      }
      page.src = loaded.src
    }
    return project
  } catch (error) {
    revokePages(imported)
    throw error
  }
}

let pendingSave = Promise.resolve()

export async function saveDraft(project: Project): Promise<void> {
  const manifest = parseManifest(project)
  const task = pendingSave.then(async () => {
    const assets = new Map<string, Blob>()
    let total = 0
    for (const page of manifest.pages) {
      const { key, blob } = await assetFor(page)
      page.src = key
      total += blob.size
      if (total > maxImages) throw new SlideFileError('images')
      assets.set(key, blob)
    }
    await writeDraft(manifest, assets)
  })
  // An older slow fetch must not overwrite a newer edit. A failed save must
  // still let the next edit try again.
  pendingSave = task.catch(() => {})
  return task
}

export async function loadDraft(): Promise<Project | null> {
  await pendingSave
  const draft = await readDraft()
  if (!draft) return null
  const project = parseManifest(draft.manifest)
  const imported: Page[] = []
  try {
    for (const page of project.pages) {
      const blob = draft.assets.get(page.src)
      if (!(blob instanceof Blob)) throw new SlideFileError('missingDraft')
      page.src = createSource(blob, page.src)
      imported.push(page)
    }
    return project
  } catch (error) {
    revokePages(imported)
    throw error
  }
}

export function downloadBlob(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = name.replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').trim() || 'KomaYomi.kys'
  try {
    document.body.appendChild(link)
    link.click()
  } finally {
    link.remove()
    // Give Safari time to start reading large downloads.
    setTimeout(() => URL.revokeObjectURL(url), 60_000)
  }
}
