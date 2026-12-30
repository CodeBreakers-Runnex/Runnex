import { Loader2, Navigation } from "lucide-react";
import { DISTANCE_FILTERS, EVENT_TABS, RADIUS_FILTERS } from "@/lib/eventFilters";

const pill = (active: boolean) =>
  active ? "bg-purple-600 text-white" : "bg-card border border-border text-muted-foreground";

type Props = {
  embedded: boolean;
  activeTab: string;
  onTab: (tab: string) => void;
  hasLocation: boolean;
  locationLoading: boolean;
  onRequestLocation: () => void;
  count: number;
  distance: string;
  onDistance: (distance: string) => void;
  radiusKm: number;
  onRadius: (radiusKm: number) => void;
};

// Abas, botão de localização, contador e filtros de distância/raio.
export default function EventFilters({
  embedded, activeTab, onTab, hasLocation, locationLoading, onRequestLocation,
  count, distance, onDistance, radiusKm, onRadius,
}: Props) {
  return (
    <section className={`${embedded ? "mt-2 px-0" : "mt-8 px-6"}`}>
      <div className="flex gap-3 overflow-x-auto no-scrollbar">
        {EVENT_TABS.map((c) => (
          <button
            key={c}
            onClick={() => onTab(c)}
            className={`px-6 py-2 rounded-full text-[10px] font-black tracking-widest transition-all ${pill(activeTab === c)}`}
          >
            {c.toUpperCase()}
          </button>
        ))}
      </div>

      <div className="mt-4 grid grid-cols-[1fr_auto] gap-3">
        <button
          onClick={onRequestLocation}
          disabled={locationLoading}
          className="bg-card border border-border flex min-h-12 items-center justify-center gap-2 rounded-2xl px-4 text-[10px] font-black uppercase tracking-widest text-muted-foreground disabled:opacity-60"
        >
          {locationLoading ? <Loader2 size={14} className="animate-spin text-purple-500" /> : <Navigation size={14} className="text-purple-500" />}
          {hasLocation ? "Localizacao ativa" : "Usar minha localizacao"}
        </button>
        <div className="bg-card border border-border flex min-h-12 items-center justify-center rounded-2xl px-4 text-[10px] font-black uppercase tracking-widest text-purple-400">
          {count} eventos
        </div>
      </div>

      <div className="mt-3 flex gap-2 overflow-x-auto no-scrollbar">
        {DISTANCE_FILTERS.map((d) => (
          <button
            key={d}
            onClick={() => onDistance(d)}
            className={`rounded-full px-4 py-2 text-[9px] font-black uppercase tracking-widest transition ${pill(distance === d)}`}
          >
            {d}
          </button>
        ))}
      </div>

      {activeTab === "Perto" && (
        <div className="mt-3 flex gap-2 overflow-x-auto no-scrollbar">
          {RADIUS_FILTERS.map((radius) => (
            <button
              key={radius.label}
              onClick={() => onRadius(radius.value)}
              className={`rounded-full px-4 py-2 text-[9px] font-black uppercase tracking-widest transition ${pill(radiusKm === radius.value)}`}
            >
              {radius.label}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
