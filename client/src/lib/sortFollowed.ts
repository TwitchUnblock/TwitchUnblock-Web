import { useSyncExternalStore } from 'react'
import type { SortOption } from '../components/SortButton'
import { playerPrefs, subscribePrefs, type Channel } from '../engine'
import { ui } from '../i18n'
import { watchedSeconds } from '../watch-time'

export const FOLLOW_SORTS = ['viewers', 'fewest', 'watched', 'recent', 'name'] as const
export type FollowSort = (typeof FOLLOW_SORTS)[number]

const saved = () => FOLLOW_SORTS.find((s) => s === playerPrefs().prefs.followSort) ?? 'viewers'

export const useFollowSort = () => useSyncExternalStore(subscribePrefs, saved)

export function setFollowSort(sort: FollowSort) {
  const { prefs, savePrefs } = playerPrefs()
  prefs.followSort = sort
  savePrefs()
}

export const followSorts = (): SortOption<FollowSort>[] => [
  { id: 'viewers', icon: 'users', label: ui('sortMost') },
  { id: 'fewest', icon: 'user', label: ui('sortFewest') },
  { id: 'watched', icon: 'chart-column', label: ui('sortWatched') },
  { id: 'recent', icon: 'clock', label: ui('sortRecent') },
  { id: 'name', icon: 'a-arrow-down', label: ui('sortName') },
]

const time = (date?: string | null) => (date ? Date.parse(date) || 0 : 0)

function comparer(sort: FollowSort): (a: Channel, b: Channel) => number {
  if (sort === 'name') return (a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' })
  if (sort === 'recent') return (a, b) => time(b.stream?.startedAt ?? b.lastEnd) - time(a.stream?.startedAt ?? a.lastEnd)
  if (sort === 'viewers') return () => 0
  if (sort === 'fewest') return (a, b) => (a.stream?.viewers ?? 0) - (b.stream?.viewers ?? 0)
  const seconds = watchedSeconds()
  return (a, b) => (seconds.get(b.login) ?? 0) - (seconds.get(a.login) ?? 0)
}

/** live first. the ones that tie go by viewers */
export function sortFollowed(channels: Channel[], sort: FollowSort): Channel[] {
  const compare = comparer(sort)
  const live = channels.filter((c) => c.stream).sort((a, b) => compare(a, b) || b.stream!.viewers - a.stream!.viewers)
  return [...live, ...channels.filter((c) => !c.stream).sort(compare)]
}
