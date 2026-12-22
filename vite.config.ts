import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
// @ts-expect-error Local Node-only server module, excluded from the browser build.
import { createStorage } from './server/storage.js'
// @ts-expect-error Local Node-only server module, excluded from the browser build.
import { createStorageApi } from './server/storage-api.js'

// https://vitejs.dev/config/
export default defineConfig({
  define: { 'import.meta.env.VITE_BUILD_ID': JSON.stringify(Date.now().toString()) },
  plugins: [react(), {
    name: 'local-sqlite-storage',
    configureServer(server) {
      const storage = createStorage();
      const handle = createStorageApi(storage);
      storage.dailyBackup();
      const timer = setInterval(() => storage.dailyBackup(), 60 * 60 * 1000);
      timer.unref();
      server.middlewares.use(async (req, res, next) => {
        if (!await handle(req, res)) next();
      });
      server.httpServer?.once('close', () => { clearInterval(timer); storage.close(); });
    },
  }, {
    name: 'offline-asset-list',
    generateBundle(_options, bundle) {
      this.emitFile({
        type: 'asset',
        fileName: 'offline-assets.json',
        source: JSON.stringify(Object.keys(bundle).map((file) => `/${file}`)),
      })
    },
  }],
  server: {
    host: '127.0.0.1',
    strictPort: true,
    port: 5173,
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined
          if (id.includes('@dnd-kit')) return 'drag-and-drop'
          if (id.includes('lucide-react')) return 'icons'
          if (id.includes('canvas-confetti')) return 'effects'
          if (id.includes('/idb/')) return 'storage'
          if (id.includes('/react/') || id.includes('/react-dom/') || id.includes('/scheduler/')) return 'react-vendor'
          return undefined
        },
      },
    },
  },
})
