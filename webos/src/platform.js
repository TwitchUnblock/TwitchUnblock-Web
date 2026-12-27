// what changes from one tv to another: LG and Samsung packages, or any tv's browser
import { tapBack } from './nav.js'

const isWeb = /^https?:$/.test(location.protocol)
const lg = () => window.webOSSystem || window.PalmSystem

// Samsung only sends these once asked for
const SAMSUNG_KEYS = ['MediaPlay', 'MediaPause', 'MediaPlayPause', 'MediaRewind', 'MediaFastForward', 'MediaStop']

let isGuarded = false
let isLeaving = false

// a tv browser's back button leaves the page: one extra entry turns it into ours
function guard() {
  if (isGuarded) return
  isGuarded = true
  history.pushState({ tv: true }, '')
}

export function exitApp() {
  try {
    if (window.tizen) { window.tizen.application.getCurrentApplication().exit(); return }
    if (lg() && typeof lg().platformBack === 'function') { lg().platformBack(); return }
  } catch {}
  if (!isWeb) { window.close(); return }
  isLeaving = true
  // with nothing before the app, the page stays and back must keep working
  setTimeout(() => { isLeaving = false }, 800)
  history.go(isGuarded ? -2 : -1)
}

function onPop() {
  if (isLeaving) return
  isGuarded = false
  // Chrome ignores entries added before any key
  guard()
  tapBack()
}

export function initPlatform() {
  for (const key of SAMSUNG_KEYS) {
    try { window.tizen?.tvinputdevice.registerKey(key) } catch {}
  }
  // LG's package opens from a file, its own browser does not
  if (!isWeb) return
  window.addEventListener('keydown', guard, { once: true, capture: true })
  window.addEventListener('pointerdown', guard, { once: true, capture: true })
  window.addEventListener('popstate', onPop)
}
