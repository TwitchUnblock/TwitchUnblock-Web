import { cssEase, isStill } from '../chat/chat-motion'
import { setMiniWidth } from '../mini'
import { cssMs } from './cssMs'

const WIDTH = '--mini-w'
// what the button grows it to
const BIG = 2
const NEAR_PX = 8

type Hold = { id: number; x: number; y: number; width: number; min: number; max: number; radius: number; toX: number; toY: number }

/** `data-grip` edges resize it with its corner still, and only scaling: changing its size on each move drops frames */
export function cornerResize(frame: HTMLElement, controls: HTMLElement) {
  let hold: Hold | null = null
  let next = 0
  let drawing = 0
  let growing: Animation | null = null

  const setWidth = (width: number | null) => {
    if (width === null) frame.style.removeProperty(WIDTH)
    else frame.style.setProperty(WIDTH, `${width}px`)
  }
  // css knows the room there is
  const limits = () => {
    const was = frame.style.getPropertyValue(WIDTH)
    setWidth(0)
    const min = frame.offsetWidth
    setWidth(99_999)
    const max = frame.offsetWidth
    frame.style.setProperty(WIDTH, was)
    return { min, max }
  }
  /** 1 when it grows to the right or down, -1 to the left or up */
  const growsTo = () => {
    const [row, side] = frame.dataset.corner!.split('-')
    const isRtl = getComputedStyle(frame).direction === 'rtl'
    return { toX: (side === 'start') !== isRtl ? 1 : -1, toY: row === 'top' ? 1 : -1 }
  }
  const pin = ({ toX, toY }: { toX: number; toY: number }) => {
    frame.style.transformOrigin = `${toX > 0 ? 0 : 100}% ${toY > 0 ? 0 : 100}%`
  }
  const keep = (width: number, min: number) => {
    const size = width - min < NEAR_PX ? null : Math.round(width)
    setWidth(size)
    setMiniWidth(size)
  }

  const draw = () => {
    drawing = 0
    if (!hold) return
    const scale = next / hold.width
    frame.style.scale = String(scale)
    frame.style.borderRadius = `${hold.radius / scale}px`
  }

  const down = (e: PointerEvent) => {
    const edge = e.target instanceof Element ? e.target.closest<HTMLElement>('[data-grip]') : null
    if (!edge || e.button !== 0 || !e.isPrimary) return
    // the rest of it is for moving it
    e.stopImmediatePropagation()
    growing?.cancel()
    const to = growsTo()
    hold = { id: e.pointerId, x: e.clientX, y: e.clientY, width: frame.offsetWidth, ...limits(), radius: parseFloat(getComputedStyle(frame).borderTopLeftRadius), ...to }
    next = hold.width
    pin(to)
    frame.dataset.resizing = edge.dataset.grip
    edge.setPointerCapture(e.pointerId)
  }

  const move = (e: PointerEvent) => {
    if (!hold || e.pointerId !== hold.id) return
    const x = (e.clientX - hold.x) * hold.toX
    const y = (e.clientY - hold.y) * hold.toY
    // along its diagonal from the corner
    const more = { x, y: (y * 16) / 9, xy: ((x * 16 + y * 9) * 16) / (16 ** 2 + 9 ** 2) }[frame.dataset.resizing as 'x' | 'y' | 'xy']
    next = Math.min(Math.max(hold.width + more, hold.min), hold.max)
    drawing ||= requestAnimationFrame(draw)
  }

  const clear = () => {
    cancelAnimationFrame(drawing)
    drawing = 0
    hold = null
    delete frame.dataset.resizing
    for (const key of ['scale', 'borderRadius', 'transformOrigin'] as const) frame.style[key] = ''
  }

  const up = (e: PointerEvent) => {
    if (!hold || e.pointerId !== hold.id) return
    const { min, width } = hold
    clear()
    if (next !== width) keep(next, min)
  }

  /** from its usual size to a big one, and back */
  const toggle = () => {
    const from = frame.getBoundingClientRect().width
    growing?.cancel()
    const isBig = Boolean(frame.style.getPropertyValue(WIDTH))
    const { min, max } = limits()
    keep(isBig ? min : Math.min(min * BIG, max), min)
    if (isStill()) return
    pin(growsTo())
    growing = frame.animate([{ scale: from / frame.offsetWidth }, { scale: 1 }], { duration: cssMs('--resize-dur'), easing: cssEase('--resize-ease') })
    growing.onfinish = growing.oncancel = () => { if (!hold) frame.style.transformOrigin = '' }
  }

  // before cornerDrag's
  controls.addEventListener('pointerdown', down, true)
  controls.addEventListener('pointermove', move)
  controls.addEventListener('pointerup', up)
  controls.addEventListener('pointercancel', up)
  return {
    toggle,
    stop: () => {
      growing?.cancel()
      clear()
      controls.removeEventListener('pointerdown', down, true)
      controls.removeEventListener('pointermove', move)
      controls.removeEventListener('pointerup', up)
      controls.removeEventListener('pointercancel', up)
    },
  }
}
