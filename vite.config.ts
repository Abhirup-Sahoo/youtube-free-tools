import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

function adsenseAdsTxtPlugin(mode: string): Plugin {
  const env = loadEnv(mode, process.cwd(), '')
  const publisherId = (env.VITE_ADSENSE_PUBLISHER_ID ?? env.ADSENSE_PUBLISHER_ID ?? '').trim()
  const isValid = /^ca-pub-\d{16}$/.test(publisherId)
  const adsTxtBody = isValid
    ? `google.com, ${publisherId.replace(/^ca-/, '')}, DIRECT, f08c47fec0942fa0\n`
    : null

  return {
    name: 'youtube-free-tools-ads-txt',
    configureServer(server) {
      if (!adsTxtBody) return
      server.middlewares.use('/ads.txt', (_req, res) => {
        res.setHeader('Content-Type', 'text/plain; charset=utf-8')
        res.end(adsTxtBody)
      })
    },
    configurePreviewServer(server) {
      if (!adsTxtBody) return
      server.middlewares.use('/ads.txt', (_req, res) => {
        res.setHeader('Content-Type', 'text/plain; charset=utf-8')
        res.end(adsTxtBody)
      })
    },
    generateBundle() {
      if (!adsTxtBody) return
      this.emitFile({
        type: 'asset',
        fileName: 'ads.txt',
        source: adsTxtBody,
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    tailwindcss(),
    adsenseAdsTxtPlugin(mode),
  ],
}))
