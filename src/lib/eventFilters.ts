import type { RunningEvent } from "@/services/database";
import { toDateSafe } from "@/lib/feed-utils";

export const EVENT_TABS = ["Proximos", "Perto", "Inscrito", "Passados"];
export const DISTANCE_FILTERS = ["Todos", "5K", "10K", "21K", "42K"];
export const RADIUS_FILTERS = [
  { label: "25 km", value: 25 },
  { label: "50 km", value: 50 },
  { label: "100 km", value: 100 },
  { label: "Todos", value: 0 },
];

export type Coords = { lat: number; lng: number };
export type EventWithDistance = RunningEvent & { distanceKm: number | null };

export const getEventDate = (event: RunningEvent) => toDateSafe(event.timestamp) ?? new Date(0);

const toRad = (value: number) => (value * Math.PI) / 180;

/** Distância em linha reta (haversine); null se o evento não tem coordenadas. */
export const getDistanceKm = (from: Coords, event: RunningEvent) => {
  if (typeof event.lat !== "number" || typeof event.lng !== "number") return null;

  const earthRadiusKm = 6371;
  const dLat = toRad(event.lat - from.lat);
  const dLng = toRad(event.lng - from.lng);
  const lat1 = toRad(from.lat);
  const lat2 = toRad(event.lat);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return earthRadiusKm * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

type FilterOptions = {
  tab: string;
  enrolledIds: string[];
  distance: string;
  radiusKm: number;
  coords: Coords | null;
  now?: Date;
};

/**
 * Aplica aba, distância da prova e raio; ordena por data
 * (ou por proximidade na aba "Perto").
 */
export function filterEvents(events: RunningEvent[], { tab, enrolledIds, distance, radiusKm, coords, now = new Date() }: FilterOptions): EventWithDistance[] {
  let next = events.map((event) => ({
    event,
    distanceKm: coords ? getDistanceKm(coords, event) : null,
  }));

  if (tab === "Inscrito") {
    next = next.filter(({ event }) => enrolledIds.includes(event.id));
  }
  if (tab === "Passados") {
    next = next.filter(({ event }) => getEventDate(event) < now);
  } else {
    next = next.filter(({ event }) => getEventDate(event) >= now);
  }

  if (tab === "Perto") {
    next = next.filter(({ distanceKm }) => {
      if (!coords) return false;
      if (radiusKm === 0) return distanceKm !== null;
      return distanceKm !== null && distanceKm <= radiusKm;
    });
  }

  if (distance !== "Todos") {
    next = next.filter(({ event }) => {
      const options = event.distanceOptions || event.category.split("/").map((item) => item.trim());
      return options.some((option) => option.toUpperCase().includes(distance));
    });
  }

  return next
    .sort((a, b) => {
      if (tab === "Perto") return (a.distanceKm ?? Number.MAX_SAFE_INTEGER) - (b.distanceKm ?? Number.MAX_SAFE_INTEGER);
      return getEventDate(a.event).getTime() - getEventDate(b.event).getTime();
    })
    .map(({ event, distanceKm }) => ({ ...event, distanceKm }));
}

// O destaque "EM BREVE" usava sempre o primeiro da lista, mesmo que já tivesse passado.
export function pickFeaturedEvent(events: RunningEvent[], now = Date.now()): RunningEvent | undefined {
  return events
    .filter((event) => getEventDate(event).getTime() >= now)
    .sort((a, b) => getEventDate(a).getTime() - getEventDate(b).getTime())[0];
}
