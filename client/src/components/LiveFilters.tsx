import { useId, useState, useSyncExternalStore } from 'react'
import { playerPrefs, subscribePrefs, type Stream } from '../engine'
import { lang, t } from '../i18n'
import { cn } from '../lib/cn'
import { Icon } from './Icon'

// the languages Twitch tags streams with
const LIVE_LANGS = ['ar', 'bg', 'ca', 'cs', 'da', 'de', 'el', 'en', 'es', 'fi', 'fr', 'hi', 'hu', 'id', 'it', 'ja', 'ko', 'ms', 'nl', 'no', 'pl', 'pt', 'ro', 'ru', 'sk', 'sv', 'th', 'tl', 'tr', 'uk', 'vi', 'zh', 'zh_hk']
const ALIAS: Record<string, string> = { nb: 'no', nn: 'no', fil: 'tl' }
const MAX_TAGS = 5
const MAX_SUGGESTIONS = 30

function deviceLiveLang() {
  for (const raw of navigator.languages?.length ? navigator.languages : [navigator.language]) {
    const tag = String(raw || '').toLowerCase()
    if (/^zh-(hk|mo|hant)/.test(tag)) return 'zh_hk'
    const base = tag.split('-')[0]
    const code = ALIAS[base] ?? base
    if (LIVE_LANGS.includes(code)) return code
  }
  return 'en'
}

function langName(code: string) {
  try {
    const name = new Intl.DisplayNames([lang()], { type: 'language' }).of(code === 'zh_hk' ? 'zh-HK' : code)
    return name ? name.charAt(0).toLocaleUpperCase(lang()) + name.slice(1) : code.toUpperCase()
  } catch { return code.toUpperCase() }
}

/** catLang for every category (the same setting as the previous interface), liveLang for the page of lives */
type LangKey = 'catLang' | 'liveLang'
const readLang = (key: LangKey) => {
  const v = playerPrefs().prefs[key]
  return typeof v === 'string' && LIVE_LANGS.includes(v) ? v : null
}
/** null: every language */
export const useLiveLang = (key: LangKey) => useSyncExternalStore(subscribePrefs, () => readLang(key))
function saveLang(key: LangKey, value: string | null) {
  const { prefs, savePrefs } = playerPrefs()
  prefs[key] = value
  savePrefs()
}

/** typed with spaces or commas: without "#", letters and digits only (Twitch
 *  ignores the case), no twice the same, five at most */
function tagsFrom(raw: string) {
  const out: string[] = []
  for (const word of raw.split(/[\s,]+/)) {
    const v = word.replace(/^#+/, '')
    if (/^[\p{L}\p{N}]{1,25}$/u.test(v) && !out.some((x) => x.toLowerCase() === v.toLowerCase())) out.push(v)
  }
  return out.slice(0, MAX_TAGS)
}

/** the tags the loaded lives wear most, without the chosen ones */
export function commonTags(streams: Stream[], chosen: string[]) {
  const count = new Map<string, number>()
  for (const s of streams) for (const tag of s.tags ?? []) count.set(tag, (count.get(tag) ?? 0) + 1)
  const taken = new Set(chosen.map((x) => x.toLowerCase()))
  return [...count].filter(([tag]) => !taken.has(tag.toLowerCase())).sort((a, b) => b[1] - a[1]).slice(0, MAX_SUGGESTIONS).map(([tag]) => tag)
}

const FIELD = 'relative flex h-10 min-w-0 items-center gap-2 rounded-full bg-surface pl-3.5 pr-3 text-sm text-subtle shadow-field transition-shadow duration-150 focus-within:shadow-field-focus'

type Props = { langKey: LangKey; tags: string[]; onTags: (tags: string[]) => void; suggestions: string[]; className?: string }

/** the language of the lives, and tags to narrow them. A new list loads with each change */
export function LiveFilters({ langKey, tags, onTags, suggestions, className }: Props) {
  const current = useLiveLang(langKey)
  const [draft, setDraft] = useState(tags.join(' '))
  const listId = useId()
  const device = deviceLiveLang()
  const others = LIVE_LANGS.filter((c) => c !== device).map((c) => [c, langName(c)] as const).sort((a, b) => a[1].localeCompare(b[1], lang()))
  const apply = (raw = draft) => {
    const next = tagsFrom(raw)
    if (next.join(' ') !== tags.join(' ')) onTags(next)
  }
  return (
    <div className={cn('flex min-w-0 flex-wrap items-center gap-2', className)}>
      <label title={t('cat_lang')} className={cn(FIELD, 'cursor-pointer', current && 'text-fg')}>
        <Icon name="globe" className="size-4 shrink-0" />
        <select value={current ?? ''} onChange={(e) => saveLang(langKey, e.target.value || null)} aria-label={t('cat_lang')} className="min-w-0 max-w-44 cursor-pointer appearance-none bg-transparent pr-5 font-medium text-fg outline-none">
          <option value="">{t('cat_lang_all')}</option>
          {[[device, langName(device)] as const, ...others].map(([code, name]) => <option key={code} value={code}>{name}</option>)}
        </select>
        <Icon name="chevron-down" className="pointer-events-none absolute right-3 size-4" />
      </label>
      <form role="search" title={t('cat_tag_sub')} onSubmit={(e) => { e.preventDefault(); e.currentTarget.querySelector('input')?.blur() }} className={cn(FIELD, 'w-44 cursor-text', tags.length > 0 && 'text-fg ring-1 ring-accent')}>
        <Icon name="tag" className="size-4 shrink-0" />
        <input
          type="search"
          value={draft}
          // emptied: every live comes back at once
          onChange={(e) => {
            setDraft(e.target.value)
            // a suggestion picked in the list counts at once
            const kind = (e.nativeEvent as InputEvent).inputType
            if (!e.target.value || !kind || kind === 'insertReplacementText') apply(e.target.value)
          }}
          onBlur={() => apply()}
          list={listId}
          enterKeyHint="search"
          maxLength={80}
          placeholder={t('cat_tag_ph')}
          aria-label={t('cat_tag')}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          className="min-w-0 flex-1 bg-transparent text-fg outline-none placeholder:text-subtle pointer-coarse:text-base"
        />
        <datalist id={listId}>{suggestions.map((tag) => <option key={tag} value={tag} />)}</datalist>
      </form>
    </div>
  )
}
