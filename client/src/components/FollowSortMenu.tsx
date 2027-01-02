import { useRef } from 'react'
import { ui } from '../i18n'
import { cn } from '../lib/cn'
import { moveItems } from '../lib/moveItems'
import { followSorts, setFollowSort, useFollowSort } from '../lib/sortFollowed'
import { popoverDropdown } from '../lib/surface'
import { Icon } from './Icon'
import { SharedLayoutBg } from './SharedLayoutBg'

const MENU_ID = 'follow-sort'
const GAP_PX = 6

export function FollowSortMenu({ className }: { className?: string }) {
  const button = useRef<HTMLButtonElement>(null)
  const sort = useFollowSort()
  const options = followSorts()
  const label = `${ui('sortBy')}: ${options.find((o) => o.id === sort)!.label}`
  return (
    <>
      <button ref={button} type="button" popoverTarget={MENU_ID} aria-label={label} title={label} className={className}>
        <Icon name="sort" className="size-[18px]" />
      </button>
      <div
        id={MENU_ID}
        ref={popoverDropdown}
        popover="auto"
        data-origin="top-left"
        onBeforeToggle={(e) => {
          if (e.newState !== 'open' || !button.current) return
          const r = button.current.getBoundingClientRect()
          Object.assign(e.currentTarget.style, { left: `${r.left}px`, top: `${r.bottom + GAP_PX}px` })
        }}
        className="t-dropdown fixed inset-auto m-0 w-56 rounded-xl border border-line-strong bg-surface p-1.5 text-fg shadow-float"
      >
        <SharedLayoutBg as="ul" aria-label={ui('sortBy')}>
          {options.map((o) => (
            <li key={o.id}>
              <button
                type="button"
                aria-current={o.id === sort || undefined}
                popoverTarget={MENU_ID}
                popoverTargetAction="hide"
                onClick={() => moveItems(() => setFollowSort(o.id))}
                className="flex h-9 w-full items-center gap-3 rounded-lg px-2.5 text-start text-sm"
              >
                <Icon name={o.icon} className="size-[18px] text-muted" />
                <span className={cn('flex-1 truncate', o.id === sort && 'font-medium')}>{o.label}</span>
                {o.id === sort && <Icon name="check" className="size-4 text-accent-hi" />}
              </button>
            </li>
          ))}
        </SharedLayoutBg>
      </div>
    </>
  )
}
