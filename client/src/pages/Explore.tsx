import { useCallback, useMemo, useState } from 'react'
import { CategoryCard, CategoryGrid, GRID } from '../components/CategoryGrid'
import { EmptyState } from '../components/EmptyState'
import { useFollowedCategories } from '../components/FollowedCategories'
import { commonTags, LiveFilters, useLiveLang } from '../components/LiveFilters'
import { LoadMore } from '../components/LoadMore'
import { SitePills } from '../components/SitePills'
import { SortButton, type SortOption } from '../components/SortButton'
import { StreamGrid } from '../components/StreamGrid'
import { Tabs } from '../components/Tabs'
import { getLiveStreams, type Channel, type Stream, type StreamSort } from '../engine'
import { lang, t, ui } from '../i18n'
import type { Async } from '../lib/useAsync'
import { LIVES, livesKey } from '../lib/lives'
import { usePages } from '../lib/usePages'
import { useTopCategories } from '../lib/useTopCategories'
import { useHiddenCategories, useVisibleStreams } from '../lists'
import { PATHS, replaceUrl, sortsOf, type ExploreRoute, type Sort } from '../router'
import { pickSiteOn, useShownSites, useSiteOn, type AnySite } from '../site'

type Props = { route: ExploreRoute; followed: Async<Channel[]> }

const sortOption = (id: Sort): SortOption<Sort> => ({
  VIEWER_COUNT: { id, icon: 'users', label: ui('sortMost') },
  RECENT: { id, icon: 'clock', label: ui('sortRecent') },
  VIEWER_COUNT_ASC: { id, icon: 'user', label: ui('sortFewest') },
  NAME: { id, icon: 'a-arrow-down', label: ui('sortName') },
} as const)[id]

export function Explore({ route, followed }: Props) {
  const { tab } = route
  const shown = useShownSites()
  const asked = useSiteOn('explore')
  const site = shown === 'all' ? asked : shown
  const sorts = sortsOf(tab, site)
  const sort = sorts.includes(route.sort) ? route.sort : sorts[0]
  const pathOf = { live: PATHS.live, categories: PATHS.categories, followed: PATHS.followedCategories }[tab]
  const pickSite = (next: AnySite) => {
    pickSiteOn('explore', next)
    if (!sortsOf(tab, next).includes(route.sort)) replaceUrl(pathOf())
  }
  const tabs = [
    { href: PATHS.categories(), label: t('nav_categories'), isCurrent: tab === 'categories' },
    { href: PATHS.live(), label: ui('liveChannels'), isCurrent: tab === 'live' },
    { href: PATHS.followedCategories(), label: ui('followedTab'), isCurrent: tab === 'followed' },
  ]
  return (
    <div className="@container mx-auto max-w-[1600px] px-4 pb-10 pt-4 md:px-14 md:pt-6">
      <div className="mb-6 flex items-center gap-3 @max-[56rem]:flex-wrap md:gap-5">
        {/* on phones the bottom bar already says it */}
        <h1 className="text-2xl font-medium max-md:sr-only @max-md:sr-only">{ui('explore')}</h1>
        {/* wide enough to push the switch to its own row */}
        <div className="min-w-0 flex-1 @max-[56rem]:basis-1/2"><Tabs tabs={tabs} label={ui('explore')} /></div>
        {shown === 'all' && (
          <div className="w-64 shrink-0 @max-[56rem]:order-1 @max-md:w-full">
            <SitePills name="explore-site" ids={['all', 'twitch', 'kick']} value={site} onPick={pickSite} />
          </div>
        )}
        <SortButton options={sorts.map(sortOption)} value={sort} onPick={(next) => replaceUrl(pathOf(next))} />
      </div>
      {tab === 'live'
        ? <LiveChannels key={`${site}:${sort}`} site={site} sort={sort as StreamSort} followed={followed} />
        : tab === 'followed'
          ? <Followed site={site} isByName={sort === 'NAME'} />
          : <Categories key={`${site}:${sort}`} site={site} isByName={sort === 'NAME'} />}
    </div>
  )
}

const Categories = ({ isByName, site }: { isByName: boolean; site: AnySite }) => <CategoryGrid categories={useTopCategories(isByName, site)} />

/** the same list as the row on the Following page, in a grid */
function Followed({ isByName, site }: { isByName: boolean; site: AnySite }) {
  // followed ones always show, hidden or not (like the row on the Following page)
  const { categories, isLoading } = useFollowedCategories(site)
  const { compare } = new Intl.Collator(lang(), { numeric: true })
  const sorted = categories.toSorted(isByName ? (a, b) => compare(a.name, b.name) : (a, b) => (b.viewers ?? -1) - (a.viewers ?? -1))
  if (!sorted.length) {
    return isLoading ? null : <EmptyState icon="heart" title={ui('followedCategories')} text={ui('noFollowedCategories')} link={{ href: PATHS.categories(), label: ui('exploreCategories') }} />
  }
  return <ul data-moves className={GRID}>{sorted.map((c) => <CategoryCard key={c.id} category={c} canHide={false} />)}</ul>
}

const streamId = (s: Stream) => s.login

function LiveChannels({ site, sort, followed }: { site: AnySite; sort: StreamSort; followed: Async<Channel[]> }) {
  // Twitch only: Kick's list takes neither
  const isTwitch = site === 'twitch'
  const language = useLiveLang('liveLang')
  const [tags, setTags] = useState<string[]>([])
  const isFiltered = isTwitch && (language !== null || tags.length > 0)
  const load = useCallback((cursor: unknown) => (isFiltered ? getLiveStreams(sort, cursor, language, tags) : LIVES[site](sort, cursor)), [site, sort, isFiltered, language, tags])
  const streams = usePages(load, streamId, livesKey(site, sort) + (isFiltered ? `:${language ?? ''}:${tags.join(',')}` : ''))
  const hidden = useHiddenCategories()
  const visible = useVisibleStreams(streams.items, followed).filter((s) => !hidden.some((c) => c.id === s.gameId))
  const suggestions = useMemo(() => commonTags(streams.items, tags), [streams.items, tags])
  return (
    <>
      {isTwitch && <LiveFilters langKey="liveLang" tags={tags} onTags={setTags} suggestions={suggestions} className="mb-6" />}
      {streams.first.status === 'error' ? <p className="text-pretty text-sm text-muted">{ui('loadFailed')}</p> : (
        <StreamGrid
          isLoading={streams.first.status === 'loading'}
          streams={visible}
          empty={<EmptyState icon={tags.length ? 'tag' : 'radio'} title={t('no_live')} link={{ href: PATHS.explore, label: ui('exploreCategories') }} />}
          footer={<LoadMore pages={streams} />}
        />
      )}
    </>
  )
}
