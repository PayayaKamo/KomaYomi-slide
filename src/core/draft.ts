import { SlideFileError } from './fileErrors'
import { uid, type Project } from './types'

type Asset = { key: string; blob: Blob } | { key: string; bytes: ArrayBuffer; type: string }
type DraftInfo = { revision: string; storeBytes: boolean }

// One editor per document. null means this editor saw the empty/legacy draft.
// An unobserved draft may be replaced on the first confirmed Edit from the viewer.
// Keep a strong reference because WebKit can reclaim an unused IDBFactory
// wrapper between transactions, even while the document remains open.
let observed: { storage: IDBFactory; revision: string | null } | undefined

function openDraft(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!globalThis.indexedDB) {
      reject(new SlideFileError('storage'))
      return
    }
    const request = indexedDB.open('komayomi-slide', 1)
    request.onupgradeneeded = () => {
      request.result.createObjectStore('manifest')
      request.result.createObjectStore('images', { keyPath: 'key' })
    }
    request.onerror = () => reject(new SlideFileError('privacy'))
    request.onsuccess = () => resolve(request.result)
  })
}

function committed(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve()
    tx.onabort = () => reject(new SlideFileError(tx.error?.name === 'QuotaExceededError' ? 'quota' : 'io'))
  })
}

export async function writeDraft(manifest: Project, assets: Map<string, Blob>) {
  const db = await openDraft()
  try {
    let expected = observed?.storage === indexedDB ? observed.revision : undefined
    const revision = uid()
    let storeBytes = false
    const prepared = new Map<string, ArrayBuffer>()
    while (true) {
      const needed: string[] = []
      const tx = db.transaction(['manifest', 'images'], 'readwrite')
      const metadata = tx.objectStore('manifest')
      const images = tx.objectStore('images')
      // IndexedDB runs requests in submission order. Check the revision
      // inside the transaction that will change both metadata and image keys.
      const info: IDBRequest<DraftInfo | undefined> = metadata.get('info')
      const query = images.getAllKeys()
      let cloneError = false
      let conflict = false
      query.onsuccess = () => {
        try {
          const current = info.result?.revision ?? null
          if (expected === undefined) expected = current
          if (expected !== current) {
            conflict = true
            return
          }
          storeBytes ||= info.result?.storeBytes === true
          const existing = new Set(query.result)
          const added = [...assets.keys()].filter((key) => !existing.has(key))
          if (storeBytes) {
            for (const key of added) if (!prepared.has(key)) needed.push(key)
            if (needed.length) return
          }
          // Temporary WebKit contexts can reject Blob records. Try inserts
          // before deletes so a failed Blob request cannot stall a deletion.
          for (const key of added) {
            const blob = assets.get(key)!
            images.put(storeBytes ? { key, bytes: prepared.get(key), type: blob.type } : { key, blob })
          }
          for (const key of existing) if (!assets.has(String(key))) images.delete(key)
          metadata.put(manifest, 'current')
          metadata.put({ revision, storeBytes } satisfies DraftInfo, 'info')
        } catch (error) {
          cloneError = error instanceof DOMException && error.name === 'DataCloneError'
          tx.abort()
        }
      }
      try {
        await committed(tx)
      } catch (error) {
        if (
          storeBytes ||
          !(cloneError || tx.error?.name === 'UnknownError' || tx.error?.name === 'DataCloneError')
        ) {
          throw error
        }
        storeBytes = true
        continue
      }
      if (conflict) throw new SlideFileError('draftConflict')
      if (!needed.length) {
        observed = { storage: indexedDB, revision }
        return
      }
      // Reading Blob bytes must happen outside an active IDB transaction.
      // Recheck the keys afterwards in case another tab replaced the draft.
      for (const key of needed) prepared.set(key, await assets.get(key)!.arrayBuffer())
    }
  } finally {
    db.close()
  }
}

export async function readDraft() {
  const db = await openDraft()
  try {
    const tx = db.transaction(['manifest', 'images'], 'readonly')
    const manifest = tx.objectStore('manifest').get('current')
    const info: IDBRequest<DraftInfo | undefined> = tx.objectStore('manifest').get('info')
    const assets: IDBRequest<Asset[]> = tx.objectStore('images').getAll()
    await committed(tx)
    observed = { storage: indexedDB, revision: info.result?.revision ?? null }
    if (!manifest.result) return null
    return {
      manifest: manifest.result as unknown,
      assets: new Map(
        assets.result.map((asset) => [
          asset.key,
          'blob' in asset ? asset.blob : new Blob([asset.bytes], { type: asset.type }),
        ]),
      ),
    }
  } finally {
    db.close()
  }
}
