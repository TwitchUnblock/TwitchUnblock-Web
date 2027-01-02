import { useEffect, useRef, useState } from 'react'
import { ui } from '../i18n'
import { cn } from '../lib/cn'
import { Icon } from './Icon'

// a long list (categories, lives): back to the top in one press. Shown
// once the page is scrolled past a screen and a half
export function BackToTop() {
  const [isShown, setIsShown] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const page = ref.current?.closest('main')
    if (!page) return
    const check = () => setIsShown(page.scrollTop > page.clientHeight * 1.5)
    page.addEventListener('scroll', check, { passive: true })
    return () => page.removeEventListener('scroll', check)
  }, [])
  const goUp = () => {
    const isCalm = matchMedia('(prefers-reduced-motion: reduce)').matches
    ref.current?.closest('main')?.scrollTo({ top: 0, behavior: isCalm ? 'auto' : 'smooth' })
  }
  return (
    <div ref={ref} className="pointer-events-none sticky bottom-4 z-20 h-0">
      <button
        type="button"
        onClick={goUp}
        tabIndex={isShown ? 0 : -1}
        aria-hidden={!isShown}
        className={cn(
          'press absolute bottom-0 left-1/2 inline-flex h-10 -translate-x-1/2 items-center gap-2 rounded-full bg-panel px-4 text-sm font-medium shadow-float ring-1 ring-line',
          'transition-[opacity,translate] duration-200 hover:bg-raised motion-reduce:transition-none',
          isShown ? 'pointer-events-auto opacity-100' : 'translate-y-2 opacity-0',
        )}
      >
        <Icon name="chevron-up" className="size-4" />
        {ui('backToTop')}
      </button>
    </div>
  )
}
