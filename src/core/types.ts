export type Ratio = '16:9' | '9:16' | '4:3' | '1:1' | '3:4'
export type Easing = 'smooth' | 'linear' | 'in' | 'out'
export type Transition = 'move' | 'fade' | 'cut'
export type Effect = 'none' | 'fade' | 'rise' | 'type'
export interface Page {
  group?: string // Same logical page across image editions.
  edition?: Reading
  id: string
  name: string
  width: number
  height: number
  src: string
}
export type Reading = 'ja' | 'zh' | 'en'
export interface Shot {
  reading?: Reading
  panelId?: string // Stable across corresponding shots, including after reordering.
  id: string
  pageId: string
  name: string
  x: number
  y: number
  width: number // top-left and width, source image pixels. height implicit from project.ratio
  move: number
  hold: number // seconds, move INTO this shot then hold. First shot has no move.
  transition: Transition
  easing: Easing
  curve?: number // signed quadratic control-point offset as a percentage of travel
}
export interface Caption {
  id: string
  pageId: string
  shotId: string | null // null = visible across that page
  reveal?: boolean // Cover and show on manual click. Auto delay starts after the move.
  box?: { width: number; height: number } // speech balloon mask in source pixels
  fixed?: boolean // shot layers only, relative to the final camera throughout the move
  text: string
  x: number
  y: number // center, page pixels
  vertical: boolean
  size: number
  color: string
  background: string // #rrggbb or transparent background
  font: 'serif' | 'sans'
  bold: boolean
  effect: Effect
  delay: number
  duration: number // seconds since start of shot, including movement
}
export interface Project {
  version: 1
  name: string
  ratio: Ratio
  pages: Page[]
  shots: Shot[]
  captions: Caption[]
}
export function aspect(ratio: Ratio) {
  const [w, h] = ratio.split(':').map(Number)
  return w / h
}
export const uid = () =>
  globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36) + Math.random().toString(36).slice(2)
