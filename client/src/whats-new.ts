import { useSyncExternalStore } from 'react'
import { SITE_VERSION } from '../../public/assets/js/usage.js'
import { routeOf, subscribeRoute, type Route } from './router'

export const SEEN_KEY = 'tu_seen_version'

/** newest first. the version is the date plus a letter: 2026.12.22d */
export type Entry = { version: string; items: Partial<Record<string, string[]>> & { en: string[] } }

// too big for the build. a full address, or the dev server takes it for a module
const FILE = `${location.origin}/assets/js/changelog.js`
const load = async () => ((await import(/* @vite-ignore */ FILE)) as { CHANGELOG: Entry[] }).CHANGELOG

type WhatsNew = { isOpen: boolean; isAll: boolean; entries: Entry[] | null; hasFailed: boolean }
let current: WhatsNew = { isOpen: false, isAll: false, entries: null, hasFailed: false }
const listeners = new Set<() => void>()
function set(next: Partial<WhatsNew>) {
  current = { ...current, ...next }
  for (const fn of listeners) fn()
}
const subscribe = (fn: () => void) => {
  listeners.add(fn)
  return () => { listeners.delete(fn) }
}
export const useWhatsNew = () => useSyncExternalStore(subscribe, () => current)
export const closeWhatsNew = () => set({ isOpen: false })

export async function openChangelog() {
  set({ isOpen: true, isAll: true, entries: null, hasFailed: false })
  try { set({ entries: await load() }) } catch { set({ hasFailed: true }) }
}

export const isBusy = () => Boolean(document.querySelector('dialog[open], [popover="auto"]:popover-open'))

const WATCHING: Route['page'][] = ['channel', 'kick', 'video', 'clip', 'multi']
const isWatching = () => WATCHING.includes(routeOf(new URL(location.href))?.page ?? 'home')

// opened on a video, the news waits until it is left, instead of the next visit
const LEAVE_MS = 400
let isWaiting = false
function waitForLeave() {
  if (isWaiting) return
  isWaiting = true
  const stop = subscribeRoute(() => {
    if (isWatching()) return
    stop()
    isWaiting = false
    setTimeout(() => { if (!isWatching()) void showUnseen() }, LEAVE_MS)
  })
}

export async function showUnseen() {
  const seen = localStorage.getItem(SEEN_KEY)
  if (seen === SITE_VERSION) return
  if (isWatching()) { waitForLeave(); return }
  const all = await load().catch(() => null)
  if (!all || isBusy()) return
  if (isWatching()) { waitForLeave(); return }
  localStorage.setItem(SEEN_KEY, SITE_VERSION)
  const entries = seen ? all.filter((e) => e.version > seen) : all.slice(0, 1)
  if (entries.length) set({ isOpen: true, isAll: false, entries, hasFailed: false })
}
