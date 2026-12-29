import { createContext, useContext } from 'react'
export const langs = ['en', 'zh', 'ja'] as const
export type Lang = (typeof langs)[number]
export const languageNames = { en: 'English', zh: '简体中文', ja: '日本語' }
export const context = createContext<Lang>('en')
export function useLang() {
  return useContext(context)
}
export function useT() {
  const i = langs.indexOf(useLang())
  return (value: string) => value.split('|')[i] ?? value
}
export function initialLang(): Lang {
  const query = new URLSearchParams(location.search).get('lang')
  let saved: string | null = null
  try {
    saved = localStorage.getItem('kys-language')
  } catch {}
  return langs.find((l) => l === (query || saved)) ?? 'en'
}
export function route(view: string, lang: Lang) {
  const url = new URL('./', location.href)
  if (view) url.searchParams.set('view', view)
  url.searchParams.set('lang', lang)
  return url.href
}
