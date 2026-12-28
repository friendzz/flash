import { RotateCcw, SlidersHorizontal, Zap } from 'lucide-react'
import type { Card, Tx } from '../lib/types'
import { money, timeLabel, readableOn } from '../lib/format'
import { CardIcon } from '../lib/icons'

const KIND = {
  credit: { label: 'Crédito', tone: 'bg-ok-soft text-ok', Icon: Zap },
  adjust: { label: 'Flexível', tone: 'bg-brand/10 text-brand', Icon: SlidersHorizontal },
  reset: { label: 'Ciclo reiniciado', tone: 'bg-surface-2 text-fg', Icon: RotateCcw },
} as const

export function TxRow({ tx, card, onClick }: { tx: Tx; card?: Card; onClick?: () => void }) {
  const color = card?.color ?? '#888888'
  const k = tx.kind ? KIND[tx.kind] : null
  const sign = tx.kind === 'adjust' ? (tx.amount < 0 ? '−' : '+') : tx.kind ? '+' : '−'
  const amountTone = tx.kind === 'credit' || (tx.kind === 'adjust' && tx.amount > 0) ? 'text-ok' : tx.kind === 'reset' ? 'text-muted' : ''
  return (
    <button onClick={onClick} className="flex w-full items-center gap-3 rounded-2xl px-2 py-2.5 text-left active:bg-surface-2">
      {k ? (
        <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${k.tone}`}>
          <k.Icon size={18} strokeWidth={2.4} className={tx.kind === 'credit' ? 'fill-current' : ''} />
        </span>
      ) : (
        <span className="grid size-10 shrink-0 place-items-center rounded-xl" style={{ background: color, color: readableOn(color) }}>
          <CardIcon name={card?.icon ?? 'CreditCard'} size={18} strokeWidth={2.2} />
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold">{tx.placeName || k?.label || 'Sem local'}</span>
        <span className="block text-xs text-muted">
          {k ? `${k.label} · ` : ''}
          {card?.name ?? 'Cartão removido'} · {timeLabel(new Date(tx.at))}
        </span>
      </span>
      <span className={`tabular font-bold ${amountTone}`}>
        {sign}
        {money(Math.abs(tx.amount))}
      </span>
    </button>
  )
}
