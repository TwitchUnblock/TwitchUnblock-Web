// a <video> that plays a Kick live through Kick's own player, with its own controls.
// that player takes no orders and tells nothing: it starts again when the page pauses or mutes it

// its picture takes a moment
const SETTLE_MS = 1200
// a double click pauses and plays again
const UNDO_MS = 300

// the widths of .kick-frame (player-skin.css)
const WIDE = 800
const NARROW = 760
export const isPhone = () => matchMedia('(pointer: coarse) and (max-width: 47.98rem)').matches

const FAKED = ['paused', 'muted', 'readyState', 'play', 'pause']

// Safari keeps a new player muted unless the click is inside it
const isSafari = 'GestureEvent' in window
const canSound = () => !isSafari && Boolean(navigator.userActivation?.hasBeenActive)

/** returns how to give the <video> back */
export function playKick(video: HTMLVideoElement, slug: string) {
  const host = video.parentElement!
  const stop = new AbortController()
  const { signal } = stop
  // no speaker in its bar there: it waits for a tap instead of starting muted
  const isSmall = isPhone()
  let isPaused = true
  let isMuted = video.muted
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

  const load = () => {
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
        // only a click on Kick's speaker will do
        if (!value && !isPaused && !isSmall && !canSound()) return
        setMuted(value)
        if (isPaused) drop()
        else load()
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
        if (isOn()) tell('playing')
        else load()
      },
    },
    pause: {
      configurable: true,
      value: () => {
        if (isPaused) return
        isPaused = true
        undo = window.setTimeout(drop, UNDO_MS)
        tell('pause')
        // or it would look like it is still loading
        if (!isOn()) tell('canplay')
      },
    },
  })

  return () => {
    stop.abort()
    sizes.disconnect()
    drop()
    video.removeAttribute('poster')
    for (const key of FAKED) Reflect.deleteProperty(video, key)
    video.muted = isMuted
  }
}
