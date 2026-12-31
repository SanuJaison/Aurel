import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import { fileURLToPath } from 'node:url'

const resolveHere = (path) => fileURLToPath(new URL(path, import.meta.url))

const proxy = { '/api': { target: 'http://127.0.0.1:4100' } }
export default defineConfig(({ mode }) =>
  mode === 'identity'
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
        optimizeDeps: { exclude: ['@aurel/shared'] },
        preview: { proxy },
        build: {
          rolldownOptions: {
            output: {
              codeSplitting: {
                groups: [
                  { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
                  { name: 'motion', test: /node_modules[\\/](framer-motion|motion-dom|motion-utils)[\\/]/ },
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
            allow: ['src', 'public', 'index.html', 'node_modules', '../backend/shared', 'docs/preview'].map(
              (dir) => resolveHere('./' + dir),
            ),
          },
        },
      },
)
