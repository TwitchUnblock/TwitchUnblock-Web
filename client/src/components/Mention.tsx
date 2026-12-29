import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { getChannels, type Channel } from '../engine'
import { t, ui } from '../i18n'
import { getKickChannel, isKick, kickLogin } from '../kick'
import { agoLabel } from '../lib/format'
import { askOnce } from '../lib/keep'
import { cssMs } from '../lib/cssMs'
import { popoverDropdown } from '../lib/surface'
import { PATHS } from '../router'
import { Avatar } from './Avatar'
import { SiteBadge } from './SiteMark'
import { StreamCard } from './StreamGrid'

const STAY_MS = 250
const GAP = 8

const find = (login: string) => askOnce<Channel | null>(`card:${login}`, async () => {
  if (!isKick(login)) return (await getChannels([login]))[0] ?? null
  const c = await getKickChannel(login.slice(kickLogin('').length))
  return c && { login, name: c.name, avatar: c.avatar, lastEnd: null, stream: c.stream }
})

function place(card: HTMLElement, link: HTMLElement) {
  // the name can take two lines
  const r = link.getBoundingClientRect()
  const line = link.getClientRects()[0]
  const isRtl = getComputedStyle(link).direction === 'rtl'
  const x = isRtl ? line.right - card.offsetWidth : line.left
  const isBelow = r.bottom + GAP * 2 + card.offsetHeight < innerHeight
  card.dataset.origin = `${isBelow ? 'top' : 'bottom'}-${isRtl ? 'right' : 'left'}`
  card.style.top = `${isBelow ? r.bottom + GAP : Math.max(GAP, r.top - GAP - card.offsetHeight)}px`
  card.style.left = `${Math.max(GAP, Math.min(x, innerWidth - card.offsetWidth - GAP))}px`
}

/** a link to a channel, with its card on hover */
export function Mention({ login, name }: { login: string; name: string }) {
  const [channel, setChannel] = useState<Channel | null>()
  const [isOver, setIsOver] = useState(false)
  const link = useRef<HTMLAnchorElement>(null)
  const card = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!isOver) return
    let isCurrent = true
    const stay = new Promise((resolve) => { setTimeout(resolve, STAY_MS) })
    Promise.all([find(login), stay]).then(([c]) => { if (isCurrent) setChannel(c) }, () => {})
    // the chat scrolls all the time: only what moves the link counts
    const onScroll = (e: Event) => { if ((e.target as Node).contains(link.current)) setIsOver(false) }
    document.addEventListener('scroll', onScroll, true)
    return () => { isCurrent = false; document.removeEventListener('scroll', onScroll, true); setChannel(undefined) }
  }, [isOver, login])

  const isOpen = isOver && channel !== undefined
  // the last one stays while the card fades out
  const [shown, setShown] = useState(channel)
  if (channel !== undefined && shown !== channel) setShown(channel)

  useEffect(() => {
    const el = card.current
    if (!el || !isOpen) return
    const stop = popoverDropdown(el)
    el.showPopover()
    place(el, link.current!)
    return () => { if (el.isConnected) el.hidePopover(); stop?.() }
  }, [isOpen])

  const isLeaving = !isOver && shown !== undefined
  useEffect(() => {
    if (!isLeaving) return
    const timer = setTimeout(() => setShown(undefined), cssMs('--dropdown-close-dur') + 50)
    return () => clearTimeout(timer)
  }, [isLeaving])

  return (
    <>
      <a
        ref={link}
        href={PATHS.channel(login)}
        // empty, or the title around it would show its own tooltip
        title=""
        onPointerEnter={(e) => { if (e.pointerType === 'mouse') setIsOver(true) }}
        onPointerLeave={() => setIsOver(false)}
        onPointerDown={() => setIsOver(false)}
        className="text-accent-hi transition-colors duration-150 hover:text-fg"
      >
        @{name}
      </a>
      {shown !== undefined && createPortal(
        <div ref={card} popover="manual" inert className="t-dropdown fixed inset-auto m-0 w-72 max-w-[calc(100vw-16px)] rounded-2xl bg-raised p-3 text-fg shadow-float">
          {shown?.stream ? <ul><StreamCard stream={shown.stream} /></ul> : <Offline channel={shown} name={name} />}
        </div>,
        document.body,
      )}
    </>
  )
}

function Offline({ channel: c, name }: { channel: Channel | null; name: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="relative shrink-0">
        <Avatar src={c?.avatar ?? ''} name={c?.name ?? name} className="size-10" />
        {c && <SiteBadge login={c.login} />}
      </span>
      <span className="min-w-0">
        <span className="block truncate text-sm font-medium">{c?.name ?? `@${name}`}</span>
        <span className="block truncate text-xs text-muted">{!c ? t('not_found') : c.lastEnd ? ui('lastLive', { ago: agoLabel(c.lastEnd) }) : t('offline')}</span>
      </span>
    </div>
  )
}
