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

export type CardStats = ReturnType<typeof cardStats>

export function cardStats(card: Card, txs: Tx[], ref = new Date()) {
  const { start, end } = cycleFor(card.rechargeDay, ref)
  const totalDays = daysBetween(start, end)
  const dayIndex = daysBetween(start, ref) + 1 // hoje conta
  const daysLeft = totalDays - dayIndex + 1 // inclui hoje

  let spent = 0
  let spentToday = 0
  let bonus = 0
  /** saldo restante no fim de cada dia do ciclo (até hoje) — p/ gráfico de ritmo */
  const spentByDay = new Array<number>(dayIndex).fill(0)
  const bonusByDay = new Array<number>(dayIndex).fill(0)
  const todayStart = startOfDay(ref).getTime()

  for (const t of txs) {
    if (t.cardId !== card.id) continue
    const at = new Date(t.at).getTime()
    if (at < start.getTime() || at >= end.getTime()) continue
    const di = Math.min(dayIndex - 1, Math.max(0, daysBetween(start, new Date(t.at))))
    if (t.kind === 'credit') {
      bonus += t.amount
      bonusByDay[di] += t.amount
      continue
    }
    spent += t.amount
    spentByDay[di] += t.amount
    if (at >= todayStart) spentToday += t.amount
  }

  /** orçamento do ciclo = valor da recarga + bônus recebidos no ciclo */
  const budget = card.amount + bonus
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
  let bal = card.amount + bonusByDay[0]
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
    bonus,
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
