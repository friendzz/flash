import { useMemo } from 'react'
import { ChevronRight, Database, MapPin, Plus } from 'lucide-react'
import { useStore } from '../store'
import { cardStats } from '../lib/cycle'
import type { Card, Tx } from '../lib/types'
import { Dashboard } from '../components/Dashboard'
import { TxRow } from '../components/TxRow'
import { Logo } from '../components/Logo'
import { InstallBanner } from '../components/InstallBanner'

type Props = {
  onQuickAdd: (place?: string) => void
  onEditTx: (tx: Tx) => void
  onEditCard: (card?: Card) => void
  onOpenCard: (card: Card) => void
  onSeeAll: () => void
}

export function Home({ onQuickAdd, onEditTx, onEditCard, onOpenCard, onSeeAll }: Props) {
  const { cards, txs, places, loadFake } = useStore()
  const now = new Date()
  const stats = useMemo(() => cards.map((c) => ({ card: c, s: cardStats(c, txs) })), [cards, txs])
  const topPlaces = useMemo(() => [...places].sort((a, b) => b.uses - a.uses).slice(0, 8), [places])
  const byId = useMemo(() => Object.fromEntries(cards.map((c) => [c.id, c])), [cards])

  return (
    <div className="space-y-6">
      <header className="flex items-center gap-3">
        <Logo size={44} />
        <div>
          <h1 className="text-xl leading-tight font-extrabold">Tem Flash?</h1>
          <p className="text-sm text-muted first-letter:uppercase">
            {now.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}
          </p>
        </div>
      </header>

      <InstallBanner />

      {cards.length === 0 ? (
        <div className="anim-pop rounded-[26px] bg-surface p-6 text-center ring-1 ring-line">
          <div className="mx-auto w-fit">
            <Logo size={72} />
          </div>
          <h2 className="mt-4 text-lg font-bold">Bora começar?</h2>
          <p className="mt-1 text-sm text-muted">Cadastre seus cartões ou carregue dados de exemplo pra testar.</p>
          <div className="mt-5 grid gap-2">
            <button onClick={() => onEditCard()} className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-brand font-bold text-brand-fg">
              <Plus size={18} /> Cadastrar cartão
            </button>
            <button onClick={() => loadFake()} className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-surface-2 font-bold">
              <Database size={18} /> Carregar dados fake
            </button>
          </div>
        </div>
      ) : (
        <Dashboard items={stats} onCardClick={onOpenCard} />
      )}

      {topPlaces.length > 0 && (
        <section>
          <h2 className="mb-2 text-sm font-bold text-muted">Lançar rápido</h2>
          <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
            {topPlaces.map((p) => {
              const c = p.lastCardId ? byId[p.lastCardId] : undefined
              return (
                <button
                  key={p.id}
                  onClick={() => onQuickAdd(p.name)}
                  className="flex shrink-0 items-center gap-1.5 rounded-full bg-surface py-2 pr-3.5 pl-2.5 text-sm font-semibold ring-1 ring-line active:scale-95"
                >
                  <span className="size-2.5 rounded-full" style={{ background: c?.color ?? 'var(--muted)' }} />
                  {p.name}
                </button>
              )
            })}
          </div>
        </section>
      )}

      {txs.length > 0 && (
        <section>
          <div className="mb-1 flex items-center justify-between">
            <h2 className="text-sm font-bold text-muted">Últimos gastos</h2>
            <button onClick={onSeeAll} className="flex items-center text-sm font-semibold text-brand">
              Ver tudo <ChevronRight size={16} />
            </button>
          </div>
          <div className="rounded-[22px] bg-surface p-1.5 ring-1 ring-line">
            {txs.slice(0, 6).map((t) => (
              <TxRow key={t.id} tx={t} card={byId[t.cardId]} onClick={() => onEditTx(t)} />
            ))}
          </div>
        </section>
      )}

      {cards.length > 0 && places.every((p) => p.lat == null) && (
        <p className="flex items-center gap-2 text-xs text-muted">
          <MapPin size={14} /> Dica: ao lançar um gasto num lugar novo, o app aprende onde ele fica.
        </p>
      )}
    </div>
  )
}
