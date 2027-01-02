// lives sharing their chat (Twitch's Shared Chat): "alpha and bravo" on cards
// and rows, read without an account by the engine (chat/shared.js), kept 3 min
import { useEffect, useSyncExternalStore } from 'react'
import { collabLabel, collabOf, collabParts, onCollabs, sharedWithText, wantCollabs } from '../../public/assets/js/chat/shared.js'
import { useLang } from './i18n'
import { isKick } from './kick'

export type Collab = { id: string; login: string; name: string; avatar: string | null }

const subscribe = (fn: () => void) => onCollabs(fn)

/** the other channels of this live's shared chat, or null; asked for again
 *  on each render once the 3 min are up (Kick has none) */
export function useCollab(login: string, isLive = true): Collab[] | null {
  const isAsked = isLive && !isKick(login)
  useEffect(() => { if (isAsked) wantCollabs([login]) })
  useLang()
  return useSyncExternalStore(subscribe, () => (isAsked ? (collabOf(login) as Collab[] | null) : null))
}

/** "alpha and bravo", "alpha and 2 others" */
export const collabText = (name: string, others: Collab[]) => collabLabel(name, others) || name

/** the label around the name, so the name can stay a link */
export const collabAround = (name: string, others: Collab[]) => collabParts(name, others) as { before: string; after: string } | null

/** "Shared chat with bravo and charlie" */
export const collabTitle = (others: Collab[]) => sharedWithText(others)
