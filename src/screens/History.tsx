import { useMemo, useState, type ReactNode } from 'react'
import { useStore } from '../store'
import type { Tx } from '../lib/types'
import { dayLabel, money, readableOn } from '../lib/format'
import { TxRow } from '../components/TxRow'
import { CardIcon } from '../lib/icons'

export function History({ onEditTx }: { onEditTx: (tx: Tx) => void }) {
  const { cards, txs } = useStore()
  const [filter, setFilter] = useState<string | null>(null)
  const byId = useMemo(() => Object.fromEntries(cards.map((c) => [c.id, c])), [cards])

  const groups = useMemo(() => {
    const list = filter ? txs.filter((t) => t.cardId === filter) : txs
    const map = new Map<string, { date: Date; total: number; items: Tx[] }>()
    for (const t of list) {
      const d = new Date(t.at)
      const key = d.toDateString()
      let g = map.get(key)
      if (!g) map.set(key, (g = { date: d, total: 0, items: [] }))
      if (t.kind !== 'credit') g.total += t.amount
      g.items.push(t)
    }
    return [...map.values()]
  }, [txs, filter])

  return (
    <div>
      <h1 className="text-xl font-extrabold">Histórico</h1>

      <div className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4">
        <Chip active={!filter} onClick={() => setFilter(null)}>
          Todos
        </Chip>
        {cards.map((c) => (
          <Chip key={c.id} active={filter === c.id} color={c.color} onClick={() => setFilter(c.id)}>
            <CardIcon name={c.icon} size={14} strokeWidth={2.5} /> {c.name}
          </Chip>
        ))}
      </div>

      {groups.length === 0 && <p className="mt-10 text-center text-muted">Nenhum gasto ainda.</p>}

      <div className="mt-4 space-y-4">
        {groups.map((g) => (
          <section key={g.date.toDateString()}>
            <div className="mb-1 flex items-baseline justify-between px-1">
              <h2 className="text-sm font-bold first-letter:uppercase">{dayLabel(g.date)}</h2>
              <span className="tabular text-sm text-muted">{money(g.total)}</span>
            </div>
            <div className="rounded-[22px] bg-surface p-1.5 ring-1 ring-line">
              {g.items.map((t) => (
                <TxRow key={t.id} tx={t} card={byId[t.cardId]} onClick={() => onEditTx(t)} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}

function Chip({
  active,
  color,
  onClick,
  children,
}: {
  active: boolean
  color?: string
  onClick: () => void
  children: ReactNode
}) {
  const bg = active ? color ?? 'var(--fg)' : undefined
  return (
    <button
      onClick={onClick}
      className={`flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold ${
        active ? '' : 'bg-surface ring-1 ring-line'
      }`}
      style={active ? { background: bg, color: color ? readableOn(color) : 'var(--bg)' } : undefined}
    >
      {children}
    </button>
  )
}
