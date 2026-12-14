import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import App from './App'
import { useStore } from './store'
import './index.css'

registerSW({ immediate: true })

// pede armazenamento persistente: reduz o risco do navegador/sistema limpar os dados locais
navigator.storage?.persist?.().catch(() => {})

// atalho de teste: abrir com ?fake carrega dados de exemplo (e ?theme=dark|light força tema)
const qs = new URLSearchParams(location.search)
if (qs.has('fake')) useStore.getState().loadFake(qs.get('fake') === 'gastao' ? 'gastao' : 'normal')
const forcedTheme = qs.get('theme')
if (forcedTheme === 'dark' || forcedTheme === 'light') useStore.getState().setTheme(forcedTheme)
if (qs.has('fake') || forcedTheme) {
  qs.delete('fake')
  qs.delete('theme')
  history.replaceState(null, '', location.pathname + (qs.size ? `?${qs}` : ''))
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
