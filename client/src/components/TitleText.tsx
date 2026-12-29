import { kickLogin } from '../kick'
import { PATHS } from '../router'

// not the @ of an email, nor half of a name with other letters
const MENTION = /(?<![\p{L}\p{N}_.])@([a-z0-9_]{3,25})(?![\p{L}\p{N}_])/giu

/** the @names of a title open their channel, on the same site */
export function TitleText({ text, isKick = false }: { text: string; isKick?: boolean }) {
  // split leaves each name at the odd places
  return text.split(MENTION).map((part, i) => {
    if (i % 2 === 0) return part
    const login = part.toLowerCase()
    return (
      <a key={i} href={PATHS.channel(isKick ? kickLogin(login.replaceAll('_', '-')) : login)} className="text-accent-hi transition-colors duration-150 hover:text-fg">@{part}</a>
    )
  })
}
