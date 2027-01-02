import { useCallback, useMemo, useState } from 'react'
import { Avatar } from '../components/Avatar'
import { ChannelAbout } from '../components/ChannelAbout'
import { ClapperArt } from '../components/ClapperArt'
import { ClipList } from '../components/ClipList'
import { CollectionList } from '../components/CollectionList'
import { EmptyState } from '../components/EmptyState'
import { FilterField } from '../components/FilterField'
import { Icon } from '../components/Icon'
import { LoadMore } from '../components/LoadMore'
import { ScheduleList } from '../components/ScheduleList'
import { Tabs } from '../components/Tabs'
import { TitleText } from '../components/TitleText'
import { VideoGrid } from '../components/VideoGrid'
import { FollowButton } from '../components/FollowButton'
import { ACTION } from '../components/WatchParts'
import { Viewers } from '../components/Viewers'
import { getChannelInfo, getHighlights, getPastStreams, getSchedule, getVideos, knownChannel, type Channel, type ClipRange, type LiveInfo, type Video, type VideoGame } from '../engine'
import { lang, t, ui } from '../i18n'
import { cn } from '../lib/cn'
import { hasSchedule, nextStreamLabel } from '../lib/schedule'
import { unlistedVideos } from '../lib/unlisted'
import { useAsync, type Async } from '../lib/useAsync'
import { usePages } from '../lib/usePages'
import { useViewers } from '../lib/viewers'
import { PATHS, type VideoFilter } from '../router'

type Props = { login: string; filter: VideoFilter | 'clips' | 'schedule'; range?: ClipRange; followed: Async<Channel[]> }

const RANGE_LABELS: [ClipRange, string][] = [['24hr', 'period_day'], ['7d', 'period_week'], ['30d', 'period_month'], ['all', 'period_all']]

export function ChannelPage({ login, filter, range = '7d', followed }: Props) {
  const channel = useAsync(useCallback(() => getChannelInfo(login), [login]), { key: `info:${login}`, isChecked: true })
  const id = channel.status === 'ready' ? channel.data?.id : undefined
  const schedule = useAsync(useMemo(() => (id ? () => getSchedule(login, id) : null), [login, id]), { key: `schedule:${login}` })
  const plans = schedule.status === 'ready' && hasSchedule(schedule.data) ? schedule.data : null
  if (channel.status === 'ready' && !channel.data) return <Missing login={login} />
  const info = channel.status === 'ready' ? channel.data : knownChannel(login)
  const tabs = [
    { href: PATHS.videos(login), label: 'VODs', isCurrent: filter === 'archives' },
    { href: PATHS.videos(login, 'highlights'), label: t('highlights'), isCurrent: filter === 'highlights' },
    { href: PATHS.clips(login), label: t('clips'), isCurrent: filter === 'clips' },
    { href: PATHS.videos(login, 'collections'), label: t('playlists'), isCurrent: filter === 'collections' },
    ...(plans || filter === 'schedule' ? [{ href: PATHS.schedule(login), label: t('sched_tab'), isCurrent: filter === 'schedule' }] : []),
  ]
  return (
    <div className="mx-auto max-w-[1600px] px-4 pb-10 pt-4 md:px-14 md:pt-6">
      <Header login={login} info={info} followed={followed} next={plans && nextStreamLabel(plans)} />
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Tabs tabs={tabs} label={t('vods')} />
        {filter === 'clips' && <Tabs tabs={RANGE_LABELS.map(([r, key]) => ({ href: PATHS.clips(login, r), label: t(key), isCurrent: r === range }))} label={ui('clipRange')} />}
      </div>
      {filter === 'clips' && <ClipList key={range} login={login} range={range} />}
      {filter === 'collections' && <CollectionList login={login} />}
      {filter === 'schedule' && <ScheduleList login={login} schedule={schedule} />}
      {(filter === 'archives' || filter === 'highlights') && (
        <VideoList
          key={filter}
          login={login}
          filter={filter}
          isChannelLoading={channel.status === 'loading'}
          liveSince={Date.parse(info?.stream?.startedAt ?? '')}
        />
      )}
      <div className="mt-12"><ChannelAbout login={login} name={info?.name ?? login} /></div>
    </div>
  )
}

type HeaderProps = {
  login: string
  info: LiveInfo | null
  followed: Async<Channel[]>
  next: string | null
}

function Header({ login, info, followed, next }: HeaderProps) {
  const live = info?.stream
  const viewers = useViewers(info?.login ?? login, live?.viewers ?? 0)
  return (
    <header className="mb-6 flex flex-wrap items-center gap-4">
      {info
        ? <span className="channel-photo rounded-full"><Avatar src={info.avatar} name={info.name} className="size-16 text-2xl md:size-20" /></span>
        : <span className="size-16 rounded-full bg-surface md:size-20" />}
      <div className="min-w-0 flex-1 basis-48">
        <h1 title={info?.name} className="flex text-2xl font-medium"><span className="channel-name truncate">{info?.name ?? login}</span></h1>
        {live && (
          <p className="mt-1 flex min-w-0 items-center gap-x-3 text-sm">
            <span title={live.title} className="truncate text-muted"><TitleText text={live.title} /></span>
            <Viewers value={viewers} className="shrink-0 text-muted" />
          </p>
        )}
        {!live && next && (
          <a href={PATHS.schedule(login)} className="mt-1 flex w-fit max-w-full items-center gap-1.5 text-sm text-muted transition-colors duration-150 hover:text-fg">
            <Icon name="calendar" className="size-4" />
            <span title={next} className="truncate">{next}</span>
          </a>
        )}
      </div>
      <div className="flex shrink-0 gap-2 max-sm:w-full">
        <FollowButton login={login} followed={followed} isPlain={!info || Boolean(live)} />
        {live && <a href={PATHS.channel(login)} className={cn(ACTION, 'bg-accent text-accent-fg shadow-depth hover:bg-accent-hover')}>{ui('watchLive')}</a>}
      </div>
    </header>
  )
}

const videoId = (v: Video) => v.id
const NONE: Video[] = []

type GameCount = VideoGame & { n: number }

/** the games of the loaded videos, chapters included, most seen first */
function gamesOf(videos: Video[]): GameCount[] {
  const all = new Map<string, GameCount>()
  for (const v of videos) {
    for (const g of v.games ?? []) {
      const seen = all.get(g.id)
      if (seen) seen.n++
      else all.set(g.id, { ...g, n: 1 })
    }
  }
  return [...all.values()].sort((a, b) => b.n - a.n || a.name.localeCompare(b.name, lang()))
}

// "5 oct. 2026" as well as "05/10/2026", without the dot of short months
const plain = (s: string) => s.toLowerCase().replace(/\.(?=\s|$)/g, '')
function dateText(ms: number) {
  const d = new Date(ms)
  return plain(`${d.toLocaleDateString(lang())} ${d.toLocaleDateString(lang(), { day: 'numeric', month: 'short', year: 'numeric' })}`)
}

/** by the game chosen (an unlisted one by the name of its game, all its source knows) and by title or date */
function filterVideos(videos: Video[], game: VideoGame | null, keyword: string) {
  const name = game?.name.toLowerCase()
  const word = keyword.trim().toLowerCase()
  return videos.filter((v) => {
    if (game && !(v.games ? v.games.some((g) => g.id === game.id) : v.game.trim().toLowerCase() === name)) return false
    return !word || v.title.toLowerCase().includes(word) || dateText(v.date).includes(plain(word))
  })
}

type ListProps = { login: string; filter: 'archives' | 'highlights'; isChannelLoading: boolean; liveSince: number }

function VideoList({ login, filter, isChannelLoading, liveSince }: ListProps) {
  const isArchive = filter === 'archives'
  const load = useCallback((cursor: unknown) => (isArchive ? getVideos(login, cursor) : getHighlights(login)), [isArchive, login])
  const pages = usePages(load, videoId, `${filter}:${login}`)
  const past = useAsync(useMemo(() => (isArchive ? () => getPastStreams(login) : null), [isArchive, login]), { key: `past:${login}` })
  const streams = isArchive && past.status === 'ready' ? past.data : NONE
  const { items, hasMore } = pages
  const videos = useMemo(
    () => [...items, ...unlistedVideos(streams, items, hasMore, liveSince)].sort((a, b) => b.date - a.date),
    [items, streams, hasMore, liveSince],
  )
  const [keyword, setKeyword] = useState('')
  const [gameId, setGameId] = useState('')
  const games = useMemo(() => gamesOf(items), [items])
  const game = games.find((g) => g.id === gameId) ?? null
  const shown = useMemo(() => filterVideos(videos, game, keyword), [videos, game, keyword])
  const word = keyword.trim()
  let count = ''
  if (game) count = t(word ? 'vod_game_count_k' : 'vod_game_count', { n: shown.length, g: game.name, k: word })
  else if (word) count = shown.length ? t('filter_count', { n: shown.length, k: word }) : t('filter_none', { k: word })
  // only among the loaded ones: the next pages may have more
  if (game && hasMore) count += ` · ${t('vod_game_partial')}`
  if (pages.first.status === 'error') return <p className="text-pretty text-sm text-muted">{ui('loadFailed')}</p>
  return (
    <>
      {isArchive && items.length > 0 && (
        <div className="-mt-2 mb-5 flex flex-wrap items-center justify-end gap-2">
          {(games.length > 1 || game) && (
            <label title={t('vod_game_filter')} className={cn('relative flex h-10 min-w-0 cursor-pointer items-center gap-2 rounded-full bg-surface pl-3.5 pr-3 text-sm text-subtle shadow-field transition-shadow duration-150 focus-within:shadow-field-focus', game && 'ring-1 ring-accent')}>
              <Icon name="gamepad-2" className="size-4 shrink-0" />
              <select value={gameId} onChange={(e) => setGameId(e.target.value)} aria-label={t('vod_game_filter')} className="min-w-0 max-w-56 cursor-pointer appearance-none truncate bg-transparent pr-5 font-medium text-fg outline-none">
                <option value="">{t('vod_games_all')}</option>
                {games.map((g) => <option key={g.id} value={g.id}>{g.name} ({g.n})</option>)}
              </select>
              <Icon name="chevron-down" className="pointer-events-none absolute right-3 size-4" />
            </label>
          )}
          <FilterField value={keyword} onChange={setKeyword} className="w-64 min-w-0 max-sm:flex-1" />
        </div>
      )}
      {count && <p role="status" className="mb-4 text-pretty text-sm text-muted">{count}</p>}
      <VideoGrid
        isLoading={isChannelLoading || pages.first.status === 'loading' || (isArchive && past.status === 'loading')}
        videos={shown}
        empty={game || word ? null : isArchive
          ? <EmptyState icon="video" title={t('no_vod')} link={{ href: PATHS.clips(login), label: ui('seeClips') }} />
          : <EmptyState art={<ClapperArt className="w-36" />} title={t('no_highlights')} link={{ href: PATHS.videos(login), label: t('see_vods') }} />}
        footer={<LoadMore pages={pages} />}
      />
    </>
  )
}

function Missing({ login }: { login: string }) {
  return (
    <div className="mx-4 mt-10 rounded-2xl bg-panel px-6 py-12 text-center md:mx-14">
      <h1 className="text-balance font-medium">{t('not_found')}</h1>
      <p className="mt-2 text-sm text-muted">{login}</p>
      <a href={PATHS.home} className="press mt-5 inline-flex rounded-full bg-surface px-4 py-1.5 text-sm font-medium shadow-field hover:bg-raised">{ui('backHome')}</a>
    </div>
  )
}
