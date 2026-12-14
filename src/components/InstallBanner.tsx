import { useEffect, useState, type ReactNode } from 'react'
import { Download, Share, SquarePlus, X } from 'lucide-react'

type BIPEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }

const KEY = 'tem-flash:install-dismissed'

// o evento pode chegar antes do React montar — captura cedo
let deferred: BIPEvent | null = null
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  deferred = e as BIPEvent
  window.dispatchEvent(new Event('tf-installable'))
})

const isStandalone = () =>
  matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

/** Banner de instalação: botão nativo (Android/Chrome/Edge), instruções (iPhone) ou aviso de HTTPS */
export function InstallBanner() {
  const [canPrompt, setCanPrompt] = useState(!!deferred)
  const [hidden, setHidden] = useState(() => {
    try {
      return isStandalone() || localStorage.getItem(KEY) === '1'
    } catch {
      return isStandalone()
    }
  })

  useEffect(() => {
    const on = () => setCanPrompt(true)
    const installed = () => setHidden(true)
    window.addEventListener('tf-installable', on)
    window.addEventListener('appinstalled', installed)
    return () => {
      window.removeEventListener('tf-installable', on)
      window.removeEventListener('appinstalled', installed)
    }
  }, [])

  if (hidden) return null

  const dismiss = () => {
    setHidden(true)
    try {
      localStorage.setItem(KEY, '1')
    } catch {
      /* ignore */
    }
  }

  const ios = isIOS()
  const secure = window.isSecureContext

  let body: ReactNode
  if (canPrompt) {
    body = (
      <>
        <span className="flex-1 text-sm font-semibold">Instale o app no seu aparelho</span>
        <button
          onClick={async () => {
            if (!deferred) return
            await deferred.prompt()
            const { outcome } = await deferred.userChoice
            deferred = null
            setCanPrompt(false)
            if (outcome === 'accepted') setHidden(true)
          }}
          className="flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-brand px-3 text-sm font-bold text-brand-fg"
        >
          <Download size={16} /> Instalar
        </button>
      </>
    )
  } else if (ios) {
    body = (
      <span className="flex-1 text-sm">
        <b>Instalar no iPhone:</b> toque em <Share size={14} className="inline -translate-y-px" /> <b>Compartilhar</b> e depois em{' '}
        <SquarePlus size={14} className="inline -translate-y-px" /> <b>Adicionar à Tela de Início</b>
        {!secure && <span className="block text-xs text-muted">Sem HTTPS: abre como app, mas ainda precisa do PC/Wi-Fi.</span>}
      </span>
    )
  } else if (!secure) {
    body = (
      <span className="flex-1 text-sm">
        <b>Ainda não dá pra instalar por este endereço</b> (precisa de conexão segura). Pode usar normalmente pelo navegador
        enquanto isso.
      </span>
    )
  } else {
    body = (
      <span className="flex-1 text-sm">
        <b>Instalar:</b> use o menu do navegador → <b>Instalar app</b> / <b>Adicionar à tela inicial</b>.
      </span>
    )
  }

  return (
    <div className="anim-pop flex items-center gap-3 rounded-2xl bg-surface p-3 ring-1 ring-brand/40">
      {body}
      <button onClick={dismiss} aria-label="Fechar" className="grid size-8 shrink-0 place-items-center rounded-full text-muted">
        <X size={16} />
      </button>
    </div>
  )
}
