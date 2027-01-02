import { cssEase, isStill } from '../chat/chat-motion'
import { setMiniWidth } from '../mini'
import { cssMs } from './cssMs'

const WIDTH = '--mini-w'
// what each press of the button grows it to, in times its usual size
const STEPS = [2, 3]
const NEAR_PX = 8

const START_PX = 4
// buttons sit on this corner: they still work with a click
const CORNER_PX = 44

type Edge = 'x' | 'y' | 'xy'
type Limits = { min: number; max: number; start: number; side: number }
type Hold = Limits & { id: number; x: number; y: number; width: number; from: number; radius: number; toX: number; toY: number; edge: Edge; isMoving: boolean }

/** `data-grip` edges resize it with its corner still, and only scaling: changing its size on each move drops frames.
 *  `onSize` hears if the button can still grow it */
export function cornerResize(frame: HTMLElement, controls: HTMLElement, onSize: (canGrow: boolean) => void) {
  let hold: Hold | null = null
  let next = 0
  let drawing = 0
  let growing: Animation | null = null
  let isResized = false

  const setWidth = (width: number | null) => {
    if (width === null) frame.style.removeProperty(WIDTH)
    else frame.style.setProperty(WIDTH, `${width}px`)
  }
  /** from the side it is stuck to. a big one goes over the sidebar */
  const sideGap = () => (growsTo().toX > 0 ? frame.offsetLeft : innerWidth - frame.offsetLeft - frame.offsetWidth)
  // css knows the room there is
  const limits = (): Limits => {
    const was = frame.style.getPropertyValue(WIDTH)
    setWidth(0)
    const min = frame.offsetWidth
    const start = sideGap()
    setWidth(99_999)
    const max = frame.offsetWidth
    const side = sideGap()
    frame.style.setProperty(WIDTH, was)
    return { min, max, start, side }
  }
  const nextStep = ({ min, max }: Limits) => STEPS.map((n) => Math.min(min * n, max)).find((w) => w > frame.offsetWidth + NEAR_PX)
  /** 1 when it grows to the right or down, -1 to the left or up */
  const growsTo = () => {
    const [row, side] = frame.dataset.corner!.split('-')
    const isRtl = getComputedStyle(frame).direction === 'rtl'
    return { toX: (side === 'start') !== isRtl ? 1 : -1, toY: row === 'top' ? 1 : -1 }
  }
  const pin = ({ toX, toY }: { toX: number; toY: number }) => {
    frame.style.transformOrigin = `${toX > 0 ? 0 : 100}% ${toY > 0 ? 0 : 100}%`
  }
  const keep = (width: number, room: Limits) => {
    const size = width - room.min < NEAR_PX ? null : Math.round(width)
    setWidth(size)
    setMiniWidth(size)
    onSize(nextStep(room) !== undefined)
  }

  const draw = () => {
    drawing = 0
    if (!hold) return
    const scale = next / hold.width
    frame.style.scale = String(scale)
    frame.style.translate = `${(Math.min(hold.start, hold.side + hold.max - next) - hold.from) * hold.toX}px`
    frame.style.borderRadius = `${hold.radius / scale}px`
  }

  const edgeAt = (e: PointerEvent, { toX, toY }: { toX: number; toY: number }): Edge | undefined => {
    const box = frame.getBoundingClientRect()
    const x = toX > 0 ? box.right - e.clientX : e.clientX - box.left
    const y = toY > 0 ? box.bottom - e.clientY : e.clientY - box.top
    if (x < CORNER_PX && y < CORNER_PX) return 'xy'
    return (e.target as Element).closest<HTMLElement>('[data-grip]')?.dataset.grip as Edge | undefined
  }

  const down = (e: PointerEvent) => {
    isResized = false
    if (e.button !== 0 || !e.isPrimary || !(e.target instanceof Element)) return
    const to = growsTo()
    const edge = edgeAt(e, to)
    if (!edge) return
    // the rest of it is for moving it
    e.stopImmediatePropagation()
    growing?.cancel()
    hold = { id: e.pointerId, x: e.clientX, y: e.clientY, width: frame.offsetWidth, from: sideGap(), ...limits(), radius: parseFloat(getComputedStyle(frame).borderTopLeftRadius), ...to, edge, isMoving: false }
    next = hold.width
    // on the button itself, or its click is lost
    e.target.closest('button, a, [data-grip]')?.setPointerCapture(e.pointerId)
  }

  const move = (e: PointerEvent) => {
    if (!hold || e.pointerId !== hold.id) return
    if (!hold.isMoving) {
      if (Math.hypot(e.clientX - hold.x, e.clientY - hold.y) < START_PX) return
      hold = { ...hold, x: e.clientX, y: e.clientY, isMoving: true }
      isResized = true
      pin(hold)
      frame.dataset.resizing = hold.edge
    }
    const x = (e.clientX - hold.x) * hold.toX
    const y = (e.clientY - hold.y) * hold.toY
    // along its diagonal from the corner
    const more = { x, y: (y * 16) / 9, xy: ((x * 16 + y * 9) * 16) / (16 ** 2 + 9 ** 2) }[hold.edge]
    next = Math.min(Math.max(hold.width + more, hold.min), hold.max)
    drawing ||= requestAnimationFrame(draw)
  }

  const click = (e: MouseEvent) => {
    if (!isResized || !e.detail) return
    isResized = false
    e.preventDefault()
    e.stopImmediatePropagation()
  }

  const clear = () => {
    cancelAnimationFrame(drawing)
    drawing = 0
    hold = null
    delete frame.dataset.resizing
    for (const key of ['scale', 'translate', 'borderRadius', 'transformOrigin'] as const) frame.style[key] = ''
  }

  const up = (e: PointerEvent) => {
    if (!hold || e.pointerId !== hold.id) return
    const room = hold
    clear()
    if (next !== room.width) keep(next, room)
  }

  /** a step bigger each time, then back to its usual size */
  const toggle = () => {
    const from = frame.getBoundingClientRect().width
    const fromSide = sideGap()
    growing?.cancel()
    const room = limits()
    keep(nextStep(room) ?? room.min, room)
    if (isStill()) return
    const to = growsTo()
    pin(to)
    const start = { scale: from / frame.offsetWidth, translate: `${(fromSide - sideGap()) * to.toX}px` }
    growing = frame.animate([start, { scale: 1, translate: '0px' }], { duration: cssMs('--resize-dur'), easing: cssEase('--resize-ease') })
    growing.onfinish = growing.oncancel = () => { if (!hold) frame.style.transformOrigin = '' }
  }

  onSize(nextStep(limits()) !== undefined)
  // before cornerDrag's
  controls.addEventListener('pointerdown', down, true)
  controls.addEventListener('pointermove', move)
  controls.addEventListener('pointerup', up)
  controls.addEventListener('pointercancel', up)
  controls.addEventListener('click', click, true)
  return {
    toggle,
    stop: () => {
      growing?.cancel()
      clear()
      controls.removeEventListener('pointerdown', down, true)
      controls.removeEventListener('pointermove', move)
      controls.removeEventListener('pointerup', up)
      controls.removeEventListener('pointercancel', up)
      controls.removeEventListener('click', click, true)
    },
  }
}
