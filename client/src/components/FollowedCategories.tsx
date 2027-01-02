import { useCallback } from 'react'
import { getCategoriesByIds, getFollowedCategories, type Category } from '../engine'
import { ui } from '../i18n'
import { getKickCategory } from '../kick'
import { useAsync } from '../lib/useAsync'
import { useSavedCategories, type SavedCategory } from '../lists'
import { useSession } from '../session'
import type { AnySite } from '../site'
import { CategoryCard } from './CategoryGrid'
import { Rail } from './Rail'

const CARD = 'w-32 snap-start sm:w-40'
const NONE: Category[] = []

const idsOf = (saved: SavedCategory[]) => saved.map((c) => c.id).join()
type Found = { list: Category[]; isLoading: boolean }
const NOTHING: Found = { list: NONE, isLoading: false }

/** what is saved shows at once, and its viewers when they arrive */
function useCategories(saved: SavedCategory[], isAsked: boolean, load: () => Promise<Category[]>, key: string): Found {
  const found = useAsync(isAsked ? load : null, { key })
  const now = found.status === 'ready' ? found.data : NONE
  if (!isAsked) return NOTHING
  const all = new Map(saved.map(({ id, name, box, slug = '' }): [string, Category] => [id, { id, name, box, slug, viewers: null }]))
  for (const c of now) all.set(c.id, c)
  // one saved by an older version has no page until Twitch answers
  return { list: [...all.values()].filter((c) => c.slug), isLoading: found.status === 'loading' }
}

function useOnTwitch(isShown: boolean) {
  const saved = useSavedCategories('twitch')
  const { login } = useSession()
  const load = useCallback(async () => {
    const [mine, account] = await Promise.all([
      getCategoriesByIds(saved.map((c) => c.id)),
      login ? getFollowedCategories(login).catch(() => NONE) : NONE,
    ])
    return [...mine, ...account]
  }, [saved, login])
  return useCategories(saved, isShown && (saved.length > 0 || Boolean(login)), load, `my-categories:${login}:${idsOf(saved)}`)
}

function useOnKick(isShown: boolean) {
  const saved = useSavedCategories('kick')
  const load = useCallback(async () => {
    const found = await Promise.all(saved.map((c) => getKickCategory(c.slug!).catch(() => null)))
    return found.filter((c) => c !== null)
  }, [saved])
  return useCategories(saved, isShown && saved.length > 0, load, `my-kick-categories:${idsOf(saved)}`)
}

/** the ones saved here and, with an account, those it follows on Twitch */
export function useFollowedCategories(site: AnySite) {
  const onTwitch = useOnTwitch(site !== 'kick')
  const onKick = useOnKick(site !== 'twitch')
  return { categories: [...onTwitch.list, ...onKick.list], isLoading: onTwitch.isLoading || onKick.isLoading }
}

export function FollowedCategories({ site }: { site: AnySite }) {
  const { categories } = useFollowedCategories(site)
  if (!categories.length) return null
  return (
    <section aria-labelledby="following-categories" className="-mx-4 transition-opacity duration-(--reveal-dur) ease-(--reveal-ease) starting:opacity-0 md:-mx-14">
      <Rail id="following-categories" title={ui('followedCategories')} isMoving>
        {categories.map((c) => <CategoryCard key={c.id} category={c} className={CARD} canHide={false} />)}
      </Rail>
    </section>
  )
}
