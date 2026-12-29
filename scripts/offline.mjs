import { createHash } from 'node:crypto'
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const output = resolve('dist')
const files = (await readdir(output, { recursive: true, withFileTypes: true }))
  .filter((entry) => entry.isFile())
  .map((entry) =>
    resolve(entry.parentPath, entry.name)
      .slice(output.length + 1)
      .replaceAll('\\', '/'),
  )
  .filter(
    (name) =>
      /^(index\.html|manifest\.webmanifest|icon\.svg|icon-(192|512)\.png)$/.test(name) ||
      /^assets\/.+\.(js|css|woff2?|ttf|svg|png|webp|jpe?g|wasm)$/.test(name) ||
      /^demo\/.+\.webp$/.test(name),
  )
  .sort()

if (!files.includes('index.html')) throw new Error('Build the application before generating sw.js.')

// Include lazy chunks and the worker logic in the revision. Rebuilding identical
// assets leaves the worker byte-identical so the browser can keep its cache.
const worker = await readFile(new URL('./worker.js', import.meta.url), 'utf8')
const hash = createHash('sha256').update(worker).update(JSON.stringify(files))
for (const file of files)
  hash.update(
    createHash('sha256')
      .update(await readFile(resolve(output, file)))
      .digest(),
  )
const version = hash.digest('hex').slice(0, 20)
const paths = files.map((file) => file.split('/').map(encodeURIComponent).join('/'))
const header = `const revision = "${version}"\nconst assets = ${JSON.stringify(paths, null, 2)}\n`
await writeFile(resolve(output, 'sw.js'), header + worker)
console.log(`Offline cache ${version} covers ${files.length} static files.`)
