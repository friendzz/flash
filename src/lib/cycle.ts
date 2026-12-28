import type { Card, Tx } from './types'

const DAY = 86_400_000

export const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate())

/** data no mês (y, m) com o dia limitado ao último dia do mês (ex.: dia 31 em fevereiro → 28/29) */
const clampDate = (y: number, m: number, day: number) => {
  const dim = new Date(y, m + 1, 0).getDate()
  return new Date(y, m, Math.min(day, dim))
}

export const daysBetween = (a: Date, b: Date) =>
  Math.round((startOfDay(b).getTime() - startOfDay(a).getTime()) / DAY)

/** ciclo atual: [start, end) — start = último dia de recarga ≤ hoje */
export function cycleFor(rechargeDay: number, ref = new Date()) {
  const today = startOfDay(ref)
  let start = clampDate(today.getFullYear(), today.getMonth(), rechargeDay)
  if (start > today) start = clampDate(today.getFullYear(), today.getMonth() - 1, rechargeDay)
  const end = clampDate(start.getFullYear(), start.getMonth() + 1, rechargeDay)
  return { start, end }
}

/**
 * Ciclo do flash levando em conta recarga antecipada ('reset').
 * O reinício "consome" a recarga normal mais próxima dele:
 *  - perto da PRÓXIMA recarga (recebeu antes) → o ciclo vai até a recarga seguinte a ela;
 *  - perto da recarga que já passou (recebeu atrasado) → vai até a próxima normal.
 * `startAt` é o instante exato (gastos antes do reinício no mesmo dia ficam no ciclo antigo).
 */
export function cardCycle(card: Card, txs: Tx[], ref = new Date()) {
  const normal = cycleFor(card.rechargeDay, ref)
  let reset: Tx | undefined
  for (const t of txs) {
    if (t.kind !== 'reset' || t.cardId !== card.id) continue
    if (new Date(t.at) > ref) continue
    if (!reset || t.at > reset.at) reset = t
  }
  if (reset) {
    const r = new Date(reset.at)
    const around = cycleFor(card.rechargeDay, r)
    const nearNext = daysBetween(around.start, r) > daysBetween(r, around.end)
    const end = nearNext ? cycleFor(card.rechargeDay, around.end).end : around.end
    if (ref < end) return { start: startOfDay(r), startAt: r, end, reset }
  }
  return { ...normal, startAt: normal.start, reset: undefined as Tx | undefined }
}

export type CardStats = ReturnType<typeof cardStats>

/** saldo que sobrou imediatamente antes de um instante (nunca negativo: o cartão não fica devendo) */
function leftoverBefore(card: Card, txs: Tx[], at: Date): number {
  return Math.max(0, cardStats(card, txs, new Date(at.getTime() - 1)).remaining)
}

export function cardStats(card: Card, txs: Tx[], ref = new Date()) {
  const { start, startAt, end, reset } = cardCycle(card, txs, ref)
  const totalDays = daysBetween(start, end)
  const dayIndex = daysBetween(start, ref) + 1 // hoje conta
  const daysLeft = totalDays - dayIndex + 1 // inclui hoje

  let spent = 0
  let spentToday = 0
  let bonus = 0
  let adjust = 0
  /** saldo restante no fim de cada dia do ciclo (até hoje) — p/ gráfico de ritmo */
  const spentByDay = new Array<number>(dayIndex).fill(0)
  const bonusByDay = new Array<number>(dayIndex).fill(0)
  const todayStart = startOfDay(ref).getTime()

  for (const t of txs) {
    if (t.cardId !== card.id) continue
    const at = new Date(t.at).getTime()
    if (t.kind === 'reset' || at < startAt.getTime() || at >= end.getTime() || at > ref.getTime()) continue
    const di = Math.min(dayIndex - 1, Math.max(0, daysBetween(start, new Date(t.at))))
    if (t.kind === 'credit') {
      bonus += t.amount
      bonusByDay[di] += t.amount
      continue
    }
    if (t.kind === 'adjust') {
      adjust += t.amount
      bonusByDay[di] += t.amount
      continue
    }
    spent += t.amount
    spentByDay[di] += t.amount
    if (at >= todayStart) spentToday += t.amount
  }

  /** saldo normal = recarga fixa ; flexível = bônus + ajustes deste ciclo (pode ser negativo) */
  const normalAmount = card.amount
  const flex = bonus + adjust
  /** recarga antecipada: o que sobrou do ciclo anterior continua no saldo */
  const carry = reset ? leftoverBefore(card, txs, startAt) : 0
  const budget = Math.max(0, normalAmount + carry + flex)
  const dailyIdeal = budget / totalDays
  const idealSoFar = dailyIdeal * dayIndex
  /** >0 = gastou acima do ideal ; <0 = abaixo */
  const diff = spent - idealSoFar
  const diffPct = idealSoFar > 0 ? diff / idealSoFar : 0
  const remaining = budget - spent
  /** quanto ainda dá p/ gastar hoje sem sair do trilho */
  const todayAllowance = idealSoFar - spent
  /** nova média diária necessária daqui até o fim do ciclo */
  const newDaily = daysLeft > 0 ? remaining / daysLeft : remaining
  const onTrack = diff <= 0.5 // tolerância de meio centavo

  // série: saldo no início do ciclo (ponto 0) e ao fim de cada dia até hoje
  let bal = card.amount + carry + bonusByDay[0]
  const series: number[] = [bal]
  for (let i = 0; i < dayIndex; i++) {
    bal += (i > 0 ? bonusByDay[i] : 0) - spentByDay[i]
    series.push(bal)
  }

  return {
    start,
    end,
    totalDays,
    dayIndex,
    daysLeft,
    budget,
    normalAmount,
    carry,
    flex,
    bonus,
    adjust,
    reset,
    spent,
    spentToday,
    dailyIdeal,
    idealSoFar,
    diff,
    diffPct,
    remaining,
    todayAllowance,
    newDaily,
    onTrack,
    series,
  }
}
