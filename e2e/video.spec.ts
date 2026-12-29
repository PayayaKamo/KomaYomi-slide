import { expect, test } from '@playwright/test'
import type { Project, Shot } from '../src/core/types'

test('exports playable video with the expected crops and crossfade, and cancels live capture', async ({
  page,
}) => {
  // Load on the same secure local origin without booting the editor or touching a draft.
  await page.goto('./package.json')
  const result = await page.evaluate(async (entry) => {
    const { exportVideo } = (await import(entry)) as typeof import('../src/core/video')
    const canvas = document.createElement('canvas')
    canvas.width = 640
    canvas.height = 180
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!
    function image(id: string, left: string, right: string) {
      ctx.fillStyle = left
      ctx.fillRect(0, 0, 320, 180)
      ctx.fillStyle = right
      ctx.fillRect(320, 0, 320, 180)
      return { id, name: id, width: 640, height: 180, src: canvas.toDataURL() }
    }
    const shot: Shot = {
      id: 'A',
      pageId: '1',
      name: 'A',
      x: 0,
      y: 0,
      width: 320,
      transition: 'move',
      easing: 'linear',
      move: 0.4,
      hold: 0.2,
    }
    const project: Project = {
      version: 1,
      name: 'Video',
      ratio: '16:9',
      pages: [image('1', '#ff0000', '#0000ff'), image('2', '#00ff00', '#00ff00')],
      shots: [shot, { ...shot, id: 'B', x: 320 }, { ...shot, id: 'C', pageId: '2', hold: 0.4 }],
      captions: [
        {
          id: 'label',
          pageId: '1',
          shotId: 'B',
          fixed: true,
          x: 360,
          y: 44,
          text: '字',
          vertical: true,
          size: 24,
          font: 'serif',
          bold: false,
          color: '#222222',
          background: '#ffffff',
          effect: 'none',
          delay: 0,
          duration: 0,
        },
      ],
    }
    let progress = 0
    const canRecord = typeof MediaRecorder !== 'undefined' && !!canvas.captureStream
    if (!canRecord && typeof VideoEncoder === 'undefined') {
      // Some embedded WebKit builds have a full canvas but no video encoder.
      const renderEntry = './src/core/render.ts'
      const { renderFrame, loadImages } = (await import(renderEntry)) as typeof import('../src/core/render')
      const images = await loadImages(project)
      canvas.width = 320
      renderFrame(ctx, project, images, 0.4)
      const pin = Array.from(ctx.getImageData(25, 44, 1, 1).data)
      renderFrame(ctx, project, images, 1)
      const pixel = Array.from(ctx.getImageData(160, 90, 1, 1).data)
      const code = await exportVideo(project, 320, () => {}, new AbortController().signal).then(
        () => null,
        (error) => error.code,
      )
      return { mode: 'canvas' as const, code, pixel, pin }
    }
    const blob = await exportVideo(
      project,
      320,
      (value) => {
        progress = value
      },
      new AbortController().signal,
    )
    const video = document.createElement('video')
    const url = URL.createObjectURL(blob)
    const pixels: number[][] = []
    try {
      await new Promise<void>((resolve, reject) => {
        video.onloadedmetadata = () => resolve()
        video.onerror = () => reject(video.error)
        video.src = url
        video.load()
      })
      for (const t of [0.1, 0.4, 0.7, 1, 1.4]) {
        await new Promise<void>((resolve, reject) => {
          video.onseeked = () => resolve()
          video.onerror = () => reject(video.error)
          video.currentTime = t
        })
        // Some GPU decoders deliver the seek event a frame before the new pixels.
        await new Promise<void>((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        )
        ctx.drawImage(video, 0, 0)
        // The caption's white margin stays at x=25 halfway through the pan.
        const sample = t === 0.4 ? ctx.getImageData(25, 44, 1, 1) : ctx.getImageData(160, 90, 1, 1)
        pixels.push(Array.from(sample.data).slice(0, 3))
      }
    } finally {
      URL.revokeObjectURL(url)
    }
    const controller = new AbortController()
    if (canRecord) Object.defineProperty(window, 'VideoEncoder', { value: undefined, configurable: true })
    const canceled = await exportVideo(
      project,
      320,
      (ratio) => {
        if (ratio > 0) controller.abort()
      },
      controller.signal,
    ).then(
      () => null,
      (error) => error.name,
    )
    return {
      mode: 'video' as const,
      type: blob.type,
      width: video.videoWidth,
      height: video.videoHeight,
      duration: video.duration,
      progress,
      pixels,
      canceled,
    }
  }, './src/core/video.ts')
  if (result.mode === 'canvas') {
    expect(result.code).toBe('encoder')
    expect(result.pin).toEqual([255, 255, 255, 255])
    expect(result.pixel[0]).toBe(0)
    expect(result.pixel[1]).toBeCloseTo(128, -1)
    expect(result.pixel[2]).toBeCloseTo(128, -1)
    return
  }
  expect(result.type).toMatch(/^video\/(mp4|webm)$/)
  expect([result.width, result.height]).toEqual([320, 180])
  expect(result.duration).toBeCloseTo(1.6, 1)
  expect(result.progress).toBe(1)
  expect(result.canceled).toBe('AbortError')
  const target = [
    [255, 0, 0],
    [255, 255, 255],
    [0, 0, 255],
    [0, 128, 128],
    [0, 255, 0],
  ]
  result.pixels.forEach((rgb, i) =>
    rgb.forEach((value, channel) => {
      // Allow for codec color matrix conversion, especially green in Firefox on Windows.
      expect(Math.abs(value - target[i][channel])).toBeLessThan(45)
    }),
  )
})
