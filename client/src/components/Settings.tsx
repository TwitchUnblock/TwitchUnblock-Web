import { useSyncExternalStore } from 'react'
import { openBackup } from '../backup'
import { applyChatPrefs } from '../chat/engine-chat'
import { previewMention } from '../chat/mention-sound'
import { playerPrefs, subscribePrefs } from '../engine'
import { canInstall, openConnect, useConnect } from '../connect'
import { openFeedback, useUnread } from '../feedback'
import { t, ui } from '../i18n'
import { openHidden } from '../lists'
import { openNotifications } from '../push'
import { useSession } from '../session'
import { syncSettings } from '../settings-sync'
import { openTour } from '../tour'
import { isTv } from '../tv/remote'
import { onShareUsage } from '../usage'
import { openChangelog } from '../whats-new'
import type { IconName } from '../icons'
import { Icon } from './Icon'
import { pickSites, type Site } from '../site'
import { openSources } from '../sources'
import { socialIcon } from '../socialIcons'
import { Fold } from './Fold'
import { HeaderMenu } from './HeaderMenu'
import { LanguageMenu } from './LanguageMenu'
import { MentionMenu } from './MentionMenu'
import { QualityMenu } from './QualityMenu'
import { SharedLayoutBg } from './SharedLayoutBg'
import { SiteIcon } from './SiteMark'
import { ThemeMenu } from './ThemeMenu'
import { Toggle } from './Toggle'

type PrefKey = 'hideAccount' | 'lowLatency' | 'clickPause' | 'bgDataSaver' | 'bgAudioOnly' | 'supportWindow' | 'adBackup' | 'vodProgress' | 'autoRaid' | 'hideCommands' | 'chatSync' | 'timestamps' | 'hideBots' | 'hideGiftSubs' | 'hideWatchStreaks' | 'plainHighlights' | 'showRecommendations' | 'syncSettings' | 'shareUsage' | 'higherQualities' | 'subAdFree' | 'mentionSound' | 'sidebarTime' | 'miniPlayer' | 'groupMessages' | 'chatImages' | 'followingHome' | 'showTwitch' | 'showKick' | 'showTags'

type Row = { key: PrefKey; label: string; icon: IconName }

const SWITCHES: Row[] = [
  { key: 'showTwitch', label: 'showTwitch', icon: 'radio' },
  { key: 'showKick', label: 'showKick', icon: 'radio' },
  { key: 'lowLatency', label: 'low_latency', icon: 'zap' },
  { key: 'clickPause', label: 'click_pause', icon: 'circle-pause' },
  { key: 'miniPlayer', label: 'miniPlayer', icon: 'picture-in-picture' },
  { key: 'bgDataSaver', label: 'bg_saver', icon: 'leaf' },
  { key: 'adBackup', label: 'ad_backup', icon: 'megaphone-off' },
  { key: 'vodProgress', label: 'continue_watching', icon: 'history' },
  { key: 'autoRaid', label: 'auto_raid', icon: 'signpost' },
  { key: 'chatSync', label: 'chat_sync', icon: 'refresh-cw' },
  { key: 'timestamps', label: 'timestamps', icon: 'clock' },
  { key: 'groupMessages', label: 'groupMessages', icon: 'messages-square' },
  { key: 'chatImages', label: 'chatImages', icon: 'image' },
  { key: 'hideBots', label: 'hide_bots', icon: 'bot-off' },
  { key: 'hideCommands', label: 'hide_commands', icon: 'terminal' },
  { key: 'hideGiftSubs', label: 'hide_gift_subs', icon: 'gift' },
  { key: 'hideWatchStreaks', label: 'hide_watch_streaks', icon: 'flame-off' },
  { key: 'plainHighlights', label: 'plain_highlights', icon: 'highlighter' },
  { key: 'showTags', label: 'show_tags', icon: 'tag' },
  { key: 'showRecommendations', label: 'recs_setting', icon: 'compass' },
  { key: 'followingHome', label: 'followingHome', icon: 'users' },
  { key: 'sidebarTime', label: 'sidebarTime', icon: 'timer' },
]
const SYNC: Row = { key: 'syncSettings', label: 'sync_settings', icon: 'cloud-check' }
const NO_ACCOUNT: Row = { key: 'hideAccount', label: 'no_account', icon: 'user' }
const USAGE: Row = { key: 'shareUsage', label: 'share_usage', icon: 'chart-column' }
// only with bgDataSaver, as in the old interface
const BG_AUDIO: Row = { key: 'bgAudioOnly', label: 'bg_audio', icon: 'audio-lines' }
const SUPPORT: Row = { key: 'supportWindow', label: 'supportWindow', icon: 'heart' }
const APP_SOURCE = 'https://github.com/TwitchUnblock/TwitchUnblock'

const MENTION: Row = { key: 'mentionSound', label: 'mentionSound', icon: 'at' }

// its own key: "old" was also the row under it, and React kept adding lines
const line = (key: string) => <div key={`line-${key}`} className="pointer-events-none my-1 h-px bg-line" />

export function Settings() {
  const isSignedIn = useSession().status === 'in'
  const unread = useUnread()
  const { availability, update } = useConnect()
  const hasConnect = canInstall || availability === 'on' || availability === 'off'
  const isSaving = useSyncExternalStore(subscribePrefs, () => Boolean(playerPrefs().prefs.bgDataSaver))
  return (
    <SharedLayoutBg data-tip-side="left">
      {/* phones have no sidebar */}
      {SWITCHES.flatMap((r) => [
        r.key === 'lowLatency' && <div key="quality"><QualityMenu /></div>,
        <div key={r.key} className={r.key === 'sidebarTime' ? 'max-md:hidden' : r.key === 'miniPlayer' && isTv ? 'hidden' : undefined}><PrefSwitch row={r} /></div>,
        r.key === 'bgDataSaver' && <div key={BG_AUDIO.key}><Fold isOpen={isSaving}><PrefSwitch row={BG_AUDIO} /></Fold></div>,
      ])}
      {isSignedIn && <div key="sync"><PrefSwitch row={SYNC} onChange={(isOn) => { if (isOn) syncSettings({ isPull: true }) }} /></div>}
      {/* no effect while signed in: it says so instead */}
      <div key="no-account"><PrefSwitch row={NO_ACCOUNT} isDisabled={isSignedIn} note={isSignedIn ? t('no_account_logged') : undefined} /></div>
      <div key="usage"><PrefSwitch row={USAGE} onChange={onShareUsage} /></div>
      {!isTv && <div key="support"><PrefSwitch row={SUPPORT} /></div>}
      {line('menus')}
      <div key="theme"><ThemeMenu /></div>
      {isSignedIn && <div key="mention">{isTv ? <MentionSwitch /> : <MentionMenu><MentionSwitch /></MentionMenu>}</div>}
      {!isTv && <div key="header"><HeaderMenu /></div>}
      <div key="language"><LanguageMenu /></div>
      {line('windows')}
      <div key="sources"><WindowRow icon="radio" label={t('live_source')} onOpen={openSources} /></div>
      {!isTv && <div key="notifications"><WindowRow icon="bell" label={t('push_title')} onOpen={openNotifications} /></div>}
      {/* always there: muted and highlighted words are added in it */}
      <div key="hidden"><WindowRow icon="eye-off" label={t('hidden_title')} onOpen={openHidden} /></div>
      {hasConnect && <div key="connect"><WindowRow icon="puzzle" label={ui('connectTitle')} isNew={Boolean(update)} onOpen={() => openConnect()} /></div>}
      {!isTv && <div key="backup"><WindowRow icon="archive" label={t('backup')} onOpen={openBackup} /></div>}
      <div key="feedback"><WindowRow icon="bug" label={t('feedback_short')} count={unread} onOpen={() => openFeedback()} /></div>
      <div key="changelog"><WindowRow icon="sparkles" label={t('changelog')} onOpen={openChangelog} /></div>
      <div key="tour"><WindowRow icon="route" label={t('replay_tutorial')} onOpen={openTour} /></div>
      {!isTv && <div key="apps"><LinkRow icon="download" label={t('apps_page')} href="/apps" /></div>}
      {!isTv && <div key="app-source"><LinkRow icon="github" label={t('source_app')} href={APP_SOURCE} /></div>}
      {line('old')}
      <div key="old"><OldInterfaceRow /></div>
    </SharedLayoutBg>
  )
}

// the same page on the previous interface, still at the main address
const OLD_SITE = 'https://twitchunblock.tech'
const OldInterfaceRow = () => (
  <a href={OLD_SITE} onClick={(e) => { e.currentTarget.href = OLD_SITE + location.pathname + location.search }} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm font-medium">
    <Icon name="history" className="size-[18px] text-muted" />
    <span className="flex-1">{ui('oldInterface')}</span>
    <Icon name="chevron-right" className="size-4 text-muted rtl:-scale-x-100" />
  </a>
)

// a page of its own (the apps and how to install them), in a new tab
const LinkRow = ({ icon, label, href }: { icon: IconName | 'github'; label: string; href: string }) => (
  <a href={href} target="_blank" rel="noopener" className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm font-medium">
    {icon === 'github'
      ? <svg viewBox="0 0 24 24" aria-hidden="true" className="size-[18px] text-muted" dangerouslySetInnerHTML={{ __html: socialIcon(href)! }} />
      : <Icon name={icon} className="size-[18px] text-muted" />}
    <span className="flex-1">{label}</span>
    <Icon name="link" className="size-4 text-muted" />
  </a>
)

const MentionSwitch = () => <PrefSwitch row={MENTION} onChange={(isOn) => { if (isOn) previewMention() }} />

const HINTS = { lowLatency: 'lowLatencySub', bgDataSaver: 'bgSaverSub', adBackup: 'adBackupSub', chatSync: 'chatSyncSub', syncSettings: 'syncSettingsSub', shareUsage: 'shareUsageSub', higherQualities: 'higherQualitiesSub', subAdFree: 'subAdFreeSub', groupMessages: 'groupMessagesSub', chatImages: 'chatImagesSub', supportWindow: 'supportWindowSub' } as const
// what leaves the device has to be readable without a mouse too
const LEAVES_DEVICE: PrefKey[] = ['syncSettings', 'shareUsage', 'supportWindow']

const SITE_OF: Partial<Record<PrefKey, Site>> = { showTwitch: 'twitch', showKick: 'kick' }

export function PrefSwitch({ row, onChange, isDisabled, note }: { row: Row; onChange?: (isOn: boolean) => void; isDisabled?: boolean; note?: string }) {
  const { prefs, savePrefs } = playerPrefs()
  const isOn = useSyncExternalStore(subscribePrefs, () => Boolean(prefs[row.key]))

  const site = SITE_OF[row.key]
  // its sentence is shared with the old page
  const hint = row.key === 'hideAccount' ? t('no_account_sub') : row.key === 'showTags' ? t('show_tags_sub') : row.key === 'bgAudioOnly' ? t('bg_audio_sub') : row.key in HINTS ? ui(HINTS[row.key as keyof typeof HINTS]) : undefined

  const toggle = () => {
    prefs[row.key] = !isOn
    // turning one site off brings the other back
    if (site && isOn) prefs[site === 'kick' ? 'showTwitch' : 'showKick'] = true
    savePrefs()
    applyChatPrefs()
    onChange?.(!isOn)
  }

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isOn}
      onClick={() => (site ? pickSites(toggle) : toggle())}
      title={hint}
      disabled={isDisabled}
      className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left disabled:cursor-default disabled:opacity-60"
    >
      {site ? <SiteIcon site={site} className="size-[18px] text-muted" /> : <Icon name={row.icon} className="size-[18px] text-muted" />}
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium">{row.key === 'adBackup' || row.key === 'mentionSound' || row.key === 'sidebarTime' || row.key === 'miniPlayer' || row.key === 'groupMessages' || row.key === 'chatImages' || row.key === 'followingHome' || row.key === 'showTwitch' || row.key === 'showKick' || row.key === 'supportWindow' ? ui(row.key) : t(row.label)}</span>
        {LEAVES_DEVICE.includes(row.key) && <span className="mt-0.5 hidden text-pretty text-xs text-muted pointer-coarse:block">{hint}</span>}
        {note && <span className="mt-0.5 block text-pretty text-xs text-muted">{note}</span>}
      </span>
      <Toggle isOn={isOn} />
    </button>
  )
}

type WindowRowProps = { icon: IconName; label: string; count?: number; isNew?: boolean; onOpen: () => void }

function WindowRow({ icon, label, count = 0, isNew, onOpen }: WindowRowProps) {
  return (
    <button type="button" aria-haspopup="dialog" onClick={onOpen} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm font-medium">
      <Icon name={icon} className="size-[18px] text-muted" />
      <span className="flex-1">{label}</span>
      {count > 0 && <span aria-label={t('fb_unread', { n: count })} className="grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1.5 text-xs font-medium tabular-nums text-accent-fg">{count}</span>}
      {isNew && <span role="img" aria-label={t('connect_update_get')} className="size-2 rounded-full bg-accent-hi" />}
      <Icon name="chevron-right" className="size-4 text-muted rtl:-scale-x-100" />
    </button>
  )
}
