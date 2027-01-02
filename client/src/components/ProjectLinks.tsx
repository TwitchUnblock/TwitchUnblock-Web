import { openFeedback, useUnread } from '../feedback'
import { t } from '../i18n'
import { cn } from '../lib/cn'
import { FEEDBACK_ID, LINKS, useHiddenLinks } from '../project-links'
import { socialIcon } from '../socialIcons'
import { Icon } from './Icon'

const labels: Record<string, string> = { discord: 'discord_join', kofi: 'kofi_support' }

type Props = { className: string; listClassName?: string }

export function ProjectLinks({ className, listClassName }: Props) {
  const hidden = useHiddenLinks()
  const unread = useUnread()
  const isAnyShown = [...LINKS.map(({ id }) => id), FEEDBACK_ID].some((id) => !hidden.includes(id))
  return (
    <div data-open={isAnyShown} className={cn('t-fold grid', className)}>
      <div>
        <ul className={cn('flex items-center', listClassName)}>
          {LINKS.map(({ id, name, url }) => {
            const label = labels[id] ? t(labels[id]) : name
            return (
              <li key={id} data-open={!hidden.includes(id)} className="t-fold grid grow justify-items-center">
                <a href={url} target="_blank" rel="noopener" title={label} aria-label={label} className="press grid size-10 place-items-center rounded-full text-muted hover:text-fg">
                  <svg viewBox="0 0 24 24" aria-hidden="true" className="size-[18px]" dangerouslySetInnerHTML={{ __html: socialIcon(url)! }} />
                </a>
              </li>
            )
          })}
          <li data-open={!hidden.includes(FEEDBACK_ID)} className="t-fold grid grow justify-items-center">
            <button type="button" aria-haspopup="dialog" onClick={() => openFeedback()} title={t('feedback_short')} aria-label={unread ? `${t('feedback_short')} · ${t('fb_unread', { n: unread })}` : t('feedback_short')} className="press relative grid size-10 place-items-center rounded-full text-muted hover:text-fg">
              <Icon name="bug" className="size-[18px]" />
              {unread > 0 && <span aria-hidden="true" className="absolute right-2 top-2 size-2 rounded-full bg-accent-hi" />}
            </button>
          </li>
        </ul>
      </div>
    </div>
  )
}
