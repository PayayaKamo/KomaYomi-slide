import { describe, expect, it } from 'vitest'
import type { Caption, Project, Shot } from '../src/core/types'
import { duration, shotStart } from '../src/core/render'
import {
  advanceShot,
  awaitingClick,
  switchReading,
  changeMode,
  goTo,
  planFor,
  seek,
  startAt,
  tick,
  togglePlay,
} from '../src/components/playback'

const shot: Shot = {
  id: 'a',
  pageId: 'p',
  name: 'a',
  x: 0,
  y: 0,
  width: 800,
  move: 0.4,
  hold: 1,
  transition: 'move',
  easing: 'smooth',
}
const caption: Caption = {
  id: 'caption',
  pageId: 'p',
  shotId: 'b',
  text: '桜',
  x: 0,
  y: 0,
  vertical: true,
  size: 16,
  font: 'serif',
  bold: false,
  background: 'transparent',
  color: '#000000',
  effect: 'type',
  delay: 0.5,
  duration: 2.5,
}
const project: Project = {
  name: 'Demo',
  version: 1,
  ratio: '16:9',
  pages: [],
  captions: [caption],
  shots: [shot, { ...shot, id: 'b' }, { ...shot, id: 'c', transition: 'cut' }],
}
const manual = planFor(project, false),
  auto = planFor(project, true)

describe('presentation playhead', () => {
  it('opens on the exact selected panel, except for a same-page automatic preview', () => {
    expect(startAt(manual, 1, true)).toEqual({ index: 1, time: 1.4, running: true })
    expect(startAt(auto, 1, true)).toEqual(goTo(auto, 1))
    expect(startAt(auto, 1)).toEqual({ index: 1, time: 1.4, running: true })
    for (const change of [{ pageId: 'other' }, { reading: 'zh' as const }]) {
      const plan = planFor({ ...project, shots: [shot, { ...shot, ...change, id: 'b' }] }, true)
      expect(startAt(plan, 1, true).time).toBe(1.4)
    }
    const position = startAt(manual, 1, true)
    expect(advanceShot(manual, position)).toEqual(goTo(manual, 2))
  })

  it('preserves movement fraction, pause and manual holds when switching readings', () => {
    const plan = planFor(
      {
        ...project,
        captions: [],
        shots: [shot, { ...shot, id: 's2' }, { ...shot, id: 's3', move: 0.8, hold: 3 }],
      },
      false,
    )
    expect(switchReading(plan, { index: 1, time: 1.2, running: true }, 2)).toEqual({
      index: 2,
      time: 2.8,
      running: true,
    })
    expect(switchReading(plan, { index: 1, time: 1.9, running: false }, 2)).toEqual({
      index: 2,
      time: 4.7,
      running: false,
    })
    expect(switchReading(plan, { index: 2, time: 6.2, running: false }, 1)).toEqual({
      index: 1,
      time: 2.4,
      running: false,
    })
  })
  it('reveals click layers together before advancing and resets them on return', () => {
    const p = { ...project, captions: [{ ...caption, reveal: true }] }
    const plan = planFor(p, false)
    const start = tick(plan, goTo(plan, 1), 20)
    expect(awaitingClick(plan, start)).toBe(true)
    const translated = advanceShot(plan, start)
    expect(translated).toEqual({ ...start, revealed: true })
    expect(advanceShot(plan, translated)).toEqual(goTo(plan, 2))
    expect(awaitingClick(plan, goTo(plan, 1))).toBe(true)
    expect(planFor(p, true).stillAt[1]).toBe(4.4)
  })
  it('animates through the incoming move before settling the exact end of a shot', () => {
    const start = goTo(manual, 1)
    const moving = tick(manual, start, 0.2)
    expect(moving).toEqual({ index: 1, time: 1.2, running: true })
    const end = tick(manual, moving, 40)
    expect(end).toEqual({ index: 1, time: 4, running: false })
    expect(tick(manual, end, 100)).toEqual(end)
    expect(togglePlay(manual, end)).toEqual({ index: 2, time: 4, running: true })
  })

  it('only extends caption holds in manual mode and uses the renderer clock', () => {
    expect(manual.total).toBe(5)
    expect(auto.total).toBe(3.4)
    expect(project.shots[1].hold).toBe(1)
    for (const plan of [manual, auto]) {
      expect(plan.total).toBe(duration(plan.project))
      expect(plan.starts).toEqual(plan.project.shots.map((_, i) => shotStart(plan.project, i)))
    }
    expect(tick(auto, goTo(auto, 0), 2.4).index).toBe(2)
  })

  it('keeps the local shot position when changing mode, even with differing holds', () => {
    expect(changeMode(auto, manual, seek(auto, 2.7, true)).time).toBeCloseTo(4.3)
    const end = tick(manual, goTo(manual, 1), 20)
    expect(changeMode(manual, auto, end)).toEqual({ index: 1, time: 1.4, running: true })
    expect(changeMode(manual, auto, tick(manual, goTo(manual, 2), 20))).toEqual(goTo(auto, 2))
    const paused = seek(auto, 1.2, false)
    expect(changeMode(manual, auto, changeMode(auto, manual, paused))).toEqual(paused)
    expect(changeMode(manual, auto, seek(manual, 3.7, false))).toEqual({
      index: 1,
      time: 1.4,
      running: false,
    })
  })

  it('pauses, resumes, and replays after the last shot', () => {
    const paused = togglePlay(auto, seek(auto, 2, true))
    expect(tick(auto, paused, 5).time).toBe(2)
    const finished = tick(auto, togglePlay(auto, paused), 20)
    expect(finished).toEqual({ index: 2, time: 3.4, running: false })
    expect(togglePlay(auto, finished)).toEqual(goTo(auto, 0))
  })

  it('recognizes a held shot even when an earlier animation extended the clock by a fractional duration', () => {
    const p = { ...project, captions: [{ ...caption, shotId: 'a', delay: 1.7 }] }
    const from = planFor(p, false)
    const to = planFor(p, true)
    const held = tick(from, goTo(from, 1), 20)
    expect(held.time).toBe(5.6)
    expect(changeMode(from, to, held)).toEqual({ index: 1, time: 1.4, running: true })
  })

  it('waits for a page-wide caption only on entering the page', () => {
    const plan = planFor({ ...project, captions: [{ ...caption, shotId: null }] }, false)
    expect(plan.starts).toEqual([0, 3, 4.4])
    expect(plan.total).toBe(5.4)
    expect(plan.stillAt).toEqual([3, 3.4, 4.4])
    const continuous = planFor({ ...project, captions: [{ ...caption, shotId: null }] }, true)
    expect(continuous.stillAt).toEqual([3, 3, 3])
  })
})
