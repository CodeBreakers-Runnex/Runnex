import type { ElevationState } from "@/lib/elevation";
import { FirebaseError } from "firebase/app";
import type { CallbackError } from "@capacitor-community/background-geolocation";
import type { RunPerformance } from "@/hooks/useRunSamples";
import { ApiError } from "@/services/apiClient";

export const SIMULATED_ROUTE: [number, number][] = [
  [-23.55053, -46.63331],
  [-23.55038, -46.63308],
  [-23.55021, -46.63274],
  [-23.55008, -46.63235],
  [-23.55020, -46.63203],
  [-23.55048, -46.63182],
  [-23.55083, -46.63193],
  [-23.55108, -46.63224],
  [-23.55118, -46.63269],
  [-23.55105, -46.63309],
  [-23.55080, -46.63342],
  [-23.55051, -46.63368],
  [-23.55020, -46.63355],
  [-23.55007, -46.63322],
  [-23.55024, -46.63292],
  [-23.55055, -46.63278],
  [-23.55082, -46.63296],
  [-23.55093, -46.63331],
  [-23.55074, -46.63362],
  [-23.55053, -46.63331],
];
// 12 km/h (pace 5'00"/km): ritmo de corrida plausivel para demonstracao.
export const SIMULATED_TICK_MS = 1000;
export const SIMULATED_STEP_KM = 12 / 3600;

export const WEAK_GPS_TOAST_INTERVAL_MS = 10_000;

// Corrida sem distancia real (iniciou sem querer e parou logo em seguida)
// nao deve tentar salvar: o backend rejeita distance<=0 e isso aparecia
// para quem so queria cancelar como se fosse um erro de verdade.
export const MIN_DISTANCE_TO_SAVE_KM = 0.01;

// Snapshot da corrida em andamento, salvo localmente para sobreviver a um
// fechamento do app pelo sistema operacional (processo morto = serviço de
// GPS em segundo plano também é encerrado, então não há como recuperar isso
// de outra forma).
export const ACTIVE_RUN_STORAGE_KEY = "veloxy_active_run_v1";

export type ActiveRunSnapshot = {
  userId: string;
  plannedWorkoutId?: number;
  shoeId?: string | null;
  distance: number;
  seconds: number;
  path: [number, number][];
  isSimulating: boolean;
  savedAt: number;
  performance?: RunPerformance;
  elevation?: ElevationState;
};

export function clearActiveRunSnapshot(uid?: string) {
  try {
    if (uid) {
      const snapshot = JSON.parse(localStorage.getItem(ACTIVE_RUN_STORAGE_KEY) || "null") as ActiveRunSnapshot | null;
      if (snapshot?.userId !== uid) return;
    }
    localStorage.removeItem(ACTIVE_RUN_STORAGE_KEY);
  } catch {
    // localStorage indisponível (modo privado etc.) — nada a limpar
  }
}

export const formatTime = (totalSeconds: number) => {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
};

// Calorias estimadas (Média de 60kcal por km)
export const estimateCalories = (distanceKm: number) => (distanceKm * 60).toFixed(0);

export const getSaveErrorMessage = (error: unknown) => {
  // Fase 1: saveActivity agora chama o backend próprio — erros de validação
  // vêm como ApiError (ver src/services/apiClient.ts), não mais FirebaseError.
  if (error instanceof ApiError) {
    // 422 traz o motivo da recusa em texto (velocidade acima de 30 km/h,
    // distancia incompativel com a rota, limite diario - ver
    // backend/app/activity_rules.py) e 429 avisa do rate limit.
    if (error.status === 422 || error.status === 429) {
      return `Não foi possível salvar a corrida: ${error.message}`;
    }
    if (error.status === 400) {
      return "Não foi possível salvar a corrida (dados fora dos limites permitidos). Tente novamente ou entre em contato com o suporte.";
    }
    if (error.status === 401) {
      return "Sessão expirada. Faça login novamente.";
    }
    if (error.status === 403) {
      return "Confirme seu email antes de salvar corridas. Veja a tela de verificação.";
    }
    if (error.status >= 500) {
      return "Servidor indisponível agora. Tente novamente em instantes.";
    }
    return error.message || "Erro ao salvar corrida.";
  }

  if (error instanceof FirebaseError) {
    return `Erro Firebase: ${error.code}`;
  }

  return "Erro ao salvar corrida. Veja o console para detalhes.";
};

export const getGpsErrorMessage = (error: GeolocationPositionError) => {
  if (!window.isSecureContext) {
    return "GPS real precisa de HTTPS no celular. Use o simulador ou abra por um link HTTPS.";
  }
  if (error.code === error.PERMISSION_DENIED) {
    return "Permissao de GPS negada. Libere a localizacao no navegador.";
  }
  if (error.code === error.POSITION_UNAVAILABLE) {
    return "Localizacao indisponivel agora. Tente em uma area com melhor sinal.";
  }
  if (error.code === error.TIMEOUT) {
    return "Tempo esgotado ao buscar GPS. Tente novamente.";
  }
  return `Erro ao acessar GPS: ${error.message}`;
};

export const getBackgroundGpsErrorMessage = (error: CallbackError) => {
  if (error.code === "NOT_AUTHORIZED") {
    return "Permissao de GPS negada. Libere a localizacao nas configuracoes do app.";
  }
  if (error.message) {
    return `Erro no GPS em segundo plano: ${error.message}`;
  }
  return "Erro no GPS em segundo plano.";
};
