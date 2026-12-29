import { cssEase, isStill } from '../chat/chat-motion'
import { cssMs } from './cssMs'

const STAGGER_MS = 20
const MAX_STEPS = 12

/** a list already seen has no skeleton, and its pictures no wait: the cards in view blur in */
function playKept(list: HTMLElement) {
  if (isStill() || list.closest('.t-skel')?.querySelector(':scope > .t-skel-skeleton')) return
  const inView = [...list.children].filter((card) => {
    const { top, bottom } = card.getBoundingClientRect()
    return bottom > 0 && top < innerHeight
  })
  inView.forEach((card, i) => card.animate([{ opacity: 0, filter: 'blur(6px)' }, {}], {
    duration: cssMs('--reveal-dur'),
    easing: cssEase('--reveal-ease'),
    delay: Math.min(i, MAX_STEPS) * STAGGER_MS,
    fill: 'backwards',
  }))
}

export function cardEntrance(list: HTMLElement | null) {
  if (!list) return
  playKept(list)
  const seen = new WeakSet<Element>()
  const view = new IntersectionObserver((entries) => {
    // a late callback can bring the same card twice: in view goes last, so it wins
    entries.sort((a, b) => Number(a.isIntersecting) - Number(b.isIntersecting))
    for (const { target, isIntersecting } of entries) {
      target.toggleAttribute('data-waiting', !isIntersecting)
      if (isIntersecting) view.unobserve(target)
    }
  })
  const watch = (card: Element) => { seen.add(card); view.observe(card) }
  // not hidden: what is in view already plays the skeleton reveal
  for (const card of list.children) watch(card)
  const added = new MutationObserver((records) => {
    for (const card of records.flatMap((r) => [...r.addedNodes])) {
      // a moved card counts as added too
      if (!(card instanceof Element) || seen.has(card)) continue
      card.toggleAttribute('data-waiting', true)
      watch(card)
    }
  })
  added.observe(list, { childList: true })
  return () => { view.disconnect(); added.disconnect() }
}
