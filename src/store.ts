import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Card, Coords, Place, Theme, Tx, TxKind } from './lib/types'
import { norm, uid } from './lib/format'
import { makeFakeData, type FakeProfile } from './lib/seed'

/**
 * Store local (localStorage). Quando vier o backend, troca-se a implementação
 * das actions por chamadas de API mantendo a mesma interface.
 */

export type TxInput = {
  kind?: TxKind
  cardId: string
  amount: number
  placeName: string
  at: string
  coords?: Coords | null
}

type State = {
  cards: Card[]
  places: Place[]
  txs: Tx[]
  theme: Theme
  /** modo teste: id do lugar cuja posição será "simulada" no lugar do GPS */
  simPlaceId: string | null

  addCard: (c: Omit<Card, 'id'>) => void
  updateCard: (id: string, patch: Partial<Card>) => void
  removeCard: (id: string) => void

  addTx: (input: TxInput) => Tx
  updateTx: (id: string, input: TxInput) => void
  removeTx: (id: string) => Tx | undefined
  restoreTx: (tx: Tx) => void
  /** lança vários de uma vez (ajuste de saldo, reinício de ciclo) */
  addTxs: (inputs: TxInput[]) => Tx[]
  removeTxs: (ids: string[]) => void

  addPlace: (name: string) => boolean
  renamePlace: (id: string, name: string) => void
  setPlaceCoords: (id: string, coords: { lat: number; lng: number } | null) => void
  removePlace: (id: string) => void

  setTheme: (t: Theme) => void
  setSimPlace: (id: string | null) => void
  loadFake: (profile?: FakeProfile) => void
  resetAll: () => void
  importData: (d: { cards: Card[]; places: Place[]; txs: Tx[] }) => void
}

/** acha (ou cria) o lugar pelo nome e atualiza estatísticas de uso */
function resolvePlace(places: Place[], input: TxInput, countUse: boolean) {
  const name = input.placeName.trim()
  // crédito/ajuste/reinício não são lugar de compra
  if (!name || input.kind) return { places, placeId: undefined as string | undefined }
  let p = places.find((x) => norm(x.name) === norm(name))
  const next = [...places]
  if (!p) {
    p = { id: uid(), name, uses: 0 }
    next.push(p)
  }
  // aprende a localização do lugar na 1ª vez, se o GPS estiver razoavelmente preciso
  const learn =
    p.lat == null && input.coords && input.coords.accuracy <= 150
      ? { lat: input.coords.lat, lng: input.coords.lng }
      : {}
  const updated: Place = {
    ...p,
    ...learn,
    uses: p.uses + (countUse ? 1 : 0),
    lastCardId: input.cardId,
    lastUsedAt: input.at,
  }
  return { places: next.map((x) => (x.id === p!.id ? updated : x)), placeId: p.id }
}

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      cards: [],
      places: [],
      txs: [],
      theme: 'system',
      simPlaceId: null,

      addCard: (c) => set((s) => ({ cards: [...s.cards, { ...c, id: uid() }] })),
      updateCard: (id, patch) =>
        set((s) => ({ cards: s.cards.map((c) => (c.id === id ? { ...c, ...patch } : c)) })),
      removeCard: (id) =>
        set((s) => ({ cards: s.cards.filter((c) => c.id !== id), txs: s.txs.filter((t) => t.cardId !== id) })),

      addTx: (input) => {
        const { places, placeId } = resolvePlace(get().places, input, true)
        const tx: Tx = {
          id: uid(),
          ...(input.kind ? { kind: input.kind } : {}),
          cardId: input.cardId,
          amount: input.amount,
          placeId,
          placeName: input.placeName.trim(),
          at: input.at,
        }
        set((s) => ({ places, txs: [tx, ...s.txs].sort((a, b) => b.at.localeCompare(a.at)) }))
        return tx
      },
      updateTx: (id, input) => {
        const old = get().txs.find((t) => t.id === id)
        const samePlace = old && norm(old.placeName) === norm(input.placeName)
        const { places, placeId } = resolvePlace(get().places, input, !samePlace)
        set((s) => ({
          places,
          txs: s.txs
            .map((t) =>
              t.id === id
                ? { ...t, cardId: input.cardId, amount: input.amount, placeId, placeName: input.placeName.trim(), at: input.at }
                : t,
            )
            .sort((a, b) => b.at.localeCompare(a.at)),
        }))
      },
      removeTx: (id) => {
        const tx = get().txs.find((t) => t.id === id)
        set((s) => ({ txs: s.txs.filter((t) => t.id !== id) }))
        return tx
      },
      restoreTx: (tx) => set((s) => ({ txs: [tx, ...s.txs].sort((a, b) => b.at.localeCompare(a.at)) })),

      addTxs: (inputs) => {
        const made: Tx[] = inputs.map((i) => ({
          id: uid(),
          ...(i.kind ? { kind: i.kind } : {}),
          cardId: i.cardId,
          amount: i.amount,
          placeName: i.placeName.trim(),
          at: i.at,
        }))
        set((s) => ({ txs: [...made, ...s.txs].sort((a, b) => b.at.localeCompare(a.at)) }))
        return made
      },
      removeTxs: (ids) => set((s) => ({ txs: s.txs.filter((t) => !ids.includes(t.id)) })),

      addPlace: (name) => {
        const n = name.trim()
        if (!n || get().places.some((p) => norm(p.name) === norm(n))) return false
        set((s) => ({ places: [...s.places, { id: uid(), name: n, uses: 0 }] }))
        return true
      },
      renamePlace: (id, name) =>
        set((s) => ({
          places: s.places.map((p) => (p.id === id ? { ...p, name } : p)),
          txs: s.txs.map((t) => (t.placeId === id ? { ...t, placeName: name } : t)),
        })),
      setPlaceCoords: (id, coords) =>
        set((s) => ({
          places: s.places.map((p) =>
            p.id === id ? { ...p, lat: coords?.lat, lng: coords?.lng } : p,
          ),
        })),
      removePlace: (id) =>
        set((s) => ({
          places: s.places.filter((p) => p.id !== id),
          simPlaceId: s.simPlaceId === id ? null : s.simPlaceId,
        })),

      setTheme: (theme) => set({ theme }),
      setSimPlace: (simPlaceId) => set({ simPlaceId }),
      loadFake: (profile) => set({ ...makeFakeData(profile), simPlaceId: null }),
      resetAll: () => set({ cards: [], places: [], txs: [], simPlaceId: null }),
      importData: ({ cards, places, txs }) =>
        set({ cards, places, txs: [...txs].sort((a, b) => b.at.localeCompare(a.at)), simPlaceId: null }),
    }),
    { name: 'tem-flash', version: 1 },
  ),
)
