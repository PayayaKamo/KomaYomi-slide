import { test, expect, type Page } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { once } from 'node:events'
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { resolve } from 'node:path'
import { build } from 'vite'

const scope = '/nested/KomaYomi-slide/'
const mime = new Map([
  ['index.html', 'text/html'],
  ['sw.js', 'text/javascript'],
  ['assets/offline.js', 'text/javascript'],
  ['demo/test.webp', 'image/webp'],
  ['manifest.webmanifest', 'application/manifest+json'],
])

async function fixture(root: string) {
  // Build the real production entry with two small, deterministic demo revisions.
  // The dev server runs separately with service worker registration disabled.
  const outDir = resolve(root, 'dist')
  await build({
    configFile: false,
    publicDir: false,
    logLevel: 'silent',
    mode: 'production',
    build: {
      outDir,
      lib: {
        entry: resolve('src/core/offline.ts'),
        formats: ['es'],
        fileName: () => 'assets/offline.js',
      },
    },
  })
  mkdirSync(resolve(outDir, 'demo'), { recursive: true })
  copyFileSync('public/manifest.webmanifest', resolve(outDir, 'manifest.webmanifest'))
  writeFileSync(
    resolve(outDir, 'index.html'),
    `<!doctype html><body><script type="module">
    import {registerOffline} from './assets/offline.js'
    registerOffline()
    document.body.textContent = new URLSearchParams(location.search).get('view') || 'editor'
  </script></body>`,
  )
  const publish = (revision: string) => {
    writeFileSync(resolve(outDir, 'demo/test.webp'), revision)
    execFileSync(process.execPath, [resolve('scripts/offline.mjs')], { cwd: root })
    return readFileSync(resolve(outDir, 'sw.js'), 'utf8')
  }
  const server = createServer((req, res) => {
    const path = req.url?.split('?')[0] || ''
    const file = path.slice(scope.length) || 'index.html'
    if (path === '/neighbor/') return res.writeHead(200, { 'Content-Type': 'text/html' }).end('Neighbor')
    if (!path.startsWith(scope) || !mime.has(file)) return res.writeHead(404).end()
    res.writeHead(200, { 'Content-Type': mime.get(file)!, 'Cache-Control': 'no-store' })
    res.end(readFileSync(resolve(outDir, file)))
  })
  return { server, publish }
}

function readDemo(page: Page) {
  return page.evaluate(async () => (await fetch('./demo/test.webp')).text())
}

test('offline app is scoped, query-aware and updates only after old tabs close', async ({
  page,
  context,
}, info) => {
  const { publish, server } = await fixture(info.outputPath('offline'))
  const v1 = publish('first')
  expect(publish('first')).toBe(v1)
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  try {
    const address = server.address()
    if (!address || typeof address === 'string') throw new Error('Missing port')
    const url = 'http://127.0.0.1:' + address.port + scope
    const sibling = await context.newPage()
    await sibling.goto(new URL('/neighbor/', url).href)
    const unrelated = 'komayomi-slide:' + encodeURIComponent(new URL('/neighbor/', url).href) + ':123'
    await sibling.evaluate(async (key) => {
      await caches.open(key)
    }, unrelated)
    await page.goto(url)
    await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller))
    const old = await page.evaluate(() => caches.keys())
    expect(old).toContain(unrelated)
    expect(old).toHaveLength(2)
    await context.setOffline(true)
    for (const [path, label] of [
      ['?view=player', 'player'],
      ['index.html?view=guide', 'guide'],
      ['', 'editor'],
    ]) {
      await page.goto(url + path)
      await expect(page.locator('body')).toHaveText(label)
    }
    expect(await readDemo(page)).toBe('first')
    expect(
      await page.evaluate(async () => (await (await fetch('./manifest.webmanifest')).json()).scope),
    ).toBe('./')
    expect(
      await page.evaluate(() =>
        fetch('./private.kys').then(
          () => true,
          () => false,
        ),
      ),
    ).toBe(false)
    await context.setOffline(false)
    expect(publish('second')).not.toBe(v1)
    await page.evaluate(async () => {
      await (await navigator.serviceWorker.ready).update()
    })
    await page.waitForFunction(async () => Boolean((await navigator.serviceWorker.ready).waiting))
    expect(await readDemo(page)).toBe('first')
    await page.close()
    const oldKey = old.find((key) => key !== unrelated)!
    await expect.poll(() => sibling.evaluate(() => caches.keys())).not.toContain(oldKey)
    expect(await sibling.evaluate(() => caches.keys())).toContain(unrelated)
    await context.setOffline(true)
    await sibling.goto(url + '?view=player')
    await expect(sibling.locator('body')).toHaveText('player')
    expect(await readDemo(sibling)).toBe('second')
  } finally {
    await context.setOffline(false)
    server.close()
    server.closeAllConnections()
  }
})
