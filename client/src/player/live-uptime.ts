import { formatClock } from '../engine'
import { ui } from '../i18n'
import { rollWrites } from '../lib/roll-digits'
import type { EnginePlayer } from './engine-player'

/** time live, for theatre and full screen: they hide the one under the video */
export function liveUptime(root: HTMLElement, player: EnginePlayer) {
  const el = document.createElement('span')
  el.className = 'p-uptime live-only'
  root.querySelector('.p-delay')?.after(el)
  rollWrites(el)

  let since = 0
  let timer = 0
  const show = () => {
    el.textContent = since ? formatClock((Date.now() - since) / 1000) : ''
    const title = ui('timeLive')
    if (el.dataset.title === title) return
    el.dataset.title = title
    el.title = title
  }

  const setHeading = player.setHeading.bind(player)
  player.setHeading = (heading) => {
    setHeading(heading)
    since = Date.parse(heading.startedAt ?? '') || 0
    clearInterval(timer)
    if (since) timer = window.setInterval(show, 1000)
    show()
  }
}
