// Kick's public data, without an account: the TV's side of client/src/kick.ts
import { store } from '../../public/assets/js/store.js'

const KICK = 'https://kick.com'
const PER_PAGE = 32
const AT_ONCE = 6
const FRESH_MS = 60_000
const MAX_FOLLOWS = 100

/** Kick's own player asks for it: Chromium 103, webOS 24 */
export const canPlayKick = typeof AbortSignal.timeout === 'function'

export function sites() {
  if (!canPlayKick || store.prefs.showKick === false) return 'twitch'
  return store.prefs.showTwitch === false ? 'kick' : 'all'
}
export const hasTwitch = () => sites() !== 'kick'
export const hasKick = () => sites() !== 'twitch'

const PREFIX = 'kick/'
export const kickLogin = (slug) => `${PREFIX}${slug}`
export const isKick = (login) => String(login).startsWith(PREFIX)
export const slugOf = (login) => login.slice(PREFIX.length)

export async function ask(path, options) {
  const res = await fetch(`${KICK}/${path}`, { signal: AbortSignal.timeout(10_000), credentials: 'omit', ...options })
  if (res.status === 404) return null
  if (!res.ok) throw new Error(`kick: ${res.status}`)
  return res.json()
}

// "2026-12-25 13:12:31", in utc
const isoOf = (date) => (date.includes('T') ? date : `${date.replace(' ', 'T')}Z`)

const streamOf = ({ id, slug, name, avatar }, { title, startedAt, viewers, game }) => ({
  login: kickLogin(slug), name, avatar: avatar || '', title: title || '', game: game || '', viewers,
  thumb: `https://web.kick.com/api/v1/channels/${id}/thumbnail.jpeg?height=360`, startedAt: isoOf(startedAt),
})

const cardOf = (c) => streamOf(
  { id: c.channel.id, slug: c.channel.slug, name: c.channel.user.username, avatar: c.channel.user.profilepic },
  { title: c.session_title, startedAt: c.start_time, viewers: c.viewer_count, game: c.categories[0]?.name },
)

// Kick names its languages in English
const LANGUAGES = {
  ar: 'Arabic', bg: 'Bulgarian', cs: 'Czech', da: 'Danish', de: 'German', el: 'Greek', en: 'English', es: 'Spanish', fi: 'Finnish',
  fr: 'French', hi: 'Hindi', hu: 'Hungarian', id: 'Indonesian', it: 'Italian', ja: 'Japanese', ko: 'Korean', nl: 'Dutch', no: 'Norwegian',
  pl: 'Polish', pt: 'Portuguese', ro: 'Romanian', ru: 'Russian', sv: 'Swedish', th: 'Thai', tr: 'Turkish', uk: 'Ukrainian', vi: 'Vietnamese',
  zh: 'Chinese', zh_hk: 'Chinese',
}

function inOrder(cards, lang) {
  const isTheirs = (c) => c.language === LANGUAGES[lang]
  return [...cards.filter(isTheirs), ...cards.filter((c) => !isTheirs(c))].map(cardOf)
}

// Kick can't be asked for one language, so two pages are read at a time
const TOP_PAGES = 2

/** the most watched, without 18+. those in `lang` go first */
export async function getKickTop(lang, page = 1) {
  const pages = await Promise.all(Array.from({ length: TOP_PAGES }, (_, i) => ask(`stream/livestreams/en?page=${page + i}&limit=${PER_PAGE}&sort=desc`)))
  // the ranking can move between both pages
  const cards = [...new Map(pages.flatMap((p) => p?.data ?? []).map((c) => [c.channel.slug, c])).values()].filter((c) => !c.is_mature)
  return {
    items: inOrder(cards, lang),
    cursor: pages[TOP_PAGES - 1]?.next_page_url ? page + TOP_PAGES : null,
  }
}

export async function getKickLives(category, page = 1) {
  const found = await ask(`stream/livestreams/en?page=${page}&limit=${PER_PAGE}&sort=desc&subcategory=${encodeURIComponent(category)}`)
  return { items: (found?.data ?? []).map(cardOf), cursor: found?.next_page_url ? page + 1 : null }
}

// Kick's name for one of Twitch's categories, where they differ
const OWN_SLUGS = { music: 'live-music' }

/** the most watched of one of Twitch's categories, without 18+. those in `lang` go first */
export async function getKickTopOf(twitchSlug, lang) {
  const slug = OWN_SLUGS[twitchSlug] ?? twitchSlug
  const found = await ask(`stream/livestreams/en?page=1&limit=${PER_PAGE}&sort=desc&subcategory=${encodeURIComponent(slug)}`)
  // a category Kick lacks answers with any live
  const cards = (found?.data ?? []).filter((c) => !c.is_mature && c.categories.some((x) => x.slug === slug))
  return inOrder(cards, lang)
}

// "https://… 408w, https://… 341w", the largest first
const coverOf = (banner) => (banner?.responsive ?? banner?.srcset ?? '').split(', ')[0].split(' ')[0]
const categoryOf = (c) => ({ id: kickLogin(c.id), slug: c.slug, name: c.name, box: coverOf(c.banner), viewers: c.viewers || null })

export async function getKickCategories(page = 1) {
  const found = await ask(`api/v1/subcategories?limit=${PER_PAGE}&page=${page}`)
  return { items: (found?.data ?? []).map(categoryOf), cursor: found?.next_page_url ? page + 1 : null }
}

export async function searchKick(q) {
  const found = await ask(`api/search?searched_word=${encodeURIComponent(q)}`)
  return {
    channels: (found?.channels ?? []).slice(0, 6).map((c) => ({
      login: kickLogin(c.slug), name: c.user.username, avatar: c.user.profilePic ?? '', stream: c.isLive ? { viewers: null } : null,
    })),
    categories: (found?.categories ?? []).map(categoryOf),
  }
}

/** null: there is no such channel */
export async function getKickChannel(slug) {
  const raw = await ask(`api/v2/channels/${slug}`)
  if (!raw) return null
  const live = raw.livestream
  const channel = { id: raw.id, slug: raw.slug, name: raw.user.username, avatar: raw.user.profile_pic ?? '' }
  return {
    ...channel,
    gameSlug: live?.categories[0]?.slug ?? '',
    bio: raw.user.bio ?? '',
    badges: (raw.subscriber_badges ?? []).map((b) => ({ months: b.months, url: b.badge_image.src })).sort((a, b) => b.months - a.months),
    stream: live && streamOf(channel, { title: live.session_title, startedAt: live.start_time, viewers: live.viewer_count, game: live.categories[0]?.name }),
  }
}

const follows = () => store.prefs.kickFollows ?? []
export const followsKick = (slug) => follows().some((c) => c.slug === slug)

export function toggleKick({ id, slug, name, avatar }) {
  const rest = follows().filter((c) => c.slug !== slug)
  store.prefs.kickFollows = rest.length < follows().length ? rest : [{ id, slug, name, avatar }, ...rest].slice(0, MAX_FOLLOWS)
  store.savePrefs()
}

const known = new Map()

async function readLive(channel) {
  const before = known.get(channel.slug)
  if (before && Date.now() - before.at < FRESH_MS) return before.stream
  const live = (await ask(`api/v2/channels/${channel.slug}/livestream`))?.data
  const stream = live ? streamOf(channel, { title: live.session_title, startedAt: live.created_at, viewers: live.viewers, game: live.category?.name }) : null
  known.set(channel.slug, { at: Date.now(), stream })
  return stream
}

/** the ones followed on this TV that are live */
export async function getKickFollowed() {
  const left = follows().slice()
  const streams = []
  let failed = 0
  const work = async () => {
    for (let next = left.shift(); next; next = left.shift()) {
      try { streams.push(await readLive(next)) } catch { failed++ }
    }
  }
  await Promise.all(Array.from({ length: AT_ONCE }, work))
  if (failed && !streams.length) throw new Error('kick: no answer')
  return streams.filter(Boolean)
}

const NOTHING = { items: [], cursor: null }
const byViewers = (a, b) => [...a, ...b].sort((x, y) => (y.viewers ?? 0) - (x.viewers ?? 0))
/** one of each site in turn */
export const zip = (a, b) => Array.from({ length: Math.max(a.length, b.length) }, (_, i) => [a[i], b[i]]).flat().filter(Boolean)

/** one page of each site, the most watched first. fails only if none answers.
 *  the cursor of the one that fails is undefined */
export async function mixed(twitch, kick, join = byViewers) {
  const pages = await Promise.allSettled([twitch ? twitch() : NOTHING, kick ? kick() : NOTHING])
  const asked = pages.filter((_, i) => [twitch, kick][i])
  if (asked.length && asked.every((p) => p.status === 'rejected')) throw asked[0].reason
  const [a, b] = pages.map((p) => (p.status === 'fulfilled' ? p.value : NOTHING))
  return { items: join(a.items, b.items), twitch: pages[0].status === 'rejected' ? undefined : a.cursor, kick: pages[1].status === 'rejected' ? undefined : b.cursor }
}
