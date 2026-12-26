import { cn } from '../lib/cn'

/** decorative: the button around it is the switch */
export function Toggle({ isOn }: { isOn: boolean }) {
  return (
    <span data-on={isOn} className={cn('t-toggle block h-5 w-9 shrink-0 rounded-full p-0.5', isOn ? 'bg-accent' : 'bg-line-strong')}>
      <span className="t-toggle-thumb block size-4 rounded-full bg-white shadow-sm" />
    </span>
  )
}
