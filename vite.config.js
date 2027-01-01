import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, loadEnv } from 'vite'
import { existsSync, readFileSync } from 'node:fs'
import { parseEnv } from 'node:util'
import { fileURLToPath } from 'node:url'

const resolveHere = (path) => fileURLToPath(new URL(path, import.meta.url))

// Only a loopback browser shares the dev server's public network. Request the
// same coarse Vercel estimate without forwarding cookies or client headers.
function localNetwork(mode) {
  const { API_NETWORK_ORIGIN = 'https://aurel-xi-ashen.vercel.app' } = loadEnv(
    mode,
    resolveHere('./'),
    'API_',
  )
  const install = ({ middlewares }) => {
    middlewares.use(async (req, res, next) => {
      if (req.method !== 'GET' || req.url?.split('?')[0] !== '/api/network') return next()
      res.setHeader('Content-Type', 'application/json')
      res.setHeader('Cache-Control', 'private, no-store')
      const loopback = ['::1', '127.0.0.1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress)
      if (
        loopback &&
        API_NETWORK_ORIGIN &&
        (!req.headers['sec-fetch-site'] || req.headers['sec-fetch-site'] === 'same-origin')
      ) {
        try {
          const endpoint = new URL('/api/network', API_NETWORK_ORIGIN)
          if (endpoint.protocol !== 'https:') throw Error('Expected HTTPS')
          const reply = await fetch(endpoint, { redirect: 'error', signal: AbortSignal.timeout(5000) })
          const point = reply.ok && (await reply.json())
          if (/^[A-Z]{2}$/.test(point?.country)) {
            const { city, region, country } = point
            return res.end(JSON.stringify({ city, region, country }))
          }
        } catch {
          // Offline and self-hosted installs may not have an estimate.
        }
      }
      res.end('null')
    })
  }
  return {
    name: 'aurel-local-network',
    apply: 'serve',
    configureServer: install,
    configurePreviewServer: install,
  }
}

function apiProxy(mode) {
  const { API_TARGET, API_PORT } = loadEnv(mode, resolveHere('./'), 'API_')
  if (API_TARGET) {
    const url = new URL(API_TARGET)
    if (url.protocol !== 'https:' || url.origin + '/' !== url.href)
      throw Error('API_TARGET must be an HTTPS origin without a path or credentials.')
    return { '/api': { target: url.origin, changeOrigin: true } }
  }
  // Read the sibling project's port only in the Vite server. Never expose its env to the client.
  const file = resolveHere('../backend/.env')
  const port = Number(API_PORT || (existsSync(file) && parseEnv(readFileSync(file, 'utf8')).PORT) || 4100)
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw Error('Invalid API port.')
  return { '/api': { target: 'http://127.0.0.1:' + port } }
}

export default defineConfig(({ command, mode }) => {
  const proxy = command === 'serve' && mode !== 'identity' ? apiProxy(mode) : undefined
  const viewer = mode === 'viewer'
  return mode === 'identity'
    ? {
        root: resolveHere('./preview/'),
        plugins: [react()],
        resolve: { dedupe: ['react', 'react-dom'] },
        publicDir: resolveHere('./public/'),
        build: { outDir: resolveHere('./dist-identity/'), emptyOutDir: true },
      }
    : {
        root: resolveHere('./'),
        resolve: { dedupe: ['react', 'react-dom'] },
        plugins: [react(), tailwindcss(), localNetwork(mode)],
        preview: { proxy },
        base: viewer ? '/space/' : '/',
        build: {
          ...(viewer ? { outDir: resolveHere('./dist/viewer'), copyPublicDir: false } : {}),
          rolldownOptions: {
            output: {
              codeSplitting: {
                groups: [
                  { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
                  {
                    name: 'motion',
                    test: /node_modules[\\/](framer-motion|motion-dom|motion-utils)[\\/]/,
                  },
                  {
                    name: 'calendar',
                    test: /node_modules[\\/](react-day-picker|@daypicker|date-fns)[\\/]/,
                  },
                  { name: 'forms', test: /node_modules[\\/](zod|react-hook-form|@hookform)[\\/]/ },
                ],
              },
            },
          },
        },

        server: {
          proxy,
          fs: {
            allow: ['src', 'public', 'index.html', 'node_modules', 'docs/preview'].map((dir) =>
              resolveHere('./' + dir),
            ),
          },
        },
      }
})
