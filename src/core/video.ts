import { duration, loadImage, loadImages, moveDuration, renderFrame, shotIndexAt } from './render'
import { SlideFileError } from './fileErrors'
import { aspect, type Project } from './types'

export interface Movie {
  canvas: HTMLCanvasElement
  seconds: number
  fps: number
  signal: AbortSignal
  progress: (ratio: number) => void
  prepare: (t: number) => Promise<void>
  draw: (t: number) => void
}

const aborted = () => new DOMException('Export canceled.', 'AbortError')
const encodingError = () => new SlideFileError('encoding')

// WebCodecs accepts an explicit timeline. Load each page just before its
// first frame, holding the preceding image only for a possible crossfade.
export function videoPages(p: Project, signal: AbortSignal) {
  const pages = new Map(p.pages.map((page) => [page.id, page]))
  const images = new Map<string, HTMLImageElement>()
  let last = -1
  async function prepare(t: number) {
    const index = shotIndexAt(p, t)
    if (index === last) return
    const current = p.shots[index].pageId
    const previous = moveDuration(p, index) > 0 ? p.shots[index - 1]?.pageId : undefined
    for (const id of images.keys()) if (id !== current && id !== previous) images.delete(id)
    for (const id of [current, previous]) {
      if (!id || images.has(id)) continue
      const page = pages.get(id)
      if (!page) throw new SlideFileError('pageRef')
      images.set(id, await loadImage(page.src, page.name, signal))
    }
    last = index
  }
  return { images, prepare }
}

/** Capture in real time on browsers without a compatible WebCodecs encoder. */
async function recordMovie(movie: Movie): Promise<Blob> {
  const { canvas, fps, seconds, signal, progress, draw } = movie
  if (typeof MediaRecorder === 'undefined' || !canvas.captureStream) {
    throw new SlideFileError('encoder')
  }
  const mimeType = [
    'video/mp4;codecs=avc1.42E01F',
    'video/mp4',
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
  ].find((type) => MediaRecorder.isTypeSupported?.(type))
  let stream: MediaStream
  try {
    stream = canvas.captureStream(fps)
  } catch {
    throw new SlideFileError('encoder')
  }
  let recorder: MediaRecorder
  try {
    const videoBitsPerSecond = Math.min(48e6, Math.max(3e6, canvas.width * canvas.height * 6))
    recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond })
    const chunks: Blob[] = []
    return await new Promise<Blob>((resolve, reject) => {
      let animation = 0
      let origin = 0
      function cancel() {
        fail(aborted())
      }
      function visibility() {
        if (document.hidden) fail(new SlideFileError('hidden'))
      }
      function cleanup() {
        cancelAnimationFrame(animation)
        signal.removeEventListener('abort', cancel)
        document.removeEventListener('visibilitychange', visibility)
      }
      function fail(error: Error) {
        cleanup()
        reject(error)
        if (recorder.state !== 'inactive') recorder.stop()
      }
      function tick() {
        if (recorder.state !== 'recording') return
        const t = Math.min((performance.now() - origin) / 1000, seconds)
        try {
          draw(t)
          progress((t / seconds) * 0.99)
          // The progress callback may abort synchronously.
          if (signal.aborted) return
          if (t < seconds) animation = requestAnimationFrame(tick)
          else recorder.stop()
        } catch {
          fail(encodingError())
        }
      }
      recorder.ondataavailable = (event) => {
        if (event.data.size) chunks.push(event.data)
      }
      recorder.onerror = () => fail(encodingError())
      recorder.onstop = () => {
        cleanup()
        const type = (chunks[0]?.type || recorder.mimeType || mimeType || 'video/webm').split(';')[0]
        if (chunks.length) resolve(new Blob(chunks, { type }))
        else reject(encodingError())
      }
      if (signal.aborted) return cancel()
      if (document.hidden) return visibility()
      signal.addEventListener('abort', cancel, { once: true })
      document.addEventListener('visibilitychange', visibility)
      try {
        recorder.start(1000)
        origin = performance.now()
        tick()
      } catch {
        fail(encodingError())
      }
    })
  } catch (error) {
    if (error instanceof DOMException && !signal.aborted) throw encodingError()
    throw error
  } finally {
    for (const track of stream.getTracks()) track.stop()
  }
}

/** Produce a silent MP4 or WebM, chosen by the browser's encoding capabilities. */
export async function exportVideo(
  p: Project,
  longEdge: number,
  onProgress: (ratio: number) => void,
  signal: AbortSignal,
): Promise<Blob> {
  if (signal.aborted) throw aborted()
  const seconds = duration(p)
  if (seconds <= 0) throw new SlideFileError('timeline')
  if (!Number.isFinite(longEdge) || longEdge < 2) throw new SlideFileError('resolution')
  onProgress(0)
  const windowed = videoPages(p, signal)
  let images = windowed.images
  const canvas = document.createElement('canvas')
  const ratio = aspect(p.ratio)
  // YUV 4:2:0 requires even dimensions on both axes.
  const even = (n: number) => Math.max(2, Math.round(n / 2) * 2)
  canvas.width = even(longEdge * Math.min(1, ratio))
  canvas.height = even(longEdge / Math.max(1, ratio))
  const ctx = canvas.getContext('2d', { alpha: false })
  if (!ctx) throw new SlideFileError('canvas')
  const movie: Movie = {
    canvas,
    seconds,
    fps: 30,
    signal,
    prepare: windowed.prepare,
    progress: onProgress,
    draw: (t) => renderFrame(ctx, p, images, t),
  }
  try {
    let result: Blob | null = null
    if (typeof VideoEncoder !== 'undefined' && typeof VideoFrame !== 'undefined') {
      try {
        const { encodeMovie } = await import('./encode')
        result = await encodeMovie(movie)
      } catch (error) {
        if (error instanceof SlideFileError) throw error
        if (!signal.aborted) console.warn('Falling back to real-time recording.', error)
      }
    }
    if (signal.aborted) throw aborted()
    if (!result) {
      // The real-time fallback cannot wait on image I/O mid-recording.
      images.clear()
      images = await loadImages(p, signal)
      if (signal.aborted) throw aborted()
      result = await recordMovie(movie)
    }
    if (signal.aborted) throw aborted()
    onProgress(1)
    return result
  } finally {
    images.clear()
    canvas.width = canvas.height = 0
  }
}
