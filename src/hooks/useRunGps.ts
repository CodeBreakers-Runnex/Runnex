import { useCallback, useEffect, useRef, useState } from "react";
import { Capacitor, registerPlugin } from "@capacitor/core";
import type {
  BackgroundGeolocationPlugin,
  CallbackError,
  Location as BackgroundLocation,
} from "@capacitor-community/background-geolocation";
import { toast } from "sonner";
import { addAltitude, breakElevation, newElevation, type ElevationState } from "@/lib/elevation";
import { acceptGpsPoint, haversineKm } from "@/lib/route";
import {
  SIMULATED_ROUTE,
  SIMULATED_STEP_KM,
  SIMULATED_TICK_MS,
  WEAK_GPS_TOAST_INTERVAL_MS,
  getBackgroundGpsErrorMessage,
  getGpsErrorMessage,
} from "@/lib/runTracking";

const BackgroundGeolocation =
  registerPlugin<BackgroundGeolocationPlugin>("BackgroundGeolocation");

type Options = { isRunning: boolean; isPaused: boolean; isSimulating: boolean };

// Fontes de posição da corrida: busca prévia de sinal (web), watcher web,
// watcher nativo em segundo plano (Android) e o simulador de desenvolvimento.
// Todas alimentam o mesmo estado de rota/distância.
export function useRunGps({ isRunning, isPaused, isSimulating }: Options) {
  const [distance, setDistance] = useState(0);
  const [path, setPath] = useState<[number, number][]>([]);
  const [currentPos, setCurrentPos] = useState<[number, number] | null>(null);
  const [trackingStatus, setTrackingStatus] = useState("Pronto para iniciar");
  const [gpsAccuracy, setGpsAccuracy] = useState<number | null>(null);
  const lastWeakGpsToastRef = useRef(0);
  const simulatedPointRef = useRef(0);
  // Em ref: a elevação só é lida ao salvar, não precisa redesenhar a tela.
  const elevationRef = useRef<ElevationState>(newElevation());
  const isNativeAndroid = Capacitor.getPlatform() === "android";

  // Processamento único de um ponto de GPS, usado tanto pelo watcher web
  // quanto pelo nativo do Android (antes a lógica era duplicada e uma
  // correção feita num lugar não chegava ao outro).
  const applyGpsPoint = useCallback((
    latitude: number,
    longitude: number,
    accuracy: number,
    speed: number | null,
    source: "web" | "background",
    altitude: number | null,
    altitudeAccuracy: number | null,
  ) => {
    setGpsAccuracy(accuracy);

    if (accuracy > 50) {
      setTrackingStatus("Sinal GPS fraco");
      // Um toast por leitura ruim enchia a tela; avisa no máximo a cada ~10 s.
      const now = Date.now();
      if (source === "web" && now - lastWeakGpsToastRef.current >= WEAK_GPS_TOAST_INTERVAL_MS) {
        lastWeakGpsToastRef.current = now;
        toast.warning("Sinal de GPS fraco. Aguardando uma posição melhor.");
      }
      return;
    }

    // Anti-Cheat: acima de 30 km/h (8.33 m/s) provavelmente é carro/bike.
    if (speed && speed > 8.33) {
      console.warn("Velocidade incompatível com corrida. Trecho ignorado.");
      setTrackingStatus("Trecho ignorado por velocidade alta");
      return;
    }

    elevationRef.current = addAltitude(elevationRef.current, altitude, altitudeAccuracy);

    const newPoint: [number, number] = [latitude, longitude];
    setCurrentPos(newPoint);
    setTrackingStatus(source === "background" ? "GPS em segundo plano ativo" : "GPS conectado");

    setPath(prevPath => {
      const { path: nextPath, addedKm } = acceptGpsPoint(prevPath, newPoint);
      if (addedKm > 0) setDistance(prev => prev + addedKm);
      return nextPath;
    });
  }, []);

  // Busca sinal antes do usuário iniciar a gravação. No Android nativo isso
  // fica a cargo do plugin de background-geolocation quando a corrida
  // começa; usar navigator.geolocation aqui também seria uma segunda fonte
  // de GPS rodando à toa (gasto de bateria) só para mostrar "GPS pronto".
  useEffect(() => {
    if (isRunning || isSimulating || isNativeAndroid) return undefined;

    if (!("geolocation" in navigator)) {
      setTrackingStatus("GPS indisponivel");
      return undefined;
    }

    if (!window.isSecureContext) {
      setTrackingStatus("GPS exige HTTPS");
      return undefined;
    }

    setTrackingStatus("Buscando sinal GPS");
    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        const { latitude, longitude, accuracy } = position.coords;
        setGpsAccuracy(accuracy);
        setCurrentPos([latitude, longitude]);
        setTrackingStatus(accuracy <= 50 ? "GPS pronto" : "Sinal GPS fraco");
      },
      (error) => {
        console.error("GPS preflight error:", error);
        setTrackingStatus(getGpsErrorMessage(error));
      },
      { enableHighAccuracy: true, maximumAge: 1000 * 10, timeout: 12000 }
    );

    return () => {
      navigator.geolocation.clearWatch(watchId);
    };
  }, [isRunning, isSimulating, isNativeAndroid]);

  // Rastreamento GPS real (web)
  useEffect(() => {
    let watchId: number | undefined;

    if (isNativeAndroid) return undefined;

    if (isRunning && !isPaused && !isSimulating && "geolocation" in navigator) {
      if (!window.isSecureContext) {
        setTrackingStatus("GPS exige HTTPS");
        toast.error("GPS real precisa de HTTPS no celular. Ative o simulador ou use um link HTTPS.", { duration: 8000 });
        return;
      }

      setTrackingStatus("Buscando sinal GPS");
      watchId = navigator.geolocation.watchPosition(
        (position) => {
          const { latitude, longitude, accuracy, speed, altitude, altitudeAccuracy } = position.coords;
          applyGpsPoint(latitude, longitude, accuracy, speed, "web", altitude, altitudeAccuracy);
        },
        (error) => {
          console.error("GPS Error:", error);
          setTrackingStatus("Erro no GPS");
          toast.error(getGpsErrorMessage(error), { duration: 8000 });
        },
        { enableHighAccuracy: true, maximumAge: 1000, timeout: 15000 }
      );
    } else if (isRunning && !isPaused && !isSimulating && !("geolocation" in navigator)) {
      setTrackingStatus("GPS indisponivel");
      toast.error("GPS não disponível neste dispositivo.");
    }

    return () => {
      if (watchId !== undefined) navigator.geolocation.clearWatch(watchId);
    };
  }, [applyGpsPoint, isNativeAndroid, isRunning, isPaused, isSimulating]);

  // Rastreamento GPS nativo no Android. Mantem a corrida ativa com notificacao fixa.
  useEffect(() => {
    let watcherId: string | null = null;
    let cancelled = false;

    if (!isNativeAndroid || !isRunning || isPaused || isSimulating) {
      return undefined;
    }

    setTrackingStatus("Ativando GPS em segundo plano");

    BackgroundGeolocation.addWatcher(
      {
        backgroundTitle: "Runnex gravando corrida",
        backgroundMessage: "Sua corrida continua sendo registrada enquanto o app esta em segundo plano.",
        requestPermissions: true,
        stale: false,
        distanceFilter: 5,
      },
      (location?: BackgroundLocation, error?: CallbackError) => {
        if (error) {
          console.error("Background GPS Error:", error);
          setTrackingStatus("Erro no GPS em segundo plano");
          toast.error(getBackgroundGpsErrorMessage(error), { duration: 8000 });
          return;
        }

        if (!location) return;

        applyGpsPoint(location.latitude, location.longitude, location.accuracy, location.speed, "background", location.altitude, location.altitudeAccuracy);
      },
    ).then((id) => {
      if (cancelled) {
        BackgroundGeolocation.removeWatcher({ id }).catch((error) => {
          console.warn("Nao foi possivel remover watcher nativo:", error);
        });
        return;
      }
      watcherId = id;
    }).catch((error: CallbackError) => {
      console.error("Erro ao iniciar GPS em segundo plano:", error);
      setTrackingStatus("Erro no GPS em segundo plano");
      toast.error(getBackgroundGpsErrorMessage(error), { duration: 8000 });
    });

    return () => {
      cancelled = true;
      if (watcherId) {
        BackgroundGeolocation.removeWatcher({ id: watcherId }).catch((error) => {
          console.warn("Nao foi possivel remover watcher nativo:", error);
        });
      }
    };
  }, [applyGpsPoint, isNativeAndroid, isRunning, isPaused, isSimulating]);

  useEffect(() => {
    if (isPaused) elevationRef.current = breakElevation(elevationRef.current);
  }, [isPaused]);

  // Simulação de movimento para testes
  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | undefined;
    if (isSimulating && isRunning && !isPaused) {
      setTrackingStatus("Simulando corrida");

      interval = setInterval(() => {
        setPath(prev => {
          if (prev.length === 0) {
            simulatedPointRef.current = 1;
            setCurrentPos(SIMULATED_ROUTE[0]);
            return [SIMULATED_ROUTE[0]];
          }

          // Anda SIMULATED_STEP_KM por tick em direcao ao proximo vertice do
          // circuito. Antes pulava um vertice inteiro (~30 m) a cada 1,4 s,
          // ~75 km/h - acima do limite de velocidade que o backend aplica.
          const last = prev[prev.length - 1];
          const target = SIMULATED_ROUTE[simulatedPointRef.current % SIMULATED_ROUTE.length];
          const remaining = haversineKm(last[0], last[1], target[0], target[1]);

          let next = target;
          if (remaining > SIMULATED_STEP_KM) {
            const ratio = SIMULATED_STEP_KM / remaining;
            next = [last[0] + (target[0] - last[0]) * ratio, last[1] + (target[1] - last[1]) * ratio];
          } else {
            simulatedPointRef.current += 1;
          }

          const d = haversineKm(last[0], last[1], next[0], next[1]);
          setDistance(old => old + d);
          setCurrentPos(next);
          return [...prev, next];
        });
      }, SIMULATED_TICK_MS);
    }
    return () => clearInterval(interval);
  }, [isSimulating, isRunning, isPaused]);

  /** Zera a rota (nova corrida) ou carrega uma rota salva (corrida recuperada). */
  const loadRoute = useCallback((route: [number, number][], km: number, simulatedIndex: number, elevation?: ElevationState) => {
    setDistance(km);
    setPath(route);
    setCurrentPos(route[route.length - 1] ?? null);
    simulatedPointRef.current = simulatedIndex;
    elevationRef.current = elevation ? breakElevation(elevation) : newElevation();
  }, []);

  const clearPosition = useCallback(() => {
    setCurrentPos(null);
    setGpsAccuracy(null);
  }, []);

  return {
    distance,
    path,
    currentPos,
    trackingStatus,
    setTrackingStatus,
    gpsAccuracy,
    elevationRef,
    loadRoute,
    clearPosition,
  };
}
