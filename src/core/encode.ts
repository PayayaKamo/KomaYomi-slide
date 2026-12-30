import {
  BufferTarget,
  CanvasSource,
  Mp4OutputFormat,
  Output,
  QUALITY_HIGH,
  WebMOutputFormat,
  canEncodeVideo,
} from 'mediabunny'
import type { Movie } from './video'

// This whole module is lazy-loaded. Playback and editing do not need a muxer.
export async function encodeMovie(movie: Movie) {
  const { canvas, fps, seconds, draw, signal, progress } = movie
  const options = { width: canvas.width, height: canvas.height, frameRate: fps, quality: QUALITY_HIGH }
  const codecs = ['avc', 'vp9', 'vp8'] as const
  for (const codec of codecs) {
    if (signal.aborted) return null
    if (!(await canEncodeVideo(codec, options))) continue
    const format = codec === 'avc' ? new Mp4OutputFormat() : new WebMOutputFormat()
    const target = new BufferTarget()
    const output = new Output({ format, target })
    const source = new CanvasSource(canvas, { codec, quality: QUALITY_HIGH })
    output.addVideoTrack(source)
    try {
      await output.start()
      const frames = Math.ceil(seconds * fps - 1e-8)
      let lastYield = performance.now()
      for (let i = 0; i < frames; i++) {
        if (signal.aborted) return null
        const t = i / fps
        const frameTime = i === frames - 1 ? seconds : t
        await movie.prepare(frameTime)
        if (signal.aborted) return null
        draw(frameTime)
        await source.add(t, Math.min(1 / fps, seconds - t))
        if (performance.now() - lastYield > 50) {
          progress(((i + 1) / frames) * 0.99)
          await new Promise((resolve) => setTimeout(resolve, 0))
          lastYield = performance.now()
        }
      }
      if (signal.aborted) return null
      await output.finalize()
      if (target.buffer?.byteLength) return new Blob([target.buffer], { type: format.mimeType })
    } finally {
      if (output.state === 'started') await output.cancel()
    }
  }
  return null
}
