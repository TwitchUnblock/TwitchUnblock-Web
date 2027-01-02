import { t, ui } from '../i18n'
import { closeShortcuts, SKIP_S, useShortcutsOpen } from '../player/shortcuts'
import { Dialog } from './Dialog'

// the engine's and shortcuts.ts's, in the old interface's order
const rows = (): [keys: string[], label: string][] => [
  [[ui('keySpace'), 'K'], ui('keyPlay')],
  [[ui('keySpace')], ui('keyHeld')],
  [['←', '→'], ui('keySkip', { n: String(SKIP_S) })],
  [['J', 'L'], ui('keySkip', { n: '10' })],
  [['↑', '↓'], ui('keyVolume')],
  [['M'], t('mute')],
  [['F'], t('fullscreen')],
  // without the "(t)" of its button's tooltip
  [['T'], t('theatre').replace(/\s*[(（][tT][)）]\s*$/, '')],
  [['C'], ui('keyChat')],
  [['I'], t('pip')],
  [['0'], ui('keyStart')],
  [['<', '>'], `${t('speed')} (VOD)`],
  [['Alt'], ui('keyAlt')],
  [['?'], ui('keyHelp')],
]

export function ShortcutsDialog() {
  return (
    <Dialog isOpen={useShortcutsOpen()} onClose={closeShortcuts} title={ui('keysTitle')} className="w-[min(420px,calc(100vw-24px))]">
      <dl className="mt-4 grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-2 text-sm">
        {rows().map(([keys, label]) => (
          <div key={label} className="contents">
            {/* arrows and letters read the same way in Arabic */}
            <dt dir="ltr" className="flex gap-1 rtl:justify-end">
              {keys.map((key) => <kbd key={key} className="grid h-7 min-w-7 place-items-center rounded-md bg-surface px-2 font-sans text-xs font-medium shadow-field">{key}</kbd>)}
            </dt>
            <dd className="text-pretty text-muted">{label}</dd>
          </div>
        ))}
      </dl>
    </Dialog>
  )
}
