// Kick's chat, drawn by the TV's: client/src/chat/kick-chat.ts, only to read
import { fromVodComment, readableColor, tokenizeSegment } from '../../public/assets/js/chat/message.js'
import { t } from '../../public/assets/js/i18n.js'
import { ask } from './kick.js'

// Kick renews its answer every 10 s: half of that, not to miss one
const EVERY_MS = 5_000
const SPREAD_MS = 8_000
const MAX_IDS = 200
const EMOTE = /\[emote:(\d+):([^\]]*)\]/

// split leaves the id and the name of each emote between the texts
function tokensOf(content) {
  const parts = content.split(EMOTE)
  return parts.flatMap((part, i) => {
    if (i % 3 === 0) return tokenizeSegment(part, undefined, null, 'kick')
    if (i % 3 === 2) return []
    return [{ kind: 'emote', emote: { id: part, name: parts[i + 1] || part, url: `https://files.kick.com/emotes/${part}/fullsize`, source: 'kick' } }]
  })
}

function badgesOf({ badges, badges_v2: extra }, own) {
  const months = badges?.find((b) => b.type === 'subscriber')?.count
  const sub = months === undefined ? undefined : own.find((b) => b.months <= months)
  return [...(sub ? [{ url: sub.url }] : []), ...(extra ?? []).filter((b) => b.selected !== false && b.image_url).map((b) => ({ url: b.image_url }))]
}

function messageOf(m, badges) {
  const login = m.sender.username.toLowerCase()
  const blank = fromVodComment({ id: m.id, commenter: { login, displayName: m.sender.username }, createdAt: m.created_at }, undefined)
  return { ...blank, color: readableColor(m.sender.identity.color) ?? blank.color, offset: null, badgeList: badgesOf(m.sender.identity, badges), tokens: tokensOf(m.content) }
}

export function openKickChat(chat, { id, badges }) {
  chat.close()
  chat.mode = 'kick'
  chat.el.title.textContent = t('chat')
  const seen = new Set()
  let isStopped = false
  let isAsking = false
  let hasRead = false

  const read = async () => {
    if (document.hidden || isAsking) return
    isAsking = true
    const answer = await ask(`api/v2/channels/${id}/messages`, { cache: 'no-store' }).catch(() => null)
    isAsking = false
    if (isStopped) return
    chat.setStatus(answer ? 'connected' : 'disconnected')
    const raw = (answer?.data?.messages ?? []).filter((m) => m.content && m.sender?.username && !seen.has(m.id)).reverse()
    if (!raw.length) return
    for (const m of raw) seen.add(m.id)
    for (const old of seen) { if (seen.size <= MAX_IDS) break; seen.delete(old) }
    const fresh = raw.map((m) => messageOf(m, badges)).filter((m) => !chat.filtered(m))
    if (!hasRead || !fresh.length) {
      hasRead = true
      chat.pending.push(...fresh)
      return
    }
    // they come together, but were not written together
    const start = fresh[0].timestamp
    const pace = Math.min(1, SPREAD_MS / Math.max(1, fresh[fresh.length - 1].timestamp - start))
    const from = Math.max(Date.now(), chat.waiting.length ? chat.waiting[chat.waiting.length - 1].at : 0)
    for (const msg of fresh) chat.waiting.push({ at: from + (msg.timestamp - start) * pace, msg })
  }
  const timer = setInterval(read, EVERY_MS)
  chat.client = { stop() { isStopped = true; clearInterval(timer) } }
  chat.run()
  void read()
}
