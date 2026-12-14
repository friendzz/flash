import { Zap } from 'lucide-react'
import type { Card, Tx } from '../lib/types'
import { money, timeLabel, readableOn } from '../lib/format'
import { CardIcon } from '../lib/icons'

export function TxRow({ tx, card, onClick }: { tx: Tx; card?: Card; onClick?: () => void }) {
  const color = card?.color ?? '#888888'
  const credit = tx.kind === 'credit'
  return (
    <button onClick={onClick} className="flex w-full items-center gap-3 rounded-2xl px-2 py-2.5 text-left active:bg-surface-2">
      <span
        className="grid size-10 shrink-0 place-items-center rounded-xl"
        style={credit ? undefined : { background: color, color: readableOn(color) }}
      >
        {credit ? (
          <span className="grid size-10 place-items-center rounded-xl bg-ok-soft text-ok">
            <Zap size={18} strokeWidth={2.4} className="fill-current" />
          </span>
        ) : (
          <CardIcon name={card?.icon ?? 'CreditCard'} size={18} strokeWidth={2.2} />
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold">{tx.placeName || (credit ? 'Crédito' : 'Sem local')}</span>
        <span className="block text-xs text-muted">
          {credit ? 'Crédito · ' : ''}
          {card?.name ?? 'Cartão removido'} · {timeLabel(new Date(tx.at))}
        </span>
      </span>
      <span className={`tabular font-bold ${credit ? 'text-ok' : ''}`}>
        {credit ? '+' : '−'}
        {money(tx.amount)}
      </span>
    </button>
  )
}
