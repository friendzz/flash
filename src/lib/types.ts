/** Valores monetários sempre em CENTAVOS (inteiro) p/ evitar erro de float. */

export type Card = {
  id: string
  name: string
  color: string
  icon: string
  /** valor creditado por ciclo (centavos) */
  amount: number
  /** dia do mês em que o saldo cai (1–31) */
  rechargeDay: number
}

export type Place = {
  id: string
  name: string
  lat?: number
  lng?: number
  uses: number
  lastCardId?: string
  lastUsedAt?: string
}

/**
 * ausente = gasto
 * 'credit' = entrada extra (bônus) que soma ao saldo do ciclo (flexível)
 * 'adjust' = ajuste manual do saldo no ciclo, positivo ou negativo (flexível)
 * 'reset'  = recarga antecipada: o ciclo recomeça nesse momento com o valor normal
 */
export type TxKind = 'credit' | 'adjust' | 'reset'

export type Tx = {
  id: string
  cardId: string
  kind?: TxKind
  amount: number
  placeId?: string
  placeName: string
  /** ISO datetime */
  at: string
}

export type Theme = 'system' | 'light' | 'dark'

export type Coords = { lat: number; lng: number; accuracy: number }
