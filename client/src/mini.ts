// the video goes on in a corner while you look around
import { useSyncExternalStore } from 'react'
import { playerPrefs, subscribePrefs } from './engine'
import { read, write } from './lib/storage'
import { isPlaying } from './player/engine-player'
import { navigate, routeOf, subscribeRoute, WATCH_PAGES, type Route } from './router'
import { isTv } from './tv/remote'

const SHRINKS: Route['page'][] = ['channel', 'kick', 'video']
export const canShrink = (page: Route['page']) => SHRINKS.includes(page)

const here = () => location.pathname + location.search
const pageOf = (href: string) => routeOf(new URL(href, location.origin))?.page ?? 'home'
const isOn = () => !isTv && playerPrefs().prefs.miniPlayer !== false

let mini: string | null = null
const listeners = new Set<() => void>()
const show = (href: string | null) => {
  if (href === mini) return
  mini = href
  for (const fn of listeners) fn()
}

/** the page of the small video, or null */
export const miniHref = () => mini
const subscribe = (fn: () => void) => {
  listeners.add(fn)
  return () => { listeners.delete(fn) }
}
export const useMini = () => useSyncExternalStore(subscribe, miniHref)

export const CORNERS = ['top-start', 'top-end', 'bottom-start', 'bottom-end'] as const
export type Corner = (typeof CORNERS)[number]
const CORNER_KEY = 'unblock.miniCorner'
const saved = read<Corner>(CORNER_KEY, 'bottom-end')
let corner: Corner = CORNERS.includes(saved) ? saved : 'bottom-end'

/** where the small video was left */
export const miniCorner = () => corner
export function setMiniCorner(next: Corner) {
  corner = next
  write(CORNER_KEY, next)
}

const WIDTH_KEY = 'unblock.miniWidth'
let width = read<number | null>(WIDTH_KEY, null)

/** px, or null at its usual size */
export const miniWidth = () => width
export const useMiniWidth = () => useSyncExternalStore(subscribe, miniWidth)
export function setMiniWidth(next: number | null) {
  width = next
  write(WIDTH_KEY, next)
  for (const fn of listeners) fn()
}

export const closeMini = () => show(null)

/** what the video opens by itself, a raid or the next one of a list, stays where the video is */
export const playNext = (href: string) => (mini ? show(href) : navigate(href))

export function startMini() {
  let last = here()
  // before the page draws, so both change at once
  subscribeRoute(() => {
    const from = last
    last = here()
    if (WATCH_PAGES.includes(pageOf(last))) closeMini()
    else if (canShrink(pageOf(from)) && isOn() && isPlaying()) show(from)
  })
  subscribePrefs(() => { if (!isOn()) closeMini() })
}
