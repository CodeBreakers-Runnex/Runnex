// Ganho de elevação a partir da altitude do GPS. O GPS do celular oscila
// vários metros mesmo parado: a altitude é suavizada e só conta subida de pelo
// menos 5 m. O resultado é uma estimativa.

export interface ElevationState {
  gainM: number;
  /** Leituras aceitas; poucas não dão um número confiável. */
  readings: number;
  smoothed: number | null;
  reference: number | null;
}

const SMOOTHING = 0.2;
const MIN_CHANGE_M = 5;
const MAX_ALTITUDE_ERROR_M = 20;
const MIN_READINGS = 20;

export const newElevation = (): ElevationState => ({ gainM: 0, readings: 0, smoothed: null, reference: null });

export function addAltitude(state: ElevationState, altitude: number | null | undefined, accuracy?: number | null): ElevationState {
  if (altitude == null || !Number.isFinite(altitude) || (accuracy != null && accuracy > MAX_ALTITUDE_ERROR_M)) return state;
  const readings = state.readings + 1;
  if (state.smoothed === null || state.reference === null) return { ...state, readings, smoothed: altitude, reference: altitude };
  const smoothed = state.smoothed + SMOOTHING * (altitude - state.smoothed);
  const change = smoothed - state.reference;
  if (Math.abs(change) < MIN_CHANGE_M) return { ...state, readings, smoothed };
  return { gainM: state.gainM + Math.max(0, change), readings, smoothed, reference: smoothed };
}

/** Recomeça a medir sem perder o total: o trecho da pausa não conta. */
export const breakElevation = (state: ElevationState): ElevationState => ({ ...state, smoothed: null, reference: null });

/** Metros inteiros, ou null quando não houve leituras suficientes. */
export const elevationGain = (state: ElevationState) => (state.readings >= MIN_READINGS ? Math.round(state.gainM) : null);
