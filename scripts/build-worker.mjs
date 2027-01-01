import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { join, sep } from 'node:path'

// Precache only the public build. Session, account and uploaded files must stay online.
const files = readdirSync('dist', { recursive: true })
  .map((p) => p.split(sep).join('/'))
  .filter((p) =>
    /^(?:index\.html|manifest\.webmanifest|(?:assets|branding|covers|favicon)\/.+\.(?:js|css|svg|webp|jpg|png|woff2))$/.test(
      p,
    ),
  )
  .sort()
const worker = readFileSync('public/media-worker.js', 'utf8')
if (!worker.includes('const shell = null') || !files.includes('index.html')) {
  throw Error('Missing public worker template or app shell')
}
const hash = createHash('sha256').update(worker)
for (const path of files) hash.update(path).update(readFileSync(join('dist', path)))
const shell = { name: 'aurel-shell-' + hash.digest('hex').slice(0, 16), urls: files.map((p) => '/' + p) }
writeFileSync(
  'dist/media-worker.js',
  worker.replace('const shell = null', 'const shell = ' + JSON.stringify(shell)),
)
