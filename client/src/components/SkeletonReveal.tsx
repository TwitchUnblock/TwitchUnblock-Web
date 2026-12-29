import { useEffect, useState, type ReactNode } from 'react'
import { cn } from '../lib/cn'

type Props = { isLoading: boolean; skeleton: ReactNode; children: ReactNode; className?: string }

/** always from the skeleton, also with the data at hand: every page enters the same way */
export function SkeletonReveal({ isLoading, skeleton, children, className }: Props) {
  const isDrawn = useDrawn(!isLoading)
  return (
    <div className={cn('t-skel is-flow is-long', isDrawn && 'is-revealed', className)}>
      <div aria-hidden="true" className={cn('t-skel-skeleton', isLoading && 'is-pulsing')}>{skeleton}</div>
      <div aria-busy={isLoading} className="t-skel-content">{!isLoading && children}</div>
    </div>
  )
}

/** Safari counts the time it takes to build the page as part of the fade, and shows only its end */
function useDrawn(isReady: boolean) {
  // between a channel's pages the slide is the entrance
  const [isDrawn, setIsDrawn] = useState(() => isReady && document.documentElement.hasAttribute('data-channel-move'))
  useEffect(() => {
    if (!isReady) return
    let frame = requestAnimationFrame(() => { frame = requestAnimationFrame(() => setIsDrawn(true)) })
    return () => { cancelAnimationFrame(frame); setIsDrawn(false) }
  }, [isReady])
  return isReady && isDrawn
}
