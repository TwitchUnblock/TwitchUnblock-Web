import { isStill } from '../chat/chat-motion'
import { CORNERS, setMiniCorner, type Corner } from '../mini'

type Point = { x: number; y: number }

const START_PX = 4
const SPEED_MS = 100
// a finger that rests before lifting does not throw
const REST_MS = 40
/** how far a throw carries it, in seconds of its speed */
const CARRY = 0.5
const PULL = (2 * Math.PI) / 0.4
const SETTLE_MS = 720
const FRAMES = 43

// past the edge it gives less and less
function band(value: number, max: number) {
  const over = value < 0 ? value : Math.max(value - max, 0)
  if (!over) return value
  return (over < 0 ? 0 : max) + Math.sign(over) * (1 - 1 / ((Math.abs(over) * 0.55) / innerWidth + 1)) * innerWidth
}

/** a spring that keeps the speed of the hand and never bounces */
const springAt = (from: number, speed: number, s: number) => (from + (speed + PULL * from) * s) * Math.exp(-PULL * s)

function speedOf(trail: (Point & { at: number })[], now: number): Point {
  const last = trail.at(-1)
  const first = trail.find((p) => now - p.at <= SPEED_MS)
  if (!last || !first || first === last || now - last.at > REST_MS) return { x: 0, y: 0 }
  const seconds = (last.at - first.at) / 1000
  return { x: (last.x - first.x) / seconds, y: (last.y - first.y) / seconds }
}

/** `handle` covers the frame. returns its cleanup */
export function cornerDrag(frame: HTMLElement, handle: HTMLElement) {
  let settling: Animation | null = null
  let grip: (Point & { id: number; from: Point }) | null = null
  let trail: (Point & { at: number })[] = []
  let pos: Point = { x: 0, y: 0 }
  let isDragging = false
  let room = { start: { x: 0, y: 0 }, width: 0, height: 0 }
  let drawing = 0

  const read = (): Point => {
    const [x, y] = getComputedStyle(frame).translate.split(' ').map(parseFloat)
    return { x: x || 0, y: y || 0 }
  }
  // offsets, not rects: it can be caught while it still shrinks
  const base = (): Point => ({ x: frame.offsetLeft, y: frame.offsetTop })
  // once per drag: reading them on each move recalculates the styles of the page
  const measure = () => { room = { start: base(), width: innerWidth - frame.offsetWidth, height: innerHeight - frame.offsetHeight } }
  const shownAt = ({ x, y }: Point) =>
    `${band(room.start.x + x, room.width) - room.start.x}px ${band(room.start.y + y, room.height) - room.start.y}px`
  const draw = () => {
    drawing = 0
    frame.style.translate = shownAt(pos)
  }

  function stop() {
    pos = read()
    settling?.cancel()
    settling = null
  }

  function settle(corner: Corner, from: Point, speed: Point) {
    frame.dataset.corner = corner
    setMiniCorner(corner)
    frame.style.translate = ''
    measure()
    const to = room.start
    const x = from.x - to.x
    const y = from.y - to.y
    if (isStill()) return void frame.animate([{ opacity: 0 }, {}], { duration: 150, easing: 'ease-out' })
    const frames = Array.from({ length: FRAMES + 1 }, (_, i) => {
      const s = (i / FRAMES) * (SETTLE_MS / 1000)
      return { translate: i === FRAMES ? '0px 0px' : shownAt({ x: springAt(x, speed.x, s), y: springAt(y, speed.y, s) }) }
    })
    settling = frame.animate(frames, SETTLE_MS)
  }

  function release(speed: Point) {
    const start = base()
    const from = { x: start.x + pos.x, y: start.y + pos.y }
    const aim = { x: from.x + speed.x * CARRY, y: from.y + speed.y * CARRY }
    const spots = CORNERS.map((corner) => {
      frame.dataset.corner = corner
      const spot = base()
      return { corner, far: Math.hypot(spot.x - aim.x, spot.y - aim.y) }
    })
    settle(spots.reduce((a, b) => (b.far < a.far ? b : a)).corner, from, speed)
  }

  const down = (e: PointerEvent) => {
    if (e.button !== 0 || !e.isPrimary) return
    // caught on its way to a corner
    isDragging = settling?.playState === 'running'
    stop()
    grip = { id: e.pointerId, x: e.clientX, y: e.clientY, from: pos }
    trail = [{ x: e.clientX, y: e.clientY, at: e.timeStamp }]
    if (isDragging) hold()
    addEventListener('pointermove', move)
    addEventListener('pointerup', up)
    addEventListener('pointercancel', up)
  }

  function hold() {
    isDragging = true
    handle.setPointerCapture(grip!.id)
    measure()
    frame.dataset.dragging = ''
    draw()
  }

  const move = (e: PointerEvent) => {
    if (!grip || e.pointerId !== grip.id) return
    if (!isDragging) {
      if (Math.hypot(e.clientX - grip.x, e.clientY - grip.y) < START_PX) return
      // from here, or it jumps those first pixels
      grip = { ...grip, x: e.clientX, y: e.clientY }
    }
    pos = { x: grip.from.x + e.clientX - grip.x, y: grip.from.y + e.clientY - grip.y }
    trail = [...trail.filter((p) => e.timeStamp - p.at <= SPEED_MS), { x: e.clientX, y: e.clientY, at: e.timeStamp }]
    if (!isDragging) hold()
    drawing ||= requestAnimationFrame(draw)
  }

  const letGo = () => {
    grip = null
    cancelAnimationFrame(drawing)
    drawing = 0
    delete frame.dataset.dragging
    removeEventListener('pointermove', move)
    removeEventListener('pointerup', up)
    removeEventListener('pointercancel', up)
  }

  const up = (e: PointerEvent) => {
    if (!grip || e.pointerId !== grip.id) return
    letGo()
    if (isDragging) release(e.type === 'pointerup' ? speedOf(trail, e.timeStamp) : { x: 0, y: 0 })
  }

  // a drag does not open the page or press a button
  const click = (e: MouseEvent) => {
    if (!isDragging || !e.detail) return
    isDragging = false
    e.preventDefault()
    e.stopPropagation()
  }

  const key = (e: KeyboardEvent) => {
    const isRtl = getComputedStyle(frame).direction === 'rtl'
    const [row, side] = frame.dataset.corner!.split('-')
    const next = {
      ArrowUp: `top-${side}`,
      ArrowDown: `bottom-${side}`,
      ArrowLeft: `${row}-${isRtl ? 'end' : 'start'}`,
      ArrowRight: `${row}-${isRtl ? 'start' : 'end'}`,
    }[e.key] as Corner | undefined
    if (!next) return
    e.preventDefault()
    e.stopPropagation()
    stop()
    const start = base()
    settle(next, { x: start.x + pos.x, y: start.y + pos.y }, { x: 0, y: 0 })
  }

  const noGhost = (e: DragEvent) => e.preventDefault()
  handle.addEventListener('pointerdown', down)
  handle.addEventListener('click', click, true)
  handle.addEventListener('keydown', key)
  handle.addEventListener('dragstart', noGhost)
  return () => {
    letGo()
    settling?.cancel()
    frame.style.translate = ''
    handle.removeEventListener('pointerdown', down)
    handle.removeEventListener('click', click, true)
    handle.removeEventListener('keydown', key)
    handle.removeEventListener('dragstart', noGhost)
  }
}
