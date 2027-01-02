// keys the engine's player lacks, after Emil Kowalski's list
import { useSyncExternalStore } from 'react'
import { icon } from '../../../public/assets/js/util.js'
import type { EnginePlayer } from './engine-player'

export const SKIP_S = 5
const CHAIN_MS = 800
const LEVEL_MS = 900
// a Kick live can't go back, and without the extension its player takes none of the rest
const NOT_IN_KICK = ['arrowleft', 'arrowright', 'j', 'l', 'i']
const NOR_ALONE = ['arrowup', 'arrowdown', 'k', 'm', ' ']

export function addShortcuts(root: HTMLElement, player: EnginePlayer, isActive: () => boolean) {
  const skip = chainedSkip(player)
  const showLevel = volumeLevel(root, player.video)

  const isOurs = (e: KeyboardEvent) =>
    !e.ctrlKey && !e.metaKey && !e.altKey && isActive()
    && !(e.target instanceof Element && e.target.closest('input, textarea, [contenteditable]'))

  const isInKick = () => root.matches('.is-kick')
  const isBridged = () => root.matches('.is-bridged')

  // capture: before the engine, which skips handled keys
  document.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || !isOurs(e)) return
    const key = e.key.toLowerCase()
    if (isInKick() && (NOT_IN_KICK.includes(key) || (!isBridged() && NOR_ALONE.includes(key)))) return e.preventDefault()
    const run = {
      arrowleft: () => skip(-SKIP_S),
      arrowright: () => skip(SKIP_S),
      i: () => { if (!e.repeat) player.togglePiP() },
    }[e.key.toLowerCase()]
    if (!run) return
    e.preventDefault()
    run()
    player.showUI()
  }, true)

  // after the engine, which changes the volume
  document.addEventListener('keydown', (e) => {
    if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && isOurs(e) && (!isInKick() || isBridged())) showLevel()
  })
}

// "?" lists them, as in the old interface
let isHelpOpen = false
const helpListeners = new Set<() => void>()
function setHelp(next: boolean) {
  isHelpOpen = next
  for (const fn of helpListeners) fn()
}
const subscribeHelp = (fn: () => void) => { helpListeners.add(fn); return () => { helpListeners.delete(fn) } }
export const useShortcutsOpen = () => useSyncExternalStore(subscribeHelp, () => isHelpOpen)
export const openShortcuts = () => setHelp(true)
export const closeShortcuts = () => setHelp(false)

function chainedSkip(player: EnginePlayer) {
  let total = 0
  let lastAt = 0
  return (step: number) => {
    const isChained = performance.now() - lastAt < CHAIN_MS && Math.sign(total) === Math.sign(step)
    total = isChained ? total + step : step
    lastAt = performance.now()
    player.seekBy(step)
    player.flash(`${total > 0 ? '+' : '−'}${Math.abs(total)} s`)
  }
}

function volumeLevel(root: HTMLElement, video: HTMLVideoElement) {
  const el = document.createElement('div')
  el.className = 'p-level'
  el.setAttribute('aria-hidden', 'true')
  el.innerHTML = '<span class="p-level-icon"></span><span class="p-level-bar"><span></span></span><span class="p-level-n"></span>'
  root.append(el)
  const [iconBox, bar, number] = ['.p-level-icon', '.p-level-bar span', '.p-level-n'].map((s) => el.querySelector<HTMLElement>(s)!)
  let timer = 0
  return () => {
    const level = video.muted ? 0 : video.volume
    iconBox.innerHTML = icon(level ? 'volume' : 'mute', 18)
    bar.style.transform = `scaleX(${level})`
    number.textContent = String(Math.round(level * 100))
    el.classList.add('is-shown')
    clearTimeout(timer)
    timer = window.setTimeout(() => el.classList.remove('is-shown'), LEVEL_MS)
  }
}
