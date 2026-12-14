import { useEffect, useMemo, useRef, useState } from 'react'
import { Delete, Gift, LocateFixed, MapPin, Plus, Trash2 } from 'lucide-react'
import { useStore } from '../store'
import type { Coords, Place, Tx } from '../lib/types'
import { money, norm, readableOn, sameDay } from '../lib/format'
import { getPosition, nearestPlace } from '../lib/geo'
import { CardIcon } from '../lib/icons'
import { Sheet } from './Sheet'

type Props = {
  editTx?: Tx
  presetPlace?: string
  presetCardId?: string
  /** 'credit' = lançar crédito/bônus (entrada) em vez de gasto */
  kind?: 'credit'
  onClose: () => void
  onSaved: (tx: Tx, mode: 'add' | 'edit' | 'delete') => void
}

type Geo =
  | { status: 'off' | 'locating' | 'none' }
  | { status: 'found'; coords: Coords; near: Place | null }

const toInputDate = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export function AddSheet({ editTx, presetPlace, presetCardId, kind, onClose, onSaved }: Props) {
  const { cards, places, txs, simPlaceId, addTx, updateTx, removeTx } = useStore()
  const isCredit = kind === 'credit' || editTx?.kind === 'credit'

  const initialCard = () => {
    if (editTx) return editTx.cardId
    if (presetCardId && cards.some((c) => c.id === presetCardId)) return presetCardId
    const pp = presetPlace && places.find((p) => norm(p.name) === norm(presetPlace))
    if (pp && pp.lastCardId && cards.some((c) => c.id === pp.lastCardId)) return pp.lastCardId
    const last = txs[0]?.cardId
    return cards.some((c) => c.id === last) ? last! : cards[0]?.id
  }

  const [cents, setCents] = useState(editTx?.amount ?? 0)
  const [cardId, setCardId] = useState<string | undefined>(initialCard)
  const [place, setPlace] = useState(editTx?.placeName ?? presetPlace ?? (isCredit ? 'Bônus' : ''))
  const [date, setDate] = useState(() => toInputDate(editTx ? new Date(editTx.at) : new Date()))
  const [geo, setGeo] = useState<Geo>({ status: 'off' })
  const [confirmDel, setConfirmDel] = useState(false)
  const touched = useRef({ place: !!(editTx || presetPlace), card: !!(editTx || presetCardId) })

  const byUse = useMemo(() => [...places].sort((a, b) => b.uses - a.uses), [places])

  const pickPlace = (name: string, auto = false) => {
    setPlace(name)
    if (!auto) touched.current.place = true
    const p = places.find((x) => norm(x.name) === norm(name))
    if (!touched.current.card && p?.lastCardId && cards.some((c) => c.id === p.lastCardId)) {
      setCardId(p.lastCardId)
    }
  }

  // geolocalização: ao abrir um lançamento novo, tenta descobrir onde estou
  useEffect(() => {
    if (editTx || isCredit) return
    let alive = true
    const sim = places.find((p) => p.id === simPlaceId)
    setGeo({ status: 'locating' })
    getPosition(sim?.lat != null && sim.lng != null ? { lat: sim.lat, lng: sim.lng } : null).then((coords) => {
      if (!alive) return
      if (!coords) return setGeo({ status: 'none' })
      const near = nearestPlace(places, coords)?.place ?? null
      setGeo({ status: 'found', coords, near })
      if (near && !touched.current.place) pickPlace(near.name, true)
    })
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // sugestões de lugar
  const q = norm(place)
  const exact = places.find((p) => norm(p.name) === q)
  const suggestions = useMemo(() => {
    const nearId = geo.status === 'found' ? geo.near?.id : undefined
    let list: Place[]
    if (!q || exact) {
      list = byUse.slice(0, 8)
    } else {
      list = byUse.filter((p) => norm(p.name).includes(q)).slice(0, 8)
    }
    if (nearId) {
      const n = places.find((p) => p.id === nearId)
      if (n) list = [n, ...list.filter((p) => p.id !== nearId)]
    }
    return list
  }, [q, exact, byUse, places, geo])

  // teclado numérico estilo app de banco (digita centavos)
  const press = (k: string) => {
    navigator.vibrate?.(8)
    setCents((c) => {
      if (k === 'back') return Math.floor(c / 10)
      if (k === '00') return Math.min(c * 100, 9_999_999)
      return Math.min(c * 10 + Number(k), 9_999_999)
    })
  }

  const canSave = cents > 0 && !!cardId

  const save = () => {
    if (!canSave) return
    const chosen = new Date(`${date}T12:00:00`)
    const now = new Date()
    let at: string
    if (editTx && sameDay(new Date(editTx.at), chosen)) at = editTx.at
    else if (sameDay(chosen, now)) at = now.toISOString()
    else at = chosen.toISOString()

    const input = {
      ...(isCredit ? { kind: 'credit' as const } : {}),
      cardId: cardId!,
      amount: cents,
      placeName: place,
      at,
      coords: !isCredit && geo.status === 'found' ? geo.coords : null,
    }
    if (editTx) {
      updateTx(editTx.id, input)
      onSaved({ ...editTx, ...input }, 'edit')
    } else {
      onSaved(addTx(input), 'add')
    }
  }

  // atalhos de teclado físico (Mac)
  const saveRef = useRef(save)
  saveRef.current = save
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') {
        if (e.key === 'Enter') saveRef.current()
        return
      }
      if (/^\d$/.test(e.key)) press(e.key)
      else if (e.key === 'Backspace') press('back')
      else if (e.key === 'Enter') saveRef.current()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const today = toInputDate(new Date())
  const yesterday = toInputDate(new Date(Date.now() - 86_400_000))
  const card = cards.find((c) => c.id === cardId)

  return (
    <Sheet
      title={isCredit ? (editTx ? 'Editar crédito' : 'Adicionar crédito') : editTx ? 'Editar gasto' : 'Novo gasto'}
      onClose={onClose}
      footer={
        <div className="flex gap-2">
          {editTx && (
            <button
              onClick={() => {
                if (!confirmDel) return setConfirmDel(true)
                const t = removeTx(editTx.id)
                if (t) onSaved(t, 'delete')
              }}
              className={`flex h-14 items-center justify-center gap-2 rounded-2xl px-4 font-bold ${
                confirmDel ? 'bg-bad text-white' : 'bg-bad-soft text-bad'
              }`}
            >
              <Trash2 size={18} /> {confirmDel ? 'Confirmar' : ''}
            </button>
          )}
          <button
            disabled={!canSave}
            onClick={save}
            className="h-14 flex-1 rounded-2xl bg-brand text-lg font-bold text-brand-fg shadow-lg shadow-brand/25 transition disabled:opacity-40 disabled:shadow-none"
          >
            {cents > 0 ? `${isCredit ? 'Adicionar +' : 'Salvar '}${money(cents)}` : 'Digite o valor'}
          </button>
        </div>
      }
    >
      {/* valor */}
      <div className="py-2 text-center">
        <div
          className={`tabular text-5xl font-extrabold tracking-tight ${cents ? (isCredit ? 'text-ok' : '') : 'text-muted/60'}`}
          style={cents && card && !isCredit ? { color: `color-mix(in oklab, ${card.color} 55%, var(--fg))` } : undefined}
        >
          {isCredit && '+'}
          {money(cents)}
        </div>
      </div>

      {/* cartão */}
      <div className="grid grid-cols-2 gap-2">
        {cards.map((c) => {
          const sel = c.id === cardId
          return (
            <button
              key={c.id}
              onClick={() => {
                touched.current.card = true
                setCardId(c.id)
              }}
              className={`flex h-12 items-center gap-2 rounded-2xl px-3 font-bold transition ${
                sel ? 'shadow-md' : 'bg-surface-2 text-muted'
              }`}
              style={sel ? { background: c.color, color: readableOn(c.color) } : undefined}
            >
              <CardIcon name={c.icon} size={18} strokeWidth={2.4} />
              <span className="truncate">{c.name}</span>
            </button>
          )
        })}
      </div>

      {/* descrição do crédito */}
      {isCredit && (
        <div className="mt-3 flex items-center gap-2 rounded-2xl bg-surface-2 px-3">
          <Gift size={18} className="shrink-0 text-muted" />
          <input
            value={place}
            onChange={(e) => setPlace(e.target.value)}
            placeholder="Descrição (ex.: Bônus)"
            className="h-12 min-w-0 flex-1 bg-transparent font-semibold outline-none placeholder:font-normal placeholder:text-muted"
            enterKeyHint="done"
          />
        </div>
      )}

      {/* lugar */}
      {!isCredit && <div className="mt-3">
        <div className="flex items-center gap-2 rounded-2xl bg-surface-2 px-3">
          <MapPin size={18} className="shrink-0 text-muted" />
          <input
            value={place}
            onChange={(e) => {
              touched.current.place = true
              setPlace(e.target.value)
            }}
            placeholder="Onde? (opcional)"
            className="h-12 min-w-0 flex-1 bg-transparent font-semibold outline-none placeholder:font-normal placeholder:text-muted"
            enterKeyHint="done"
            autoComplete="off"
          />
          <GeoBadge geo={geo} />
        </div>
        <div className="no-scrollbar -mx-5 mt-2 flex gap-2 overflow-x-auto px-5">
          {suggestions.map((p) => {
            const sel = exact?.id === p.id
            const isNear = geo.status === 'found' && geo.near?.id === p.id
            return (
              <button
                key={p.id}
                onClick={() => pickPlace(p.name)}
                className={`flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-sm font-semibold ring-1 transition ${
                  sel ? 'bg-fg text-bg ring-fg' : 'bg-surface ring-line'
                }`}
              >
                {isNear && <LocateFixed size={14} className={sel ? '' : 'text-brand'} />}
                {p.name}
              </button>
            )
          })}
          {q && !exact && (
            <span className="flex shrink-0 items-center gap-1 rounded-full bg-brand/10 px-3 py-1.5 text-sm font-semibold text-brand">
              <Plus size={14} /> novo lugar
            </span>
          )}
        </div>
      </div>}

      {/* data */}
      <div className="mt-3 flex items-center gap-2">
        {[
          ['Hoje', today],
          ['Ontem', yesterday],
        ].map(([label, v]) => (
          <button
            key={label}
            onClick={() => setDate(v)}
            className={`rounded-full px-3 py-1.5 text-sm font-semibold ${
              date === v ? 'bg-fg text-bg' : 'bg-surface-2 text-muted'
            }`}
          >
            {label}
          </button>
        ))}
        <input
          type="date"
          value={date}
          max={today}
          onChange={(e) => e.target.value && setDate(e.target.value)}
          className={`ml-auto rounded-full px-3 py-1.5 text-sm font-semibold outline-none ${
            date !== today && date !== yesterday ? 'bg-fg text-bg' : 'bg-surface-2 text-muted'
          }`}
        />
      </div>

      {/* keypad */}
      <div className="mt-3 grid grid-cols-3 gap-2 select-none">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9', '00', '0', 'back'].map((k) => (
          <button
            key={k}
            onClick={() => press(k)}
            className="tabular grid h-13 place-items-center rounded-2xl bg-surface-2 text-2xl font-bold active:scale-95 active:bg-line"
            aria-label={k === 'back' ? 'Apagar' : k}
          >
            {k === 'back' ? <Delete size={24} /> : k}
          </button>
        ))}
      </div>
    </Sheet>
  )
}

function GeoBadge({ geo }: { geo: Geo }) {
  if (geo.status === 'locating')
    return <LocateFixed size={18} className="shrink-0 animate-pulse text-muted" aria-label="Localizando" />
  if (geo.status === 'found')
    return <LocateFixed size={18} className="shrink-0 text-brand" aria-label="Localização ok" />
  return null
}
