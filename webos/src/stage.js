// the top of the home: a large picture and the details of the card chosen below
import { t } from '../../public/assets/js/i18n.js'
import { esc, formatViewers, thumb, uptimeSince } from '../../public/assets/js/util.js'
import { el, shownStreams, siteBadge } from './ui.js'

// passing over a row would ask for every picture
const SETTLE_MS = 220
// the ring moves first, a held arrow only writes the last card
const TEXT_MS = 70

const large = (url) => thumb(url, 1280, 720).replace('-440x248', '-1280x720').replace('height=360', 'height=720')
const viewers = (n) => `${formatViewers(n)} ${t('viewers')}`

function detailsOf(card) {
  const d = card.dataset
  const key = d.live || d.cat || d.vod
  if (d.live) {
    const s = shownStreams.get(d.live)
    return s && { key, picture: large(s.thumb), title: s.title || s.name, avatar: s.avatar, login: s.login, name: s.name, isLive: true, facts: [s.game, viewers(s.viewers), s.startedAt ? uptimeSince(s.startedAt) : ''] }
  }
  if (d.cat) return { key, picture: thumb(d.catBox, 720, 960), isBox: true, title: d.catName, login: d.cat, facts: [d.viewers ? viewers(Number(d.viewers)) : ''] }
  if (d.vod) return { key, picture: thumb(d.thumb, 1280, 720), title: d.title, name: d.streamer, facts: ['VOD'] }
  return null
}

export function createStage() {
  const root = el('<div class="stage"><div class="stage-pic"></div><div class="stage-text"></div></div>')
  const box = root.querySelector('.stage-pic')
  let shown = ''
  let timer = 0
  let textTimer = 0

  function swap(next) {
    const old = [...box.children]
    if (next) {
      box.append(next)
      next.getBoundingClientRect()
      next.classList.add('on')
    } else for (const img of old) img.classList.remove('on')
    setTimeout(() => { for (const img of old) img.remove() }, 400)
  }

  function paintPicture({ key, picture, isBox }) {
    if (!picture) { swap(null); return }
    const next = new Image()
    next.className = isBox ? 'is-box' : ''
    next.onload = () => { if (shown === key) swap(next) }
    next.onerror = () => { if (shown === key) swap(null) }
    next.src = picture
  }

  function paintText({ title, avatar, login, name, isLive, facts }) {
    root.querySelector('.stage-text').innerHTML = `
        <h1>${esc(title)}</h1>
        ${name ? `<p class="stage-name">${avatar ? `<span class="pic"><img class="avatar sm" src="${esc(avatar)}" alt="">${siteBadge(login)}</span>` : ''}<b>${esc(name)}</b></p>` : ''}
        <p class="stage-facts">${isLive ? `<span class="badge red">${esc(t('live_now'))}</span>` : ''}${esc(facts.filter(Boolean).join(' · '))}</p>`
  }

  return {
    el: root,
    get isFilled() { return shown !== '' },
    show(card) {
      const details = card && detailsOf(card)
      if (!details || details.key === shown) return
      const isFirst = !shown
      shown = details.key
      clearTimeout(textTimer)
      if (isFirst) paintText(details)
      else textTimer = setTimeout(paintText, TEXT_MS, details)
      clearTimeout(timer)
      timer = setTimeout(paintPicture, SETTLE_MS, details)
    },
  }
}
