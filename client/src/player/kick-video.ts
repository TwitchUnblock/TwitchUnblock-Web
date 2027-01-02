// a <video> that plays a Kick live through Kick's own player, with its own controls.
// that player takes no orders and tells nothing: it starts again when the page pauses or mutes it.
// with the extension inside it (extension/kick.js) it takes ours, and .is-bridged brings our controls

import { connect } from '../../../public/assets/js/connect.js'

// its picture takes a moment
const SETTLE_MS = 1200
// a double click pauses and plays again
const UNDO_MS = 300

// the widths of .kick-frame (player-skin.css)
const WIDE = 800
const NARROW = 760
export const isPhone = () => matchMedia('(pointer: coarse) and (max-width: 47.98rem)').matches

const KICK = 'https://player.kick.com'
// the extension answers once Kick's player exists
const HELLO_MS = 400
const HELLO_TRIES = 25
// Kick can refuse to play: by then our button has to say so
const REFUSED_MS = 3000

const FAKED = ['paused', 'muted', 'volume', 'readyState', 'play', 'pause']

type State = { paused: boolean; buffering: boolean; muted: boolean; volume: number; auto: boolean; quality: string; qualities: string[] }
export type KickQualities = { names: string[]; current: string }

// Safari keeps a new player muted unless the click is inside it
const isSafari = 'GestureEvent' in window
const canSound = () => !isSafari && Boolean(navigator.userActivation?.hasBeenActive)

/** stop() gives the <video> back */
export function playKick(video: HTMLVideoElement, slug: string, onQualities?: (qualities: KickQualities) => void) {
  const host = video.parentElement!
  const stop = new AbortController()
  const { signal } = stop
  // no speaker in its bar there: it waits for a tap instead of starting muted
  const isSmall = isPhone()
  let isPaused = true
  let isMuted = video.muted
  let volume = video.volume
  let isBridged = false
  let isBuffering = false
  let listed = ''
  let isKickPaused = false
  let refused = 0
  let hello = 0
  let frame: HTMLIFrameElement | null = null
  let undo = 0

  const sizes = new ResizeObserver(() => {
    const { clientWidth: width } = host
    if (width) host.style.setProperty('--kick-scale', String(width / (isSmall ? Math.min(width, NARROW) : Math.max(width, WIDE))))
  })
  sizes.observe(host)

  const tell = (...types: string[]) => { for (const type of types) video.dispatchEvent(new Event(type)) }
  const isOn = () => Boolean(frame?.matches('.is-on'))
  const setMuted = (value: boolean) => {
    if (value === isMuted) return
    isMuted = value
    tell('volumechange')
  }

  const send = (cmd: string, value?: unknown) => frame?.contentWindow?.postMessage({ tuKick: 1, cmd, value }, KICK)
  const watchRefusal = () => {
    clearTimeout(refused)
    if (!isBridged || !isKickPaused || isPaused) return
    refused = window.setTimeout(() => {
      isPaused = true
      tell('pause')
    }, REFUSED_MS)
  }
  const bridge = (value: boolean) => {
    clearTimeout(refused)
    isBridged = value
    // in a multi-live tile the controls sit beside the video, not around it
    const controls = host.querySelector(':scope > .player') ?? host
    for (const el of [controls, frame]) el?.classList.toggle('is-bridged', value)
  }
  const greet = () => {
    let tries = 0
    clearInterval(hello)
    hello = window.setInterval(() => {
      if (isBridged || ++tries > HELLO_TRIES) clearInterval(hello)
      else if ((connect.state().availability as string) !== 'off') send('hello')
    }, HELLO_MS)
  }
  window.addEventListener('message', (e) => {
    const state: State | undefined = e.origin === KICK && e.source === frame?.contentWindow && e.data?.tuKick === 1 ? e.data.state : undefined
    if (!state) return
    isKickPaused = state.paused
    if (!isBridged) {
      bridge(true)
      // what was asked while it couldn't hear
      send('volume', volume)
      send('muted', isMuted)
      send('paused', isPaused)
      watchRefusal()
      return
    }
    watchRefusal()
    // the browser may refuse the sound
    setMuted(state.muted)
    if (state.buffering !== isBuffering) {
      isBuffering = state.buffering
      if (!isPaused) tell(isBuffering ? 'waiting' : 'playing')
    }
    const next = { names: state.qualities, current: state.auto ? 'Auto' : state.quality }
    if (listed !== JSON.stringify(next)) {
      listed = JSON.stringify(next)
      onQualities?.(next)
    }
  }, { signal })

  const load = () => {
    bridge(false)
    listed = ''
    if (!isSmall && !canSound()) setMuted(true)
    const startsMuted = isMuted
    const next = document.createElement('iframe')
    next.className = 'kick-frame'
    next.classList.toggle('is-small', isSmall)
    next.ariaLabel = `Kick: ${slug}`
    next.allow = 'autoplay; fullscreen; picture-in-picture; encrypted-media'
    next.src = `https://player.kick.com/${slug}?autoplay=true&muted=${startsMuted}`
    next.addEventListener('load', () => {
      // again when its tile moves, and it starts over
      next.classList.remove('is-on')
      setMuted(startsMuted)
      bridge(false)
      greet()
      setTimeout(() => {
        if (frame !== next || isPaused) return
        next.classList.add('is-on')
        tell('loadeddata', 'playing', 'timeupdate')
      }, SETTLE_MS)
    })
    frame?.remove()
    frame = next
    video.after(next)
    tell('waiting')
  }
  const drop = () => {
    clearTimeout(undo)
    clearInterval(hello)
    bridge(false)
    frame?.remove()
    frame = null
  }

  const isInKick = () => frame !== null && document.activeElement === frame
  // a click in it is all the page gets to know
  window.addEventListener('blur', () => setTimeout(() => { if (isInKick()) setMuted(false) }), { signal })
  // or the keys would stay with Kick. Safari only lets go of its frame this way
  host.addEventListener('pointerleave', (e) => {
    if (e.pointerType !== 'mouse' || !isInKick()) return
    video.tabIndex = -1
    video.focus({ preventScroll: true })
    video.blur()
    video.removeAttribute('tabindex')
  }, { signal })

  Object.defineProperties(video, {
    paused: { configurable: true, get: () => isPaused },
    muted: {
      configurable: true,
      get: () => isMuted,
      set: (value: boolean) => {
        if (value === isMuted) return
        if (isBridged) {
          setMuted(value)
          send('muted', value)
          return
        }
        // only a click on Kick's speaker will do
        if (!value && !isPaused && !isSmall && !canSound()) return
        setMuted(value)
        if (isPaused) drop()
        else load()
      },
    },
    volume: {
      configurable: true,
      get: () => volume,
      set: (value: number) => {
        if (value === volume) return
        volume = value
        send('volume', value)
        tell('volumechange')
      },
    },
    // what counts as watching. 0 while paused, or coming back to the tab would play it
    readyState: { configurable: true, get: () => (!isPaused && isOn() ? HTMLMediaElement.HAVE_ENOUGH_DATA : HTMLMediaElement.HAVE_NOTHING) },
    play: {
      configurable: true,
      value: async () => {
        if (!isPaused) return
        isPaused = false
        clearTimeout(undo)
        tell('play')
        if (!isOn()) return load()
        send('paused', false)
        watchRefusal()
        tell('playing')
      },
    },
    pause: {
      configurable: true,
      value: () => {
        if (isPaused) return
        isPaused = true
        if (isBridged) send('paused', true)
        else undo = window.setTimeout(drop, UNDO_MS)
        tell('pause')
        // or it would look like it is still loading
        if (!isOn()) tell('canplay')
      },
    },
  })

  const setQuality = (name: string) => send('quality', name)
  const end = () => {
    stop.abort()
    sizes.disconnect()
    drop()
    video.removeAttribute('poster')
    for (const key of FAKED) Reflect.deleteProperty(video, key)
    video.muted = isMuted
    video.volume = volume
  }
  return { stop: end, setQuality }
}
