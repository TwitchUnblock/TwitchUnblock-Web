import { useSyncExternalStore } from 'react'
import { playerPrefs, subscribePrefs } from '../engine'

/** Settings → "Show tags": the tags under live titles (cards, carousel, live page). On by default */
export const useShowTags = () => useSyncExternalStore(subscribePrefs, () => playerPrefs().prefs.showTags !== false)
