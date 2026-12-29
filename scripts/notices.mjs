import { readFile, writeFile } from 'node:fs/promises'
const notices = ['KomaYomi Slide · third-party software and font notices']
for (const name of [
  'react',
  'react-dom',
  'scheduler',
  '@fontsource-variable/inter',
  'fflate',
  'lucide-react',
  'marked',
  'mediabunny',
]) {
  const root = new URL('../node_modules/' + name + '/', import.meta.url)
  const { version, repository } = JSON.parse(await readFile(new URL('package.json', root), 'utf8'))
  const repo = typeof repository === 'string' ? repository : repository?.url
  const source =
    name === 'mediabunny'
      ? 'https://github.com/Vanilagy/mediabunny/tree/v' + version
      : (repo ?? '').replace(/^git\+/, '')
  const license = await readFile(new URL('LICENSE', root), 'utf8')
  notices.push(name + ' ' + version + '\n' + source + '\n\n' + license)
}
await writeFile('dist/third-party.txt', notices.join('\n\n-------------------\n\n'))
