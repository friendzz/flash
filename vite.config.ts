import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import basicSsl from '@vitejs/plugin-basic-ssl'
import { VitePWA } from 'vite-plugin-pwa'
import { existsSync, readFileSync } from 'node:fs'
import pkg from './package.json' with { type: 'json' }

// HTTPS=1 npm run dev  → HTTPS com certificado self-signed (necessário p/ geolocalização no celular via IP da rede)
const https = process.env.HTTPS === '1'

// certificados locais (mkcert) p/ servir na rede Wi-Fi com HTTPS confiável — ver scripts/lan-certs.ps1
const CERT = 'certs/cert.pem'
const KEY = 'certs/key.pem'
const CA = 'certs/rootCA.pem'
const lanCerts = existsSync(CERT) && existsSync(KEY)
  ? { cert: readFileSync(CERT), key: readFileSync(KEY) }
  : undefined

// subpasta de publicação (GitHub Pages: /nome-do-repo/). Local = '/'
const base = process.env.BASE_PATH || '/'

export default defineConfig({
  base,
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  preview: { host: true, port: 4173, https: lanCerts },
  plugins: [
    // só no `vite preview`: entrega o certificado raiz p/ instalar no celular (/ca.crt)
    {
      name: 'serve-root-ca',
      configurePreviewServer(server) {
        server.middlewares.use('/ca.crt', (_req, res) => {
          if (!existsSync(CA)) {
            res.statusCode = 404
            return res.end('rode npm run certs primeiro')
          }
          // PEM -> DER (binário): formato aceito por Android e iOS na instalação de CA
          const pem = readFileSync(CA, 'utf8')
          const der = Buffer.from(pem.replace(/-----[^-]+-----/g, '').replace(/\s+/g, ''), 'base64')
          res.setHeader('Content-Type', 'application/x-x509-ca-cert')
          res.setHeader('Content-Disposition', 'attachment; filename="tem-flash-ca.crt"')
          res.end(der)
        })
      },
    },
    react(),
    tailwindcss(),
    ...(https ? [basicSsl()] : []),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      devOptions: { enabled: true },
      manifest: {
        name: 'Tem Flash?',
        short_name: 'Tem Flash?',
        description: 'Controle diário dos seus cartões de benefício',
        lang: 'pt-BR',
        start_url: base,
        scope: base,
        display: 'standalone',
        orientation: 'portrait',
        theme_color: '#6D3BFF',
        background_color: '#0E0C1A',
        shortcuts: [
          { name: 'Novo gasto', short_name: 'Novo gasto', url: `${base}?novo`, icons: [{ src: 'pwa-192.png', sizes: '192x192' }] },
        ],
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
})
