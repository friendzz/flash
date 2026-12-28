import { useMemo, useState } from 'react'
import { ArrowLeftRight, SlidersHorizontal } from 'lucide-react'
import { useStore } from '../store'
import type { Tx } from '../lib/types'
import { cardStats } from '../lib/cycle'
import { readableOn, money, parseMoney } from '../lib/format'
import { CardIcon } from '../lib/icons'
import { Sheet } from './Sheet'

const toField = (cents: number) =>
  (cents / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

const signed = (c: number) => `${c > 0 ? '+' : c < 0 ? '−' : ''}${money(Math.abs(c))}`

/**
 * Ajusta o saldo deste ciclo de cada flash. A diferença vira lançamento "flexível"
 * (o saldo normal = recarga fixa não muda). Baixar um e subir o outro no mesmo valor = transferência.
 */
export function AdjustSheet({ focusCardId, onClose, onSaved }: {
  focusCardId?: string
  onClose: () => void
  onSaved: (made: Tx[]) => void
}) {
  const cards = useStore((s) => s.cards)
  const txs = useStore((s) => s.txs)
  const addTxs = useStore((s) => s.addTxs)
  const stats = useMemo(() => Object.fromEntries(cards.map((c) => [c.id, cardStats(c, txs)])), [cards, txs])

  const [vals, setVals] = useState<Record<string, string>>(() =>
    Object.fromEntries(cards.map((c) => [c.id, toField(stats[c.id].remaining)])),
  )
  const [note, setNote] = useState('')

  const deltas = cards.map((c) => ({ card: c, d: parseMoney(vals[c.id] ?? '') - stats[c.id].remaining }))
  const changed = deltas.filter((x) => x.d !== 0)
  const isTransfer = changed.length === 2 && changed[0].d === -changed[1].d
  const total = changed.reduce((a, x) => a + x.d, 0)

  const save = () => {
    if (!changed.length) return
    const at = new Date().toISOString()
    const made = addTxs(
      changed.map(({ card, d }) => {
        const other = isTransfer ? changed.find((x) => x.card.id !== card.id)!.card : null
        const label =
          note.trim() || (other ? (d < 0 ? `Transferência p/ ${other.name}` : `Transferência de ${other.name}`) : 'Ajuste de saldo')
        return { kind: 'adjust' as const, cardId: card.id, amount: d, placeName: label, at }
      }),
    )
    onSaved(made)
  }

  // foco no flash que abriu a tela primeiro
  const ordered = [...cards].sort((a, b) => Number(b.id === focusCardId) - Number(a.id === focusCardId))

  return (
    <Sheet
      title="Ajustar saldo do mês"
      onClose={onClose}
      footer={
        <button
          disabled={!changed.length}
          onClick={save}
          className="mb-1 h-14 w-full rounded-2xl bg-brand text-lg font-bold text-brand-fg shadow-lg shadow-brand/25 transition disabled:opacity-40 disabled:shadow-none"
        >
          {!changed.length ? 'Mude algum saldo' : isTransfer ? `Transferir ${money(Math.abs(changed[0].d))}` : 'Salvar ajuste'}
        </button>
      }
    >
      <p className="mb-3 text-sm text-muted">
        Digite o saldo que o flash tem <b className="text-fg">agora</b>. A diferença entra como{' '}
        <b className="text-fg">saldo flexível</b> só neste ciclo — o saldo normal (recarga) continua o mesmo.
      </p>

      <div className="space-y-2">
        {ordered.map((c) => {
          const s = stats[c.id]
          const d = deltas.find((x) => x.card.id === c.id)!.d
          return (
            <div key={c.id} className="rounded-2xl bg-surface-2 p-3">
              <div className="flex items-center gap-2">
                <span className="grid size-8 shrink-0 place-items-center rounded-lg " style={{ background: c.color, color: readableOn(c.color) }}>
                  <CardIcon name={c.icon} size={16} strokeWidth={2.4} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-bold">{c.name}</span>
                  <span className="tabular block text-xs text-muted">
                    normal {money(s.normalAmount)}
                    {s.flex !== 0 && <> · flexível {signed(s.flex)}</>}
                  </span>
                </span>
              </div>
              <label className="mt-2 flex items-center gap-2 rounded-xl bg-surface px-3 ring-1 ring-line focus-within:ring-brand">
                <span className="text-sm font-semibold text-muted">R$</span>
                <input
                  value={vals[c.id]}
                  onChange={(e) => setVals((v) => ({ ...v, [c.id]: e.target.value }))}
                  onFocus={(e) => e.target.select()}
                  inputMode="decimal"
                  aria-label={`Saldo agora de ${c.name}`}
                  className="tabular h-12 min-w-0 flex-1 bg-transparent text-xl font-extrabold outline-none"
                />
                {d !== 0 && (
                  <span className={`tabular shrink-0 text-sm font-bold ${d > 0 ? 'text-ok' : 'text-bad'}`}>{signed(d)}</span>
                )}
              </label>
            </div>
          )
        })}
      </div>

      {changed.length > 0 && (
        <div className="mt-3 flex items-center gap-2 rounded-2xl bg-brand/10 px-3 py-2.5 text-sm font-semibold text-brand">
          {isTransfer ? <ArrowLeftRight size={18} /> : <SlidersHorizontal size={18} />}
          {isTransfer
            ? `Transferência de ${money(Math.abs(changed[0].d))} entre os flashes (total não muda)`
            : `Saldo total ${signed(total)}`}
        </div>
      )}

      <input
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder={isTransfer ? 'Descrição (opcional)' : 'Motivo (opcional, ex.: acerto com o app)'}
        className="input mt-3 mb-1 w-full"
        enterKeyHint="done"
      />
    </Sheet>
  )
}
