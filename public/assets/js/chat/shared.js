// ═══════════════════════════════════════════════════════════════════════════
//  Chat partagé (« Shared Chat » de Twitch) : les chaînes d'un direct en
//  commun mettent leurs chats ensemble.
//
//  - Dans le chat, un message venu d'une autre chaîne de la session porte les
//    tags IRC `source-room-id` (sa chaîne) et `source-id` (son id d'origine,
//    le même dans chaque chat de la session) : sharedTags.
//  - Les chaînes de la session : GQL public `sharedChatSession(channelID)`,
//    sans compte (vérifié le 02/01/2027 ; `user.sharedChatSession`, lui,
//    exige un compte). 15 alias par requête au plus (limite de Twitch).
//  - Cartes et colonne des suivies : « X et Y » pour les lives d'une même
//    session (wantCollabs, collabOf, collabLabel).
// ═══════════════════════════════════════════════════════════════════════════

import { gql } from '../api.js'
import { lang, t } from '../i18n.js'

/** Tags du chat partagé d'un message IRC : `sourceId` (id d'origine) et
 *  `fromRoom` (id de la chaîne d'origine, seulement si ce n'est pas celle
 *  du salon : un message de la chaîne elle-même porte aussi ces tags). */
export function sharedTags(tags) {
  const sourceId = tags?.['source-id'] || null
  const src = tags?.['source-room-id'] || ''
  const room = tags?.['room-id'] || ''
  return { sourceId, fromRoom: src && room && src !== room ? src : null }
}

/** Plus grand nombre d'alias dans une requête GQL de Twitch. */
const ALIASES = 15
const FIELDS = 'id status participants { status channel { id name displayName owner { profileImageURL(width: 50) } } }'

/** Réponse de Twitch → { id, channels: [{ id, login, name, avatar }] }, ou
 *  null sans session active d'au moins deux chaînes. */
export function sessionFrom(s) {
  if (!s || (s.status && s.status !== 'ACTIVE')) return null
  const channels = []
  for (const p of Array.isArray(s.participants) ? s.participants : []) {
    const c = p?.channel
    if (!c?.id || (p.status && p.status !== 'ACTIVE') || channels.some((x) => x.id === c.id)) continue
    const login = String(c.name || '').toLowerCase()
    channels.push({ id: String(c.id), login, name: c.displayName || c.name || login, avatar: c.owner?.profileImageURL || '' })
  }
  return channels.length > 1 ? { id: String(s.id || ''), channels } : null
}

/** Sessions de plusieurs chaînes (ids), par paquets de ALIASES : id →
 *  session (sessionFrom) ou null. Lève sur une panne réseau. */
async function readSessions(ids) {
  const out = new Map()
  for (let i = 0; i < ids.length; i += ALIASES) {
    const part = ids.slice(i, i + ALIASES)
    const vars = Object.fromEntries(part.map((id, j) => [`c${j}`, id]))
    const q = `query(${part.map((_, j) => `$c${j}: ID!`).join(', ')}) { ${part.map((_, j) => `s${j}: sharedChatSession(channelID: $c${j}) { ${FIELDS} }`).join(' ')} }`
    const data = await gql(q, vars)
    part.forEach((id, j) => out.set(id, sessionFrom(data?.[`s${j}`])))
  }
  return out
}

/** Session de la chaîne `channelId` (chat ouvert) : la session, null sans,
 *  undefined si Twitch n'a pas répondu. */
export async function sharedSession(channelId) {
  if (!channelId) return null
  try {
    const s = (await readSessions([String(channelId)])).get(String(channelId)) ?? null
    if (s) noteSession(s)
    return s
  } catch {
    return undefined
  }
}

// ── Cartes et colonne : « X et Y » ─────────────────────────────────────────
/** Relue au bout de COLLAB_TTL au plus tôt (une session dure des heures). */
const COLLAB_TTL = 180_000
/** login → { at, session, others } (others : les autres chaînes, gardées
 *  telles quelles pour que collabOf rende toujours le même tableau). */
const collabs = new Map()
/** login → id Twitch (ne change jamais). */
const ids = new Map()
const wanted = new Set()
const listeners = new Set()
let flushTimer = 0

const sig = (s) => (s ? `${s.id}:${s.channels.map((c) => c.id).join(',')}` : '')

function setCollab(login, session, at, changed) {
  const prev = collabs.get(login)
  const others = session ? session.channels.filter((c) => c.login !== login) : null
  const same = prev && sig(prev.session) === sig(session)
  collabs.set(login, { at, session, others: same ? prev.others : others })
  if (!same) changed.add(login)
}

/** Une session lue (chat ouvert, ou une carte) : toutes ses chaînes la
 *  connaissent, sans autre requête. */
function noteSession(s) {
  const changed = new Set()
  const at = Date.now()
  for (const c of s.channels) {
    if (c.login) { ids.set(c.login, c.id); setCollab(c.login, s, at, changed) }
  }
  notify(changed)
}

function notify(changed) {
  if (!changed.size) return
  for (const fn of listeners) { try { fn(changed) } catch { /* autre abonné */ } }
}

/** Ces lives (logins) sont affichés : leur session est demandée en fond si
 *  elle n'est pas connue ou a vieilli, par lots (une requête pour les ids,
 *  une par 15 chaînes). */
export function wantCollabs(logins) {
  const now = Date.now()
  for (const raw of logins) {
    const l = String(raw || '').toLowerCase()
    if (!/^[a-z0-9_]{1,25}$/.test(l)) continue
    const c = collabs.get(l)
    if (!c || now - c.at > COLLAB_TTL) wanted.add(l)
  }
  if (wanted.size && !flushTimer) flushTimer = setTimeout(flushCollabs, 400)
}

async function flushCollabs() {
  flushTimer = 0
  const logins = [...wanted].slice(0, 300)
  for (const l of logins) wanted.delete(l)
  if (wanted.size) flushTimer = setTimeout(flushCollabs, 400)
  const at = Date.now()
  // En cours : pas redemandées d'ici la réponse (ni après un échec, avant
  // COLLAB_TTL).
  for (const l of logins) if (!collabs.has(l)) collabs.set(l, { at, session: null, others: null })
  else collabs.get(l).at = at
  const changed = new Set()
  try {
    const missing = logins.filter((l) => !ids.has(l))
    for (let i = 0; i < missing.length; i += 100) {
      const data = await gql('query($l: [String!]) { users(logins: $l) { id login } }', { l: missing.slice(i, i + 100) })
      for (const u of data?.users ?? []) if (u?.id && u.login) ids.set(String(u.login).toLowerCase(), String(u.id))
    }
    const found = await readSessions([...new Set(logins.map((l) => ids.get(l)).filter(Boolean))])
    for (const l of logins) {
      const s = found.get(ids.get(l)) ?? null
      setCollab(l, s, at, changed)
      for (const c of s?.channels ?? []) if (c.login && c.login !== l) { ids.set(c.login, c.id); setCollab(c.login, s, at, changed) }
    }
  } catch { /* réseau : redemandé après COLLAB_TTL */ }
  notify(changed)
}

/** Les autres chaînes de la session du live `login` ([{ id, login, name,
 *  avatar }], toujours le même tableau tant qu'elle ne change pas), ou null. */
export function collabOf(login) {
  const c = collabs.get(String(login || '').toLowerCase())
  return c?.others?.length ? c.others : null
}

/** Appelé avec les logins dont la session a changé. Rend de quoi se désabonner. */
export function onCollabs(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

/** « alpha et bravo », « alpha et 2 autres » ; vide sans session. */
export function collabLabel(name, others) {
  if (!others?.length) return ''
  return others.length === 1
    ? t('collab_two', { a: name, b: others[0].name })
    : t('collab_more', { a: name, n: others.length })
}

/** Le libellé coupé autour du nom (qui reste un lien sur les cartes) :
 *  { before, after }, ou null sans session. */
export function collabParts(name, others) {
  const mark = '\u0000'
  const label = collabLabel(mark, others)
  if (!label.includes(mark)) return null
  const [before, after = ''] = label.split(mark)
  return { before, after }
}

/** Noms en liste (« X, Y et Z »), dans la langue du site. */
export function namesList(names) {
  try { return new Intl.ListFormat(lang(), { type: 'conjunction' }).format(names) } catch { return names.join(', ') }
}

/** « Chat partagé avec X et Y » : les autres chaînes. */
export function sharedWithText(others) {
  return others?.length ? t('shared_chat_with', { c: namesList(others.map((c) => c.name)) }) : ''
}
