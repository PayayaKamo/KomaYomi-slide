import type { Project } from '../core/types'
import { moveDuration, shotIndexAt } from '../core/render'

export type Playhead = { index: number; time: number; running: boolean; revealed?: boolean }
export type Plan = {
  project: Project
  auto: boolean
  starts: number[]
  stillAt: number[]
  total: number
  reveals: Set<string>
}

// Manual presentation can wait for a long text animation without changing the
// timing of the user's video. A page-wide layer starts once on entering a page.
export function planFor(p: Project, auto: boolean): Plan {
  const reveals = new Set<string>()
  const afterMove = new Map<string, number>()
  const byShot = new Map<string, number>(),
    byPage = new Map<string, number>()
  for (const c of p.captions) {
    if (c.reveal && c.shotId) {
      reveals.add(c.shotId)
      if (!auto) continue
    }
    const map = c.shotId === null ? byPage : c.reveal ? afterMove : byShot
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
      move + (afterMove.get(shot.id) ?? 0),
      (byPage.get(shot.pageId) ?? 0) - (start - pageStart),
    )
    starts.push(start)
    // While the clock keeps moving, a settled frame needs no further canvas work.
    stillAt.push((micros + Math.round(lastChange * 1e6)) / 1e6)
    const hold = auto ? shot.hold : Math.max(shot.hold, Math.max(0.001, lastChange) - move)
    micros += Math.round(1e6 * (move + Math.max(0, hold)))
    return hold === shot.hold ? shot : { ...shot, hold }
  })
  return { project: auto ? p : { ...p, shots }, auto, starts, stillAt, total: micros / 1e6, reveals }
}

export function endOf(plan: Plan, index: number) {
  return plan.starts[index + 1] ?? plan.total
}

export function goTo(plan: Plan, target: number): Playhead {
  const index = Math.max(0, Math.min(plan.starts.length - 1, target))
  return { index, time: plan.starts[index] ?? 0, running: true }
}

// A direct destination starts on its own artwork. Only automatic previews
// within the same page and language need the incoming camera movement.
export function startAt(plan: Plan, target: number, preview = false): Playhead {
  const head = goTo(plan, target)
  const { index, time } = head
  const shot = plan.project.shots[index]
  const previous = plan.project.shots[index - 1]
  if (!previous || !shot) return head
  if (preview && plan.auto && previous.pageId === shot.pageId && previous.reading === shot.reading)
    return head
  const start = Math.round((time + moveDuration(plan.project, index)) * 1e6) / 1e6
  const end = endOf(plan, index)
  if (plan.auto && start >= end && end > time) return { ...head, time: end - 1e-6 }
  return { index, time: Math.min(start, end), running: plan.auto || start < end }
}

// Match movement and hold separately. Moving to a language is not a seek to
// its opening frame, and a manual presenter can stay on the settled panel.
export function switchReading(plan: Plan, head: Playhead, target: number): Playhead {
  if (target === head.index || plan.starts[target] === undefined) return head
  const start = plan.starts[head.index]
  const end = endOf(plan, head.index)
  const next = plan.starts[target]
  const stop = endOf(plan, target)
  if (!plan.auto && head.time >= end) return { index: target, time: stop, running: false }
  const fromMove = moveDuration(plan.project, head.index)
  const toMove = moveDuration(plan.project, target)
  const elapsed = Math.max(0, head.time - start)
  const hold = Math.max(0, end - start - fromMove)
  const offset =
    elapsed < fromMove
      ? (toMove * elapsed) / fromMove
      : toMove + (stop - next - toMove) * (hold > 0 ? Math.min(1, (elapsed - fromMove) / hold) : 1)
  // An automatic seek to the exact end would select the following panel.
  const limit = plan.auto && target + 1 < plan.starts.length ? Math.max(next, stop - 1e-6) : stop
  return {
    index: target,
    time: Math.min(limit, Math.round((next + offset) * 1e6) / 1e6),
    running: head.running,
  }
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
  return { ...head, time, running: time < end }
}

export function awaitingClick(plan: Plan, head: Playhead) {
  return !plan.auto && !head.revealed && plan.reveals.has(plan.project.shots[head.index]?.id)
}

export function advanceShot(plan: Plan, head: Playhead) {
  if (awaitingClick(plan, head)) return { ...head, revealed: true }
  return head.index + 1 < plan.starts.length ? goTo(plan, head.index + 1) : head
}

export function togglePlay(plan: Plan, head: Playhead): Playhead {
  if (head.running) return { ...head, running: false }
  if (awaitingClick(plan, head) && head.time >= endOf(plan, head.index)) return advanceShot(plan, head)
  if (head.time >= plan.total) return goTo(plan, 0)
  if (head.time >= endOf(plan, head.index)) return goTo(plan, head.index + 1)
  return { ...head, running: true }
}

export function changeMode(from: Plan, to: Plan, head: Playhead): Playhead {
  const elapsed = head.time - from.starts[head.index]
  const time = Math.min(Math.round((to.starts[head.index] + elapsed) * 1e6) / 1e6, endOf(to, head.index))
  // A manual hold sits on the next automatic shot's exact time boundary.
  // Replay the selected shot's hold instead of silently advancing or looping.
  if (to.auto && time >= endOf(to, head.index)) {
    const hold = startAt(to, head.index)
    return { ...hold, running: head.running || head.time >= endOf(from, head.index) }
  }
  return { index: head.index, time, running: head.running }
}
