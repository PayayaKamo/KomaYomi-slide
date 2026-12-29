import type { Project } from '../core/types'
import { moveDuration, shotIndexAt } from '../core/render'

export type Playhead = { index: number; time: number; running: boolean }
export type Plan = { project: Project; auto: boolean; starts: number[]; stillAt: number[]; total: number }

// Manual presentation can wait for a long text animation without changing the
// timing of the user's video. A page-wide layer starts once on entering a page.
export function planFor(p: Project, auto: boolean): Plan {
  const byShot = new Map<string, number>(),
    byPage = new Map<string, number>()
  for (const c of p.captions) {
    const map = c.shotId === null ? byPage : byShot
    const key = c.shotId ?? c.pageId
    const until = c.delay + (c.effect === 'none' ? 0 : c.duration)
    map.set(key, Math.max(until, map.get(key) ?? 0))
  }
  const starts: number[] = [],
    stillAt: number[] = []
  let micros = 0,
    pageStart = 0
  const shots = p.shots.map((shot, index) => {
    const start = micros / 1e6
    if (p.shots[index - 1]?.pageId !== shot.pageId) pageStart = start
    const move = moveDuration(p, index)
    const lastChange = Math.max(
      move,
      byShot.get(shot.id) ?? 0,
      (byPage.get(shot.pageId) ?? 0) - (start - pageStart),
    )
    starts.push(start)
    // While the clock keeps moving, a settled frame needs no further canvas work.
    stillAt.push((micros + Math.round(lastChange * 1e6)) / 1e6)
    const hold = auto ? shot.hold : Math.max(shot.hold, Math.max(0.001, lastChange) - move)
    micros += Math.round(1e6 * (move + Math.max(0, hold)))
    return hold === shot.hold ? shot : { ...shot, hold }
  })
  return { project: auto ? p : { ...p, shots }, auto, starts, stillAt, total: micros / 1e6 }
}

export function endOf(plan: Plan, index: number) {
  return plan.starts[index + 1] ?? plan.total
}

export function goTo(plan: Plan, target: number): Playhead {
  const index = Math.max(0, Math.min(plan.starts.length - 1, target))
  return { index, time: plan.starts[index] ?? 0, running: true }
}

export function seek(plan: Plan, seconds: number, running: boolean): Playhead {
  const time = Math.max(0, Math.min(plan.total, seconds))
  return { time, index: shotIndexAt(plan.project, time), running: running && time < plan.total }
}

export function tick(plan: Plan, head: Playhead, elapsed: number): Playhead {
  if (!head.running) return head
  if (plan.auto) return seek(plan, head.time + elapsed, true)
  // The exact end time also belongs to the next shot on a continuous clock.
  // Keep the current index and explicitly render its settled frame until advanced.
  const end = endOf(plan, head.index)
  const time = Math.min(end, head.time + elapsed)
  return { time, index: head.index, running: time < end }
}

export function togglePlay(plan: Plan, head: Playhead): Playhead {
  if (head.running) return { ...head, running: false }
  if (head.time >= plan.total) return goTo(plan, 0)
  if (head.time >= endOf(plan, head.index)) return goTo(plan, head.index + 1)
  return { ...head, running: true }
}

export function changeMode(from: Plan, to: Plan, head: Playhead): Playhead {
  const elapsed = head.time - from.starts[head.index]
  const time = Math.min(to.starts[head.index] + elapsed, endOf(to, head.index))
  if (to.auto && time >= to.total) return goTo(to, 0)
  return seek(to, time, to.auto || head.running)
}
