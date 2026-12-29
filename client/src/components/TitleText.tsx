import { kickLogin } from '../kick'
import { Mention } from './Mention'

// not the @ of an email, nor half of a name with other letters
const MENTION = /(?<![\p{Script=Latin}\p{Script=Cyrillic}\p{N}_.])@([a-z0-9_]{3,25})(?![\p{Script=Latin}\p{N}_])/giu

/** the @names of a title open their channel, on the same site */
export function TitleText({ text, isKick = false }: { text: string; isKick?: boolean }) {
  // split leaves each name at the odd places
  return text.split(MENTION).map((part, i) => {
    if (i % 2 === 0) return part
    const login = part.toLowerCase()
    return <Mention key={`${i}:${login}`} login={isKick ? kickLogin(login.replaceAll('_', '-')) : login} name={part} />
  })
}
