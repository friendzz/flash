// Gera uma página com QR code do endereço do app na rede local e abre no navegador.
// Uso: npm run qr   (com `npm run lan` ou `vite preview --host` rodando)
import { networkInterfaces, tmpdir } from 'node:os'
import { existsSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { exec } from 'node:child_process'
import QRCode from 'qrcode'

const PORT = 4173
// URL explícita (ex.: npm run qr:web) → um QR só, sem passo de certificado
const explicit = process.argv[2]
const https = existsSync('certs/cert.pem')
const proto = https ? 'https' : 'http'

const ips = Object.values(networkInterfaces())
  .flat()
  .filter((n) => n && n.family === 'IPv4' && !n.internal && /^(192\.168|10\.|172\.(1[6-9]|2\d|3[01]))/.test(n.address))
  .map((n) => n.address)

if (!ips.length && !explicit) {
  console.error('Nenhum IP de rede local encontrado. Está conectado no Wi-Fi?')
  process.exit(1)
}

const qrCard = async (url, step) => {
  const svg = await QRCode.toString(url, { type: 'svg', margin: 1, width: 280, color: { dark: '#17142b', light: '#ffffff' } })
  return `<div class="card">${step ? `<div class="step">${step}</div>` : ''}<div class="qr">${svg}</div><div class="url">${url}</div></div>`
}

const cards = explicit ? [await qrCard(explicit, 'Abrir e instalar o app')] : (
  await Promise.all(
    ips.map(async (ip) => {
      const base = `${proto}://${ip}:${PORT}`
      // com HTTPS: passo 1 = instalar o certificado (uma vez por aparelho), passo 2 = abrir o app
      return https
        ? [await qrCard(`${base}/ca.crt`, '1 · Certificado (só na 1ª vez)'), await qrCard(base, '2 · Abrir e instalar o app')]
        : [await qrCard(base)]
    }),
  )
).flat()

const warn = explicit
  ? `<div class="how"><b>iPhone</b> — Safari → Compartilhar → <b>Adicionar à Tela de Início</b>.<br><b>Android</b> — Chrome → botão <b>Instalar</b> (ou menu ⋮ → Instalar app).</div>`
  : https
  ? `<div class="how">
      <b>iPhone</b> — QR 1 no Safari → permitir download → Ajustes → <b>Perfil Transferido</b> → Instalar →
      Ajustes → Geral → Sobre → <b>Ajustes de Confiança de Certificados</b> → ativar "mkcert".
      Depois QR 2 → Compartilhar → <b>Adicionar à Tela de Início</b>.<br><br>
      <b>Android</b> — QR 1 no Chrome → baixar → Configurações → Segurança → Criptografia e credenciais →
      <b>Instalar certificado → Certificado de CA</b>. Depois QR 2 → botão <b>Instalar</b>.
    </div>`
  : `<p class="warn">⚠️ Sem HTTPS (modo teste): dá pra usar no navegador do celular, mas <b>não instala offline</b> e sem GPS.
     Para instalar de verdade: <code>npm run certs</code> e depois <code>npm run lan</code>.</p>`

const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Tem Flash? · QR</title>
<style>
  body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0e0c1a;color:#f2f0fa;font:16px system-ui,sans-serif;text-align:center;padding:24px;box-sizing:border-box}
  h1{margin:0 0 4px;font-size:28px} p{color:#9c98b5;margin:0 0 20px}
  .wrap{display:flex;gap:24px;flex-wrap:wrap;justify-content:center}
  .card{background:#fff;border-radius:28px;padding:20px;box-shadow:0 20px 60px #6d3bff55}
  .qr svg{display:block;width:280px;height:280px}
  .url{color:#17142b;font:700 16px ui-monospace,monospace;margin-top:12px}
  .step{color:#6d3bff;font-weight:800;margin-bottom:12px}
  .how{max-width:640px;margin:24px auto 0;text-align:left;color:#c9c5dd;line-height:1.6;font-size:15px}
  .how b{color:#fff}
  .warn{max-width:520px;margin:24px auto 0;color:#ffd84d;line-height:1.5}
  code{background:#242040;padding:2px 6px;border-radius:6px;color:#f2f0fa}
</style></head><body><div>
<h1>⚡ Tem Flash?</h1><p>Aponte a câmera do celular${explicit ? "" : " (mesmo Wi-Fi)"}</p>
<div class="wrap">${cards.join('')}</div>${warn}
</div></body></html>`

const out = join(tmpdir(), 'tem-flash-qr.html')
writeFileSync(out, html)
console.log('QR:', explicit ?? ips.map((ip) => `${proto}://${ip}:${PORT}`).join('  '))
const opener = process.platform === 'win32' ? `start "" "${out}"` : process.platform === 'darwin' ? `open "${out}"` : `xdg-open "${out}"`
exec(opener)
