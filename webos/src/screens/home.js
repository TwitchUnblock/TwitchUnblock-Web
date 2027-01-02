// ═══════════════════════════════════════════════════════════════════════════
//  Accueil, en rangées : chaînes suivies en direct (compte Twitch, session
//  web de l'iPhone et suivis sur cette TV), VODs à reprendre, plus gros
//  directs, puis comme sur le site (client/src/components/HomeRows.tsx) :
//  chaînes et catégories conseillées, sélections de Twitch. Au bout d'une rangée, la suite se charge. Relu au
//  retour sur l'accueil après deux minutes, le focus restant sur la même
//  carte.
// ═══════════════════════════════════════════════════════════════════════════

import * as api from '../../../public/assets/js/api.js'
import { store } from '../../../public/assets/js/store.js'
import { lang, t } from '../../../public/assets/js/i18n.js'
import { getLiked, getShelves } from '../../../client/src/shelves.ts'
import { user, withAuth } from '../auth.js'
import { followedLiveByWebSession, webSession } from '../websession.js'
import { getKickCategories, getKickFollowed, getKickTop, getKickTopOf, hasKick, hasTwitch, mixed, zip } from '../kick.js'
import { focusEl } from '../nav.js'
import { createStage } from '../stage.js'
import { bindCards, categoryCard, emptyHtml, errorHtml, loadingHtml, el, rowHtml, streamCard, vodCard } from '../ui.js'
import { tt } from '../strings.js'

const STALE_MS = 2 * 60_000
const CATEGORY_ROWS = 3
const COLLECTION_ROWS = 3
const MAX_CARDS = 16
// Plus courte, une rangée semble cassée.
const MIN_CARDS = 4
const JUST_CHATTING = { category: '509658', collection: 'just-chatting-irl-streams' }
const rowIds = (name, n) => Array.from({ length: n }, (_, i) => `row-${name}-${i}`)
const EXTRA_ROWS = ['row-liked', ...rowIds('game', CATEGORY_ROWS), ...rowIds('picks', COLLECTION_ROWS)]

/** Catégories de ces directs, la plus fréquente d'abord. */
function gamesOf(streams) {
  const counts = new Map()
  for (const { gameId } of streams) if (gameId) counts.set(gameId, (counts.get(gameId) ?? 0) + 1)
  return [...counts].sort((a, b) => b[1] - a[1]).map(([id]) => id)
}
// Langues du top des lives chez Twitch (main.js du site, TOP_LANGS).
const TOP_LANGS = ['ar', 'bg', 'ca', 'cs', 'da', 'de', 'el', 'en', 'es', 'fi', 'fr', 'hi', 'hu', 'id', 'it', 'ja', 'ko', 'ms', 'nl', 'no', 'pl', 'pt', 'ro', 'ru', 'sk', 'sv', 'th', 'tl', 'tr', 'uk', 'vi', 'zh', 'zh_hk']

/** Langue du top : celle de la TV (si Twitch la connaît), ou toutes. */
export function deviceTopLang() {
  for (const raw of navigator.languages?.length ? navigator.languages : [navigator.language || 'en']) {
    const tag = String(raw).toLowerCase()
    if (/^zh-(hk|mo|tw|hant)/.test(tag)) return 'zh_hk'
    const code = tag.slice(0, 2)
    if (code === 'nb' || code === 'nn') return 'no'
    if (TOP_LANGS.includes(code)) return code
  }
  return null
}
const topLangCode = () => (store.prefs.tvTopAll ? null : deviceTopLang())

export function homeScreen() {
  const root = el('<div class="screen home"><div class="shelves" data-scroll="y" data-snap><div class="page"></div></div></div>')
  const shelves = root.querySelector('.shelves')
  const stage = createStage()
  root.prepend(stage.el)
  const page = root.querySelector('.page')
  page.innerHTML = rowHtml('row-followed', tt('tv_followed_live'), loadingHtml())
    + rowHtml('row-resume', t('continue_watching'))
    + rowHtml('row-top', t('top'), loadingHtml())
    + rowHtml('row-liked', tt('tv_liked'))
    + rowIds('game', CATEGORY_ROWS).map((id) => rowHtml(id, '')).join('')
    + rowHtml('row-cats', t('nav_categories'), loadingHtml())
    + rowIds('picks', COLLECTION_ROWS).map((id) => rowHtml(id, '')).join('')
  bindCards(root)
  const track = (id) => page.querySelector(`#${id} .track`)
  const block = (id) => page.querySelector(`#${id}`)
  for (const id of EXTRA_ROWS) block(id).hidden = true
  let followedNow = []
  const hasCards = (id) => Boolean(track(id).querySelector('.card'))
  let loadedAt = 0
  // Langue du top changée : la rangée d'avant n'a plus lieu d'être.
  let stale = false
  let top = null
  let cats = null
  let more = false

  const keyOf = (el) => ['live', 'vod', 'cat', 'channel'].map((k) => el?.dataset?.[k] && `[data-${k}="${CSS.escape(el.dataset[k])}"]`).find(Boolean) ?? null
  // Dernière carte choisie : au retour d'un écran (lecteur…), l'accueil se
  // relit avant que le focus revienne ; c'est elle qu'on retrouve.
  let lastKey = null
  let lastRow = null
  root.addEventListener('focusin', (e) => {
    const key = keyOf(e.target)
    if (key) { lastKey = key; lastRow = e.target.closest('.block')?.id }
    stage.show(e.target.closest?.('.card'))
  })
  const fillStage = () => { if (!stage.isFilled || !page.contains(document.activeElement)) stage.show(page.querySelector('.card')) }

  /** Carte choisie remplacée par sa copie après une relecture. */
  function keepFocus(fn) {
    const a = document.activeElement
    const inPage = Boolean(a && page.contains(a))
    const key = inPage ? keyOf(a) : !a || a === document.body ? lastKey : null
    fn()
    fillStage()
    if (key && (!inPage || !a.isConnected) && !root.hidden) {
      // Un direct peut être dans deux rangées : la sienne d'abord.
      const twin = (lastRow && block(lastRow).querySelector(`.card${key}`)) || page.querySelector(`.card${key}`)
      if (twin) focusEl(twin)
    }
  }

  /** Suivis du compte connecté par code (Helix), du compte de la session web
   *  de l'iPhone (GQL) et de cette TV, sans doublon. Une source qui échoue
   *  (null) n'empêche pas les autres ; l'erreur ne s'affiche que si rien
   *  d'autre ne vient. */
  // Génération de la relecture (comme search.js) : la réponse la plus lente
  // gagnait — après une déconnexion, les suivis de l'ancien compte revenaient.
  let followedGen = 0
  async function loadFollowed({ keep = false } = {}) {
    const gen = ++followedGen
    const local = store.prefs.localFollows ?? []
    const lists = await Promise.all([
      user && hasTwitch() ? withAuth(() => api.getFollowedStreams(user.id)).catch(() => null) : [],
      hasTwitch() && webSession && !webSession.expired ? followedLiveByWebSession().catch(() => null) : [],
      hasTwitch() && local.length ? api.getLiveByLogins(local).catch(() => null) : [],
      hasKick() ? getKickFollowed().catch(() => null) : [],
    ])
    if (gen !== followedGen) return
    const streams = []
    const seen = new Set()
    for (const s of lists.flatMap((l) => l ?? [])) {
      if (s?.login && !seen.has(s.login)) { seen.add(s.login); streams.push(s) }
    }
    const failed = lists.some((l) => l === null)
    // Relecture ratée au retour sur l'accueil : les directs déjà là restent.
    if (failed && keep && !streams.length && hasCards('row-followed')) return
    block('row-followed').hidden = !streams.length && !failed
    streams.sort((a, b) => b.viewers - a.viewers)
    followedNow = streams
    keepFocus(() => {
      track('row-followed').innerHTML = streams.length ? streams.map(streamCard).join('')
        : errorHtml()
    })
  }

  function loadResume() {
    const items = store.history.filter((h) => h.type === 'vod').filter((h) => {
      const pos = store.getProgress(h.term)
      const len = store.getLength(h.term)
      return pos > 10 && (!len || pos < len - 30)
    }).slice(0, 15)
    block('row-resume').hidden = !hasTwitch() || !items.length
    keepFocus(() => {
      track('row-resume').innerHTML = items.map((h) => vodCard({ id: h.term, title: h.display, previewThumbnailURL: h.thumb }, { streamer: h.streamer || '' })).join('')
    })
  }

  async function loadTop({ keep = false } = {}) {
    try {
      const lang = topLangCode()
      const pg = await mixed(hasTwitch() && (() => api.getTopStreams(lang)), hasKick() && (() => getKickTop(lang)), zip)
      top = { twitch: pg.twitch, kick: pg.kick, seen: new Set(pg.items.map((s) => s.login)) }
      keepFocus(() => { track('row-top').innerHTML = pg.items.length ? pg.items.map(streamCard).join('') : emptyHtml(t('no_live')) })
    } catch {
      if (!keep || !hasCards('row-top')) track('row-top').innerHTML = errorHtml()
    }
  }

  async function loadCats({ keep = false } = {}) {
    try {
      const pg = await mixed(hasTwitch() && (() => api.getTopCategories()), hasKick() && (() => getKickCategories()))
      cats = { twitch: pg.twitch, kick: pg.kick }
      keepFocus(() => { track('row-cats').innerHTML = pg.items.map(categoryCard).join('') })
    } catch {
      if (!keep || !hasCards('row-cats')) track('row-cats').innerHTML = errorHtml()
    }
  }

  /** Rangées de Twitch : chaînes conseillées, catégories (celles des suivis
   *  d'abord) et sélections. Kick n'en a pas : ses directs des mêmes
   *  catégories s'y glissent. */
  async function twitchRows() {
    const code = lang().split('-')[0]
    const shelves = await getShelves(lang())
    const picks = shelves.collections
    const ids = [...new Set([...gamesOf(followedNow), ...shelves.categories.map((c) => c.id)])]
    const games = await getLiked(ids.slice(0, CATEGORY_ROWS), CATEGORY_ROWS, code)
    const hasChatting = games.rows.some((r) => r.category.id === JUST_CHATTING.category)
    const shown = picks.filter((s) => !(hasChatting && s.id === JUST_CHATTING.collection)).slice(0, COLLECTION_ROWS)
    const mainGames = shown.map((s) => gamesOf(s.streams)[0])
    const known = hasKick() ? await api.getCategoriesByIds([...new Set(mainGames.filter(Boolean))]).catch(() => []) : []
    const onKick = (slug) => (hasKick() && slug ? getKickTopOf(slug, code).catch(() => []) : [])
    const names = new Map(shelves.categories.map((c) => [c.id, c.name]))
    const [gamesKick, picksKick] = await Promise.all([
      Promise.all(games.rows.map((r) => onKick(r.category.slug))),
      Promise.all(mainGames.map((id) => onKick(known.find((c) => c.id === id)?.slug))),
    ])
    return [
      { id: 'row-liked', title: tt('tv_liked'), twitch: shelves.live, kick: [] },
      ...games.rows.map((r, i) => ({ id: `row-game-${i}`, title: names.get(r.category.id) ?? r.category.name, twitch: r.streams, kick: gamesKick[i] })),
      ...shown.map((s, i) => ({ id: `row-picks-${i}`, title: s.title, twitch: s.streams, kick: picksKick[i] })),
    ]
  }

  /** Kick seul : les directs de ses plus grandes catégories. */
  async function kickRows() {
    const found = (await getKickCategories()).items.slice(0, CATEGORY_ROWS)
    const lives = await Promise.all(found.map((c) => getKickTopOf(c.slug, lang().split('-')[0]).catch(() => [])))
    return found.map((c, i) => ({ id: `row-game-${i}`, title: c.name, twitch: [], kick: lives[i] }))
  }

  let extrasGen = 0
  async function loadExtras() {
    const gen = ++extrasGen
    const rows = await (hasTwitch() ? twitchRows() : kickRows()).catch(() => null)
    // En panne : les rangées déjà là restent.
    if (gen !== extrasGen || !rows) return
    // Un direct ne se montre que dans la première rangée qui l'a.
    const seen = new Set(followedNow.map((s) => s.login))
    const fresh = (list) => list.filter((s) => !seen.has(s.login))
    keepFocus(() => {
      for (const id of EXTRA_ROWS) {
        const row = rows.find((r) => r.id === id)
        const cards = row ? zip(fresh(row.twitch), fresh(row.kick)).slice(0, MAX_CARDS) : []
        block(id).hidden = cards.length < MIN_CARDS
        if (cards.length < MIN_CARDS) { track(id).innerHTML = ''; continue }
        for (const s of cards) seen.add(s.login)
        block(id).querySelector('.block-title').textContent = row.title
        track(id).innerHTML = cards.map(streamCard).join('')
      }
    })
  }

  /** `keep` : relecture (retour sur l'accueil) ; une panne garde l'affiché. */
  function loadAll({ keep = false } = {}) {
    loadedAt = Date.now()
    loadResume()
    const keepTop = keep && !stale
    stale = false
    return Promise.all([loadFollowed({ keep }).then(loadExtras), loadTop({ keep: keepTop }), loadCats({ keep })])
  }

  /** Un site en panne garde sa page : elle sera redemandée. */
  function advance(state, pg) {
    for (const site of ['twitch', 'kick']) if (pg[site] !== undefined) state[site] = pg[site]
  }

  /** Bout d'une rangée atteint : la page suivante, ajoutée à la suite. */
  async function loadMore(rowId) {
    if (more) return
    const state = rowId === 'row-top' ? top : rowId === 'row-cats' ? cats : null
    if (!state?.twitch && !state?.kick) return
    more = true
    try {
      if (rowId === 'row-top') {
        const lang = topLangCode()
        const pg = await mixed(state.twitch && (() => api.getTopStreams(lang, state.twitch)), state.kick && (() => getKickTop(lang, state.kick)), zip)
        advance(state, pg)
        const fresh = pg.items.filter((s) => !state.seen.has(s.login) && state.seen.add(s.login))
        track(rowId).insertAdjacentHTML('beforeend', fresh.map(streamCard).join(''))
      } else {
        const pg = await mixed(state.twitch && (() => api.getTopCategories(state.twitch)), state.kick && (() => getKickCategories(state.kick)))
        advance(state, pg)
        track(rowId).insertAdjacentHTML('beforeend', pg.items.map(categoryCard).join(''))
      }
    } catch {} finally { more = false }
  }

  root.addEventListener('click', (e) => {
    if (e.target.closest?.('[data-retry]')) loadAll()
  })
  // Quatre cartes avant le bout : la suite arrive avant qu'on l'atteigne.
  root.addEventListener('focusin', (e) => {
    const card = e.target.closest?.('.card')
    const row = card?.closest('.block')
    if (!row || (row.id !== 'row-top' && row.id !== 'row-cats')) return
    const cards = row.querySelectorAll('.card')
    if ([...cards].indexOf(card) >= cards.length - 4) loadMore(row.id)
  })

  loadAll()

  return {
    el: root,
    initial: () => page.querySelector('.card') ?? null,
    onShow() {
      if (Date.now() - loadedAt > STALE_MS) loadAll({ keep: true })
      else loadResume()
    },
    /** Retour sur l'accueil : tout en haut. */
    toTop() {
      shelves.scrollTop = 0
      for (const r of page.querySelectorAll('.row')) r.scrollLeft = 0
    },
    /** Compte connecté ou déconnecté, suivis changés : la rangée relue. */
    refreshFollowed: () => loadFollowed(),
    /** Langue du top changée : tout est relu au prochain affichage. */
    markStale() { loadedAt = 0; stale = true },
  }
}
