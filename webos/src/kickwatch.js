// a Kick live, through Kick's own player. it takes no orders: pausing takes it away, playing brings it back
import { store } from '../../public/assets/js/store.js'
import { t } from '../../public/assets/js/i18n.js'
import { esc, formatViewers, icon, uptimeSince } from '../../public/assets/js/util.js'
import { TvChat } from './chat.js'
import { getKickChannel, kickLogin } from './kick.js'
import { openKickChat } from './kickchat.js'
import { focusEl, restoreFocus, sinceKey } from './nav.js'
import { actions, el } from './ui.js'
import { tt } from './strings.js'

const HIDE_MS = 5000
const INFO_MS = 60_000

export function kickWatchScreen(slug) {
  const root = el(`<div class="screen watch">
    <div class="pv-stage">
      <div class="player"></div>
      <div class="pv-ui">
        <div class="pv-top">
          <img class="pv-avatar" alt="" hidden>
          <div class="pv-top-text"><b class="pv-name"></b><span class="pv-title"></span><span class="pv-sub"></span></div>
          <span class="pv-badge">${esc(t('live_now'))}</span>
        </div>
        <div class="pv-bottom"><div class="pv-bar"></div></div>
      </div>
      <div class="pv-big">${icon('play', 64)}</div>
      <div class="pv-loading"><span></span></div>
      <div class="pv-msg" hidden><p class="pv-msg-text"></p><div class="pv-msg-actions"></div></div>
    </div>
    <div class="pv-chat"></div>
  </div>`)
  const $ = (s) => root.querySelector(s)
  const host = $('.player')
  const bar = $('.pv-bar')
  const msg = $('.pv-msg')
  const chat = new TvChat($('.pv-chat'), { getDelay: () => 0 })
  let frame = null
  let channel = null
  let run = 0
  let misses = 0
  let hideTimer = 0
  let infoTimer = 0
  let clock = 0

  const isOn = () => root.classList.contains('ui')

  function drop() {
    frame?.remove()
    frame = null
  }

  function play() {
    drop()
    frame = document.createElement('iframe')
    frame.className = 'kick-frame'
    frame.tabIndex = -1
    frame.allow = 'autoplay; encrypted-media'
    frame.src = `https://player.kick.com/${channel.slug}?autoplay=true&muted=false`
    host.append(frame)
    paint()
  }

  function toggle() {
    if (!channel?.stream || !msg.hidden) return
    if (!frame) {
      play()
      return hideSoon()
    }
    drop()
    paint()
    showUI()
  }

  function paint() {
    const focused = document.activeElement?.closest?.('.pv-btn')?.dataset.act
    const btn = (act, ic, label, cls = '') => `<button class="pv-btn ${cls}" type="button" data-act="${act}">${icon(ic, 30)}<span>${esc(label)}</span></button>`
    const hasChat = store.prefs.chatOpen !== false
    bar.innerHTML = btn('play', frame ? 'pause' : 'play', t(frame ? 'pause' : 'play'), 'main')
      + btn('chat', 'chat', tt(hasChat ? 'tv_hide_chat' : 'tv_show_chat'))
      + btn('channel', 'user', tt('tv_open_channel'))
    if (focused && isOn()) focusEl(bar.querySelector(`[data-act="${focused}"]`), { reveal: false })
    root.classList.toggle('chat-on', hasChat)
    root.classList.toggle('paused', !frame && Boolean(channel?.stream) && msg.hidden && $('.pv-loading').hidden)
    root.classList.toggle('chat-left', store.prefs.tvChatSide === 'left')
    for (const size of ['s', 'm', 'l']) root.classList.toggle(`chat-${size}`, size === (store.prefs.tvChatSize || 'm'))
  }

  function paintInfo() {
    const s = channel?.stream
    if (!s) return
    $('.pv-name').textContent = channel.name
    $('.pv-title').textContent = s.title
    $('.pv-sub').textContent = [s.game, `${formatViewers(s.viewers)} ${t('viewers')}`, uptimeSince(s.startedAt)].filter(Boolean).join(' · ')
    const avatar = $('.pv-avatar')
    avatar.hidden = !channel.avatar
    if (channel.avatar && avatar.src !== channel.avatar) avatar.src = channel.avatar
  }

  function showUI() {
    if (!channel || !msg.hidden) return
    root.classList.add('ui')
    paintInfo()
    if (!bar.contains(document.activeElement)) focusEl(bar.querySelector('.pv-btn'), { reveal: false })
    hideSoon()
  }

  function hideUI() {
    root.classList.remove('ui')
    clearTimeout(hideTimer)
  }

  function hideSoon() {
    clearTimeout(hideTimer)
    hideTimer = setTimeout(() => {
      if (!frame) return
      if (sinceKey() < HIDE_MS - 100) hideSoon()
      else hideUI()
    }, HIDE_MS)
  }

  function showMessage(text, canRetry) {
    drop()
    chat.close()
    hideUI()
    clearInterval(infoTimer)
    $('.pv-loading').hidden = true
    $('.pv-msg-text').textContent = text
    $('.pv-msg-actions').innerHTML = [
      canRetry ? `<button class="btn primary" type="button" data-act="retry">${esc(tt('tv_retry'))}</button>` : '',
      channel ? `<button class="btn" type="button" data-act="channel">${esc(tt('tv_open_channel'))}</button>` : '',
      `<button class="btn" type="button" data-act="close">${esc(t('back'))}</button>`,
    ].join('')
    msg.hidden = false
    root.classList.remove('paused')
    focusEl(msg.querySelector('.btn'), { reveal: false })
  }

  async function start() {
    stop()
    const mine = ++run
    msg.hidden = true
    $('.pv-loading').hidden = false
    paint()
    const found = await getKickChannel(slug).catch(() => undefined)
    if (mine !== run) return
    channel = found ?? null
    if (!channel) return showMessage(t(found === null ? 'not_found' : 'err_network'), found === undefined)
    if (!channel.stream) return showMessage(t('offline'), false)
    $('.pv-loading').hidden = true
    misses = 0
    // the app went to the background while it loaded
    if (document.hidden) paint()
    else play()
    openKickChat(chat, channel)
    showUI()
    clock = setInterval(() => { if (isOn()) paintInfo() }, 1000)
    infoTimer = setInterval(async () => {
      if (document.hidden) return
      const fresh = await getKickChannel(slug).catch(() => null)
      if (mine !== run || !fresh) return
      // a single miss can be a short drop
      misses = fresh.stream ? 0 : misses + 1
      if (misses > 1) return showMessage(tt('tv_live_ended'), false)
      if (fresh.stream) channel = fresh
    }, INFO_MS)
  }

  function stop() {
    run++
    clearInterval(infoTimer)
    clearInterval(clock)
    drop()
    chat.close()
    hideUI()
  }

  root.addEventListener('click', (e) => {
    switch (e.target.closest?.('[data-act]')?.dataset.act) {
      case 'play': toggle(); break
      case 'chat':
        store.prefs.chatOpen = store.prefs.chatOpen === false
        store.savePrefs()
        paint()
        break
      case 'channel': actions.openChannel?.(kickLogin(slug), { fromPlayer: true }); return
      case 'retry': start(); return
      case 'close': actions.back?.(); return
      default: return
    }
    hideSoon()
  })
  // the remote's keys would stay in Kick's frame
  const keepKeys = () => setTimeout(() => {
    if (frame && document.activeElement === frame) { frame.blur(); window.focus(); restoreFocus() }
  })
  const onHidden = () => { if (document.hidden && frame) { drop(); paint() } }

  return {
    el: root,
    initial: () => (msg.hidden ? null : msg.querySelector('.btn')),
    onShow() {
      window.addEventListener('blur', keepKeys)
      document.addEventListener('visibilitychange', onHidden)
      start()
    },
    onHide() { stop() },
    onKey(k) {
      if (k === 'playpause' || (k === 'play' && !frame) || (k === 'pause' && frame)) { toggle(); return true }
      if (k === 'stop') { actions.back?.(); return true }
      if (!msg.hidden || k === 'back') return false
      if (!isOn()) { showUI(); return true }
      hideSoon()
      return false
    },
    onBack() {
      if (!isOn() || !frame) return false
      hideUI()
      return true
    },
    destroy() {
      window.removeEventListener('blur', keepKeys)
      document.removeEventListener('visibilitychange', onHidden)
      stop()
    },
  }
}
