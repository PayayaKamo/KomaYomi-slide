import { spawnSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const cli = createRequire(import.meta.url).resolve('@playwright/test/cli')
const root = fileURLToPath(new URL('../', import.meta.url))
const defaults = ['chrome', 'msedge', 'firefox', 'webkit']
const allowed = new Set([...defaults, 'chromium'])
const requested = process.argv.slice(2)
for (const name of requested) if (!allowed.has(name)) throw Error('Unknown browser: ' + name)

// Keep each engine's trace files. A missing engine or a failed suite must fail the run.
const failures = []
for (const browser of new Set(requested.length ? requested : defaults)) {
  console.log('\nTesting ' + browser)
  const result = spawnSync(process.execPath, [cli, 'test', '--output=test-results/' + browser], {
    cwd: root,
    env: { ...process.env, PLAYWRIGHT_CHANNEL: browser },
    stdio: 'inherit',
  })
  if (result.error) throw result.error
  if (result.signal) process.exit(1)
  if (result.status !== 0) failures.push(browser)
}
if (failures.length) {
  console.error('Browser checks failed: ' + failures.join(', '))
  process.exitCode = 1
}
