// ═══════════════════════════════════════════════════════════════════════════
//  Recherche : clavier à l'écran à gauche (ou celui de la TV, OK sur le
//  champ), chaînes et catégories à droite, mises à jour pendant la frappe.
// ═══════════════════════════════════════════════════════════════════════════

import * as api from '../../../public/assets/js/api.js'
import { t } from '../../../public/assets/js/i18n.js'
import { esc } from '../../../public/assets/js/util.js'
import { getKickCategories, hasKick, hasTwitch, mixed, searchKick } from '../kick.js'
import { createKeyboard } from '../keyboard.js'
import { bindCards, categoryCard, channelCard, el, emptyHtml, errorHtml, loadingHtml } from '../ui.js'
import { tt } from '../strings.js'

// one of each site in turn: neither is buried under the other
const zip = (a, b) => Array.from({ length: Math.max(a.length, b.length) }, (_, i) => [a[i], b[i]]).flat().filter(Boolean)

export function searchScreen() {
  const root = el(`<div class="screen search">
    <div class="search-top"></div>
    <div class="shelves" data-scroll="y" data-snap>
      <div class="page">
        <section class="block" data-block id="res-channels"><h2 class="block-title">${esc(tt('tv_channels'))}</h2><div class="row" data-row data-scroll="x"><div class="track"></div></div></section>
        <section class="block" data-block id="res-cats"><h2 class="block-title">${esc(t('nav_categories'))}</h2><div class="row" data-row data-scroll="x"><div class="track"></div></div></section>
      </div>
    </div>
  </div>`)
  const kb = createKeyboard({ placeholder: tt('tv_search_hint'), max: 60, wide: true, onInput: (q) => schedule(q) })
  root.querySelector('.search-top').append(kb.el)
  bindCards(root)
  const chans = root.querySelector('#res-channels .track')
  const cats = root.querySelector('#res-cats .track')
  let timer = null
  let gen = 0

  // before anything is typed: the most watched categories
  let popular = null
  const block = root.querySelector('#res-channels')
  async function paintIdle() {
    const mine = gen
    block.hidden = true
    popular ??= mixed(hasTwitch() && (() => api.getTopCategories()), hasKick() && (() => getKickCategories()))
    const found = await popular.catch(() => null)
    if (!found) popular = null
    if (mine === gen) cats.innerHTML = (found?.items ?? []).map(categoryCard).join('')
  }

  function schedule(raw) {
    clearTimeout(timer)
    const q = raw.trim()
    if (q.length < 2) { gen++; paintIdle(); return }
    timer = setTimeout(() => run(q), 450)
  }

  async function run(q) {
    const mine = ++gen
    block.hidden = false
    chans.innerHTML = loadingHtml()
    cats.innerHTML = ''
    const [c, g, k] = await Promise.allSettled([
      hasTwitch() ? api.searchChannels(q) : [], hasTwitch() ? api.searchCategories(q) : [], hasKick() ? searchKick(q) : { channels: [], categories: [] },
    ])
    if (mine !== gen) return
    if (c.status === 'rejected' && g.status === 'rejected' && k.status === 'rejected') { chans.innerHTML = errorHtml(); return }
    const kick = k.status === 'fulfilled' ? k.value : { channels: [], categories: [] }
    const users = zip(c.status === 'fulfilled' ? c.value : [], kick.channels)
    const games = zip(g.status === 'fulfilled' ? g.value : [], kick.categories)
    // Recherche des chaînes en échec : l'erreur (avec « Réessayer »), et non
    // « Aucun résultat ».
    chans.innerHTML = c.status === 'rejected' && !users.length ? errorHtml()
      : users.length ? users.map(channelCard).join('') : emptyHtml(t('no_result'))
    cats.innerHTML = games.map(categoryCard).join('')
  }

  root.addEventListener('click', (e) => {
    if (e.target.closest?.('[data-retry]')) schedule(kb.value)
  })
  paintIdle()

  return {
    el: root,
    initial: () => kb.first(),
    onShow() { if (block.hidden) { popular = null; paintIdle() } },
  }
}
