// Parciais por km, calculadas a partir das amostras de tempo x distância que a
// corrida já grava (useRunSamples). O tempo das amostras não conta as pausas.

export interface SplitSample {
  elapsedSeconds: number;
  distanceKm: number;
}

export interface RunSplit {
  /** Número do km: 1 para o primeiro. */
  km: number;
  /** Distância do trecho; menor que 1 no km ainda em andamento. */
  distanceKm: number;
  seconds: number;
  complete: boolean;
}

/** Abaixo disso o ritmo do trecho oscila demais para mostrar. */
const MIN_PACE_DISTANCE_KM = 0.05;
const EPSILON = 1e-6;

/**
 * Se as amostras começam no meio (corrida recuperada sem o histórico), o km
 * incompleto do começo fica de fora: não dá para saber quanto ele levou.
 */
export function computeSplits(samples: SplitSample[] | null | undefined): RunSplit[] {
  if (!samples || samples.length < 2) return [];
  const splits: RunSplit[] = [];
  const first = samples[0];
  let boundary = Math.ceil(first.distanceKm - EPSILON);
  let boundarySeconds: number | null = first.distanceKm <= boundary - EPSILON ? null : first.elapsedSeconds;
  let last = first;

  for (const point of samples.slice(1)) {
    const step = point.distanceKm - last.distanceKm;
    if (step < 0 || point.elapsedSeconds < last.elapsedSeconds) continue;
    const at = (km: number) =>
      step > 0 ? last.elapsedSeconds + ((km - last.distanceKm) / step) * (point.elapsedSeconds - last.elapsedSeconds) : point.elapsedSeconds;
    if (boundarySeconds === null && point.distanceKm >= boundary - EPSILON) boundarySeconds = at(boundary);
    while (boundarySeconds !== null && point.distanceKm >= boundary + 1 - EPSILON) {
      const end = at(boundary + 1);
      splits.push({ km: boundary + 1, distanceKm: 1, seconds: end - boundarySeconds, complete: true });
      boundary += 1;
      boundarySeconds = end;
    }
    last = point;
  }

  const rest = last.distanceKm - boundary;
  if (boundarySeconds !== null && rest > EPSILON) {
    splits.push({ km: boundary + 1, distanceKm: rest, seconds: last.elapsedSeconds - boundarySeconds, complete: false });
  }
  return splits;
}

/** Ritmo do trecho no formato "5:16"; "-:--" enquanto é curto demais. */
export function splitPace(split: RunSplit | null | undefined) {
  if (!split || split.distanceKm < MIN_PACE_DISTANCE_KM || split.seconds <= 0) return "-:--";
  const perKm = Math.round(split.seconds / split.distanceKm);
  return `${Math.floor(perKm / 60)}:${String(perKm % 60).padStart(2, "0")}`;
}
