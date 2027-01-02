// a live played from its VOD being recorded, 20 to 30 s behind: for channels
// that only send their original above what Twitch gives without an account
// (the live's list only has the sound), or for the higher quality asked in
// the quality menu where the account's stream is missing (Safari, no extension)
import * as api from '../../../public/assets/js/api.js'
import { browserCodecs, videoFamily } from '../../../public/assets/js/hq.js'
import { isArchiveLiveUrl } from '../../../public/assets/js/player.js'

type Links = Record<string, string>
type Variants = Record<string, unknown>
export type Archived = { links: Links; variants: Variants }

/** the sound alone: no video quality in a live's links */
export function isAudioOnly(links: Links) {
  const keys = Object.keys(links ?? {})
  return keys.some((k) => /^(audio_only|audio)$/i.test(k)) && keys.every((k) => /^(auto|audio_only|audio)$/i.test(k))
}

/** the original of the VOD being recorded, or null: a channel that keeps no
 *  VODs, no original found, or HEVC/AV1 this browser doesn't decode in hardware */
export async function archiveLinks(id: string): Promise<Archived | null> {
  if (!id) return null
  const got = (await api.getVodLinks(id).catch(() => null)) as { links?: Links; variants?: Record<string, { codecs?: string }> } | null
  const url = got?.links?.Source
  if (!url || !isArchiveLiveUrl(url)) return null
  const source = got?.variants?.Source
  const family = videoFamily(source?.codecs)
  if ((family === 'h265' || family === 'av1') && !((await browserCodecs()) as string[]).includes(family)) return null
  return { links: { Source: url }, variants: source ? { Source: source } : {} }
}

/** the live's links with the VOD being recorded it already plays. With no
 *  video next to it, the sound's Auto goes: the Auto preference took it again
 *  and the picture went black */
export function withArchive(archived: Archived | null, links: Links, variants: Variants = {}) {
  if (!archived) return { links, variants }
  const live = isAudioOnly(links) ? Object.fromEntries(Object.entries(links).filter(([k]) => !/^auto$/i.test(k))) : links
  return { links: { ...live, ...archived.links }, variants: { ...variants, ...archived.variants } }
}

/** "1440p", for the menu's sentences */
export function archiveHeight(archived: Archived | null) {
  const h = (archived?.variants.Source as { h?: number } | undefined)?.h
  return h && h > 0 ? `${h}p` : 'Source'
}
