import type { Card, Place, Tx } from './types'
import { uid } from './format'
import { cycleFor } from './cycle'

/** RNG determinístico p/ dados fake reproduzíveis */
function mulberry32(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// base: região da Vila Madalena (SP) — só p/ teste
const BASE = { lat: -23.5558, lng: -46.6913 }
const at = (dLat: number, dLng: number) => ({ lat: BASE.lat + dLat, lng: BASE.lng + dLng })

type Rule = {
  place: string
  coords?: { lat: number; lng: number }
  prob: number
  min: number
  max: number
  weekdaysOnly?: boolean
  weekendOnly?: boolean
  hour: [number, number]
}

export type FakeProfile = 'normal' | 'gastao'

export function makeFakeData(profile: FakeProfile = 'normal'): { cards: Card[]; places: Place[]; txs: Tx[] } {
  const rnd = mulberry32(42)
  // gastão: mesmos hábitos, mas compra mais vezes e mais caro
  const freq = profile === 'gastao' ? 1.35 : 1
  const price = profile === 'gastao' ? 1.4 : 1
  // 2 flashes, cada um é um saldo único (usado em qualquer lugar)
  const flashA: Card = {
    id: uid(),
    name: 'Meu Flash',
    color: '#6D3BFF',
    icon: 'Zap',
    amount: 100_000,
    rechargeDay: 1,
  }
  const flashB: Card = {
    id: uid(),
    name: 'Flash Casa',
    color: '#06AED4',
    icon: 'House',
    amount: 100_000,
    rechargeDay: 5,
  }
  const cards = [flashA, flashB]

  // pref = flash que costuma ser usado no lugar (75% das vezes)
  const rules: (Rule & { pref: 0 | 1 })[] = [
    { place: 'Mercado da Vila', coords: at(0.0011, 0.0009), prob: 0.08, min: 6000, max: 18000, hour: [10, 20], pref: 1 },
    { place: 'Hortifruti Bom Preço', coords: at(-0.0021, 0.0016), prob: 0.15, min: 1500, max: 5500, hour: [9, 19], pref: 1 },
    { place: 'Padaria Estrela', coords: at(0.0004, -0.0012), prob: 0.4, min: 600, max: 2400, hour: [7, 10], pref: 0 },
    { place: 'Açougue Central', coords: at(-0.0032, -0.0008), prob: 0.06, min: 3500, max: 9000, hour: [9, 18], pref: 1 },
    { place: 'Feira de Domingo', prob: 0.6, min: 2500, max: 6000, weekendOnly: true, hour: [8, 12], pref: 1 },
    { place: 'Restaurante Sabor Caseiro', coords: at(0.0042, 0.0031), prob: 0.75, min: 2800, max: 4500, weekdaysOnly: true, hour: [12, 14], pref: 0 },
    { place: 'Café Grão Fino', coords: at(0.0038, 0.0025), prob: 0.35, min: 800, max: 1800, hour: [8, 16], pref: 0 },
    { place: 'Lanchonete do Zé', coords: at(0.0045, 0.0039), prob: 0.15, min: 1500, max: 3000, hour: [16, 19], pref: 0 },
    { place: 'Pizzaria Bella Massa', coords: at(-0.0015, 0.0042), prob: 0.25, min: 6000, max: 9500, weekendOnly: true, hour: [19, 22], pref: 1 },
    { place: 'Sushi Kaizen', coords: at(0.0061, -0.0022), prob: 0.03, min: 7000, max: 11000, hour: [19, 22], pref: 0 },
  ]

  const placeMap = new Map<string, Place>()
  const txs: Tx[] = []
  const now = new Date()

  for (let back = 45; back >= 0; back--) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - back)
    const dow = day.getDay()
    const weekend = dow === 0 || dow === 6
    for (const r of rules) {
      const card = cards[rnd() < 0.75 ? r.pref : 1 - r.pref]
      if (r.weekdaysOnly && weekend) continue
      if (r.weekendOnly && !weekend) continue
      if (rnd() > Math.min(0.95, r.prob * freq)) continue
      const h = r.hour[0] + rnd() * (r.hour[1] - r.hour[0])
      const when = new Date(day)
      when.setHours(Math.floor(h), Math.floor(rnd() * 60))
      if (when > now) continue
      const amount = Math.round(((r.min + rnd() * (r.max - r.min)) * price) / 10) * 10
      let p = placeMap.get(r.place)
      if (!p) {
        p = { id: uid(), name: r.place, uses: 0, ...(r.coords ?? {}) }
        placeMap.set(r.place, p)
      }
      p.uses++
      p.lastCardId = card.id
      p.lastUsedAt = when.toISOString()
      txs.push({ id: uid(), cardId: card.id, amount, placeId: p.id, placeName: p.name, at: when.toISOString() })
    }
  }

  // bônus de exemplo no ciclo atual do 1º flash
  const bonusAt = new Date(cycleFor(flashA.rechargeDay, now).start)
  bonusAt.setDate(bonusAt.getDate() + 2)
  bonusAt.setHours(9, 0)
  txs.push({ id: uid(), kind: 'credit', cardId: flashA.id, amount: 15_000, placeName: 'Bônus', at: (bonusAt > now ? now : bonusAt).toISOString() })

  txs.sort((a, b) => b.at.localeCompare(a.at))
  return { cards, places: [...placeMap.values()], txs }
}
