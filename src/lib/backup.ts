import type { Card, Place, Tx } from './types'

/** Formato do arquivo de backup — estável p/ futura migração ao backend */
export type Backup = {
  app: 'tem-flash'
  schema: 1
  version: string
  exportedAt: string
  cards: Card[]
  places: Place[]
  txs: Tx[]
}

export function buildBackup(data: { cards: Card[]; places: Place[]; txs: Tx[] }): Backup {
  return {
    app: 'tem-flash',
    schema: 1,
    version: __APP_VERSION__,
    exportedAt: new Date().toISOString(),
    cards: data.cards,
    places: data.places,
    txs: data.txs,
  }
}

/** Salva o backup: no celular abre o menu de compartilhar ("Salvar em Arquivos"), no PC baixa o arquivo */
export async function saveBackup(b: Backup) {
  const name = `tem-flash-backup-${b.exportedAt.slice(0, 10)}.json`
  const blob = new Blob([JSON.stringify(b, null, 2)], { type: 'application/json' })
  const file = new File([blob], name, { type: 'application/json' })
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean }
  const isTouch = matchMedia('(pointer: coarse)').matches
  if (isTouch && nav.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'Backup Tem Flash?' })
      return 'shared' as const
    } catch (e) {
      if ((e as Error).name === 'AbortError') return 'cancelled' as const
    }
  }
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
  return 'downloaded' as const
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null

/** Valida e normaliza um JSON de backup. Lança Error com mensagem amigável. */
export function parseBackup(text: string): Backup {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    throw new Error('Arquivo não é um JSON válido')
  }
  if (!isObj(raw) || raw.app !== 'tem-flash') throw new Error('Esse arquivo não é um backup deste app')
  const { cards, places, txs } = raw
  if (!Array.isArray(cards) || !Array.isArray(places) || !Array.isArray(txs)) throw new Error('Backup incompleto')

  const okCard = (c: unknown): c is Card =>
    isObj(c) && typeof c.id === 'string' && typeof c.name === 'string' && typeof c.amount === 'number' &&
    typeof c.rechargeDay === 'number' && typeof c.color === 'string' && typeof c.icon === 'string'
  const okPlace = (p: unknown): p is Place => isObj(p) && typeof p.id === 'string' && typeof p.name === 'string'
  const okTx = (t: unknown): t is Tx =>
    isObj(t) && typeof t.id === 'string' && typeof t.cardId === 'string' && typeof t.amount === 'number' &&
    typeof t.at === 'string' && !Number.isNaN(Date.parse(t.at))

  if (!cards.every(okCard)) throw new Error('Backup com cartão inválido')
  if (!places.every(okPlace)) throw new Error('Backup com lugar inválido')
  if (!txs.every(okTx)) throw new Error('Backup com lançamento inválido')

  return {
    app: 'tem-flash',
    schema: 1,
    version: String(raw.version ?? '?'),
    exportedAt: String(raw.exportedAt ?? ''),
    cards,
    places: places.map((p) => ({ ...p, uses: typeof p.uses === 'number' ? p.uses : 0 })),
    txs: txs.map((t) => ({ ...t, placeName: typeof t.placeName === 'string' ? t.placeName : '' })),
  }
}
