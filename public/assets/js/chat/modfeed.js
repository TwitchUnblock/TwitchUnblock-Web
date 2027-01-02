// ═══════════════════════════════════════════════════════════════════════════
//  Flux des modérateurs : messages retenus par AutoMod (à autoriser ou
//  refuser) et journal des actions des modos, par l'EventSub de Twitch en
//  WebSocket, au nom du compte modérateur.
//
//  L'IRC ne donne ni l'un ni l'autre. Seulement depuis l'ouverture du chat :
//  Twitch ne rejoue rien, et il ne donne pas la liste des messages déjà
//  retenus. Une connexion par chat ouvert en modérateur (Twitch en accepte
//  3 par compte) ; coupée, elle se rouvre et se réabonne.
// ═══════════════════════════════════════════════════════════════════════════

import { subscribeEventSub } from '../api.js'
import { logError } from '../errlog.js'

const URL = 'wss://eventsub.wss.twitch.tv/ws?keepalive_timeout_seconds=30'
/** Attente entre deux essais (ms), doublée à chaque échec. */
const RETRY_MIN = 2000
const RETRY_MAX = 60000

export class ModFeed {
  /** `subs` : [{ type, version }] ; `condition` : broadcaster et modérateur ;
   *  `onEvent(type, event)` ; `onReady(acceptés)` : les abonnements que
   *  Twitch a pris, à chaque (re)connexion. */
  constructor({ subs, condition, onEvent, onReady }) {
    this.o = { subs, condition, onEvent, onReady }
    this.ws = null
    this.stopped = false
    this.wait = RETRY_MIN
    this.retryTimer = 0
    this.aliveTimer = 0
  }

  start() {
    if (this.stopped) return
    this.closeSocket()
    let ws
    try { ws = new WebSocket(URL) } catch (e) { logError('réseau', `eventsub : ${e?.message || e}`); this.retry(); return }
    this.ws = ws
    ws.onmessage = (e) => { if (this.ws === ws) void this.onMessage(e) }
    ws.onclose = () => { if (this.ws === ws) { this.ws = null; this.retry() } }
  }

  stop() {
    this.stopped = true
    clearTimeout(this.retryTimer)
    this.closeSocket()
  }

  closeSocket() {
    clearTimeout(this.aliveTimer)
    const ws = this.ws
    this.ws = null
    if (ws) { ws.onclose = null; ws.onmessage = null; try { ws.close() } catch {} }
  }

  retry() {
    clearTimeout(this.aliveTimer)
    if (this.stopped) return
    clearTimeout(this.retryTimer)
    this.retryTimer = setTimeout(() => this.start(), this.wait)
    this.wait = Math.min(RETRY_MAX, this.wait * 2)
  }

  /** Ni message ni « keepalive » dans le délai annoncé : connexion perdue. */
  arm(seconds) {
    clearTimeout(this.aliveTimer)
    this.aliveTimer = setTimeout(() => { this.closeSocket(); this.retry() }, ((seconds || 30) + 10) * 1000)
  }

  async onMessage(e) {
    let m
    try { m = JSON.parse(e.data) } catch { return }
    const type = m?.metadata?.message_type
    if (type === 'session_welcome') {
      const session = m.payload?.session
      this.arm(session?.keepalive_timeout_seconds)
      const id = session?.id
      if (!id) return
      // Twitch ferme la connexion sans abonnement dans les 10 s.
      const results = await Promise.all(this.o.subs.map((s) =>
        subscribeEventSub(s.type, s.version, this.o.condition, id).then((r) => r.ok, () => false)))
      if (this.stopped) return
      if (results.some(Boolean)) this.wait = RETRY_MIN
      this.o.onReady?.(this.o.subs.filter((_, i) => results[i]).map((s) => s.type))
      // Aucun accepté (droit retiré, trop de connexions) : inutile d'insister.
      if (!results.some(Boolean)) this.stop()
    } else if (type === 'session_keepalive') {
      this.arm(m.payload?.session?.keepalive_timeout_seconds)
    } else if (type === 'notification') {
      this.arm()
      const event = m.payload?.event
      const sub = m.payload?.subscription?.type ?? m.metadata?.subscription_type
      if (event && sub) this.o.onEvent(sub, event)
    } else if (type === 'session_reconnect') {
      // Nouvelle session, abonnements refaits : le plus simple, pour un
      // flux qui ne rejoue rien de toute façon.
      this.wait = RETRY_MIN
      this.start()
    }
  }
}
