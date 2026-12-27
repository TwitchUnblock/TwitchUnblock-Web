// Runs every check at once: node tools/check.mjs [names…], such as "csp apps"
import { spawn } from 'node:child_process'
import { readdirSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const wanted = process.argv.slice(2)
const all = [
  ...readdirSync(new URL('.', import.meta.url)).filter((f) => f.endsWith('-check.mjs')).map((f) => ({ name: f.replace('-check.mjs', ''), file: `tools/${f}` })),
  { name: 'extension', file: 'extension/tests/run.mjs' },
  { name: 'extension-version', file: 'extension/dev/check-site-version.mjs' },
]
const unknown = wanted.filter((name) => !all.some((c) => c.name === name))
if (unknown.length) {
  console.error(`No check named ${unknown.join(', ')}. There are: ${all.map((c) => c.name).join(', ')}`)
  process.exit(1)
}

const run = ({ name, file }) => new Promise((resolve) => {
  const started = Date.now()
  const child = spawn(process.execPath, [file], { cwd: ROOT })
  let output = ''
  for (const stream of [child.stdout, child.stderr]) stream.on('data', (chunk) => { output += chunk })
  child.on('close', (code) => {
    console.log(`${code === 0 ? '✓' : '✗'} ${name} (${((Date.now() - started) / 1000).toFixed(1)} s)`)
    resolve({ name, output, hasFailed: code !== 0 })
  })
})

const queue = all.filter((c) => !wanted.length || wanted.includes(c.name))
const total = queue.length
const results = []
await Promise.all(Array.from({ length: Math.min(availableParallelism(), total) }, async () => {
  while (queue.length) results.push(await run(queue.shift()))
}))

const failed = results.filter((r) => r.hasFailed)
for (const { name, output } of failed) console.log(`\n── ${name} ──\n${output.trimEnd()}`)
console.log(`\n${total - failed.length} of ${total} checks passed`)
process.exitCode = failed.length ? 1 : 0
