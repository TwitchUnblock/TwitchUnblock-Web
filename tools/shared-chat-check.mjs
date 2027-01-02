// Vérifications du chat partagé, des statistiques vidéo et des sous-titres,
// sans réseau (GQL de Twitch simulé) :
//  - tags IRC du chat partagé (lignes relevées le 02/01/2027 sur un vrai
//    chat partagé de trois chaînes) : chaîne d'origine, id d'origine, badges ;
//  - sessions (sharedChatSession) : lecture, lots de 15 alias au plus, et
//    « X et Y » des cartes ;
//  - textes dans les 7 langues ; noms des pistes de sous-titres ; codecs.
// Lancer : node tools/shared-chat-check.mjs (Node 22 ou plus).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const read = (p) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n')

globalThis.window ??= Object.assign(new EventTarget(), { location: { hostname: 'localhost', href: 'http://localhost/', origin: 'http://localhost', search: '' } })
globalThis.document ??= { documentElement: { lang: 'fr', dir: 'ltr' } }
// Les relectures prévues par le site (minutes) ne retiennent pas le programme.
for (const name of ['setTimeout', 'setInterval']) {
  const real = globalThis[name]
  globalThis[name] = (fn, ms, ...rest) => {
    const timer = real(fn, ms, ...rest)
    if (ms >= 5_000) timer.unref?.()
    return timer
  }
}

// GQL simulé : users(logins) et sharedChatSession(channelID) par alias.
const SESSION = {
  id: 'sess-1', status: 'ACTIVE',
  participants: [
    { status: 'ACTIVE', channel: { id: '1002', name: 'bravo', displayName: 'Bravo', owner: { profileImageURL: 'https://x/a.png' } } },
    { status: 'ACTIVE', channel: { id: '1003', name: 'charlie', displayName: 'charlie', owner: { profileImageURL: 'https://x/b.png' } } },
    { status: 'ACTIVE', channel: { id: '1001', name: 'alpha', displayName: 'alpha', owner: { profileImageURL: 'https://x/c.png' } } },
  ],
}
const USERS = { alpha: '1001', solo: '111', bravo: '1002', charlie: '1003' }
for (let i = 0; i < 40; i++) USERS[`chan${i}`] = String(1000 + i)
const gqlLog = []
globalThis.fetch = async (input, init) => {
  const url = typeof input === 'string' ? input : input.url
  if (!url.startsWith('https://gql.twitch.tv/')) return new Response('{}', { status: 404 })
  const body = JSON.parse(init.body)
  gqlLog.push(body)
  if (body.query.includes('users(logins')) {
    return new Response(JSON.stringify({ data: { users: body.variables.l.filter((l) => USERS[l]).map((l) => ({ id: USERS[l], login: l })) } }))
  }
  const data = {}
  for (const [k, id] of Object.entries(body.variables)) {
    const inSession = SESSION.participants.some((p) => p.channel.id === id)
    data[`s${k.slice(1)}`] = inSession ? SESSION : null
  }
  return new Response(JSON.stringify({ data }))
}

const { parseIRC } = await import('../public/assets/js/chat/irc.js')
const { fromIRC, noticeMessages } = await import('../public/assets/js/chat/message.js')
const shared = await import('../public/assets/js/chat/shared.js')
const { setLang, t } = await import('../public/assets/js/i18n.js')

// Un même message dans les trois chats (chaîne d'origine : charlie).
const AT_SOURCE = '@badge-info=;badges=;color=;display-name=viewer1;emotes=;first-msg=0;flags=;id=2e3fe7bc-325a-440b-a32c-860ab8d74e44;mod=0;room-id=1003;source-id=2e3fe7bc-325a-440b-a32c-860ab8d74e44;source-only=0;source-room-id=1003;subscriber=0;tmi-sent-ts=1798914993772;turbo=0;user-id=2001;user-type= :viewer1!viewer1@viewer1.tmi.twitch.tv PRIVMSG #charlie :hello'
const ELSEWHERE = '@badge-info=;badges=;color=;display-name=viewer1;emotes=;flags=;id=5e75b29e-9513-40e9-9343-31942dbf18c8;mod=0;room-id=1001;source-badges=subscriber/12,premium/1;source-id=2e3fe7bc-325a-440b-a32c-860ab8d74e44;source-only=0;source-room-id=1003;subscriber=0;tmi-sent-ts=1798914993772;turbo=0;user-id=2001;user-type= :viewer1!viewer1@viewer1.tmi.twitch.tv PRIVMSG #alpha :hello'
const OWN_ONLY = '@badge-info=;badges=moderator/1,bot-badge/1;color=#1E90FF;display-name=ChatBot;emotes=;id=e78ce68d;mod=1;room-id=1001;source-badges=moderator/1,bot-badge/1;source-id=e78ce68d;source-only=1;source-room-id=1001;subscriber=0;tmi-sent-ts=1798915006275;user-id=2002;user-type=mod :chatbot!chatbot@chatbot.tmi.twitch.tv PRIVMSG #alpha :hi'
const PLAIN = '@badges=;color=;display-name=a;id=abc;room-id=1;tmi-sent-ts=1;user-id=2 :a!a@a.tmi.twitch.tv PRIVMSG #x :yo'

test('tags du chat partagé : chaîne et id d\'origine', () => {
  const src = fromIRC(parseIRC(AT_SOURCE))
  assert.equal(src.fromRoom, null, 'dans son propre chat, pas de pastille')
  assert.equal(src.sourceId, '2e3fe7bc-325a-440b-a32c-860ab8d74e44')
  const other = fromIRC(parseIRC(ELSEWHERE))
  assert.equal(other.fromRoom, '1003')
  assert.equal(other.sourceId, src.sourceId, 'même id d\'origine partout')
  assert.notEqual(other.id, src.id)
  assert.equal(other.badgeTag, 'subscriber/12,premium/1', 'badges de sa chaîne d\'origine')
  const own = fromIRC(parseIRC(OWN_ONLY))
  assert.equal(own.fromRoom, null)
  assert.equal(own.badgeTag, 'moderator/1,bot-badge/1')
  const plain = fromIRC(parseIRC(PLAIN))
  assert.equal(plain.sourceId, null)
  assert.equal(plain.fromRoom, null)
})

test('avis d\'une autre chaîne (sharedchatnotice) : lu comme sa vraie sorte', () => {
  const line = '@badges=;display-name=b;id=n1;login=b;msg-id=sharedchatnotice;source-msg-id=sub;room-id=1001;source-id=n0;source-room-id=1003;system-msg=b\\ssubscribed.;tmi-sent-ts=1;user-id=3 :tmi.twitch.tv USERNOTICE #alpha :great'
  const out = noticeMessages(parseIRC(line))
  assert.equal(out.length, 2)
  assert.equal(out[0].notice, 'sub')
  assert.equal(out[0].fromRoom, '1003')
  assert.equal(out[1].sourceId, 'n0')
})

test('doublons écartés par id d\'origine, avis et message d\'une ligne gardés', () => {
  const src = read('public/assets/js/chat/view.js')
  assert.match(src, /case 'add':[\s\S]{0,80}if \(this\.isSeenShared\(payload\)\) break/)
  assert.match(src, /case 'prepend':[\s\S]{0,400}!this\.isSeenShared\(m\)/)
  assert.match(src, /const key = `\$\{m\.systemMsg \? 's' : 'm'\}:\$\{m\.sourceId\}`/)
  assert.match(read('public/assets/js/chat/live.js'), /this\.emit\('room', irc\.tags\['room-id'\]\)/)
})

test('session : lue sans compte, chaînes actives seulement', async () => {
  assert.equal(shared.sessionFrom(null), null)
  assert.equal(shared.sessionFrom({ ...SESSION, status: 'ENDED' }), null)
  const one = shared.sessionFrom({ id: 'x', status: 'ACTIVE', participants: [SESSION.participants[0], { ...SESSION.participants[1], status: 'LEFT' }] })
  assert.equal(one, null, 'une seule chaîne active : pas de session')
  const seen = []
  const off = shared.onCollabs((changed) => seen.push(...changed))
  const s = await shared.sharedSession('1001')
  off()
  assert.deepEqual(s.channels.map((c) => c.login), ['bravo', 'charlie', 'alpha'])
  assert.deepEqual(seen.sort(), ['alpha', 'bravo', 'charlie'], 'les cartes des trois chaînes suivent')
  assert.equal(s.channels[0].avatar, 'https://x/a.png')
  assert.ok(!gqlLog.at(-1).query.includes('user('), 'jamais user.sharedChatSession (compte exigé)')
  assert.equal(await shared.sharedSession(null), null)
})

test('cartes : « X et Y », lots de 15 alias au plus', async () => {
  gqlLog.length = 0
  const logins = ['solo', 'alpha', ...Array.from({ length: 40 }, (_, i) => `chan${i}`)]
  shared.wantCollabs(logins)
  await new Promise((r) => setTimeout(r, 700))
  const sessionQueries = gqlLog.filter((b) => b.query.includes('sharedChatSession'))
  assert.ok(sessionQueries.length >= 3)
  for (const b of sessionQueries) assert.ok(Object.keys(b.variables).length <= 15)
  assert.equal(shared.collabOf('solo'), null)
  const others = shared.collabOf('alpha')
  assert.deepEqual(others.map((c) => c.login), ['bravo', 'charlie'])
  assert.equal(shared.collabOf('alpha'), others, 'même tableau tant que rien ne change')
  gqlLog.length = 0
  shared.wantCollabs(['alpha', 'solo'])
  await new Promise((r) => setTimeout(r, 600))
  assert.equal(gqlLog.length, 0, 'gardé 3 min : pas redemandé')
  setLang('fr')
  assert.equal(shared.collabLabel('alpha', others), 'alpha et 2 autres')
  assert.equal(shared.collabLabel('alpha', others.slice(0, 1)), 'alpha et Bravo')
  assert.deepEqual(shared.collabParts('alpha', others.slice(0, 1)), { before: '', after: ' et Bravo' })
  assert.equal(shared.collabParts('alpha', null), null)
  assert.equal(shared.sharedWithText(others), 'Chat partagé avec Bravo et charlie')
  setLang('en')
  assert.equal(shared.collabLabel('alpha', others), 'alpha and 2 others')
})

const KEYS = ['stats_title', 'stats_resolution', 'stats_fps', 'stats_codecs', 'stats_bitrate', 'stats_bandwidth', 'stats_buffer', 'stats_latency', 'stats_dropped',
  'stats_source', 'captions', 'captions_off', 'shared_chat_with', 'shared_chat_from', 'collab_two', 'collab_more']

test('textes dans les 7 langues', async () => {
  for (const l of ['fr', 'en', 'es']) {
    setLang(l)
    for (const k of KEYS) assert.notEqual(t(k), k, `${l} ${k}`)
  }
  const files = { 'i18n-it.js': 'IT', 'i18n-ru.js': 'RU', 'i18n-zh-Hant.js': 'ZH_HANT', 'i18n-ar.js': 'AR' }
  for (const [f, name] of Object.entries(files)) {
    const strings = (await import(`../public/assets/js/${f}`))[name]
    for (const k of KEYS) assert.ok(typeof strings[k] === 'string' && strings[k], `${f} ${k}`)
    for (const k of ['shared_chat_with', 'shared_chat_from']) assert.ok(strings[k].includes('{c}'), `${f} ${k}`)
    assert.ok(strings.collab_two.includes('{a}') && strings.collab_two.includes('{b}'), f)
    assert.ok(strings.collab_more.includes('{a}') && strings.collab_more.includes('{n}'), f)
  }
})

test('sous-titres : pistes CC1 à CC4, noms, menu', async () => {
  const { CAPTION_CONFIG, captionKey, captionName } = await import('../public/assets/js/captions.js')
  assert.equal(CAPTION_CONFIG.enableCEA708Captions, true)
  assert.equal(CAPTION_CONFIG.captionsTextTrack1Label, 'CC1')
  assert.equal(CAPTION_CONFIG.captionsTextTrack1LanguageCode, '')
  assert.equal(captionKey({ label: 'CC1', language: '' }), 'CC1')
  assert.equal(captionName({ label: 'CC1', language: '' }), 'CC1')
  setLang('fr')
  assert.equal(captionName({ label: 'x', language: 'en' }), 'Anglais')
  const player = read('public/assets/js/player.js')
  assert.match(player, /\.\.\.CAPTION_CONFIG,/)
  assert.match(player, /html \+= this\.captions\.menuHtml\(\)/)
  assert.match(player, /if \(b\.dataset\.cc !== undefined\) this\.captions\.choose\(b\.dataset\.cc\)/)
  assert.match(player, /this\.captions\.reset\(\)/)
})

test('statistiques vidéo : codecs et câblage', async () => {
  const { codecLabel } = await import('../public/assets/js/vstats.js')
  assert.equal(codecLabel('avc1.64002A'), 'H.264 (avc1.64002A)')
  assert.equal(codecLabel('mp4a.40.2'), 'AAC (mp4a.40.2)')
  assert.equal(codecLabel('hev1.1.6.L153.B0'), 'HEVC (hev1.1.6.L153.B0)')
  assert.equal(codecLabel(''), '')
  const player = read('public/assets/js/player.js')
  assert.match(player, /this\.vstats\.watch\(Hls, hls\)/)
  assert.match(player, /data-stats="1"/)
  assert.match(player, /if \(b\.dataset\.stats\) \{ this\.closeMenu\(\); this\.vstats\.toggle\(\); return \}/)
})
