import { useMemo, useState, type ReactNode } from 'react'
import { Check, Search, Trash2 } from 'lucide-react'
import { useStore } from '../store'
import type { Card } from '../lib/types'
import { money, norm, parseMoney, readableOn } from '../lib/format'
import { CardIcon, ICONS, ICON_NAMES, SWATCHES } from '../lib/icons'
import { Sheet } from './Sheet'

export function CardEditor({ card, onClose }: { card?: Card; onClose: () => void }) {
  const { addCard, updateCard, removeCard } = useStore()
  const [name, setName] = useState(card?.name ?? '')
  const [color, setColor] = useState(card?.color ?? SWATCHES[0])
  const [icon, setIcon] = useState(card?.icon ?? 'Zap')
  const [amount, setAmount] = useState(card ? (card.amount / 100).toFixed(2).replace('.', ',') : '')
  const [day, setDay] = useState(String(card?.rechargeDay ?? 1))
  const [iconQ, setIconQ] = useState('')
  const [confirmDel, setConfirmDel] = useState(false)

  const icons = useMemo(() => {
    const q = norm(iconQ)
    return q ? ICON_NAMES.filter((n) => norm(ICONS[n].label).includes(q) || norm(n).includes(q)) : ICON_NAMES
  }, [iconQ])

  const cents = parseMoney(amount)
  const dayN = Math.min(31, Math.max(1, Number(day) || 1))
  const valid = name.trim() && cents > 0

  const save = () => {
    if (!valid) return
    const data = { name: name.trim(), color, icon, amount: cents, rechargeDay: dayN }
    if (card) updateCard(card.id, data)
    else addCard(data)
    onClose()
  }

  return (
    <Sheet
      title={card ? 'Editar cartão' : 'Novo cartão'}
      onClose={onClose}
      footer={
        <div className="flex gap-2">
          {card && (
            <button
              onClick={() => {
                if (!confirmDel) return setConfirmDel(true)
                removeCard(card.id)
                onClose()
              }}
              className={`flex h-14 items-center gap-2 rounded-2xl px-4 font-bold ${
                confirmDel ? 'bg-bad text-white' : 'bg-bad-soft text-bad'
              }`}
            >
              <Trash2 size={18} /> {confirmDel ? 'Apagar cartão e gastos' : ''}
            </button>
          )}
          {!confirmDel && (
            <button
              disabled={!valid}
              onClick={save}
              className="h-14 flex-1 rounded-2xl bg-brand text-lg font-bold text-brand-fg disabled:opacity-40"
            >
              Salvar
            </button>
          )}
        </div>
      }
    >
      {/* preview */}
      <div
        className="flex items-center gap-3 rounded-3xl p-4 ring-1 ring-line"
        style={{ background: `color-mix(in oklab, ${color} 12%, var(--surface))` }}
      >
        <span
          className="grid size-12 place-items-center rounded-2xl"
          style={{ background: color, color: readableOn(color) }}
        >
          <CardIcon name={icon} size={24} strokeWidth={2.2} />
        </span>
        <div>
          <div className="font-bold">{name || 'Apelido'}</div>
          <div className="text-xs text-muted">
            {cents ? money(cents) : 'R$ 0,00'} todo dia {dayN}
          </div>
        </div>
      </div>

      <Field label="Apelido">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Ex.: Meu Flash, Flash Casa…"
          className="input"
          maxLength={24}
        />
      </Field>

      <div className="grid grid-cols-[1fr_auto] gap-3">
        <Field label="Valor por ciclo (R$)">
          <input
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            inputMode="decimal"
            placeholder="1.200,00"
            className="input tabular"
          />
        </Field>
        <Field label="Dia da recarga">
          <input
            value={day}
            onChange={(e) => setDay(e.target.value.replace(/\D/g, '').slice(0, 2))}
            inputMode="numeric"
            className="input tabular w-24 text-center"
          />
        </Field>
      </div>

      <Field label="Cor">
        <div className="flex flex-wrap gap-2">
          {SWATCHES.map((c) => (
            <button
              key={c}
              onClick={() => setColor(c)}
              className="grid size-9 place-items-center rounded-full ring-offset-2 ring-offset-surface"
              style={{ background: c, boxShadow: color === c ? `0 0 0 3px var(--surface), 0 0 0 5px ${c}` : undefined }}
              aria-label={c}
            >
              {color === c && <Check size={16} color={readableOn(c)} strokeWidth={3} />}
            </button>
          ))}
          <label
            className="relative grid size-9 cursor-pointer place-items-center overflow-hidden rounded-full ring-1 ring-line"
            style={{ background: 'conic-gradient(red, yellow, lime, cyan, blue, magenta, red)' }}
            title="Cor personalizada"
          >
            <input
              type="color"
              value={color}
              onChange={(e) => setColor(e.target.value.toUpperCase())}
              className="absolute inset-0 opacity-0"
            />
          </label>
        </div>
      </Field>

      <Field label="Ícone">
        <div className="mb-2 flex items-center gap-2 rounded-2xl bg-surface-2 px-3">
          <Search size={16} className="text-muted" />
          <input
            value={iconQ}
            onChange={(e) => setIconQ(e.target.value)}
            placeholder="Buscar ícone (pizza, mercado, café…)"
            className="h-10 flex-1 bg-transparent text-sm outline-none"
          />
        </div>
        <div className="grid grid-cols-7 gap-1.5">
          {icons.map((n) => (
            <button
              key={n}
              onClick={() => setIcon(n)}
              className="grid aspect-square place-items-center rounded-xl transition"
              style={icon === n ? { background: color, color: readableOn(color) } : undefined}
              aria-label={ICONS[n].label}
            >
              <CardIcon name={n} size={20} className={icon === n ? '' : 'text-muted'} />
            </button>
          ))}
        </div>
      </Field>
    </Sheet>
  )
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="mt-4">
      <span className="mb-1.5 block text-xs font-semibold tracking-wide text-muted uppercase">{label}</span>
      {children}
    </div>
  )
}
