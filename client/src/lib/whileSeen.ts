const BACK_MS = 10_000

/** runs `ask` every `everyMs` while the tab shows, and at once when you come back to it */
export function whileSeen(ask: () => void, everyMs: number) {
  let askedAt = Date.now()
  const run = () => {
    if (document.hidden) return
    askedAt = Date.now()
    ask()
  }
  let timer = setInterval(run, everyMs)
  const back = () => {
    if (document.hidden || Date.now() - askedAt < BACK_MS) return
    clearInterval(timer)
    timer = setInterval(run, everyMs)
    run()
  }
  document.addEventListener('visibilitychange', back)
  return () => {
    clearInterval(timer)
    document.removeEventListener('visibilitychange', back)
  }
}
