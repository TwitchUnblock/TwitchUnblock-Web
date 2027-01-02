import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import '../chat/chat-base.css'
import '../chat/chat-skin.css'
import '../chat/chat-connect.css'
import { t } from '../i18n'
import { cn } from '../lib/cn'
import { glide, WIDE } from '../lib/glide'
import { useTheatre } from '../lib/useTheatre'
import { miniCorner, miniWidth, useMini } from '../mini'
import '../player/player-base.css'
import '../player/player-skin.css'
import { ChatPanel } from './ChatPanel'
import { BarButton } from './MultiBar'
import { MiniControls, MiniMove, type MiniInfo } from './MiniPlayer'
import { SkeletonReveal } from './SkeletonReveal'
import { HeaderSkeleton, WatchLoading } from './WatchParts'

export type Hosts = { frame: HTMLElement; player: HTMLElement; chat: HTMLElement }

export type FrameControls = {
  isChatOpen: () => boolean
  setChat: (open: boolean | ((v: boolean) => boolean)) => void
  toggleTheatre: () => void
}

type Props = {
  /** puts the player and chat in place and returns its cleanup. must be stable */
  mount: (hosts: Hosts, controls: FrameControls) => () => void
  overlay: ReactNode
  isLoading: boolean
  /** as a function, for a player without our bar: it places the chat and theatre buttons */
  header: ReactNode | ((switches: ReactNode) => ReactNode)
  about: ReactNode
  mini?: MiniInfo | null
}

export function WatchFrame({ mount, overlay, isLoading, header, about, mini = null }: Props) {
  const frame = useRef<HTMLDivElement>(null)
  const playerHost = useRef<HTMLDivElement>(null)
  const chatHost = useRef<HTMLElement>(null)
  const isChatOpenRef = useRef(true)
  const [isChatOpen, setIsChatOpen] = useState(true)
  const miniHref = useMini()
  const isMini = miniHref !== null
  const [isTheatre, toggleTheatre] = useTheatre(isMini)

  const setChat = useCallback((open: boolean | ((v: boolean) => boolean), isSmooth = true) => {
    isChatOpenRef.current = typeof open === 'function' ? open(isChatOpenRef.current) : open
    const draw = () => setIsChatOpen(isChatOpenRef.current)
    if (isSmooth && WIDE.matches) glide(draw)
    else draw()
  }, [])

  useEffect(() => {
    if (!frame.current || !playerHost.current || !chatHost.current) return
    // the next video of a collection keeps this page
    frame.current.parentElement?.scrollTo(0, 0)
    let isMounted = false
    const unmount = mount(
      { frame: frame.current, player: playerHost.current, chat: chatHost.current },
      {
        isChatOpen: () => isChatOpenRef.current,
        setChat: (open) => setChat(open, isMounted),
        toggleTheatre,
      },
    )
    isMounted = true
    return unmount
  }, [mount, setChat, toggleTheatre])

  const hasSwitches = typeof header === 'function'
  const switches = hasSwitches && (
    <div className="flex">
      <BarButton icon="message-square" label={t('multi_chat')} isOn={isChatOpen} onClick={() => setChat((v) => !v)} />
      <BarButton icon="theatre" label={t('theatre')} isOn={isTheatre} onClick={toggleTheatre} className="max-lg:hidden" />
    </div>
  )
  const top = hasSwitches ? header(switches) : header

  return (
    <div className={cn('relative flex h-full flex-col overflow-clip md:-ms-[276px] md:ps-[276px] lg:flex-row lg:pb-3 lg:pe-3 lg:ps-[288px]', isTheatre && 'lg:bg-black lg:pb-0 lg:pe-0 lg:ps-[276px]')}>
      {/* reaches under the sidebar and the chat: the video is not cut while they move */}
      <div className={cn('lg:-me-[352px] lg:-ms-[288px] lg:min-w-0 lg:flex-1 lg:overflow-y-auto lg:pe-[352px] lg:ps-[288px]', isChatOpen ? 'shrink-0' : 'max-lg:min-h-0 max-lg:flex-1 max-lg:overflow-y-auto')}>
        <div
          ref={frame}
          data-glide
          data-corner={isMini ? miniCorner() : undefined}
          style={isMini && miniWidth() ? { '--mini-w': `${miniWidth()}px` } as CSSProperties : undefined}
          className={cn(
            'watch-frame aspect-video overflow-hidden bg-black',
            isMini
              ? 'visible fixed rounded-2xl shadow-float max-md:rounded-xl'
              : 'relative mx-auto w-full lg:max-w-[calc((100dvh-200px)*16/9)] lg:rounded-2xl',
            isTheatre && 'lg:aspect-auto lg:h-full lg:max-w-none lg:rounded-none',
            isTheatre && hasSwitches && 'lg:h-[calc(100%-2.75rem)]',
          )}
        >
          <div ref={playerHost} className="contents" />
          <WatchLoading isLoading={isLoading} />
          {overlay}
          {isMini && <MiniControls href={miniHref} info={mini} frame={frame} />}
        </div>
        {isTheatre && hasSwitches && <div className="flex h-11 items-center justify-end px-2 max-lg:hidden">{switches}</div>}
        <div className={cn(isTheatre && 'lg:hidden')}>
          {(isLoading || top) && <SkeletonReveal isLoading={!top} skeleton={<HeaderSkeleton />}>{top}</SkeletonReveal>}
          {/* on phones the chat takes this space */}
          <div data-glide className={cn(isChatOpen && 'max-lg:hidden')}>{about}</div>
        </div>
      </div>
      <MiniMove isMini={isMini} frame={frame} />
      <ChatPanel host={chatHost} isOpen={isChatOpen} isTheatre={isTheatre} />
    </div>
  )
}
