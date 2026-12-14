# Tem Flash? ⚡

PWA para controlar o gasto diário dos seus cartões flash: média ideal, alerta de ritmo e "quanto posso gastar por dia pra fechar o ciclo".

**v0.1: MVP 100% offline.** Sem conta, sem sincronização. Os dados ficam só no aparelho, com backup por exportação/importação de JSON. Veja o [CHANGELOG](CHANGELOG.md).

Stack: React 19 · TypeScript · Vite · Tailwind 4 · vite-plugin-pwa · Zustand · lucide-react

## Desenvolvimento

```bash
npm install
npm run dev          # http://localhost:5173  (?fake = dados exemplo, ?fake=gastao = estourado)
npm run build
```

## Instalar (jeito fácil): GitHub Pages

**App publicado em: https://friendzz.github.io/flash/** (HTTPS de verdade, sem certificado nenhum)

- **iPhone:** abra no Safari → Compartilhar → **Adicionar à Tela de Início**
- **Android:** abra no Chrome → botão **Instalar** (ou menu ⋮ → Instalar app)
- **Mac:** Chrome/Edge → ícone de instalar na barra de endereço; Safari → Arquivo → **Adicionar ao Dock**

`npm run qr:web` abre um QR code desse link. Cada `git push` na `main` publica uma versão nova automaticamente
(GitHub Actions → `.github/workflows/deploy.yml`). Os apps instalados se atualizam sozinhos na próxima abertura com internet.

> Só o **código** fica público. Os seus gastos ficam salvos apenas no aparelho.

## Instalar pela rede Wi-Fi local (alternativa sem internet)

Pra instalar como app e funcionar offline, o celular exige **HTTPS**. O projeto usa o [mkcert](https://github.com/FiloSottile/mkcert) para criar um certificado local confiável.

### 1. No PC (uma vez)

```bash
npm run certs        # instala a CA local e gera certs/ para os IPs da rede
npm run lan          # build + servidor HTTPS na porta 4173
```

O terminal mostra os endereços, por exemplo `https://192.168.3.8:4173`.
O Windows pode pedir pra liberar a porta 4173 no firewall: permita em **rede privada**.

### 2. No celular (conectado no mesmo Wi-Fi)

Primeiro instale o certificado raiz (uma vez por aparelho):

**iPhone**
1. No Safari, abra `https://IP-DO-PC:4173/ca.crt`. O aviso de site não seguro é esperado: toque em *mostrar detalhes → visitar site*.
2. Permita baixar o perfil.
3. Ajustes → *Perfil Transferido* → Instalar.
4. Ajustes → Geral → Sobre → **Ajustes de Confiança de Certificados** → ative a CA do mkcert.

**Android**
1. No Chrome, abra `https://IP-DO-PC:4173/ca.crt` e baixe.
2. Configurações → Segurança → Criptografia e credenciais → **Instalar certificado → Certificado de CA** → escolha o arquivo baixado.

Depois instale o app:
- **iPhone:** Safari → `https://IP-DO-PC:4173` → Compartilhar → **Adicionar à Tela de Início**
- **Android:** Chrome → `https://IP-DO-PC:4173` → menu ⋮ → **Instalar app**
- **Mac:** Chrome/Edge → ícone de instalar na barra de endereço; ou Safari (macOS 14+) → Arquivo → **Adicionar ao Dock**

Pronto. A partir daqui o app abre **sem internet e sem o PC ligado**. O PC só precisa estar ligado pra instalar ou atualizar.

### Atualizar o app nos aparelhos

Rode `npm run lan` de novo no PC e abra o app no celular conectado ao mesmo Wi-Fi. A nova versão é baixada sozinha e entra na próxima abertura.

## Dados e backup

- Cada aparelho tem os próprios dados. Eles não sincronizam entre si.
- **Ajustes → Backup → Exportar JSON** gera `tem-flash-backup-AAAA-MM-DD.json` (no celular abre o menu de compartilhar; use *Salvar em Arquivos*).
- **Importar JSON** substitui todos os dados do aparelho (pede confirmação).
- Faça backup com frequência. Apagar os dados do navegador ou desinstalar o app apaga tudo.

## Próximos passos

- Pin do estabelecimento no mapa (OpenStreetMap/Leaflet)
- Backend, login e sincronização
