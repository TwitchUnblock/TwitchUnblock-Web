// a Kick channel: its live and the follow kept on this TV. Kick shares no VODs without an account
import { t } from '../../../public/assets/js/i18n.js'
import { esc, formatViewers, icon, uptimeSince } from '../../../public/assets/js/util.js'
import { followsKick, getKickChannel, getKickLives, kickLogin, toggleKick } from '../kick.js'
import { focusEl } from '../nav.js'
import { actions, bindCards, errorHtml, gridHtml, loadingHtml, screenEl, siteBadge, streamCard } from '../ui.js'
import { tt } from '../strings.js'

export function kickChannelScreen(slug) {
  const root = screenEl('channel')
  const page = root.querySelector('.page')
  let channel = null
  let more = ''
  bindCards(root)

  function paint() {
    const { name, avatar, bio, stream: s } = channel
    const isOn = followsKick(slug)
    page.innerHTML = `<header class="hero" data-block>
      ${avatar ? `<span class="hero-pic"><img class="hero-avatar" src="${esc(avatar)}" alt="">${siteBadge(kickLogin(slug), true)}</span>` : ''}
      <div class="hero-text">
        <h1>${esc(name)}</h1>
        ${s ? `<p class="hero-live"><span class="badge red">${esc(t('live_now'))}</span> ${esc(s.title)}</p>
          <p class="hero-sub">${esc([s.game, `${formatViewers(s.viewers)} ${t('viewers')}`, uptimeSince(s.startedAt)].filter(Boolean).join(' · '))}</p>`
          : `<p class="hero-sub">${esc(t('offline'))}</p>`}
        ${bio ? `<p class="hero-bio">${esc(bio)}</p>` : ''}
        <div class="hero-actions">
          ${s ? `<button class="btn primary" type="button" data-watch>${icon('play', 28)}<span>${esc(t('watch_live'))}</span></button>` : ''}
          <button class="btn${isOn ? ' on' : ''}" type="button" data-follow>${icon(isOn ? 'check' : 'heart', 28)}<span>${esc(tt(isOn ? 'tv_unfollow_tv' : 'tv_follow_tv'))}</span></button>
        </div>
      </div></header>${more}`
  }

  async function load() {
    page.innerHTML = loadingHtml()
    const found = await getKickChannel(slug).catch(() => undefined)
    channel = found ?? null
    if (channel) paint()
    else page.innerHTML = errorHtml(t(found === null ? 'not_found' : 'err_network'))
    if (!root.hidden) focusEl(page.querySelector('.btn'))
    if (!channel?.stream || !channel.gameSlug) return
    const { items } = await getKickLives(channel.gameSlug).catch(() => ({ items: [] }))
    const others = items.filter((s) => s.login !== kickLogin(slug)).slice(0, 12)
    if (!others.length) return
    more = gridHtml('chan-more', channel.stream.game, others.map(streamCard).join(''))
    page.insertAdjacentHTML('beforeend', more)
  }

  root.addEventListener('click', (e) => {
    if (e.target.closest?.('[data-watch]')) actions.playLive?.(kickLogin(slug))
    else if (e.target.closest?.('[data-retry]')) load()
    else if (e.target.closest?.('[data-follow]')) {
      toggleKick(channel)
      paint()
      focusEl(page.querySelector('[data-follow]'), { reveal: false })
      actions.followsChanged?.()
    }
  })
  load()

  return { el: root, initial: () => page.querySelector('.btn') }
}
