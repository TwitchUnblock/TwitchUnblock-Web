import type { ReactNode } from 'react'
import type { IconName } from '../icons'
import { cn } from '../lib/cn'
import { Icon } from './Icon'

type Props = { icon?: IconName; art?: ReactNode; title: string; text?: string; link?: { href: string; label: string }; className?: string }

export function EmptyState({ icon, art, title, text, link, className }: Props) {
  return (
    <div className={cn('grid justify-items-center px-6 py-14 text-center', className)}>
      {art}
      {icon && (
        <span className="grid size-14 place-items-center rounded-2xl bg-surface text-muted shadow-field">
          <Icon name={icon} className="size-6" />
        </span>
      )}
      <p className="mt-4 text-balance font-medium">{title}</p>
      {text && <p className="mt-1.5 max-w-md text-pretty text-sm text-muted">{text}</p>}
      {link && <a href={link.href} className="press mt-5 inline-flex rounded-full bg-surface px-4 py-1.5 text-sm font-medium shadow-field hover:bg-raised">{link.label}</a>}
    </div>
  )
}
