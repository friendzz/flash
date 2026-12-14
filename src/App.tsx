import { useCallback, useEffect, useRef, useState } from 'react'
import { History as HistoryIcon, House, Plus, Settings as SettingsIcon } from 'lucide-react'
import { useStore } from './store'
import type { Card, Tx } from './lib/types'
import { money } from './lib/format'
import { Home } from './screens/Home'
import { History } from './screens/History'
import { Settings } from './screens/Settings'
import { AddSheet } from './components/AddSheet'
import { CardEditor } from './components/CardEditor'
import { PaceSheet } from './components/PaceSheet'

type Tab = 'home' | 'history' | 'settings'
type Toast = { msg: string; undo?: () => void; key: number }

function useThemeSync() {
  const theme = useStore((s) => s.theme)
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      const dark = theme === 'dark' || (theme === 'system' && mq.matches)
      document.documentElement.dataset.theme = dark ? 'dark' : 'light'
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0E0C1A' : '#F6F5FB')
    }
    apply()
    mq.addEventListener('change', apply)
    return () => mq.removeEventListener('change', apply)
  }, [theme])
}

export default function App() {
  useThemeSync()
  const cards = useStore((s) => s.cards)
  const restoreTx = useStore((s) => s.restoreTx)
  const removeTx = useStore((s) => s.removeTx)

  const [tab, setTab] = useState<Tab>(() => {
    const t = new URLSearchParams(location.search).get('tab')
    return t === 'history' || t === 'settings' ? t : 'home'
  })
  const [sheet, setSheet] = useState<null | { tx?: Tx; place?: string; cardId?: string; kind?: 'credit'; key: number }>(null)
  const [pace, setPace] = useState<null | { cardId: string; key: number }>(null)
  const [cardSheet, setCardSheet] = useState<null | { card?: Card; key: number }>(null)
  const [toast, setToast] = useState<Toast | null>(null)
  const timer = useRef<number>(undefined)

  const showToast = useCallback((msg: string, undo?: () => void) => {
    window.clearTimeout(timer.current)
    setToast({ msg, undo, key: Date.now() })
    timer.current = window.setTimeout(() => setToast(null), 4000)
  }, [])

  const openAdd = (place?: string) => {
    if (cards.length === 0) return setCardSheet({ key: Date.now() })
    setSheet({ place, key: Date.now() })
  }

  const onSaved = (tx: Tx, mode: 'add' | 'edit' | 'delete') => {
    setSheet(null)
    if (mode === 'add' && tx.kind === 'credit')
      showToast(`+${money(tx.amount)} no saldo`, () => removeTx(tx.id))
    else if (mode === 'add')
      showToast(`${money(tx.amount)}${tx.placeName ? ` · ${tx.placeName}` : ''} salvo`, () => removeTx(tx.id))
    else if (mode === 'edit') showToast('Gasto atualizado')
    else showToast('Gasto excluído', () => restoreTx(tx))
  }

  // atalho do PWA (long-press no ícone → "Novo gasto") abre /?novo
  useEffect(() => {
    const qs = new URLSearchParams(location.search)
    if (qs.has('novo')) {
      history.replaceState(null, '', location.pathname)
      openAdd()
    }
    if (qs.has('pace') && cards[0]) {
      history.replaceState(null, '', location.pathname)
      setPace({ cardId: cards[0].id, key: Date.now() })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const editTx = (tx: Tx) => setSheet({ tx, key: Date.now() })
  const editCard = (card?: Card) => setCardSheet({ card, key: Date.now() })

  return (
    <div className="pt-safe mx-auto min-h-dvh max-w-2xl px-4 pb-32">
      <main key={tab} className="anim-fade pt-2">
        {tab === 'home' && (
          <Home
            onQuickAdd={openAdd}
            onEditTx={editTx}
            onEditCard={editCard}
            onOpenCard={(c) => setPace({ cardId: c.id, key: Date.now() })}
            onSeeAll={() => setTab('history')}
          />
        )}
        {tab === 'history' && <History onEditTx={editTx} />}
        {tab === 'settings' && <Settings onEditCard={editCard} toast={showToast} />}
      </main>

      {/* botão principal: lançar gasto */}
      <button
        onClick={() => openAdd()}
        aria-label="Novo gasto"
        className="fixed right-5 z-40 grid size-16 place-items-center rounded-[22px] bg-brand text-brand-fg shadow-xl shadow-brand/40 active:scale-95"
        style={{ bottom: 'calc(max(env(safe-area-inset-bottom), 12px) + 76px)' }}
      >
        <Plus size={32} strokeWidth={2.6} />
      </button>

      {/* tab bar */}
      <nav className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/85 backdrop-blur-xl">
        <div className="mx-auto grid max-w-2xl grid-cols-3">
          {(
            [
              ['home', 'Início', House],
              ['history', 'Histórico', HistoryIcon],
              ['settings', 'Ajustes', SettingsIcon],
            ] as const
          ).map(([t, label, I]) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`flex h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${
                tab === t ? 'text-brand' : 'text-muted'
              }`}
            >
              <I size={22} strokeWidth={tab === t ? 2.5 : 2} />
              {label}
            </button>
          ))}
        </div>
      </nav>

      {toast && (
        <div
          key={toast.key}
          className="anim-pop fixed inset-x-4 z-[60] mx-auto flex max-w-md items-center gap-3 rounded-2xl bg-fg px-4 py-3 text-bg shadow-2xl"
          style={{ bottom: 'calc(max(env(safe-area-inset-bottom), 12px) + 160px)' }}
        >
          <span className="flex-1 text-sm font-semibold">{toast.msg}</span>
          {toast.undo && (
            <button
              onClick={() => {
                toast.undo!()
                setToast(null)
              }}
              className="text-sm font-bold text-accent"
            >
              Desfazer
            </button>
          )}
        </div>
      )}

      {sheet && (
        <AddSheet
          key={sheet.key}
          editTx={sheet.tx}
          presetPlace={sheet.place}
          presetCardId={sheet.cardId}
          kind={sheet.kind}
          onClose={() => setSheet(null)}
          onSaved={onSaved}
        />
      )}
      {pace && (
        <PaceSheet
          key={pace.key}
          cardId={pace.cardId}
          onClose={() => setPace(null)}
          onAddCredit={() => {
            setPace(null)
            setSheet({ kind: 'credit', cardId: pace.cardId, key: Date.now() })
          }}
          onEditCard={() => {
            const c = cards.find((x) => x.id === pace.cardId)
            setPace(null)
            if (c) editCard(c)
          }}
        />
      )}
      {cardSheet && <CardEditor key={cardSheet.key} card={cardSheet.card} onClose={() => setCardSheet(null)} />}
    </div>
  )
}
