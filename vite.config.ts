import { defineConfig, loadEnv, type Plugin } from 'vite'

// Preview WhatsApp butuh URL absolut. Vercel mengisi domain produksinya saat build.
const domain = process.env.VERCEL_PROJECT_PRODUCTION_URL
const siteUrl = domain ? `https://${domain}` : ''

/** Menjalankan api/reply.ts saat `npm run dev`, dengan token dari .env.local. */
function localReplyApi(): Plugin {
  return {
    name: 'local-reply-api',
    apply: 'serve',
    configureServer(server) {
      // Hanya masuk ke proses server, tidak pernah ke kode browser.
      Object.assign(process.env, loadEnv(server.config.mode, server.config.root, 'TELEGRAM_'))
      server.middlewares.use('/api/reply', async (req, res) => {
        try {
          const chunks: Buffer[] = []
          for await (const chunk of req) chunks.push(chunk as Buffer)
          const { POST } = await server.ssrLoadModule('/api/reply.ts')
          const reply: Response = req.method === 'POST'
            ? await POST(new Request(`http://${req.headers.host}/api/reply`, {
                method: 'POST',
                headers: { host: req.headers.host ?? '', origin: req.headers.origin ?? '' },
                body: Buffer.concat(chunks),
              }))
            : new Response(null, { status: 405 })
          res.writeHead(reply.status, { 'content-type': 'application/json' })
          res.end(await reply.text())
        } catch {
          res.writeHead(500).end()
        }
      })
    },
  }
}

export default defineConfig({
  plugins: [
    { name: 'site-url', transformIndexHtml: (html) => html.replaceAll('__SITE_URL__', siteUrl) },
    localReplyApi(),
  ],
})
