// ?update=ios: opened by the iPhone app's "Update" button when it finds no
// Feather, SideStore or AltStore, and by the notice aimed at old versions.
// What to do depends on the tool that installed the app.
import { useSyncExternalStore, type ReactNode } from 'react'
import { toast } from '../engine'
import type { IconName } from '../icons'
import { t } from '../i18n'
import { cn } from '../lib/cn'
import { Dialog } from './Dialog'
import { Icon } from './Icon'

const SOURCE_URL = 'https://raw.githubusercontent.com/TwitchUnblock/TwitchUnblock/master/apps.json'
const IPA_URL = 'https://github.com/TwitchUnblock/TwitchUnblock/releases/latest/download/TwitchUnblock.ipa'
const ADD_SOURCE_URL = `https://altdirect.app/?url=${encodeURIComponent(SOURCE_URL)}`

let isOpen = false
const listeners = new Set<() => void>()
const subscribe = (fn: () => void) => {
  listeners.add(fn)
  return () => { listeners.delete(fn) }
}
function setOpen(next: boolean) {
  isOpen = next
  for (const fn of listeners) fn()
}

/** ?update from the iPhone app, taken out of the address */
export function startAppUpdate() {
  const url = new URL(location.href)
  if (!url.searchParams.has('update')) return
  url.searchParams.delete('update')
  history.replaceState(history.state, '', url)
  setOpen(true)
}

function copySource() {
  if (!navigator.clipboard?.writeText) return toast(SOURCE_URL)
  navigator.clipboard.writeText(SOURCE_URL).then(() => toast(t('copied'), 'success'), () => toast(SOURCE_URL))
}

export function AppUpdateDialog() {
  const open = useSyncExternalStore(subscribe, () => isOpen)
  return (
    <Dialog isOpen={open} onClose={() => setOpen(false)} title={t('upd_title')} subtitle={t('upd_sub')}>
      <div className="mt-4 grid gap-3">
        <Step tools="AltStore, SideStore, Feather, LiveContainer, StikStore, TrollApps" text={t('upd_altstore')}>
          <Action href={ADD_SOURCE_URL} icon="plus" label={t('upd_add_source')} isMain />
        </Step>
        <Step tools="ESign, GBox, Scarlet, KSign" text={t('upd_esign')}>
          <Action onClick={copySource} icon="copy" label={t('upd_copy_source')} />
          <Action href={IPA_URL} icon="link" label={t('upd_ipa')} />
        </Step>
        <Step tools="TrollStore, Sideloadly" text={t('upd_ipa_tools')}>
          <Action href={IPA_URL} icon="link" label={t('upd_ipa')} />
        </Step>
        <p className="text-xs text-muted">
          {t('upd_source_label')} <code className="break-all select-all text-subtle">{SOURCE_URL}</code>
        </p>
      </div>
    </Dialog>
  )
}

const Step = ({ tools, text, children }: { tools: string; text: string; children: ReactNode }) => (
  <section className="rounded-xl bg-surface p-3 shadow-field">
    <h3 className="text-sm font-medium">{tools}</h3>
    <p className="mt-1 text-xs text-muted">{text}</p>
    <div className="mt-3 flex flex-wrap gap-2">{children}</div>
  </section>
)

type ActionProps = { icon: IconName; label: string; isMain?: boolean } & ({ href: string; onClick?: never } | { onClick: () => void; href?: never })

function Action({ icon, label, isMain, href, onClick }: ActionProps) {
  const className = cn(
    'press inline-flex h-9 items-center justify-center gap-2 rounded-full px-3.5 text-sm font-medium',
    isMain ? 'bg-accent text-accent-fg shadow-depth hover:bg-accent-hover' : 'bg-panel shadow-field hover:bg-raised',
  )
  const body = <><Icon name={icon} className="size-4" />{label}</>
  if (href) return <a href={href} target="_blank" rel="noopener" className={className}>{body}</a>
  return <button type="button" onClick={onClick} className={className}>{body}</button>
}
