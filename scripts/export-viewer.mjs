// Export a standalone read-only build so the admin repo can deploy independently.
import { cp, mkdir, readFile, writeFile, readdir, unlink } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'
const root = fileURLToPath(new URL('../', import.meta.url))
const output = resolve(root, '../admin/public/space')
const dist = resolve(root, 'dist/viewer')
const html = (await readFile(resolve(dist, 'index.html'), 'utf8'))
  .replace(/<link [^>]*(?:manifest|apple-touch-icon)[^>]*>/g, '')
  .replace('<title>Aurel</title>', '<title>Read-only workspace</title>')
if (!html.includes('/space/assets/')) throw Error('Run the viewer build first.')
const admin = JSON.parse(await readFile(resolve(root, '../admin/package.json'), 'utf8'))
if (admin.name !== 'aurel-admin') throw Error('Expected the sibling Aurel admin repo.')
await mkdir(resolve(output, 'assets'), { recursive: true })
const assets = await readdir(resolve(dist, 'assets'))
for (const name of await readdir(resolve(output, 'assets'))) {
  if (
    !assets.includes(name) &&
    (/^(?:index|calendar|forms|react|motion|browser|rolldown-runtime)-[\w-]+\.(js|css)$/.test(name) ||
      /^(?:editorial|cover-studies)-[\w-]+\.png$/.test(name))
  )
    await unlink(resolve(output, 'assets', name))
}
await cp(resolve(dist, 'assets'), resolve(output, 'assets'), { recursive: true })
for (const name of [
  'branding/fonts',
  'branding/tokens.css',
  'branding/mark.svg',
  'covers',
  'favicon/favicon.svg',
]) {
  await cp(resolve(root, 'public', name), resolve(output, name), { recursive: true })
}
const fonts = (await readdir(resolve(output, 'branding/fonts'))).filter((f) =>
  f.endsWith('-LICENSE.txt'),
)
for (const name of [
  'branding/mark.svg',
  'favicon/favicon.svg',
  ...fonts.map((f) => 'branding/fonts/' + f),
]) {
  const path = resolve(output, name)
  await writeFile(path, (await readFile(path, 'utf8')).replace(/[ \t]+$/gm, ''))
}
await writeFile(resolve(output, 'index.html'), html.replace(/[ \t]+$/gm, ''))
console.log('Exported read-only workspace to admin/public/space')
