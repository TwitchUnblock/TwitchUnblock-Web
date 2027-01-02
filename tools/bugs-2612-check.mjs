// Vérifications des corrections du 26/12, sans réseau :
//  - le Worker (worker.js copié en .mjs, fausse base D1 sur node:sqlite,
//    Twitch et service de push simulés) : panne de la validation du jeton,
//    deux sauvegardes en même temps, notifications de live (pas de doublon
//    après une fausse fin, nouvel essai après une panne) ;
//  - le site : liste des suivis page par page, emotes de même nom, et le
//    câblage du reste.
// Lancer : node tools/bugs-2612-check.mjs (Node 22.13 ou plus).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { copyFileSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const read = (p) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n')
const WORKER = 'https://test2.example.workers.dev'
const USER = '424242'

const warn = process.emitWarning
process.emitWarning = (w, ...rest) => (String(w).includes('SQLite') ? undefined : warn.call(process, w, ...rest))
const { DatabaseSync } = await import('node:sqlite')

// Le site prévoit des contrôles dans 2 min : ils ne retiennent pas le programme.
const realSetTimeout = globalThis.setTimeout
globalThis.setTimeout = (fn, ms, ...rest) => {
  const timer = realSetTimeout(fn, ms, ...rest)
  if (ms >= 30_000) timer.unref?.()
  return timer
}

const twitch = { validate: 200, users: [], errors: null, push: 201, pushed: 0 }
globalThis.fetch = async (input) => {
  const url = typeof input === 'string' ? input : input.url
  if (url === 'https://id.twitch.tv/oauth2/validate') {
    return new Response(JSON.stringify({ user_id: USER, login: 'tester', client_id: 'x' }), { status: twitch.validate })
  }
  if (url.startsWith('https://gql.twitch.tv/')) {
    return new Response(JSON.stringify({ data: { users: twitch.users }, ...(twitch.errors ? { errors: twitch.errors } : {}) }))
  }
  if (url.startsWith('https://fcm.googleapis.com/')) { twitch.pushed++; return new Response('', { status: twitch.push }) }
  return new Response('{}', { status: 404 })
}

const tmp = mkdtempSync(join(tmpdir(), 'tu-2612-'))
process.on('exit', () => { try { rmSync(tmp, { recursive: true, force: true }) } catch {} })
const file = join(tmp, 'worker.mjs')
copyFileSync(join(ROOT, 'worker.js'), file)
const worker = (await import(pathToFileURL(file).href)).default

const raw = new DatabaseSync(':memory:')
let beforeWrite = null   // une écriture d'un autre appareil, glissée juste avant
function exec(sql, args) {
  const st = raw.prepare(sql)
  const readOnly = /^\s*(SELECT|WITH|PRAGMA)\b/i.test(sql)
  if (/\bRETURNING\b/i.test(sql) || readOnly) {
    const results = st.all(...args).map((r) => ({ ...r }))
    return { success: true, results, meta: { changes: readOnly ? 0 : Number(raw.prepare('SELECT changes() AS c').get().c) } }
  }
  const r = st.run(...args)
  return { success: true, results: [], meta: { changes: Number(r.changes) } }
}
const statement = (sql, args = []) => ({
  sql, args,
  bind: (...a) => statement(sql, a.map((v) => (typeof v === 'boolean' ? Number(v) : v ?? null))),
  first: async (col) => { const row = exec(sql, args).results[0] ?? null; return col ? row?.[col] ?? null : row },
  all: async () => exec(sql, args),
  run: async () => {
    if (beforeWrite && /kv/.test(sql) && /^\s*(UPDATE|INSERT)/i.test(sql) && args.includes(`user_${USER}`)) { const f = beforeWrite; beforeWrite = null; f() }
    return exec(sql, args)
  },
})
const env = { DB: { prepare: (sql) => statement(sql), batch: async (list) => list.map((s) => exec(s.sql, s.args)) } }
const waits = []
const ctx = { waitUntil: (p) => waits.push(p), passThroughOnException() {} }
let n = 0
const call = (path, { token = `tok-${++n}-0123456789`, body } = {}) => worker.fetch(new Request(`${WORKER}${path}`, {
  method: body ? 'POST' : 'GET',
  headers: { Authorization: `Bearer ${token}`, 'CF-Connecting-IP': '198.51.100.9', ...(body ? { 'Content-Type': 'application/json' } : {}) },
  ...(body ? { body: JSON.stringify(body) } : {}),
}), env, ctx)

test('panne de id.twitch.tv : 503, et un jeton refusé reste un 401', async () => {
  for (const [status, want] of [[500, 503], [429, 503], [401, 401]]) {
    twitch.validate = status
    assert.equal((await call(`/api/sync/get?userId=${USER}`)).status, want, `validation ${status}`)
    assert.equal((await call('/api/feedback/mine', { body: { since: 0 } })).status, want, `retours, validation ${status}`)
  }
  twitch.validate = 200
})

test('deux sauvegardes en même temps : aucune ne se perd', async () => {
  const send = (progress) => call('/api/sync/post', { body: { userId: USER, data: { progress, gens: {} } } })
  assert.equal((await send({ 100: 50 })).status, 200)
  const key = raw.prepare("SELECT key FROM kv WHERE value LIKE '%\"100\":50%'").get().key
  assert.equal(key, `user_${USER}`)
  beforeWrite = () => raw.prepare('UPDATE kv SET value = ? WHERE key = ?').run(JSON.stringify({ history: [], progress: { 100: 50, 200: 70 } }), key)
  assert.equal((await send({ 300: 90 })).status, 200)
  assert.equal(beforeWrite, null, "l'autre écriture a bien eu lieu")
  assert.deepEqual(JSON.parse(raw.prepare('SELECT value FROM kv WHERE key = ?').get(key).value).progress, { 100: 50, 200: 70, 300: 90 })
})

test('notifications : pas de doublon après une fausse fin, nouvel essai après une panne', async (t) => {
  const pair = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits'])
  const b64 = (b) => Buffer.from(b).toString('base64url')
  const p256dh = b64(await crypto.subtle.exportKey('raw', pair.publicKey))
  raw.prepare("INSERT INTO push_subs (id, kind, endpoint, p256dh, auth, lang, created, updated) VALUES ('s1', 'web', 'https://fcm.googleapis.com/x', ?, ?, 'fr', ?, ?)")
    .run(p256dh, b64(crypto.getRandomValues(new Uint8Array(16))), Date.now(), Date.now())
  raw.prepare("INSERT INTO push_follow (sub, login) VALUES ('s1', 'chan')").run()
  raw.prepare("INSERT INTO push_live (login, stream) VALUES ('chan', NULL)").run()
  const realNow = Date.now
  t.after(() => { Date.now = realNow })
  let minute = Math.floor(realNow() / 120000) * 120000 + 1000
  Date.now = () => minute
  const tick = async (stream, errors = null) => {
    twitch.users = [{ login: 'chan', displayName: 'Chan', stream: stream ? { id: stream, title: 't', game: null } : null }]
    twitch.errors = errors
    minute += 120000
    const was = twitch.pushed
    await worker.scheduled({ scheduledTime: minute, cron: '* * * * *' }, env, ctx)
    while (waits.length) await waits.shift()
    return twitch.pushed - was
  }
  assert.equal(await tick('111'), 1, 'live qui commence')
  assert.equal(await tick(null, [{ message: 'service error' }]), 0)
  assert.equal(raw.prepare('SELECT stream FROM push_live').get().stream, '111', 'réponse partielle ignorée')
  assert.equal(await tick(null), 0)
  assert.equal(raw.prepare('SELECT stream FROM push_live').get().stream, '-111')
  assert.equal(await tick('111'), 0, 'le même live revenu')
  await tick(null)
  twitch.push = 503
  assert.equal(await tick('222'), 1, 'un autre live')
  assert.equal(raw.prepare('SELECT COUNT(*) AS n FROM push_queue').get().n, 1, 'gardée')
  twitch.push = 201
  assert.equal(await tick('222'), 1, 'nouvel essai')
  assert.equal(raw.prepare('SELECT COUNT(*) AS n FROM push_queue').get().n, 0)
})

// ── Site ──────────────────────────────────────────────────────────────────
test('câblage du site', () => {
  // la nouvelle interface : les mêmes corrections dans ses pages React
  const raids = read('client/src/chat/live-events.ts')
  const watch = read('client/src/components/Watch.tsx')
  const view = read('public/assets/js/chat/view.js')
  assert.match(raids, /onCancel: \(\) => \{ stayedFor = key \}/)
  assert.match(watch, /stopWaiting = waitForLive\(login, cb\.retry, streamId \|\| null\)/)
  assert.match(read('client/src/progress-sync.ts'), /import \{ HISTORY_MAX, store \}/)
  assert.match(view, /let uid = card\.dataset\.uid\n    const ids = await this\.modIds\(\)/)
  assert.match(read('public/assets/js/api.js'), /streams\/followed\?user_id=\$\{encodeURIComponent\(userId\)\}&first=100/)
  assert.match(read('public/assets/js/store.js'), /HISTORY_MAX = 50/)
  for (const f of ['i18n.js', 'i18n-it.js', 'i18n-ru.js', 'i18n-zh-Hant.js', 'i18n-ar.js']) {
    for (const line of read(`public/assets/js/${f}`).split('\n').filter((l) => l.includes('shortcuts_help:'))) assert.match(line, /Alt/, f)
  }
})

test('emotes de même nom : chacune son image', async () => {
  globalThis.window ??= Object.assign(new EventTarget(), { location: { hostname: 'localhost', href: 'http://localhost/', origin: 'http://localhost', search: '' } })
  const { twitchEmote } = await import('../public/assets/js/chat/emotes.js')
  const a = twitchEmote('1', ':)')
  const b = twitchEmote('555555', ':)')
  assert.notEqual(a.id, b.id)
  assert.equal(twitchEmote('555555', ':)').id, '555555')
})
