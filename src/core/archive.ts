import { SlideFileError, type FileErrorCode } from './fileErrors'
import { Inflate, Zip, ZipPassThrough } from 'fflate'

export const MiB = 1024 * 1024
export const maxImages = 500 * MiB
export const maxFile = 50 * MiB
const maxArchive = maxImages + 12 * MiB

export interface ArchiveEntry {
  size: number
  read(): Promise<Uint8Array<ArrayBuffer>>
}

function ensure(ok: unknown, code: FileErrorCode = 'archive'): asserts ok {
  if (!ok) throw new SlideFileError(code)
}

async function view(file: Blob, offset: number, size: number) {
  ensure(offset >= 0 && size >= 0 && offset + size <= file.size)
  return new DataView(await file.slice(offset, offset + size).arrayBuffer())
}

function decodePath(bytes: Uint8Array) {
  let path: string
  try {
    path = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    // Some older Chinese Windows archives omit UTF-8 names.
    path = new TextDecoder('gb18030').decode(bytes)
  }
  path = path.replaceAll('\\', '/')
  ensure(path && !path.startsWith('/') && !/[:\0]/.test(path) && !path.split('/').includes('..'), 'path')
  return path
    .replace(/(?:^|\/)\.(?=\/)/g, '')
    .replace(/\/+/g, '/')
    .replace(/^\//, '')
}

// Read one entry at a time. A forged size in the directory must never let an
// inflater allocate an unbounded output buffer or consume another entry.
function expand(compressed: Uint8Array<ArrayBuffer>, size: number) {
  const result = new Uint8Array(size)
  let offset = 0
  const stream = new Inflate((chunk) => {
    ensure(offset + chunk.length <= size)
    result.set(chunk, offset)
    offset += chunk.length
  })
  const block = 8192
  try {
    for (let i = 0; i < compressed.length; i += block) {
      stream.push(compressed.subarray(i, i + block), i + block >= compressed.length)
    }
  } catch {
    throw new SlideFileError('archive')
  }
  ensure(offset === size)
  return result
}

/** Bounded, random-access ZIP32 reader for unencrypted Store/Deflate files. */
export async function openArchive(file: Blob): Promise<Map<string, ArchiveEntry>> {
  ensure(file.size <= maxArchive, 'archiveSize')
  // The end-of-central-directory record may be followed by a 65535-byte comment.
  const start = Math.max(0, file.size - 65535 - 22)
  const tail = await view(file, start, file.size - start)
  let end = tail.byteLength - 22
  while (
    end >= 0 &&
    (tail.getUint32(end, true) !== 0x06054b50 ||
      end + 22 + tail.getUint16(end + 20, true) !== tail.byteLength)
  )
    end--
  ensure(end >= 0 && tail.getUint32(end + 4, true) === 0)
  const count = tail.getUint16(end + 10, true)
  const length = tail.getUint32(end + 12, true)
  const directory = tail.getUint32(end + 16, true)
  ensure(count === tail.getUint16(end + 8, true) && directory + length === start + end)
  ensure(count <= 4096 && length <= 4 * MiB, 'directory')
  const index = await view(file, directory, length)
  const entries = new Map<string, ArchiveEntry>()
  let offset = 0
  let total = 0
  let totalCompressed = 0
  for (let i = 0; i < count; i++) {
    ensure(offset + 46 <= length && index.getUint32(offset, true) === 0x02014b50)
    const flags = index.getUint16(offset + 8, true)
    const method = index.getUint16(offset + 10, true)
    const crc = index.getUint32(offset + 16, true)
    const compressed = index.getUint32(offset + 20, true)
    const size = index.getUint32(offset + 24, true)
    const nameLength = index.getUint16(offset + 28, true)
    const header = index.getUint32(offset + 42, true)
    const next =
      offset + 46 + nameLength + index.getUint16(offset + 30, true) + index.getUint16(offset + 32, true)
    ensure(next <= length && header + 30 + compressed <= directory)
    ensure(!(flags & 1), 'encrypted')
    ensure(method === 8 || (method === 0 && compressed === size))
    const name = decodePath(new Uint8Array(index.buffer, offset + 46, nameLength))
    offset = next
    total += size
    totalCompressed += compressed
    ensure(size <= maxFile && compressed <= maxFile + MiB, 'entry')
    ensure(total <= maxArchive && totalCompressed <= file.size, 'inflated')
    if (name.endsWith('/')) continue
    ensure(!entries.has(name), 'duplicate')
    entries.set(name, {
      size,
      async read() {
        const local = await view(file, header, 30)
        // A streaming writer may set bit 3 (data descriptor follows) only
        // in its local header. We use the final sizes in the central directory.
        ensure(
          local.getUint32(0, true) === 0x04034b50 &&
            ((local.getUint16(6, true) ^ flags) & ~8) === 0 &&
            local.getUint16(8, true) === method,
        )
        const data = header + 30 + local.getUint16(26, true) + local.getUint16(28, true)
        ensure(data + compressed <= directory)
        const bytes = new Uint8Array(await file.slice(data, data + compressed).arrayBuffer())
        const result = method === 8 ? expand(bytes, size) : bytes
        const check = new ZipPassThrough(name)
        check.ondata = () => {}
        check.push(result, true)
        ensure(check.crc >>> 0 === crc, 'crc')
        return result
      },
    })
  }
  ensure(offset === length)
  return entries
}

export async function readArchive(file: Blob): Promise<Record<string, Uint8Array<ArrayBuffer>>> {
  const files: Record<string, Uint8Array<ArrayBuffer>> = Object.create(null)
  for (const [name, entry] of await openArchive(file)) files[name] = await entry.read()
  return files
}

// Store original image bytes verbatim, yielding between images. Blob parts
// avoid creating an extra contiguous ArrayBuffer the size of the whole book.
export class ProjectWriter {
  private parts: Blob[] = []
  private zip = new Zip((error, chunk) => {
    if (error) throw error
    this.parts.push(new Blob([chunk]))
  })

  add(path: string, data: Uint8Array<ArrayBuffer>) {
    const entry = new ZipPassThrough(path)
    this.zip.add(entry)
    entry.push(data, true)
  }

  finish() {
    this.zip.end()
    return new Blob(this.parts, { type: 'application/zip' })
  }
}
