import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { HideChannelButton } from '../components/CardButtons'
import { EmptyState } from '../components/EmptyState'
import { CategoryFollow } from '../components/FollowButton'
import { Icon } from '../components/Icon'
import { commonTags, LiveFilters, useLiveLang } from '../components/LiveFilters'
import { LoadMore } from '../components/LoadMore'
import { Picture } from '../components/Picture'
import { ON_TITLE, StreamGrid } from '../components/StreamGrid'
import { getCategoryBySlug, getCategoryStreams, type Category, type Channel, type Stream } from '../engine'
import { t, ui } from '../i18n'
import { getKickCategory, getKickLives } from '../kick'
import { viewersLabel } from '../lib/format'
import { useAsync, type Async } from '../lib/useAsync'
import { usePages } from '../lib/usePages'
import { isFollowed, useVisibleStreams } from '../lists'
import { PATHS } from '../router'
import type { Site } from '../site'

const streamId = (s: Stream) => s.login

export function CategoryPage({ slug, site, followed }: { slug: string; site: Site; followed: Async<Channel[]> }) {
  const isTwitch = site === 'twitch'
  const name = isTwitch ? slug : `kick:${slug}`
  const findCategory = useCallback(() => (isTwitch ? getCategoryBySlug : getKickCategory)(slug), [isTwitch, slug])
  const category = useAsync(findCategory, { key: `category:${name}` })
  const cat = category.status === 'ready' ? category.data : null
  // Twitch only: Kick's lists take neither
  const language = useLiveLang('catLang')
  const [tags, setTags] = useState<string[]>([])
  // unfiltered, the key stays the one ahead.ts fills
  const filter = isTwitch && (language || tags.length) ? `:${language ?? ''}:${tags.join(',')}` : ''
  const load = useCallback((cursor: unknown) => (isTwitch ? getCategoryStreams(cat!.id, cursor, language, tags) : getKickLives('VIEWER_COUNT', cursor, cat!.slug)), [cat, isTwitch, language, tags])
  const streams = usePages(cat ? load : null, streamId, `lives:${name}${filter}`)
  const visible = useVisibleStreams(streams.items, followed)
  const suggestions = useMemo(() => commonTags(streams.items, tags), [streams.items, tags])

  if (category.status === 'ready' && !cat) return <Missing />
  const hasFailed = category.status === 'error' || streams.first.status === 'error'
  const isLoading = !hasFailed && (category.status === 'loading' || streams.first.status === 'loading')
  return (
    <div className="mx-auto max-w-[1600px] px-4 pb-10 pt-4 md:px-14 md:pt-6">
      <a href={PATHS.categories()} className="press -ms-2 mb-3 inline-flex h-8 items-center gap-1 rounded-full pe-3 ps-2 text-sm font-medium text-muted hover:bg-surface hover:text-fg">
        <Icon name="chevron-left" className="size-4 rtl:-scale-x-100" />
        {t('nav_categories')}
      </a>
      <CategoryHeader category={cat} filters={isTwitch && <LiveFilters langKey="catLang" tags={tags} onTags={setTags} suggestions={suggestions} />} />
      <StreamGrid
        isLoading={isLoading}
        streams={visible}
        button={(s) => !isFollowed(followed, s.login) && <HideChannelButton stream={s} className={ON_TITLE} />}
        empty={hasFailed ? <p className="text-pretty text-sm text-muted">{ui('loadFailed')}</p> : streams.hasMore ? <LoadMore pages={streams} /> : <EmptyState icon={tags.length ? 'tag' : 'radio'} title={streams.items.length ? ui('allHidden') : tags.length ? t('cat_tag_none') : t('no_live')} link={{ href: PATHS.explore, label: ui('exploreCategories') }} />}
        footer={<LoadMore pages={streams} />}
      />
    </div>
  )
}

function CategoryHeader({ category: c, filters }: { category: Category | null; filters: ReactNode }) {
  return (
    <header className="mb-8 flex flex-wrap items-end gap-4">
      {c?.box ? (
        <Picture src={c.box} className="img-edge aspect-[3/4] w-20 shrink-0 rounded-xl object-cover md:w-24" />
      ) : (
        <span className="aspect-[3/4] w-20 shrink-0 rounded-xl bg-surface md:w-24" />
      )}
      <div className="min-w-0">
        <h1 className="text-balance text-2xl font-medium">{c?.name ?? ' '}</h1>
        {c?.viewers != null && <p className="mt-1 text-sm tabular-nums text-muted">{viewersLabel(c.viewers)}</p>}
      </div>
      {filters}
      {c && <div className="shrink-0 sm:ms-auto"><CategoryFollow category={c} /></div>}
    </header>
  )
}

function Missing() {
  return (
    <div className="mx-4 mt-10 rounded-2xl bg-panel px-6 py-12 text-center md:mx-14">
      <h1 className="text-balance font-medium">{t('cat_not_found')}</h1>
      <a href={PATHS.explore} className="press mt-5 inline-flex rounded-full bg-surface px-4 py-1.5 text-sm font-medium shadow-field hover:bg-raised">{ui('exploreCategories')}</a>
    </div>
  )
}
