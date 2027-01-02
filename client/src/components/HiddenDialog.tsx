import { useId, useState, type FormEvent } from 'react'
import { t, ui } from '../i18n'
import { cn } from '../lib/cn'
import { closeHidden, setWords, showCategory, showChannel, showWord, useHasHidden, useHiddenCategories, useHiddenChannels, useHiddenOpen, useHiddenWords } from '../lists'
import { PATHS } from '../router'
import { SHARED } from '../settings-sync'
import { Dialog } from './Dialog'
import { EmptyState } from './EmptyState'
import { ACTION } from './WatchParts'

export function HiddenDialog() {
  const channels = useHiddenChannels()
  const categories = useHiddenCategories()
  return (
    <Dialog isDrawer isOpen={useHiddenOpen()} onClose={closeHidden} title={t('hidden_title')}>
      {useHasHidden() ? (
        <>
          <Group title={t('hidden_channels_n', { n: channels.length })} rows={channels.map((c) => ({ id: c.login, name: c.name }))} onShow={showChannel} />
          <Group title={t('hidden_categories_n', { n: categories.length })} rows={categories} onShow={showCategory} />
          <Words of="hiddenTags" title="hiddenTagsN" />
          <Words of="blockedUsers" title="hiddenPeopleN" />
          <Words of="hiddenEmotes" title="hiddenEmotesN" />
        </>
      ) : (
        <div onClick={closeHidden}>
          <EmptyState icon="eye-off" title={ui('nothingHidden')} link={{ href: PATHS.explore, label: ui('exploreCategories') }} className="py-8" />
        </div>
      )}
      {/* typed here, as in the old interface's chat settings */}
      <WordsField of="mutedWords" />
      <WordsField of="highlightWords" />
    </Dialog>
  )
}

type WordsProps = { of: Parameters<typeof useHiddenWords>[0]; title: 'hiddenTagsN' | 'hiddenPeopleN' | 'hiddenEmotesN' }

function Words({ of, title }: WordsProps) {
  const words = useHiddenWords(of)
  return <Group title={ui(title, { n: String(words.length) })} rows={words.map((w) => ({ id: w, name: w }))} onShow={(w) => showWord(of, w)} />
}

// the same limits as the settings sync and the old interface
const FIELDS = {
  mutedWords: { max: 50, title: 'mutedWordsN', hint: 'muted_words_sub' },
  highlightWords: { max: 30, title: 'highlightWordsN', hint: 'highlight_words_sub' },
} as const
// comma-separated, with the commas of Arabic and Chinese too
const SEPARATORS = /[,،，、]/

function WordsField({ of }: { of: keyof typeof FIELDS }) {
  const words = useHiddenWords(of)
  const [text, setText] = useState('')
  const id = useId()
  const { max, title, hint } = FIELDS[of]
  const isFull = words.length >= max
  const add = (e: FormEvent) => {
    e.preventDefault()
    const next = SHARED[of]([...words, ...text.split(SEPARATORS)]) as string[]
    setText('')
    if (next.length > words.length) setWords(of, next)
  }
  // hiding again shows the messages, a highlight only goes away
  const action = of === 'mutedWords' ? t('unhide') : ui('remove')
  return (
    <section aria-labelledby={id} className="mt-5">
      <h3 id={id} className="text-sm font-medium tabular-nums">{ui(title, { n: String(words.length) })}</h3>
      <p id={`${id}-hint`} className="mt-0.5 text-pretty text-xs text-muted">{isFull ? ui('wordsFull', { n: String(max) }) : t(hint)}</p>
      <form onSubmit={add} className="mt-2 flex gap-2">
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          disabled={isFull}
          aria-labelledby={id}
          aria-describedby={`${id}-hint`}
          placeholder={ui('wordsExample')}
          maxLength={300}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          enterKeyHint="done"
          className="h-10 min-w-0 flex-1 cursor-text rounded-full bg-surface px-4 text-sm shadow-field outline-none transition-shadow duration-150 placeholder:text-subtle focus:shadow-field-focus disabled:cursor-default disabled:opacity-60 pointer-coarse:text-base"
        />
        <button type="submit" disabled={isFull || !text.trim()} className={cn(ACTION, 'h-10 disabled:pointer-events-none disabled:opacity-50')}>{ui('add')}</button>
      </form>
      <List rows={words.map((w) => ({ id: w, name: w }))} action={action} onShow={(w) => showWord(of, w)} />
    </section>
  )
}

type GroupProps = { title: string; rows: { id: string; name: string }[]; onShow: (id: string) => void }

function Group({ title, rows, onShow }: GroupProps) {
  if (!rows.length) return null
  return (
    <section aria-label={title} className="mt-5">
      <h3 className="text-sm font-medium tabular-nums">{title}</h3>
      <List rows={rows} action={t('unhide')} onShow={onShow} />
    </section>
  )
}

function List({ rows, action, onShow }: { rows: GroupProps['rows']; action: string; onShow: (id: string) => void }) {
  if (!rows.length) return null
  return (
    <div className="relative mt-2 overflow-hidden rounded-xl bg-surface shadow-field">
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-4 bg-surface [-webkit-mask-image:linear-gradient(to_bottom,black,transparent)]" />
      <ul className="max-h-64 overflow-y-auto overscroll-contain p-1.5">
        {rows.map(({ id, name }) => (
          <li key={id} className="flex items-center gap-3 py-1 pl-2.5 pr-1 text-sm">
            <span title={name} className="min-w-0 flex-1 truncate">{name}</span>
            <button type="button" onClick={() => onShow(id)} aria-label={`${action}: ${name}`} className="press h-8 shrink-0 rounded-full px-3 text-muted hover:bg-raised hover:text-fg">{action}</button>
          </li>
        ))}
      </ul>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-4 bg-surface [-webkit-mask-image:linear-gradient(to_top,black,transparent)]" />
    </div>
  )
}
