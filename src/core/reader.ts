import { maxImages, MiB, openArchive, ProjectWriter, type ArchiveEntry } from './archive'
import { SlideFileError } from './fileErrors'
import { imagePage, originalImage, revokePages } from './files'
import { pageLimit, parseManifest } from './manifest'
import { appendReaderShots, arr, clamp, obj, str, translationTypes, type Fields } from './readerLayout'
import { aspect, uid, type Page, type Project, type Reading } from './types'

type Entries = Map<string, ArchiveEntry>
type Inspection = { kind: 'slide' } | { kind: 'reader'; languages: string[] }
const compare = new Intl.Collator('zh-Hans-CN', { numeric: true }).compare
const schema = 'https://manga-memo.dev/schemas/'
const indexFile = 'manifest.json'
const libraryFile = 'config/library.json'

function requireField(ok: unknown, field: string): asserts ok {
  if (!ok) throw new SlideFileError('readerFormat', field)
}

function checkVersion(data: Fields, path: string, max: number) {
  const version = data.schemaVersion ?? 0
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 0 || version > max) {
    throw new SlideFileError('readerVersion', path)
  }
  return version
}

async function json(entry: ArchiveEntry | undefined, path: string, max: number) {
  requireField(entry && entry.size <= 16 * MiB, path)
  const data = await entry.read()
  let raw: unknown
  try {
    raw = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(data))
  } catch {
    throw new SlideFileError('readerFormat', path)
  }
  const result = obj(raw)
  requireField(result === raw, path)
  checkVersion(result, path, max)
  return result
}

const safePath = (path: string) =>
  path &&
  path.length <= 512 &&
  !/[\\:\x00-\x1f]/.test(path) &&
  path.split('/').every((part) => part && part !== '..' && part !== '.')

interface EditionPage {
  volume: string
  chapter: string
  index: number
  language: string
  name: string
  asset: string
  size?: number
  rank: number
  key: string
  direction: string
}

function indexData(manifest: Fields, config: Fields) {
  if (manifest.storageMode === 'reference') throw new SlideFileError('readerReference')
  requireField(manifest.storageMode === 'packaged', 'storageMode')
  const legacy = !manifest.schemaVersion
  const images = legacy && arr(manifest.images).length ? manifest.images : obj(manifest.inventory).images
  requireField(Array.isArray(images) && images.length <= 20000, 'inventory.images')
  const chapters = new Map<string, { hidden: boolean; excluded: Set<unknown>; order: Map<unknown, number> }>()
  const pages: EditionPage[] = []
  const keys = new Set<string>()
  for (const image of images.map(obj)) {
    const volume = str(image.volume)
    const chapter = str(image.chapter)
    const index = legacy ? Number(image.pageIndex ?? 0) : image.pageIndex
    const language = str(image.lang).trim() || (legacy ? 'ja' : '')
    requireField(
      safePath(volume) &&
        safePath(chapter) &&
        !chapter.includes('/') &&
        language &&
        language.length <= 128 &&
        typeof index === 'number' &&
        Number.isSafeInteger(index) &&
        index >= 0,
      'inventory.images',
    )
    const group = volume + '/' + chapter
    const key = group + '/' + index
    const identity = JSON.stringify([key, language])
    requireField(!keys.has(identity), key)
    keys.add(identity)
    const settings = obj(obj(config.volumes)[volume])
    let prefs = chapters.get(group)
    if (!prefs) {
      const chapterConfig = obj(obj(settings.chapters)[chapter])
      const order = new Map<unknown, number>()
      for (const item of arr(chapterConfig.order)) if (!order.has(item)) order.set(item, order.size)
      prefs = { hidden: chapterConfig.hidden === true, excluded: new Set(arr(chapterConfig.excluded)), order }
      chapters.set(group, prefs)
    }
    if (prefs.hidden || prefs.excluded.has(index)) continue
    const asset = str(image.asset).replaceAll('\\', '/')
    const name =
      str(image.name) ||
      (legacy
        ? str(image.file ?? image.path)
            .split(/[/\\]/)
            .pop()
        : '')
    requireField(name && name.length <= 512, key)
    pages.push({
      volume,
      chapter,
      index,
      key,
      language,
      direction: str(settings.defaultDirection) || 'rtl',
      name,
      asset: asset.startsWith('assets/') ? asset : 'assets/' + asset,
      size: typeof image.size === 'number' && image.size > 0 ? image.size : undefined,
      rank: prefs.order.get(index) ?? Infinity,
    })
  }
  const found = new Set(pages.map((p) => p.language))
  if (!found.size) throw new SlideFileError('readerEmpty')
  const preferred = arr(config.langOrder)
    .map(str)
    .filter((lang) => found.has(lang))
  const languages = [...new Set([...preferred, ...found])]
  pages.sort(
    (a, b) =>
      compare(a.volume, b.volume) || compare(a.chapter, b.chapter) || a.rank - b.rank || a.index - b.index,
  )
  return { languages, pages }
}

async function readerIndex(entries: Entries) {
  const manifest = await json(entries.get(indexFile), indexFile, 2)
  const raw = entries.has(libraryFile) ? await json(entries.get(libraryFile), libraryFile, 1) : {}
  const config = obj(raw.data ?? raw)
  checkVersion(config, libraryFile, 1)
  const { languages, pages } = indexData(manifest, config)
  return { name: str(manifest.name), languages, pages, types: translationTypes(config) }
}

/** Inspect only the archive directory and metadata. Never infer a project from its extension. */
export async function inspectProject(file: Blob): Promise<Inspection> {
  const entries = await openArchive(file)
  if (entries.has('project.json')) {
    requireField(!entries.has(indexFile), indexFile)
    return { kind: 'slide' }
  }
  const { languages } = await readerIndex(entries)
  return { kind: 'reader', languages }
}

const readingOrder: Reading[] = ['ja', 'zh', 'en']

function readingOf(language: string): Reading | undefined {
  const code = language.toLowerCase().split(/[-_]/, 1)[0]
  if (code === 'jp' || code === 'ja') return 'ja'
  if (code === 'zh' || code === 'en') return code
}

/** Preserve the reader's preferred regional edition and its original metadata key. */
export function readerLanguages(languages: string[]): string[] {
  return readingOrder.flatMap((reading) => {
    const match = languages.find((language) => readingOf(language) === reading)
    return match ? [match] : []
  })
}

interface Selection {
  info: EditionPage
  edition?: Reading
  group?: string
}

function selectPages(inventory: Awaited<ReturnType<typeof readerIndex>>, language: string): Selection[] {
  if (language !== '*') {
    return inventory.pages.filter((info) => info.language === language).map((info) => ({ info }))
  }
  const preferred = readerLanguages(inventory.languages)
  const groups = new Map<string, Map<Reading, EditionPage>>()
  for (const info of inventory.pages) {
    const reading = readingOf(info.language)
    if (!reading) continue
    let group = groups.get(info.key)
    if (!group) groups.set(info.key, (group = new Map()))
    if (!group.has(reading) || preferred.includes(info.language)) group.set(reading, info)
  }
  if (groups.size * preferred.length > pageLimit) throw new SlideFileError('pages')
  // Missing scans must not shift the rest of the timeline. Prefer the Japanese
  // page, then another available edition of the *same* volume, chapter and page.
  const pages = [...groups.values()]
  return preferred.flatMap((language) => {
    const edition = readingOf(language)!
    return pages.map((versions, i) => ({
      info: versions.get(edition) ?? versions.get('ja') ?? versions.get('zh') ?? versions.get('en')!,
      edition,
      group: String(i + 1).padStart(2, '0'),
    }))
  })
}

export async function importReader(file: Blob, language: string, includeNotes: boolean): Promise<Project> {
  const entries = await openArchive(file)
  const inventory = await readerIndex(entries)
  const pages = selectPages(inventory, language)
  if (!pages.length) throw new SlideFileError('readerLanguage')
  if (pages.length > pageLimit) throw new SlideFileError('pages')
  const docs = new Map<string, string>()
  for (const path of entries.keys()) {
    const match = /^pages\/(.+\/[^/]+)\/(\d+)\.json$/.exec(path)
    if (!match) continue
    const key = match[1] + '/' + Number(match[2])
    requireField(!docs.has(key), path)
    docs.set(key, path)
  }
  const name = inventory.name.trim() || str((file as File).name).replace(/\.mnproj$/i, '') || 'KomaYomi'
  const project: Project = { version: 1, name, ratio: '16:9', pages: [], shots: [], captions: [] }
  let total = 0
  const decoded = new Map<string, Page>()
  try {
    for (const { info, group, edition } of pages) {
      // Repeated inventory entries can point to one deduplicated asset.
      // Count every displayed page towards the resulting Slide project budget.
      const entry = entries.get(info.asset)
      if (!safePath(info.asset) || !entry || (info.size && entry.size !== info.size)) {
        throw new SlideFileError('readerAsset', info.name)
      }
      total += entry.size
      if (total > maxImages) throw new SlideFileError('images')
      const path = docs.get(info.key)
      const doc = path ? await json(entries.get(path), path, 4) : {}
      requireField(
        (doc.volume === undefined || doc.volume === info.volume) &&
          (doc.chapter === undefined || doc.chapter === info.chapter) &&
          (doc.pageIndex === undefined || doc.pageIndex === info.index),
        info.key,
      )
      const prior = decoded.get(info.asset)
      const page = prior
        ? { ...prior, id: uid(), name: info.name }
        : await imagePage(new Blob([await entry.read()]), info.name)
      if (edition) {
        decoded.set(info.asset, page)
        page.edition = edition
        page.group = group
      }
      project.pages.push(page)
      appendReaderShots(
        project,
        page,
        doc,
        info.language,
        info.direction,
        inventory.types,
        !edition && includeNotes,
      )
    }
    return parseManifest(project)
  } catch (error) {
    revokePages(project.pages)
    throw error
  }
}

function fileStem(name: string) {
  return name
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, '_')
    .trim()
    .slice(0, 65)
    .replace(/[ .]+$/, '')
}

/** Export a single edition, chapter and volume. The full slide timeline stays in .kys. */
export async function exportReader(input: Project, language: string): Promise<Blob> {
  const project = parseManifest(input)
  if (!project.pages.length) throw new SlideFileError('readerEmpty')
  if (
    !/^[\p{L}\p{N}][\p{L}\p{N}._-]{0,63}$/u.test(language) ||
    language.endsWith('.') ||
    Object.prototype.hasOwnProperty.call(Object.prototype, language)
  )
    throw new SlideFileError('readerLanguage')
  const edition = readingOf(language)
  if (project.pages.some((p) => p.edition)) {
    if (!edition || !project.pages.some((p) => p.edition === edition))
      throw new SlideFileError('readerLanguage')
    project.pages = project.pages.filter((p) => !p.edition || p.edition === edition)
    const ids = new Set(project.pages.map((p) => p.id))
    project.captions = project.captions.filter((c) => ids.has(c.pageId))
  }
  const writer = new ProjectWriter()
  const now = new Date().toISOString()
  const volume = 'Slide ' + (fileStem(project.name) || '01')
  const chapter = '01'
  const count = project.pages.length
  const dirs = { [language]: language }
  const mapping = { [volume]: dirs }
  const images = []
  let total = 0
  let metadata = 0
  const addJson = (path: string, data: unknown) => {
    const bytes = new TextEncoder().encode(JSON.stringify(data))
    metadata += bytes.length
    if (metadata > 8 * MiB) throw new SlideFileError('manifestSize')
    writer.add(path, bytes)
  }
  for (const [pageIndex, page] of project.pages.entries()) {
    const { blob, extension } = await originalImage(page)
    total += blob.size
    if (total > maxImages) throw new SlideFileError('images')
    // Use safe unique numbers so the desktop reader discovers the same order
    // even if the imported originals had duplicate or nonsequential names.
    const name = String(pageIndex + 1).padStart(4, '0') + '.' + extension
    const asset = 'assets/' + name
    const bytes = new Uint8Array(await blob.arrayBuffer())
    writer.add(asset, bytes)
    const digest = globalThis.crypto?.subtle && (await crypto.subtle.digest('SHA-1', bytes))
    const sha1 =
      digest && Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('')
    images.push({ volume, chapter, pageIndex, lang: language, name, asset, size: blob.size, sha1 })
    const panels = []
    const byShot = new Map<string, string>()
    for (const shot of project.shots) {
      if (shot.pageId !== page.id) continue
      const x = clamp(shot.x / page.width)
      const y = clamp(shot.y / page.height)
      const w = clamp((shot.x + shot.width) / page.width) - x
      const h = clamp((shot.y + shot.width / aspect(project.ratio)) / page.height) - y
      if (w <= 0 || h <= 0) continue
      const order: number = panels.length + 1
      const id = 'p' + (pageIndex + 1) + '-' + order
      panels.push({ id, number: order, source: 'manual', rect: { x, y, w, h } })
      byShot.set(shot.id, id)
    }
    const notes = project.captions
      .filter((c) => c.pageId === page.id)
      .map((c, i) => {
        const panelId = c.shotId ? (byShot.get(c.shotId) ?? null) : null
        return {
          id: 'n' + (pageIndex + 1) + '-' + (i + 1),
          scope: panelId ? 'panel' : 'page',
          panelId,
          type: 'lang:' + language,
          tags: ['translation'],
          text: c.text,
          anchor: { x: clamp(c.x / page.width), y: clamp(c.y / page.height), lang: language },
          createdAt: now,
          updatedAt: now,
        }
      })
    addJson('pages/' + volume + '/' + chapter + '/' + pageIndex + '.json', {
      $schema: schema + 'page.schema.json',
      schemaVersion: 4,
      kind: 'page',
      volume,
      chapter,
      pageIndex,
      panels,
      notes,
      readingDirection: 'rtl',
      offsets: {},
      panelOffsets: {},
      alignMode: 'page',
      updatedAt: now,
    })
  }
  addJson(libraryFile, {
    $schema: schema + 'mnconfig.schema.json',
    schemaVersion: 1,
    kind: 'mnconfig',
    volumes: { [volume]: { title: project.name, dirs, defaultDirection: 'rtl' } },
    langOrder: [language],
  })
  addJson(indexFile, {
    $schema: schema + 'mnproj.schema.json',
    schemaVersion: 2,
    appVersion: '1.0.0-slide',
    storageMode: 'packaged',
    name: project.name,
    createdAt: now,
    updatedAt: now,
    language: { volumes: mapping, resolved: mapping },
    inventory: {
      volumes: [
        {
          volume,
          languages: [language],
          langDirs: dirs,
          chapters: [{ chapter, pages: count, images: count }],
        },
      ],
      pageCount: count,
      images,
    },
    notes: { pages: count, noteCount: project.captions.length, annotationCount: 0 },
  })
  return writer.finish()
}
