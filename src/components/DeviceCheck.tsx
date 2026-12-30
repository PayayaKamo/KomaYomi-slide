import { useEffect, useRef, useState } from 'react'
import { CircleCheck, Info, LoaderCircle, MonitorCheck } from 'lucide-react'
import { useT } from '../i18n'
import { demo } from '../samples'
import { packProject, unpackProject, revokePages } from '../core/files'
import { uid, type Project } from '../core/types'
import { exportVideo } from '../core/video'

// Use a throwaway database, never the editor's draft or its revision.
async function testStorage() {
  const key = 'kys-check-' + uid()
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(key, 1)
    request.onupgradeneeded = () => request.result.createObjectStore('check')
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
  try {
    return await new Promise<boolean>((resolve, reject) => {
      const tx = db.transaction('check', 'readwrite')
      const store = tx.objectStore('check')
      store.put(new Uint8Array([37]).buffer, 'page')
      const value = store.get('page')
      tx.oncomplete = () => resolve(new Uint8Array(value.result)[0] === 37)
      tx.onabort = () => reject(tx.error)
    })
  } finally {
    db.close()
    indexedDB.deleteDatabase(key)
  }
}

async function testArchive() {
  const sample = demo('gochiusa-14', 'ja-only')
  const project: Project = {
    ...sample,
    pages: sample.pages.slice(0, 1),
    shots: sample.shots.slice(0, 2).map((s) => ({ ...s, hold: 0.3, move: 0.4 })),
  }
  return unpackProject(await packProject(project))
}

const labels = {
  archive: 'Open and save .kys|.kys 工程读写|.kys の読み書き',
  storage: 'Local storage (IndexedDB)|本机存储 (IndexedDB)|ローカル保存 (IndexedDB)',
  video: 'Video export · 1280 px|视频导出 · 1280 px|動画の書き出し · 1280 px',
  fullscreen: 'Full screen API|全屏接口|全画面 API',
  offline: 'Offline cache|离线缓存|オフラインキャッシュ',
}
type Key = keyof typeof labels
type Result = { ok: boolean; detail?: string }
export default function DeviceCheck() {
  const t = useT()
  const [status, setStatus] = useState<Partial<Record<Key, Result>>>({})
  const [running, setRunning] = useState(false)
  const current = useRef<AbortController | null>(null)
  useEffect(() => () => current.current?.abort(), [])

  async function run() {
    if (running) return
    const controller = new AbortController()
    current.current = controller
    const { signal } = controller
    setRunning(true)
    setStatus({})
    const timeout = window.setTimeout(() => controller.abort(), 20000)
    const mark = (key: Key, ok: boolean, detail?: string) => {
      if (!signal.aborted) setStatus((prev) => ({ ...prev, [key]: { ok, detail } }))
    }
    const stopped = new Promise<void>((resolve) =>
      signal.addEventListener('abort', () => resolve(), { once: true }),
    )
    const doc = document as Document & { webkitFullscreenEnabled?: boolean }
    mark('fullscreen', !!(doc.fullscreenEnabled || doc.webkitFullscreenEnabled))
    const storage = testStorage().then(
      (ok) => mark('storage', ok),
      () => mark('storage', false),
    )
    const offline = async () => {
      try {
        const reg = await navigator.serviceWorker?.getRegistration()
        mark('offline', !!reg?.active && !!(await caches.match(new URL('./index.html', document.baseURI))))
      } catch {
        mark('offline', false)
      }
    }
    const test = async () => {
      let project: Project | undefined
      try {
        project = await testArchive()
        if (signal.aborted) return
        mark('archive', project.shots.length === 2)
        const result = await exportVideo(project, 1280, () => {}, signal)
        mark('video', result.size > 0, result.type.includes('mp4') ? 'MP4' : 'WebM')
      } catch {
        if (!project) mark('archive', false)
        mark('video', false)
      } finally {
        if (project) revokePages(project.pages)
      }
    }
    await Promise.race([Promise.all([storage, offline(), test()]), stopped])
    window.clearTimeout(timeout)
    setRunning(false)
  }
  return (
    <section className="deviceCheck" data-testid="device-check" aria-busy={running}>
      <h2>
        <MonitorCheck /> {t('Check this browser|本机自检|このブラウザーを確認')}
      </h2>
      <p>
        {t(
          'Uses one sample page to open a .kys file and encode one second of video. Checks storage, the full screen API and offline cache separately. Nothing is uploaded or saved to your draft.|用一页内置示例打包并重开 .kys，试导出 1 秒视频。另检查本机存储、全屏接口和离线缓存。不会上传文件或改动草稿。|サンプル 1 ページで .kys の作成と読み込み、1 秒の動画出力を試し、保存、全画面 API、オフラインキャッシュも確認します。アップロードや下書きの変更はありません。',
        )}
      </p>
      <button className="primary" onClick={run} disabled={running}>
        {running ? (
          <>
            <LoaderCircle />
            {t('Checking…|检测中…|確認中…')}
          </>
        ) : (
          t('Run checks|开始自检|チェックを実行')
        )}
      </button>
      {(running || Object.keys(status).length > 0) && (
        <div role="status">
          {(Object.keys(labels) as Key[]).map((key) => {
            const result = status[key]
            return (
              <div key={key} data-check={key} data-ok={result?.ok}>
                <span>{t(labels[key])}</span>
                {result?.ok ? (
                  <b>
                    <CircleCheck />
                    {result.detail || t('Passed|通过|成功')}
                  </b>
                ) : !result && running ? (
                  '…'
                ) : (
                  <b>
                    <Info />
                    {!result ? t('Timed out|超时|タイムアウト') : t('Not verified|未确认|未確認')}
                  </b>
                )}
              </div>
            )
          })}
          {!running && (
            <small>
              {t(
                'Keep the tab visible. Confirm full screen, saving downloads and long chapters on the intended device.|请保持页面在前台。全屏操作、下载保存和长篇播放仍需在实际设备上确认。|タブを開いたままにしてください。全画面操作、ダウンロード保存、長編の再生は実際の端末でもご確認ください。',
              )}
            </small>
          )}
        </div>
      )}
    </section>
  )
}
