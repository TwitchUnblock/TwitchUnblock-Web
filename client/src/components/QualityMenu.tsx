import { useSyncExternalStore } from 'react'
import { QUALITY_PREFS, validQualityPref } from '../../../public/assets/js/player.js'
import { playerPrefs, subscribePrefs } from '../engine'
import { t } from '../i18n'
import { cn } from '../lib/cn'
import { Icon } from './Icon'
import { SharedLayoutBg } from './SharedLayoutBg'
import { SubMenu } from './SubMenu'

const MENU_ID = 'quality-menu'

const current = () => {
  const pref = playerPrefs().prefs.qualityPref
  return validQualityPref(pref) ? (pref as string) : 'auto'
}

const label = (v: string) => (v === 'auto' ? t('q_auto') : v === 'source' ? t('q_source') : v === 'audio' ? t('q_audio') : `${v}p`)
// the button has room for "Auto", not "Auto (based on connection)"
const short = (v: string) => label(v).replace(/\s*[(（].*$/, '')

/** the same choices as the old interface. one picked in the player (1440p) is here too */
function choices(picked: string) {
  const heights = (QUALITY_PREFS as string[]).filter((v) => /^\d+$/.test(v))
  if (/^\d+$/.test(picked) && !heights.includes(picked)) heights.push(picked)
  heights.sort((a, b) => Number(b) - Number(a))
  return ['auto', 'source', ...heights, 'audio']
}

export function QualityMenu() {
  const picked = useSyncExternalStore(subscribePrefs, current)
  const pick = (v: string) => {
    const { prefs, savePrefs } = playerPrefs()
    prefs.qualityPref = v
    savePrefs()
  }
  return (
    <SubMenu id={MENU_ID} icon="gauge" label={t('pref_quality')} value={short(picked)} fullHeight={420} className="w-72">
      {/* for the next live or video */}
      <p className="px-2.5 pb-2 pt-1 text-pretty text-xs text-muted">{t('pref_quality_sub')}</p>
      <SharedLayoutBg as="ul" aria-label={t('pref_quality')} className="border-t border-line pt-1.5">
        {choices(picked).map((v) => (
          <li key={v}>
            <button
              type="button"
              aria-current={v === picked || undefined}
              popoverTarget={MENU_ID}
              popoverTargetAction="hide"
              onClick={() => pick(v)}
              className="flex h-9 w-full items-center gap-3 rounded-lg px-2.5 text-left text-sm"
            >
              <span className={cn('flex-1 truncate', v === picked && 'font-medium')}>{label(v)}</span>
              {v === picked && <Icon name="check" className="size-4 text-accent-hi" />}
            </button>
          </li>
        ))}
      </SharedLayoutBg>
    </SubMenu>
  )
}
