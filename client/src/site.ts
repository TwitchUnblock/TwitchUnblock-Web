import { useSyncExternalStore } from 'react'
import { playerPrefs, subscribePrefs } from './engine'
import { cssMs } from './lib/cssMs'
import { moveItems } from './lib/moveItems'

export type Site = 'twitch' | 'kick'
export type AnySite = Site | 'all'

/** never none: an old backup can bring both off */
function pickedSites(): AnySite {
  const { prefs } = playerPrefs()
  if (prefs.showKick === false) return 'twitch'
  return prefs.showTwitch === false ? 'kick' : 'all'
}
/** what the switches say, while the page still catches up */
export const usePickedSites = () => useSyncExternalStore(subscribePrefs, pickedSites)

let held: AnySite | null = null
let release = 0
const listeners = new Set<() => void>()

export const shownSites = () => held ?? pickedSites()
export function subscribeShown(fn: () => void) {
  const stop = subscribePrefs(fn)
  listeners.add(fn)
  return () => { stop(); listeners.delete(fn) }
}
export const useShownSites = () => useSyncExternalStore(subscribeShown, shownSites)

export const isKickOn = () => shownSites() !== 'twitch'
export const useKickOn = () => useSyncExternalStore(subscribeShown, isKickOn)

/** the menu moves first: redoing the whole page at once would freeze its switch */
export function pickSites(change: () => void) {
  held = shownSites()
  change()
  clearTimeout(release)
  release = window.setTimeout(() => moveItems(() => {
    held = null
    for (const fn of listeners) fn()
  }), cssMs('--toggle-dur'))
}

// not in the address: each visit starts with both
const picked: Record<'explore' | 'following', AnySite> = { explore: 'all', following: 'all' }

/** what a page's switch says */
export const siteOn = (page: keyof typeof picked) => picked[page]
export const useSiteOn = (page: keyof typeof picked) => useSyncExternalStore(subscribeShown, () => picked[page])
export function pickSiteOn(page: keyof typeof picked, site: AnySite) {
  picked[page] = site
  for (const fn of listeners) fn()
}
