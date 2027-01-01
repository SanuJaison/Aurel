import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, loadEnv } from 'vite'
import { existsSync, readFileSync } from 'node:fs'
import { parseEnv } from 'node:util'
import { fileURLToPath } from 'node:url'

const resolveHere = (path) => fileURLToPath(new URL(path, import.meta.url))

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
        plugins: [react(), tailwindcss()],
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
