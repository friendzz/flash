import { useMemo, useState } from 'react'
import { Check, RotateCcw } from 'lucide-react'
import { useStore } from '../store'
import type { Tx } from '../lib/types'
import { cardCycle, cardStats } from '../lib/cycle'
import { readableOn, money } from '../lib/format'
import { CardIcon } from '../lib/icons'
import { Sheet } from './Sheet'

const fmt = (d: Date) => d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })

/**
 * "Recebi antes do dia": recomeça o ciclo agora com o valor normal cheio.
 * A recarga do dia combinado já conta como recebida, então o ciclo vai até a recarga seguinte.
 */
export function ResetSheet({ focusCardId, onClose, onSaved }: {
  focusCardId?: string
  onClose: () => void
  onSaved: (made: Tx[]) => void
}) {
  const cards = useStore((s) => s.cards)
  const txs = useStore((s) => s.txs)
  const addTxs = useStore((s) => s.addTxs)
  const [sel, setSel] = useState<string[]>(() => cards.map((c) => c.id))
  const now = useMemo(() => new Date(), [])

  // prévia: como fica o ciclo de cada flash se reiniciar agora
  const preview = useMemo(
    () =>
      Object.fromEntries(
        cards.map((c) => {
          const fake: Tx = { id: 'preview', kind: 'reset', cardId: c.id, amount: c.amount, placeName: '', at: now.toISOString() }
          return [c.id, { cur: cardStats(c, txs, now), next: cardCycle(c, [fake], now) }]
        }),
      ),
    [cards, txs, now],
  )

  const left = (id: string) => Math.max(0, preview[id].cur.remaining)
  const total = cards.filter((c) => sel.includes(c.id)).reduce((a, c) => a + c.amount + left(c.id), 0)
  const toggle = (id: string) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))
  const ordered = [...cards].sort((a, b) => Number(b.id === focusCardId) - Number(a.id === focusCardId))

  const save = () => {
    if (!sel.length) return
    const at = now.toISOString()
    onSaved(
      addTxs(
        cards
          .filter((c) => sel.includes(c.id))
          .map((c) => ({ kind: 'reset' as const, cardId: c.id, amount: c.amount, placeName: 'Recarga antecipada', at })),
      ),
    )
  }

  return (
    <Sheet
      title="Reiniciar ciclo"
      onClose={onClose}
      footer={
        <button
          disabled={!sel.length}
          onClick={save}
          className="mb-1 flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-brand text-lg font-bold text-brand-fg shadow-lg shadow-brand/25 transition disabled:opacity-40 disabled:shadow-none"
        >
          <RotateCcw size={20} /> {sel.length ? `Reiniciar com ${money(total)}` : 'Escolha um flash'}
        </button>
      }
    >
      <p className="mb-3 text-sm text-muted">
        Recebeu antes do dia combinado? O ciclo recomeça <b className="text-fg">agora</b>: o que sobrou continua e o valor
        da recarga entra por cima. Os gastos de antes ficam no ciclo anterior.
      </p>

      <div className="space-y-2">
        {ordered.map((c) => {
          const on = sel.includes(c.id)
          const { cur, next } = preview[c.id]
          return (
            <button
              key={c.id}
              onClick={() => toggle(c.id)}
              aria-pressed={on}
              className={`flex w-full items-center gap-3 rounded-2xl p-3 text-left ring-2 transition ${
                on ? 'bg-surface-2 ring-brand' : 'bg-surface-2 opacity-60 ring-transparent'
              }`}
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-xl " style={{ background: c.color, color: readableOn(c.color) }}>
                <CardIcon name={c.icon} size={18} strokeWidth={2.4} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-bold">{c.name}</span>
                <span className="tabular block text-xs text-muted">
                  {money(Math.max(0, cur.remaining))} + {money(c.amount)} → <b className="text-fg">{money(Math.max(0, cur.remaining) + c.amount)}</b> · até {fmt(next.end)}
                </span>
              </span>
              <span
                className={`grid size-7 shrink-0 place-items-center rounded-full ${on ? 'bg-brand text-brand-fg' : 'ring-2 ring-line'}`}
              >
                {on && <Check size={16} strokeWidth={3} />}
              </span>
            </button>
          )
        })}
      </div>


    </Sheet>
  )
}
