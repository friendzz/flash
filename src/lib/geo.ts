import type { Coords, Place } from './types'

/** distância em metros (haversine) */
export function distanceM(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6_371_000
  const toRad = (x: number) => (x * Math.PI) / 180
  const dLat = toRad(b.lat - a.lat)
  const dLng = toRad(b.lng - a.lng)
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

/**
 * Pega posição atual. Se `simulate` vier preenchido (modo teste), devolve essas
 * coordenadas com um pequeno ruído em vez de usar o GPS.
 */
export function getPosition(simulate?: { lat: number; lng: number } | null): Promise<Coords | null> {
  if (simulate) {
    const jitter = () => (Math.random() - 0.5) * 0.0006 // ~30m
    return new Promise((r) =>
      setTimeout(() => r({ lat: simulate.lat + jitter(), lng: simulate.lng + jitter(), accuracy: 20 }), 350),
    )
  }
  if (!('geolocation' in navigator)) return Promise.resolve(null)
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy }),
      () => resolve(null),
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 60_000 },
    )
  })
}

/** raio base em que consideramos "estou neste lugar" */
export const NEAR_RADIUS_M = 150

export function nearestPlace(places: Place[], pos: Coords) {
  const radius = Math.max(NEAR_RADIUS_M, Math.min(pos.accuracy, 400))
  let best: { place: Place; dist: number } | null = null
  for (const p of places) {
    if (p.lat == null || p.lng == null) continue
    const dist = distanceM(pos, { lat: p.lat, lng: p.lng })
    if (dist <= radius && (!best || dist < best.dist)) best = { place: p, dist }
  }
  return best
}
