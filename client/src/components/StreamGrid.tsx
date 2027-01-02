import type { ReactNode } from 'react'
import { collabAround, collabTitle, useCollab } from '../collab'
import type { Stream } from '../engine'
import { ui } from '../i18n'
import { isKick } from '../kick'
import { cn } from '../lib/cn'
import { viewersLabel } from '../lib/format'
import { useShowTags } from '../lib/showTags'
import { useViewers } from '../lib/viewers'
import { PATHS } from '../router'
import { Avatar } from './Avatar'
import { LiveBadge, PILL } from './Badge'
import { LivePreview } from './CardPreview'
import { LiveNumber } from './LiveNumber'
import { LiveTime } from './LiveTime'
import { Picture } from './Picture'
import { SiteBadge } from './SiteMark'
import { SkeletonReveal } from './SkeletonReveal'
import { isTv } from '../tv/remote'

export const GRID = 'card-grid grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4'

export const ON_TITLE = '-right-1.5 bottom-[26px]'

type Props = { isLoading: boolean; streams: Stream[]; empty: ReactNode; footer?: ReactNode; button?: (s: Stream) => ReactNode }

export function StreamGrid({ isLoading, streams, empty, footer, button }: Props) {
  return (
    <SkeletonReveal isLoading={isLoading} skeleton={<StreamSkeleton />}>
      {streams.length ? (
        <>
          <ul data-moves className={GRID}>
            {streams.map((s) => <StreamCard key={s.login} stream={s} button={button?.(s)} />)}
          </ul>
          {footer}
        </>
      ) : empty}
    </SkeletonReveal>
  )
}

// whole rows of 1, 2, 3 and 4 columns
const SKELETON_CARDS = 24

// same measures as StreamCard, or VideoCard without a photo
export function StreamSkeleton({ hasPhoto = true }: { hasPhoto?: boolean }) {
  return (
    <ul className={GRID}>
      {Array.from({ length: SKELETON_CARDS }, (_, i) => (
        <CardSkeleton key={i} hasPhoto={hasPhoto} />
      ))}
    </ul>
  )
}

export function CardSkeleton({ hasPhoto = true, className }: { hasPhoto?: boolean; className?: string }) {
  return (
    <li className={className}>
      <span className="block aspect-video rounded-xl bg-surface" />
      <span className="mt-3 flex gap-3">
        {hasPhoto && <span className="size-9 shrink-0 rounded-full bg-surface" />}
        <span className="flex-1">
          <span className="block h-5 py-1"><span className="block h-full w-4/5 rounded bg-surface" /></span>
          <span className="block h-4 py-1"><span className="block h-full w-1/3 rounded bg-surface" /></span>
          <span className="block h-4 py-1"><span className="block h-full w-1/4 rounded bg-surface" /></span>
        </span>
      </span>
    </li>
  )
}

// like the previous interface: one row, the tags that do not fit stay hidden
const MAX_CARD_TAGS = 5

function CardText({ stream: s, hasButton, page }: { stream: Stream; hasButton: boolean; page?: string }) {
  const showTags = useShowTags()
  // a shared chat: "alpha and bravo", the name still a link
  const others = useCollab(s.login)
  const around = others && collabAround(s.name, others)
  return (
    <span className={cn('min-w-0 flex-1', hasButton && 'pr-8')}>
      <span title={s.title || s.name} className="block truncate text-sm font-medium">{s.title || s.name}</span>
      {others && around ? (
        <span title={collabTitle(others)} className="block truncate text-xs text-muted">
          {around.before}
          {page ? <a href={page} className="relative hover:text-fg hover:underline">{s.name}</a> : s.name}
          {around.after}
        </span>
      ) : page
        ? <a href={page} title={s.name} className="relative block w-fit max-w-full truncate text-xs text-muted hover:text-fg hover:underline">{s.name}</a>
        : <span title={s.name} className="block truncate text-xs text-muted">{s.name}</span>}
      <span title={s.game || undefined} className="block truncate text-xs text-subtle">{s.game || ui('noCategory')}</span>
      {showTags && s.tags.length > 0 && (
        <span className="mt-1.5 flex h-5 flex-wrap gap-1 overflow-hidden">
          {s.tags.slice(0, MAX_CARD_TAGS).map((tag) => <span key={tag} className="max-w-full truncate rounded-full bg-surface px-2 text-[11px] leading-5 text-muted">{tag}</span>)}
        </span>
      )}
    </span>
  )
}

export function StreamCard({ stream: s, button, className }: { stream: Stream; button?: ReactNode; className?: string }) {
  const viewers = useViewers(s.login, s.viewers)
  // the picture and the name open the channel's page; the rest, the live.
  // Kick has no such page, and a remote is better off with one stop per card
  const page = isTv || isKick(s.login) ? null : PATHS.videos(s.login)
  const photo = (
    <>
      <Avatar src={s.avatar} name={s.name} isLazy className="size-9 text-sm" />
      <SiteBadge login={s.login} />
    </>
  )
  return (
    <li className={cn('group/item relative', className)}>
      {/* stretched over the card, under the two links to the channel's page */}
      <a href={PATHS.channel(s.login)} className={cn('group block', page && 'after:absolute after:inset-0 after:rounded-xl')}>
        <span data-accent={isKick(s.login) ? 'kick' : undefined} className="relative block aspect-video overflow-hidden rounded-xl bg-surface ring-2 ring-transparent transition-[box-shadow] duration-150 group-hover:ring-accent">
          {s.thumb && <Picture src={s.thumb} className="img-edge size-full rounded-xl object-cover" />}
          {s.thumb && <LivePreview thumb={s.thumb} />}
          <LiveBadge className="left-2 top-2" />
          <span className={`${PILL} bottom-2 left-2`}>
            <LiveNumber value={viewers} />
            <span className="sr-only">{viewersLabel(viewers)}</span>
          </span>
          {s.startedAt && <span title={ui('timeLive')} className={`${PILL} bottom-2 right-2`}><LiveTime startedAt={s.startedAt} /></span>}
        </span>
        {page ? <span className="sr-only">{`${s.title || s.name}, ${s.name}, ${s.game || ui('noCategory')}`}</span> : (
          <span className="mt-3 flex gap-3">
            <span className="relative h-fit shrink-0">{photo}</span>
            <CardText stream={s} hasButton={Boolean(button)} />
          </span>
        )}
      </a>
      {page && (
        <span className="mt-3 flex gap-3">
          <a href={page} tabIndex={-1} aria-hidden="true" className="relative h-fit shrink-0 rounded-full">{photo}</a>
          <CardText stream={s} hasButton={Boolean(button)} page={page} />
        </span>
      )}
      {button}
    </li>
  )
}
