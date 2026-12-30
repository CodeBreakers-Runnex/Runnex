import { useEffect, useState } from "react";
import type { User } from "firebase/auth";
import { toast } from "sonner";
import { getEvents, getUserProfile, joinEvent, type RunningEvent } from "@/services/database";
import type { Coords } from "@/lib/eventFilters";

// Eventos (ordenados pela cidade do perfil), eventos salvos, localização
// do aparelho e o "salvar evento / abrir site oficial".
export function useEvents(user: User | null) {
  const [events, setEvents] = useState<RunningEvent[]>([]);
  const [enrolledIds, setEnrolledIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [userCity, setUserCity] = useState("");
  const [userCoords, setUserCoords] = useState<Coords | null>(null);
  const [locationLoading, setLocationLoading] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      if (!user) return;
      try {
        // Pegar cidade do perfil
        // Perfil só ordena pela cidade e marca os salvos: sem ele, a lista aparece.
        const profile = await getUserProfile(user.uid).catch(() => null);
        const city = profile?.location || "";
        setUserCity(city);
        setEnrolledIds(profile?.enrolledEvents || []);

        // Buscar todos os eventos ordenados/filtrados por cidade
        const allEvents = await getEvents(city);
        setEvents(allEvents);
      } catch (error) {
        console.error("Erro ao carregar eventos:", error);
        toast.error("Não foi possível carregar os eventos.");
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [user]);

  /** Pede a localização; `onGranted` roda quando ela chega (ex.: ir para "Perto"). */
  const requestLocation = (onGranted: () => void) => {
    if (!navigator.geolocation) {
      toast.error("Seu navegador nao liberou localizacao.");
      return;
    }

    setLocationLoading(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setUserCoords({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
        onGranted();
        toast.success("Eventos perto de voce ativados.");
        setLocationLoading(false);
      },
      () => {
        toast.error("Nao foi possivel acessar sua localizacao.");
        setLocationLoading(false);
      },
      { enableHighAccuracy: true, timeout: 9000, maximumAge: 1000 * 60 * 10 }
    );
  };

  const join = async (event: RunningEvent) => {
    if (!user) return;
    const officialUrl = event.officialUrl || event.sourceUrl;

    if (officialUrl) {
      window.open(officialUrl, "_blank", "noopener,noreferrer");
    }

    const eventId = event.id;
    if (enrolledIds.includes(eventId)) {
      toast.info("Evento ja esta salvo no seu perfil.");
      return;
    }

    try {
      await joinEvent(eventId, user.uid);
      setEnrolledIds((prev) => [...prev, eventId]);
      toast.success(officialUrl ? "Evento salvo. Abrindo site oficial." : "Evento salvo no perfil.");
    } catch {
      toast.error("Nao foi possivel salvar este evento.");
    }
  };

  return { events, enrolledIds, loading, userCity, userCoords, locationLoading, requestLocation, join };
}
