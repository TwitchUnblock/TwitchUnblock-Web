// ═══════════════════════════════════════════════════════════════════════════
//  Panneaux d'extensions d'une chaîne (« À propos »).
//
//  Twitch ne fait tourner les extensions que sur twitch.tv. Quatre sont
//  dessinées ici à partir de données publiques : classements StreamElements,
//  meilleurs soutiens (bits, abos offerts), heures de live habituelles et
//  emotes de la chaîne. Les autres : leur image d'exemple et un bouton qui
//  ouvre le panneau sur Twitch. Comme la nouvelle interface (widgets.ts).
// ═══════════════════════════════════════════════════════════════════════════

import { gql } from './api.js'
import { thirdPartyEmotes } from './chat/emotes.js'
import { KNOWN_BOTS, timeLabel } from './chat/view.js'
import { lang, t } from './i18n.js'
import { esc, formatViewers, icon } from './util.js'

const TOP = 10
const HOUR = 3_600_000
/** Lives plus vieux que 60 jours : ignorés pour les heures habituelles. */
const RECENT = 60 * 24 * HOUR
/** Barre de Twitch sous le panneau, dans sa fenêtre. */
const POPUP_BAR = 30

/** Panneaux d'extension actifs de la chaîne et ordre de tous les panneaux
 *  (le moteur ne lit que ceux en texte), ou null. */
export async function getExtensionPanels(login) {
  const data = await gql(`query($l: String!) { user(login: $l) {
    id
    panels { id ... on ExtensionPanel { slotID } }
    channel { selfInstalledExtensions { installation {
      activationConfig { slot anchor state }
      extension { name clientID summary iconURLs { square100 } screenshotURLs views { panel { height } } }
    } } }
  } }`, { l: login }).catch(() => null)
  const user = data?.user
  if (!Array.isArray(user?.panels)) return null
  const active = new Map((user.channel?.selfInstalledExtensions ?? [])
    .map((x) => x?.installation)
    .filter((i) => i?.activationConfig?.anchor === 'PANEL' && i.activationConfig.state === 'ACTIVE' && i.extension)
    .map((i) => [i.activationConfig.slot, i.extension]))
  const panels = new Map()
  for (const { id, slotID } of user.panels) {
    const e = slotID ? active.get(slotID) : null
    if (!e) continue
    panels.set(id, {
      type: 'EXTENSION', id, name: String(e.name ?? ''), summary: String(e.summary ?? ''),
      icon: e.iconURLs?.square100 ?? '', screenshots: (e.screenshotURLs ?? []).filter((u) => /^https:\/\//.test(u)),
      url: `https://www.twitch.tv/popout/${login}/extensions/${e.clientID}/panel`,
      clientID: String(e.clientID ?? ''), login, channelId: user.id, height: e.views?.panel?.height ?? 500,
    })
  }
  return { order: user.panels.map((p) => p.id), panels }
}

/** Panneaux en texte et d'extension dans l'ordre de la chaîne. */
export function mergePanels(texts, ext) {
  if (!ext) return texts
  const byId = new Map(texts.map((p) => [p.id, p]))
  return ext.order.flatMap((id) => byId.get(id) ?? ext.panels.get(id) ?? [])
}

// ── Dessinées ici ──────────────────────────────────────────────────────────
const LOADERS = {
  uaw3vx1k0ttq74u9b2zfvt768eebh1: streamElements,
  wi08ebtatdc7oj83wtl9uxwz807l8b: topSupporters,
  '6t1ip2ejuoshyb63c9rq9rvacageuk': liveHours,
  '3yumzvi6r4wfycsk7vt1kbtto9s0n3': channelEmotes,
}
const canDraw = (p) => Object.hasOwn(LOADERS, p.clientID)

const twitchImage = (id) => `https://static-cdn.jtvnw.net/emoticons/v2/${id}/default/dark/2.0`
const rankings = (all) => {
  const filled = all.map((r) => ({ ...r, rows: r.rows.slice(0, TOP) })).filter((r) => r.rows.length)
  return filled.length ? { kind: 'rankings', rankings: filled } : null
}

const EMOTE_IMAGES = {
  twitchEmotes: twitchImage,
  bttvEmotes: (id) => `https://cdn.betterttv.net/emote/${id}/2x`,
  ffzEmotes: (id) => `https://cdn.frankerfacez.com/emote/${id}/2`,
  sevenTVEmotes: (id) => `https://cdn.7tv.app/emote/${id}/2x.webp`,
}

async function elements(path) {
  try {
    const res = await fetch(`https://api.streamelements.com/kappa/v2/${path}`, { signal: AbortSignal.timeout(8000) })
    return res.ok ? await res.json() : null
  } catch { return null }
}

const people = (users = []) => users
  .filter((u) => u?.points > 0 && !KNOWN_BOTS.has(u.username))
  .map((u) => ({ name: String(u.username), value: u.points }))

const topEmotes = (stats) => Object.keys(EMOTE_IMAGES)
  .flatMap((from) => (stats?.[from] ?? []).map((e) => ({ name: String(e.emote), value: e.amount, image: EMOTE_IMAGES[from](e.id) })))
  .sort((a, b) => b.value - a.value)

async function streamElements({ login, channelId }) {
  const channel = await elements(`channels/${login}`)
  if (channel?.providerId !== channelId) return null
  const [loyalty, now, always, stats] = await Promise.all([
    elements(`loyalty/${channel._id}`),
    elements(`points/${channel._id}/top?limit=25&offset=0`),
    elements(`points/${channel._id}/alltime?limit=25`),
    elements(`chatstats/${login}/stats?limit=25`),
  ])
  const hasPoints = loyalty?.loyalty?.enabled
  return rankings([
    { id: 'points', rows: hasPoints ? people(now?.users) : [] },
    { id: 'alltime', rows: hasPoints ? people(always?.users) : [] },
    { id: 'chatters', rows: people(stats?.chatters?.map((c) => ({ username: c.name, points: c.amount }))) },
    { id: 'emotes', rows: topEmotes(stats) },
  ])
}

// Streamlabs : ses points sont privés, les bits et les abos offerts de
// Twitch ne le sont pas.
async function topSupporters({ login }) {
  const who = 'id items { edges { node { ... on UserLeaderboardItem { score user { login displayName } } } } }'
  const data = await gql(`query($l: String!) { user(login: $l) { channel { leaderboardSet { bits { ${who} } subGift { ${who} } } } } }`, { l: login }).catch(() => null)
  const set = data?.user?.channel?.leaderboardSet
  return rankings([leaders('cheers', set?.bits), leaders('gifters', set?.subGift)])
}

function leaders(id, board) {
  // Les abos offerts par Twitch lui-même ne comptent pas.
  const rows = (board?.items?.edges ?? []).flatMap(({ node }) => (
    node?.score && node.user && node.user.login !== 'twitch' ? [{ name: String(node.user.displayName), value: node.score }] : []))
  return { id, rows, period: /-(DAY|WEEK|MONTH)-/.exec(board?.id ?? '')?.[1] }
}

async function liveHours({ login }) {
  const data = await gql(`query($l: String!) { user(login: $l) {
    videos(first: 100, type: ARCHIVE, sort: TIME) { edges { node { recordedAt lengthSeconds } } }
  } }`, { l: login }).catch(() => null)
  const lives = (data?.user?.videos?.edges ?? [])
    .map(({ node }) => ({ start: Date.parse(node?.recordedAt), length: (node?.lengthSeconds ?? 0) * 1000 }))
    .filter((x) => x.start > Date.now() - RECENT)
  return lives.length ? { kind: 'hours', days: hourShares(lives, Date.now()) } : null
}

const week = () => Array.from({ length: 7 }, () => Array(24).fill(0))

/** Du lundi, la part de chaque heure passée en live, de 0 à 1. */
function hourShares(lives, now) {
  const live = week()
  const all = week()
  const add = (to, start, end) => {
    for (let at = new Date(start).setMinutes(0, 0, 0); at < end; at += HOUR) {
      const hour = new Date(at)
      to[(hour.getDay() + 6) % 7][hour.getHours()] += Math.min(end, at + HOUR) - Math.max(start, at)
    }
  }
  for (const { start, length } of lives) add(live, start, Math.min(now, start + length))
  add(all, Math.min(...lives.map((x) => x.start)), now)
  return live.map((day, d) => day.map((time, h) => (all[d][h] ? Math.min(1, time / all[d][h]) : 0)))
}

const fromTwitch = (emotes) => (emotes ?? []).map((e) => ({ id: e.id, name: e.token, url: twitchImage(e.id) }))

async function channelEmotes({ login, channelId }) {
  const [data, others] = await Promise.all([
    gql(`query($l: String!) { user(login: $l) {
      subscriptionProducts { tier emotes { id token type } }
      cheer {
        badgeTierEmotes(filter: ALL) { id token type }
        emotes { id prefix type tiers { bits images(theme: DARK, isAnimated: true, dpiScale: 2) { url } } }
      }
      channel { localEmoteSets { emotes { id token type } } }
    } }`, { l: login }).catch(() => null),
    thirdPartyEmotes(channelId, login).catch(() => ({ bttv: [], ffz: [] })),
  ])
  const user = data?.user
  const local = (user?.channel?.localEmoteSets ?? []).flatMap((s) => s?.emotes ?? [])
  const cheers = (user?.cheer?.emotes ?? []).filter((c) => c?.type === 'CUSTOM')
  const groups = [
    ...(user?.subscriptionProducts ?? [])
      .map((p) => ({ kind: 'tier', tier: Number(p.tier) / 1000, emotes: fromTwitch(p.emotes) }))
      .sort((a, b) => a.tier - b.tier),
    { kind: 'follower', emotes: fromTwitch(local.filter((e) => e.type === 'FOLLOWER')) },
    { kind: 'bits', emotes: fromTwitch(user?.cheer?.badgeTierEmotes) },
    { kind: 'cheer', emotes: cheers.flatMap((c) => c.tiers.map((x) => ({ id: c.id + x.bits, name: c.prefix + x.bits, url: x.images?.[0]?.url ?? '' }))) },
    { kind: 'bttv', emotes: others.bttv ?? [] },
    { kind: 'ffz', emotes: others.ffz ?? [] },
  ]
  const filled = groups.filter((g) => g.emotes.length)
  return filled.length ? { kind: 'emotes', groups: filled } : null
}

// ── Rendu ──────────────────────────────────────────────────────────────────
const rankingLabel = (id) => (id === 'cheers' ? 'Bits' : t(`ext_rank_${id}`))
const number = (n, o) => { try { return new Intl.NumberFormat(lang(), o).format(n) } catch { return String(n) } }

function rankingsHtml(list) {
  const tabs = list.length > 1
    ? `<div class="segmented sm ext-tabs" role="tablist" aria-label="${esc(t('ext_rankings'))}">${list.map((r, i) => `<button type="button" role="tab" data-rank="${i}" aria-selected="${i === 0}"${i === 0 ? ' class="active"' : ''}>${esc(rankingLabel(r.id))}</button>`).join('')}</div>`
    : ''
  return `<div class="ext-card ext-rankings">${tabs}${list.map((r, i) => `<div class="ext-rank" data-page="${i}"${i ? ' hidden' : ''}>
      ${r.period || list.length === 1 ? `<p class="ext-note">${esc([list.length === 1 && rankingLabel(r.id), r.period && t(`ext_period_${r.period}`)].filter(Boolean).join(' · '))}</p>` : ''}
      <ol>${r.rows.map((row, n) => `<li><span class="ext-n">${n + 1}</span>${row.image ? `<img src="${esc(row.image)}" alt="" loading="lazy" decoding="async">` : ''}<span class="ext-name" title="${esc(row.name)}">${esc(row.name)}</span><span class="ext-val" title="${esc(number(row.value))}">${esc(formatViewers(row.value))}</span></li>`).join('')}</ol>
    </div>`).join('')}</div>`
}

// Un lundi.
const MONDAY = new Date(2024, 0, 1)
const dateOf = (day, hour) => new Date(MONDAY.getFullYear(), MONDAY.getMonth(), MONDAY.getDate() + day, hour)

function hoursHtml(days) {
  const now = new Date()
  const today = (now.getDay() + 6) % 7
  const most = Math.max(...days.flat()) || 1
  const short = new Intl.DateTimeFormat(lang(), { weekday: 'short' })
  const long = new Intl.DateTimeFormat(lang(), { weekday: 'long' })
  return `<div class="ext-card ext-hours" role="group" aria-label="${esc(t('ext_usual_hours'))}">
    <p class="ext-note">${esc(t('ext_usual_hours'))}</p>
    ${days.map((hours, day) => `<div class="ext-day"><span class="ext-dname${day === today ? ' today' : ''}">${esc(short.format(dateOf(day, 0)))}</span><div class="ext-cells">${hours.map((share, hour) => `<span title="${esc(`${long.format(dateOf(day, hour))}, ${timeLabel(dateOf(day, hour).getTime())} : ${number(share, { style: 'percent' })}`)}"${day === today && hour === now.getHours() ? ' class="now"' : ''} style="background:color-mix(in oklab, var(--primary) ${Math.round(share / most * 100)}%, var(--surface))"></span>`).join('')}</div></div>`).join('')}
    <div class="ext-axis" aria-hidden="true">${[0, 6, 12, 18].map((h) => `<span>${esc(timeLabel(dateOf(0, h).getTime()).replace(':00', ''))}</span>`).join('')}</div>
  </div>`
}

const GROUPS = { bits: 'Bits', cheer: 'Cheermotes', bttv: 'BetterTTV', ffz: 'FrankerFaceZ' }
const groupTitle = (g) => (g.kind === 'tier' ? t('ext_emotes_tier', { n: g.tier }) : g.kind === 'follower' ? t('ext_emotes_follower') : GROUPS[g.kind])

function emotesHtml(groups) {
  return `<div class="ext-card ext-emotes">${groups.map((g) => `<section><h5>${esc(groupTitle(g))}</h5><ul>${g.emotes.filter((e) => /^https:\/\//.test(e.url)).map((e) => `<li title="${esc(e.name)}"><img src="${esc(e.url)}" alt="${esc(e.name)}" loading="lazy" decoding="async"></li>`).join('')}</ul></section>`).join('')}</div>`
}

/** Ce qui ne marche que sur Twitch : une image d'exemple et le bouton. */
function sampleHtml(p) {
  const picture = p.screenshots[0]
  const visual = picture
    ? `<img class="ext-shot" src="${esc(picture)}" alt="" width="1024" height="768" loading="lazy" decoding="async" data-shots="${esc(JSON.stringify(p.screenshots.slice(1)))}">`
    : `<span class="ext-icon">${p.icon && /^https:\/\//.test(p.icon) ? `<img src="${esc(p.icon)}" alt="" decoding="async">` : icon('grid', 36)}</span>`
  return `<div class="ext-card ext-sample">
    <a href="${esc(p.url)}" target="_blank" rel="noopener noreferrer" aria-hidden="true" tabindex="-1" data-ext-open>${visual}</a>
    <div class="ext-foot">
      ${p.summary ? `<p class="ext-summary">${esc(p.summary)}</p>` : ''}
      ${picture ? `<p class="ext-note">${esc(t('ext_sample'))}</p>` : ''}
      <a class="btn sm ext-open" href="${esc(p.url)}" target="_blank" rel="noopener noreferrer" data-ext-open>${esc(t('ext_open_panel'))}</a>
    </div>
  </div>`
}

/** Carte d'un panneau d'extension ; `fillExtensions` la complète. */
export function extensionCard(p) {
  return `<article class="panel ext-panel" data-ext-id="${esc(p.id)}">
    <h4>${esc(p.name)}</h4>
    <div class="ext-body">${canDraw(p) ? '<div class="ext-card ext-skel"></div>' : sampleHtml(p)}</div>
  </article>`
}

/** Dessine les panneaux connus, et branche onglets, images et fenêtres. */
export function fillExtensions(root, panels) {
  for (const p of panels) {
    if (p.type !== 'EXTENSION') continue
    const card = root.querySelector(`[data-ext-id="${CSS.escape(p.id)}"]`)
    if (!card) continue
    card.addEventListener('click', (e) => onCardClick(e, card, p))
    // Image d'exemple qui ne charge pas : la suivante, puis l'icône.
    card.addEventListener('error', (e) => {
      const img = e.target
      if (!(img instanceof HTMLImageElement)) return
      if (img.classList.contains('ext-shot')) {
        const rest = JSON.parse(img.dataset.shots || '[]')
        if (rest.length) { img.dataset.shots = JSON.stringify(rest.slice(1)); img.src = rest[0]; return }
        img.replaceWith(Object.assign(document.createElement('span'), { className: 'ext-icon', innerHTML: icon('grid', 36) }))
      } else img.remove()
    }, true)
    if (!canDraw(p)) continue
    LOADERS[p.clientID](p).catch(() => null).then((w) => {
      const body = card.querySelector('.ext-body')
      if (!body?.isConnected) return
      body.innerHTML = !w ? sampleHtml(p)
        : w.kind === 'emotes' ? emotesHtml(w.groups)
        : w.kind === 'hours' ? hoursHtml(w.days)
        : rankingsHtml(w.rankings)
    })
  }
}

function onCardClick(e, card, p) {
  const tab = e.target.closest('[data-rank]')
  if (tab) {
    for (const b of card.querySelectorAll('[data-rank]')) { const on = b === tab; b.classList.toggle('active', on); b.setAttribute('aria-selected', String(on)) }
    for (const page of card.querySelectorAll('[data-page]')) page.hidden = page.dataset.page !== tab.dataset.rank
    return
  }
  // Twitch refuse d'être chargé dans un cadre : une petite fenêtre posée sur
  // la carte est ce qui s'en approche le plus (pas au toucher).
  const open = e.target.closest('[data-ext-open]')
  if (!open || matchMedia('(pointer: coarse)').matches || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
  e.preventDefault()
  const { left, top, width } = card.getBoundingClientRect()
  const x = Math.round(window.screenX + left)
  const y = Math.round(window.screenY + window.outerHeight - window.innerHeight + Math.max(0, top))
  window.open(p.url, '_blank', `popup,noopener,noreferrer,width=${Math.round(width)},height=${p.height + POPUP_BAR},left=${x},top=${y}`)
}
