import { ChevronRight, CircleCheck, TrendingDown, TrendingUp, TriangleAlert } from 'lucide-react'
import type { Card } from '../lib/types'
import type { CardStats } from '../lib/cycle'
import { money } from '../lib/format'
import { DrinkTube } from './DrinkTube'

type Item = { card: Card; s: CardStats }

/** Quadro único: status somado + 1 bateria com o líquido de cada flash em camadas */
export function Dashboard({ items, onCardClick }: { items: Item[]; onCardClick: (c: Card) => void }) {
  const sum = (f: (s: CardStats) => number) => items.reduce((acc, i) => acc + f(i.s), 0)
  const ideal = sum((s) => s.idealSoFar)
  const diff = sum((s) => s.diff)
  const budget = sum((s) => s.budget)
  const remaining = sum((s) => s.remaining)
  const normal = sum((s) => s.normalAmount)
  const flex = sum((s) => s.flex)
  const carry = sum((s) => s.carry)
  const ok = diff <= 0.5
  const perDay = sum((s) => Math.max(0, s.newDaily))
  const dailyIdeal = sum((s) => s.dailyIdeal)
  const maxDaysLeft = Math.max(...items.map((i) => i.s.daysLeft))

  return (
    <section className="anim-pop rounded-[28px] bg-surface p-5 shadow-sm ring-1 ring-line">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-xs font-medium text-muted">Saldo total</div>
          <div className="tabular text-[40px] leading-tight font-extrabold tracking-tight">{money(remaining)}</div>
          <div className="tabular text-xs text-muted">
            de {money(budget)} · {budget > 0 ? Math.round((remaining / budget) * 100) : 0}% restante
          </div>
          {(flex !== 0 || carry > 0) && (
            <div className="tabular mt-1 flex flex-wrap items-center gap-1.5 text-xs">
              <span className="rounded-full bg-surface-2 px-2 py-0.5 font-semibold text-muted">normal {money(normal)}</span>
              {carry > 0 && (
                <span className="rounded-full bg-surface-2 px-2 py-0.5 font-semibold text-muted">sobra +{money(carry)}</span>
              )}
              {flex !== 0 && (
                <span className="rounded-full bg-brand/10 px-2 py-0.5 font-bold text-brand">
                  flexível {flex > 0 ? '+' : '−'}
                  {money(Math.abs(flex))}
                </span>
              )}
            </div>
          )}
        </div>
        <span
          className={`mt-1 flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${
            ok ? 'bg-ok-soft text-ok' : 'bg-bad-soft text-bad'
          }`}
        >
          {ok ? <TrendingDown size={14} /> : <TrendingUp size={14} />}
          {ok ? 'No caminho' : 'Acima'}
        </span>
      </div>

      {/* meta diária p/ fechar o ciclo: rótulo à esquerda, valor à direita */}
      <div className={`mt-4 flex items-center gap-3 rounded-2xl p-3 pr-4 ${ok ? 'bg-ok-soft' : 'bg-bad-soft'}`}>
        <span className={`grid size-11 shrink-0 place-items-center rounded-xl bg-surface ${ok ? 'text-ok' : 'text-bad'}`}>
          {ok ? (
            <CircleCheck size={24} strokeWidth={2.4} aria-label="No caminho" />
          ) : (
            <TriangleAlert size={24} strokeWidth={2.4} aria-label="Acima do ideal" />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <div className="text-sm font-bold">Pra fechar o ciclo</div>
          <div className="tabular text-xs text-muted">
            {maxDaysLeft} {maxDaysLeft === 1 ? 'dia' : 'dias'} até a recarga
          </div>
        </div>
        <div className="text-right">
          <div className={`tabular text-2xl leading-tight font-extrabold ${ok ? 'text-ok' : 'text-bad'}`}>
            {money(perDay)}
            <span className="text-xs font-semibold text-muted">/dia</span>
          </div>
          <div className="tabular text-xs text-muted">ideal {money(dailyIdeal)}/dia</div>
        </div>
      </div>

      <div className="mt-5 flex items-center gap-4">
        <div className="shrink-0 pr-1">
          <DrinkTube
            layers={items.map(({ card, s }) => ({ color: card.color, value: Math.max(0, s.remaining) }))}
            capacity={budget}
            idealValue={budget - ideal}
            label={`Saldo total ${money(remaining)} de ${money(budget)}`}
            className="h-60 w-auto"
          />
        </div>

        <div className="min-w-0 flex-1">
          <div className="space-y-2">
            {/* topo do tubo primeiro, como no copo */}
            {[...items].reverse().map(({ card, s }) => (
              <FlashRow key={card.id} card={card} s={s} onClick={() => onCardClick(card)} />
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

function FlashRow({ card, s, onClick }: { card: Card; s: CardStats; onClick: () => void }) {
  return (
    <button onClick={onClick} className="-mx-2 flex w-[calc(100%+1rem)] items-center gap-2.5 rounded-2xl px-2 py-2 text-left active:bg-surface-2">
      <span className="h-10 w-2 shrink-0 rounded-full" style={{ background: card.color }} />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5">
          <span className="truncate text-xs font-semibold text-muted">{card.name}</span>
          {s.flex !== 0 && (
            <span className="tabular shrink-0 rounded-full bg-brand/10 px-1.5 text-[10px] leading-4 font-bold text-brand" title="Saldo flexível neste ciclo">
              {s.flex > 0 ? '+' : '−'}
              {money(Math.abs(s.flex)).replace(',00', '')} flex
            </span>
          )}
        </span>
        <span className="tabular block text-xl font-extrabold">{money(s.remaining)}</span>
      </span>
      <ChevronRight size={16} className="shrink-0 text-muted" />
    </button>
  )
}
