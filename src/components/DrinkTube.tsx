import { useEffect, useId, useRef, useState } from 'react'
import { readableOn } from '../lib/format'

/**
 * Tubo/bateria com líquido em camadas ("drink multicor").
 * - cada camada = saldo restante de um flash (de baixo p/ cima, na ordem recebida)
 * - degradê suave na fronteira entre camadas
 * - linha tracejada = onde o nível total DEVERIA estar hoje
 * - hachura vermelha = quanto está abaixo do ideal (gastou a mais)
 */
export type Layer = { color: string; value: number }

const TOP = 18
const H = 198
const BOTTOM = TOP + H
const WAVE = 'M0 0 Q22 -6 44 0 T88 0 T132 0 T176 0 T220 0 T264 0 V260 H0 Z'
const BLEND = 16 // altura (unidades SVG) da mistura entre cores
const BUBBLES = [
  { x: 34, r: 2.5, d: 0, t: 4.2 },
  { x: 52, r: 1.8, d: 1.6, t: 3.4 },
  { x: 70, r: 3, d: 0.8, t: 5 },
  { x: 86, r: 2, d: 2.6, t: 3.8 },
  { x: 60, r: 1.5, d: 3.4, t: 3 },
]

const clamp01 = (n: number) => Math.max(0, Math.min(1, Number.isFinite(n) ? n : 0))

/** anima um array de frações (tween com easing); começa "cheio" e escoa */
function useTween(target: number[]) {
  const total = target.reduce((a, b) => a + b, 0)
  const [shown, setShown] = useState(() => target.map((v) => (total > 0 ? v / total : 0)))
  const cur = useRef(shown)
  const key = target.map((v) => v.toFixed(4)).join('|')

  useEffect(() => {
    const from = cur.current.length === target.length ? cur.current : target.map(() => 0)
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce) {
      cur.current = target
      setShown(target)
      return
    }
    const t0 = performance.now()
    const dur = 1300
    let raf = 0
    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / dur)
      const e = 1 - Math.pow(1 - p, 3)
      const next = target.map((v, i) => from[i] + (v - from[i]) * e)
      cur.current = next
      setShown(next)
      if (p < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  return shown
}

export function DrinkTube({
  layers,
  capacity,
  idealValue,
  label,
  className = 'h-56 w-auto',
}: {
  layers: Layer[]
  capacity: number
  /** saldo total que deveria sobrar hoje */
  idealValue: number
  label: string
  className?: string
}) {
  const id = useId()
  const fr = layers.map((l) => clamp01(l.value / capacity))
  const shown = useTween(fr)
  const L = clamp01(shown.reduce((a, b) => a + b, 0))
  const levelAbs = TOP + H * (1 - L)

  // degradê em coordenadas locais do líquido (y=0 = superfície, cresce p/ baixo)
  const stops: { o: number; c: string }[] = []
  const vis = layers.map((l, i) => ({ ...l, f: shown[i] })).filter((l) => l.f > 0.002)
  if (vis.length) {
    // de cima (última camada) p/ baixo (primeira)
    let cum = L
    stops.push({ o: 0, c: vis[vis.length - 1].color })
    for (let i = vis.length - 1; i > 0; i--) {
      cum -= vis[i].f
      const b = H * (L - cum) // fronteira entre camada i (acima) e i-1 (abaixo)
      const blend = Math.min(BLEND, (H * vis[i].f) / 2, (H * vis[i - 1].f) / 2)
      stops.push({ o: (b - blend) / 260, c: vis[i].color })
      stops.push({ o: (b + blend) / 260, c: vis[i - 1].color })
    }
    stops.push({ o: 1, c: vis[0].color })
  }

  const realL = clamp01(fr.reduce((a, b) => a + b, 0))
  const idealL = clamp01(idealValue / capacity)
  const idealY = TOP + H * (1 - idealL)
  const deficit = realL < idealL
  const pct = Math.round(realL * 100)
  const bottomColor = vis[0]?.color ?? '#888888'
  const rise = H * L

  return (
    <svg viewBox="0 0 120 230" className={`overflow-visible ${className}`} role="img" aria-label={label}>
      <defs>
        <clipPath id={`${id}c`}>
          <rect x="16" y={TOP} width="88" height={H} rx="23" />
        </clipPath>
        <linearGradient id={`${id}g`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="260">
          {stops.map((s, i) => (
            <stop key={i} offset={clamp01(s.o)} stopColor={s.c} />
          ))}
        </linearGradient>
        <pattern id={`${id}h`} width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="8" height="8" fill="var(--bad)" fillOpacity=".14" />
          <line x1="0" y1="0" x2="0" y2="8" stroke="var(--bad)" strokeWidth="3" strokeOpacity=".55" />
        </pattern>
      </defs>

      {/* polo da bateria + corpo */}
      <rect x="44" y="0" width="32" height="14" rx="5" fill="var(--line)" />
      <rect x="8" y="10" width="104" height="214" rx="30" fill="var(--surface-2)" stroke="var(--line)" strokeWidth="2" />

      <g clipPath={`url(#${id}c)`}>
        {vis.length > 0 && (
          <g transform={`translate(0 ${levelAbs})`}>
            <g transform="translate(-28 0)">
              <path d={WAVE} fill={`url(#${id}g)`} fillOpacity=".45" className="wave-back" />
            </g>
            <g transform="translate(16 2)">
              <path d={WAVE} fill={`url(#${id}g)`} className="wave-front" />
            </g>
            {/* bolhas subindo */}
            {rise > 30 &&
              BUBBLES.map((b, i) => (
                <circle
                  key={i}
                  cx={b.x}
                  cy={rise}
                  r={b.r}
                  fill="#fff"
                  className="bubble"
                  style={{ ['--rise' as string]: `${-rise + 8}px`, animationDelay: `${b.d}s`, animationDuration: `${b.t}s` }}
                />
              ))}
          </g>
        )}
        {deficit && (
          <rect x="16" y={idealY} width="88" height={Math.max(0, TOP + H * (1 - realL) - idealY)} fill={`url(#${id}h)`} />
        )}
      </g>

      {/* brilho do vidro */}
      <rect x="22" y="30" width="7" height="150" rx="3.5" fill="#fff" fillOpacity=".22" />

      {/* linha do ideal */}
      <line x1="12" x2="108" y1={idealY} y2={idealY} stroke="var(--fg)" strokeWidth="2.5" strokeDasharray="6 4" strokeLinecap="round" />
      <path d={`M120 ${idealY - 6} L112 ${idealY} L120 ${idealY + 6} Z`} fill="var(--fg)" />

      {/* % restante no fundo */}
      <text x="60" y={BOTTOM - 14} textAnchor="middle" fontSize="22" fontWeight="800" className="tabular"
        fill={realL > 0.14 ? readableOn(bottomColor) : 'var(--fg)'}>
        {pct}%
      </text>
    </svg>
  )
}
