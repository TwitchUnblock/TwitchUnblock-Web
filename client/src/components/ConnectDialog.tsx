import { OWN_URL } from '../../../public/assets/js/connect.js'
import { SITES } from '../../../public/assets/js/move.js'
import { closeConnect, showConnect, useConnect, useConnectDrawer, type ConnectView } from '../connect'
import type { IconName } from '../icons'
import { t, ui } from '../i18n'
import { cn } from '../lib/cn'
import { hoverBackground } from '../lib/hoverBackground'
import { ConnectBadge } from './ConnectBadge'
import { ConnectDrops } from './ConnectDrops'
import { ConnectRecap } from './ConnectRecap'
import { Dialog } from './Dialog'
import { MAIN_LINK } from './DownloadSetup'
import { Icon } from './Icon'
import { PrefSwitch } from './Settings'
import { SlidePages } from './SlidePages'
import { Spinner } from './Spinner'

export function ConnectDialog() {
  const { isOpen, opened, view } = useConnectDrawer()
  const { availability, session, version } = useConnect()
  const title = { home: 'Unblock Connect', drops: t('dp_title'), badge: ui('chatBadge'), recap: t('rc_title') }[view]
  const account = availability === 'on' && session ? `@${session.login}${version ? ` · ${version}` : ''}` : undefined
  return (
    <Dialog isDrawer isOpen={isOpen} onClose={closeConnect} title={title} subtitle={view === 'home' ? account : undefined} onBack={view === 'home' ? undefined : () => showConnect('home')}>
      <SlidePages opened={opened} id={view} depth={view === 'home' ? 0 : 1}>
        {view === 'home' && <Home />}
        {view === 'drops' && <ConnectDrops />}
        {view === 'badge' && <ConnectBadge />}
        {view === 'recap' && <ConnectRecap />}
      </SlidePages>
    </Dialog>
  )
}

const lightRows = (list: HTMLElement | null) => (list ? hoverBackground(list, 'inset-x-1.5 rounded-lg bg-raised', 'button') : undefined)

function Home() {
  const { availability, session, mismatch, update, installUrl, hasDrops, hasBadge, hasRecap } = useConnect()
  if (availability === 'idle' || availability === 'detecting') return <div className="grid h-24 place-items-center"><Spinner /></div>
  if (availability === 'absent' && !OWN_URL && !SITES.includes(location.origin)) {
    const site = new URL(SITES[0]).host
    return (
      <div className="grid gap-4">
        <p className="text-pretty text-sm text-muted">{ui('connectElsewhere', { site })}</p>
        <a href={SITES[0] + location.pathname + location.search} target="_blank" rel="noopener" className={MAIN_LINK}>{ui('openSite', { site })}</a>
      </div>
    )
  }
  if (availability === 'absent') {
    return (
      <div className="grid gap-4">
        <p className="text-pretty text-sm text-muted">{ui('connectPitch')}</p>
        <a href={installUrl} target="_blank" rel="noopener noreferrer" className={MAIN_LINK}>{t('connect_install')}</a>
        <p className="text-pretty text-center text-xs text-muted">{ui(OWN_URL ? 'connectLoad' : 'connectSafe')}</p>
        <Links />
      </div>
    )
  }
  if (availability === 'off') {
    return (
      <div className="grid gap-4">
        <p className="text-pretty text-sm text-muted">{ui('connectOff')}</p>
        <Links pageUrl={installUrl} />
      </div>
    )
  }
  return (
    <div className="grid gap-4">
      {mismatch && <p role="alert" className="text-pretty rounded-lg bg-live/15 px-3 py-2 text-sm">{ui('connectMismatch', { e: mismatch.ext, s: mismatch.site })}</p>}
      {session === null && (
        <>
          <p className="text-pretty text-sm text-muted">{ui('connectNoSession')}</p>
          <a href="https://www.twitch.tv/login" target="_blank" rel="noopener noreferrer" className={MAIN_LINK}>{ui('openTwitch')}</a>
        </>
      )}
      {hasDrops && (
        <div ref={lightRows} className="relative isolate rounded-xl bg-surface p-1.5 shadow-field">
          <PageRow icon="gift" label={t('dp_title')} view="drops" />
          {hasBadge && <PageRow icon="award" label={ui('chatBadge')} view="badge" />}
          {hasRecap && <PageRow icon="chart-column" label={t('rc_title')} view="recap" />}
        </div>
      )}
      {hasDrops && session && (
        <div ref={lightRows} className="relative isolate rounded-xl bg-surface p-1.5 shadow-field">
          <PrefSwitch row={{ key: 'subAdFree', label: 'sub_adfree', icon: 'megaphone-off' }} />
          <PrefSwitch row={{ key: 'higherQualities', label: 'hq_setting', icon: 'sliders-horizontal' }} />
        </div>
      )}
      {update && (
        <p className="flex items-center justify-between gap-3 text-sm text-muted">
          {ui('connectUpdate', { v: update.latest })}
          <a href={installUrl} target="_blank" rel="noopener noreferrer" className="relative font-medium text-fg underline decoration-line-strong underline-offset-4 before:absolute before:-inset-3 hover:decoration-fg">{t('connect_update_get')}</a>
        </p>
      )}
      <Status />
      <p className="text-pretty text-xs text-muted">{t('connect_privacy')}</p>
      <Links pageUrl={installUrl} />
    </div>
  )
}

// as in the old interface. only shown: they change in the extension's window
function Status() {
  const { session, settings, events, hasDrops } = useConnect()
  if (!session || !settings) return null
  const rows: [isOn: boolean, text: string][] = [
    [settings.autoClaim, t(settings.autoClaim ? 'connect_autoclaim_on' : 'connect_autoclaim_off')],
    [settings.allowSpend, t(settings.allowSpend ? 'connect_spend_on' : 'connect_spend_off')],
  ]
  if (hasDrops) rows.push([events, t(events ? 'cx_events_on' : 'cx_events_off')])
  return (
    <ul className="grid gap-1.5 text-sm">
      {rows.map(([isOn, text]) => (
        <li key={text} className="flex items-start gap-2.5">
          <span aria-hidden="true" className={cn('mt-1.5 size-2 shrink-0 rounded-full', isOn ? 'bg-accent-hi' : 'bg-line-strong')} />
          <span className="text-pretty">{text}</span>
        </li>
      ))}
    </ul>
  )
}

// the policy of the extension, on main: the branch the store pages point to
const PRIVACY_URL = 'https://github.com/TwitchUnblock/TwitchUnblock-Web/blob/main/extension/PRIVACY.md'
const LINK = 'relative font-medium text-fg underline decoration-line-strong underline-offset-4 before:absolute before:-inset-x-1 before:-inset-y-2 hover:decoration-fg'

function Links({ pageUrl }: { pageUrl?: string }) {
  return (
    <p className="flex flex-wrap justify-center gap-x-5 gap-y-2 text-xs">
      {pageUrl && <a href={pageUrl} target="_blank" rel="noopener noreferrer" className={LINK}>{t('connect_page')}</a>}
      <a href={PRIVACY_URL} target="_blank" rel="noopener noreferrer" className={LINK}>{ui('privacyPolicy')}</a>
    </p>
  )
}

function PageRow({ icon, label, view }: { icon: IconName; label: string; view: ConnectView }) {
  return (
    <button type="button" onClick={() => showConnect(view)} className="flex h-10 w-full items-center gap-3 rounded-lg px-2.5 text-left text-sm font-medium">
      <Icon name={icon} className="size-[18px] text-muted" />
      <span className="min-w-0 flex-1 truncate">{label}</span>
      <Icon name="chevron-right" className="size-4 text-muted rtl:-scale-x-100" />
    </button>
  )
}
