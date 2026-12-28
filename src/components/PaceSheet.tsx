import { useMemo, useRef, useState } from 'react'
import { ChevronDown, Ellipsis, Pencil, Plus, RotateCcw, SlidersHorizontal } from 'lucide-react'
import { useStore } from '../store'
import { cardStats } from '../lib/cycle'
import { money } from '../lib/format'
import { Sheet } from './Sheet'
import { DrinkTube } from './DrinkTube'

const W = 340
const HH = 190
const PAD = { l: 8, r: 8, t: 14, b: 26 }

/** Detalhe do flash: gráfico de ritmo (saldo real × ideal) + ações */
export function PaceSheet({
  cardId,
  onClose,
  onAddCredit,
  onEditCard,
  onAdjust,
  onReset,
}: {
  cardId: string
  onClose: () => void
  onAddCredit: () => void
  onEditCard: () => void
  onAdjust: () => void
  onReset: () => void
}) {
  const [more, setMore] = useState(false)
  const card = useStore((st) => st.cards.find((c) => c.id === cardId))
  const txs = useStore((st) => st.txs)
  const s = useMemo(() => (card ? cardStats(card, txs) : null), [card, txs])
  const [hover, setHover] = useState<number | null>(null)
  const svgRef = useRef<SVGSVGElement>(null)
  if (!card || !s) return null

  const maxY = Math.max(s.budget, ...s.series)
  const x = (d: number) => PAD.l + (d / s.totalDays) * (W - PAD.l - PAD.r)
  const y = (v: number) => PAD.t + (1 - Math.max(0, v) / maxY) * (HH - PAD.t - PAD.b)
  const idealAt = (d: number) => s.budget * (1 - d / s.totalDays)

  const line = s.series.map((v, d) => `${x(d)},${y(v)}`).join(' ')
  const area = `M${x(0)},${y(0)} L${line.replaceAll(' ', ' L')} L${x(s.series.length - 1)},${y(0)} Z`
  const last = s.series.length - 1

  const dateOf = (d: number) => {
    const dt = new Date(s.start)
    dt.setDate(dt.getDate() + d)
    return dt
  }
  const fmtDay = (d: Date) => d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })

  const onMove = (e: React.PointerEvent) => {
    const r = svgRef.current!.getBoundingClientRect()
    const vx = ((e.clientX - r.left) / r.width) * W
    const d = Math.round(((vx - PAD.l) / (W - PAD.l - PAD.r)) * s.totalDays)
    setHover(Math.max(0, Math.min(last, d)))
  }

  const h = hover ?? null

  return (
    <Sheet title={card.name} onClose={onClose}>
      <div className="flex items-center gap-4">
        <div className="shrink-0">
          <DrinkTube
            layers={[{ color: card.color, value: Math.max(0, s.remaining) }]}
            capacity={s.budget}
            idealValue={s.budget - s.idealSoFar}
            label={`${card.name}: ${money(s.remaining)} de ${money(s.budget)}`}
            className="h-48 w-auto"
          />
        </div>
        <dl className="tabular grid flex-1 gap-2 text-sm">
          <Row k="Saldo" v={money(s.remaining)} strong />
          <Row k="Saldo normal" v={money(s.normalAmount)} />
          {s.carry > 0 && <Row k="Sobra do ciclo anterior" v={`+${money(s.carry)}`} />}
          {s.flex !== 0 && <Row k="Saldo flexível" v={`${s.flex > 0 ? '+' : '−'}${money(Math.abs(s.flex))}`} flex />}
          {(s.flex !== 0 || s.carry > 0) && <Row k="Orçamento do ciclo" v={money(s.budget)} />}
          <Row k="Gasto até agora" v={money(s.spent)} />
          <Row k="Saldo ideal hoje" v={money(s.budget - s.idealSoFar)} />
          <Row k="Média ideal" v={`${money(s.dailyIdeal)}/dia`} />
          <Row k={`Pra fechar (${s.daysLeft}d)`} v={`${money(Math.max(0, s.newDaily))}/dia`} bad={!s.onTrack} />
        </dl>
      </div>

      <h3 className="mt-5 mb-1 text-sm font-bold">Ritmo do ciclo</h3>
      <p className="mb-2 text-xs text-muted">
        Linha sólida = saldo real. Tracejada = ritmo ideal até zerar no dia {fmtDay(s.end)}.
      </p>

      <div className="relative">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${HH}`}
          className="w-full touch-none select-none"
          onPointerMove={onMove}
          onPointerDown={onMove}
          onPointerLeave={() => setHover(null)}
          role="img"
          aria-label={`Saldo de ${card.name} ao longo do ciclo`}
        >
          {/* grade recessiva */}
          {[0, 0.5, 1].map((f) => (
            <g key={f}>
              <line x1={PAD.l} x2={W - PAD.r} y1={y(maxY * f)} y2={y(maxY * f)} stroke="var(--line)" strokeWidth="1" />
              {f > 0 && (
                <text x={W - PAD.r} y={y(maxY * f) - 4} fontSize="10" fill="var(--muted)" textAnchor="end" className="tabular">
                  {money(Math.round(maxY * f / 100) * 100).replace(',00', '')}
                </text>
              )}
            </g>
          ))}
          {/* área + linha real */}
          <path d={area} fill={card.color} fillOpacity=".14" />
          {/* ideal */}
          <line x1={x(0)} y1={y(s.budget)} x2={x(s.totalDays)} y2={y(0)} stroke="var(--muted)" strokeWidth="2" strokeDasharray="5 5" />
          <polyline points={line} fill="none" stroke={card.color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
          {/* hoje */}
          <circle cx={x(last)} cy={y(s.series[last])} r="5" fill={card.color} stroke="var(--surface)" strokeWidth="2" />
          {/* crosshair */}
          {h != null && (
            <g>
              <line x1={x(h)} x2={x(h)} y1={PAD.t} y2={HH - PAD.b} stroke="var(--fg)" strokeOpacity=".35" strokeWidth="1" />
              <circle cx={x(h)} cy={y(s.series[h])} r="4.5" fill={card.color} stroke="var(--surface)" strokeWidth="2" />
              <circle cx={x(h)} cy={y(idealAt(h))} r="3.5" fill="var(--muted)" stroke="var(--surface)" strokeWidth="2" />
            </g>
          )}
          {/* eixos x */}
          {x(last) - x(0) > 70 && <text x={PAD.l} y={HH - 6} fontSize="11" fill="var(--muted)">{fmtDay(s.start)}</text>}
          <text x={x(last)} y={HH - 6} fontSize="11" fill="var(--fg)" fontWeight="700" textAnchor="middle">hoje</text>
          {x(s.totalDays) - x(last) > 70 && (
            <text x={W - PAD.r} y={HH - 6} fontSize="11" fill="var(--muted)" textAnchor="end">{fmtDay(s.end)}</text>
          )}
          {/* rótulo direto do ideal */}
          <text x={x(s.totalDays * 0.82)} y={y(idealAt(s.totalDays * 0.82)) - 8} fontSize="11" fill="var(--muted)" textAnchor="middle">ideal</text>
        </svg>

        {h != null && (
          <div
            className="pointer-events-none absolute top-0 z-10 rounded-xl bg-fg px-2.5 py-1.5 text-xs text-bg shadow-lg"
            style={{
              left: `${(x(h) / W) * 100}%`,
              transform: `translateX(${x(h) / W > 0.6 ? 'calc(-100% - 8px)' : '8px'})`,
            }}
          >
            <div className="font-bold">{h === 0 ? 'Início' : fmtDay(dateOf(h - 1))}</div>
            <div className="tabular">Saldo {money(s.series[h])}</div>
            <div className="tabular opacity-70">Ideal {money(idealAt(h))}</div>
          </div>
        )}
      </div>

      {s.reset && (
        <p className="mt-3 flex items-center gap-1.5 text-xs text-muted">
          <RotateCcw size={13} /> Ciclo reiniciado em {fmtDay(s.start)} (recarga antecipada)
        </p>
      )}

      <div className="mt-5 mb-2 grid grid-cols-2 gap-2">
        <button onClick={onAddCredit} className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-ok-soft font-bold text-ok">
          <Plus size={18} /> Crédito / bônus
        </button>
        <button
          onClick={() => setMore((m) => !m)}
          aria-expanded={more}
          className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-surface-2 font-bold"
        >
          <Ellipsis size={18} /> Opções
          <ChevronDown size={16} className={`transition ${more ? 'rotate-180' : ''}`} />
        </button>
      </div>
      {more && (
        <div className="anim-fade mb-2 divide-y divide-line overflow-hidden rounded-2xl bg-surface-2">
          <Opt icon={<SlidersHorizontal size={18} />} title="Ajustar saldo do mês" sub="Mexer no saldo / transferir entre flashes" onClick={onAdjust} />
          <Opt icon={<RotateCcw size={18} />} title="Reiniciar ciclo" sub="Recebi antes do dia combinado" onClick={onReset} />
          <Opt icon={<Pencil size={17} />} title="Editar flash" sub="Nome, cor, valor, dia da recarga" onClick={onEditCard} />
        </div>
      )}
    </Sheet>
  )
}

function Opt({ icon, title, sub, onClick }: { icon: React.ReactNode; title: string; sub: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="flex w-full items-center gap-3 px-3 py-3 text-left active:bg-line">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-surface text-brand">{icon}</span>
      <span className="min-w-0">
        <span className="block font-bold">{title}</span>
        <span className="block text-xs text-muted">{sub}</span>
      </span>
    </button>
  )
}

function Row({ k, v, strong, bad, flex }: { k: string; v: string; strong?: boolean; bad?: boolean; flex?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-2">
      <dt className="text-muted">{k}</dt>
      <dd className={`${strong ? 'text-lg font-extrabold' : 'font-semibold'} ${bad ? 'text-bad' : ''} ${flex ? 'text-brand' : ''}`}>{v}</dd>
    </div>
  )
}
